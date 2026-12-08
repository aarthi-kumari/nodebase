export const MAX_WEBHOOK_BODY_BYTES = 256 * 1024;

export class WebhookBodyError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 413 = 400,
  ) {
    super(message);
    this.name = "WebhookBodyError";
  }
}

const tooLarge = () =>
  new WebhookBodyError(
    `Body is larger than ${MAX_WEBHOOK_BODY_BYTES / 1024} KB.`,
    413,
  );

/** Reads at most MAX_WEBHOOK_BODY_BYTES, regardless of what Content-Length claims. */
const readLimitedText = async (request: Request) => {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_WEBHOOK_BODY_BYTES) {
    throw tooLarge();
  }
  if (!request.body) {
    return "";
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    total += value.byteLength;
    if (total > MAX_WEBHOOK_BODY_BYTES) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }

  return Buffer.concat(chunks).toString("utf8");
};

/**
 * Reads the request body as text first so empty or partial payloads from
 * clients (e.g. PowerShell curl) don't break request.json().
 */
export const parseWebhookRequestBody = async (
  request: Request,
): Promise<unknown> => {
  const contentType = request.headers.get("content-type") ?? "";
  const raw = await readLimitedText(request);
  const trimmed = raw.replace(/^\uFEFF/, "").trim();

  if (!trimmed) {
    return null;
  }

  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(trimmed) as unknown;
    } catch {
      throw new WebhookBodyError("Invalid JSON body");
    }
  }

  return { raw: trimmed };
};
