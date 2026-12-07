import "server-only";

import { lookup as dnsLookup } from "node:dns";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { Agent, fetch } from "undici";

const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_MAX_RESPONSE_BYTES = 1_000_000;

/** Local development only: lets workflows call localhost and plain http. */
const allowPrivateNetwork = () =>
  process.env.ALLOW_PRIVATE_NETWORK_REQUESTS === "true";

export class SafeFetchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SafeFetchError";
  }
}

const blockedRanges = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blockedRanges.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  blockedRanges.addSubnet(network, prefix, "ipv6");
}

const MAPPED_IPV4 =
  /^::ffff:(?:(\d+\.\d+\.\d+\.\d+)|([0-9a-f]{1,4}):([0-9a-f]{1,4}))$/i;

/** `::ffff:127.0.0.1` (or its hex form `::ffff:7f00:1`) is IPv4 in disguise. */
const toMappedIpv4 = (address: string) => {
  const match = MAPPED_IPV4.exec(address);
  if (!match) {
    return null;
  }
  if (match[1]) {
    return match[1];
  }
  const high = Number.parseInt(match[2], 16);
  const low = Number.parseInt(match[3], 16);
  return [high >> 8, high & 255, low >> 8, low & 255].join(".");
};

const isBlockedAddress = (address: string) => {
  const family = isIP(address);
  if (family === 0) {
    return true;
  }
  if (family === 4) {
    return blockedRanges.check(address, "ipv4");
  }
  const mapped = toMappedIpv4(address);
  return mapped
    ? blockedRanges.check(mapped, "ipv4")
    : blockedRanges.check(address, "ipv6");
};

/** Validates every resolved address at connect time, so redirects and DNS rebinding are covered too. */
const safeLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) {
      callback(error, "", 0);
      return;
    }
    if (addresses.length === 0 || addresses.some((entry) => isBlockedAddress(entry.address))) {
      callback(new SafeFetchError(`Requests to ${hostname} are not allowed.`), "", 0);
      return;
    }
    if (options.all) {
      callback(null, addresses as never, 0);
      return;
    }
    callback(null, addresses[0].address, addresses[0].family);
  });
};

let safeAgent: Agent | undefined;
const getAgent = () => {
  safeAgent ??= new Agent({ connect: { lookup: safeLookup } });
  return safeAgent;
};

const stripBrackets = (hostname: string) => hostname.replace(/^\[|\]$/g, "");

export const assertSafeUrl = (rawUrl: string): URL => {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new SafeFetchError("Enter a valid URL.");
  }

  const allowedProtocols = allowPrivateNetwork() ? ["https:", "http:"] : ["https:"];
  if (!allowedProtocols.includes(url.protocol)) {
    throw new SafeFetchError("Only https:// URLs are allowed.");
  }
  if (url.username || url.password) {
    throw new SafeFetchError("URLs with embedded credentials are not allowed.");
  }

  const host = stripBrackets(url.hostname);
  if (!allowPrivateNetwork() && isIP(host) !== 0 && isBlockedAddress(host)) {
    throw new SafeFetchError("Requests to private or internal addresses are not allowed.");
  }

  return url;
};

const readLimitedText = async (
  body: ReadableStream<Uint8Array> | null,
  maxBytes: number,
) => {
  if (!body) {
    return "";
  }
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new SafeFetchError(`Response is larger than ${Math.round(maxBytes / 1000)} KB.`);
    }
    chunks.push(value);
  }

  return Buffer.concat(chunks).toString("utf8");
};

export type SafeFetchResult = {
  status: number;
  ok: boolean;
  contentType: string;
  text: string;
};

type SafeFetchInit = {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
};

const MAX_REDIRECTS = 5;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * Redirects are followed by hand so every hop goes through assertSafeUrl:
 * the DNS lookup guard never runs for IP-literal hosts like 169.254.169.254.
 */
const fetchFollowingSafeRedirects = async (
  url: URL,
  init: SafeFetchInit,
  signal: AbortSignal,
) => {
  let current = url;
  let currentInit = init;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(current, {
      ...currentInit,
      redirect: "manual",
      signal,
      ...(allowPrivateNetwork() ? {} : { dispatcher: getAgent() }),
    });

    const location = response.headers.get("location");
    if (!REDIRECT_STATUSES.has(response.status) || !location) {
      return response;
    }

    await response.body?.cancel();
    current = assertSafeUrl(new URL(location, current).toString());
    // Per the fetch spec, 301/302/303 turn non-GET requests into a bodiless GET.
    if (response.status <= 303 && currentInit.method && currentInit.method !== "GET") {
      currentInit = { headers: currentInit.headers, method: "GET" };
    }
  }

  throw new SafeFetchError("Too many redirects.");
};

/** fetch() for user-supplied URLs: https only, no internal networks, bounded time and size. */
export const safeFetch = async (
  rawUrl: string,
  init: SafeFetchInit = {},
  options: { timeoutMs?: number; maxResponseBytes?: number } = {},
): Promise<SafeFetchResult> => {
  const url = assertSafeUrl(rawUrl);

  try {
    const response = await fetchFollowingSafeRedirects(
      url,
      init,
      AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    );

    return {
      status: response.status,
      ok: response.ok,
      contentType: response.headers.get("content-type") ?? "",
      text: await readLimitedText(
        response.body as ReadableStream<Uint8Array> | null,
        options.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES,
      ),
    };
  } catch (error) {
    if (error instanceof SafeFetchError) {
      throw error;
    }
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new SafeFetchError("Request timed out.");
    }
    const cause = error instanceof Error ? error.cause : undefined;
    if (cause instanceof SafeFetchError) {
      throw cause;
    }
    throw new SafeFetchError("Request failed. Check the URL and try again.");
  }
};
