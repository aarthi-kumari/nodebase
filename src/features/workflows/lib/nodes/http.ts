import { safeFetch } from "@/lib/safe-fetch";

import type { WorkflowNodeConfig } from "../node-types";
import { renderTemplate } from "../templates";
import type { NodeExecutionContext } from "./types";

const METHODS_WITH_BODY = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const ERROR_BODY_PREVIEW = 300;

const isJson = (value: string) => {
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
};

export const executeHttpRequest = async (
  config: WorkflowNodeConfig,
  context: NodeExecutionContext,
) => {
  const method = config.method ?? "GET";
  const url = renderTemplate(config.url ?? "", context.scope).trim();
  const body =
    METHODS_WITH_BODY.has(method) && config.body?.trim()
      ? renderTemplate(config.body, context.scope)
      : undefined;

  context.recordInput({ method, url, ...(body !== undefined ? { body } : {}) });

  if (!url) {
    throw new Error("HTTP Request node requires a URL.");
  }

  const response = await safeFetch(url, {
    method,
    ...(body !== undefined
      ? {
          body,
          headers: {
            "Content-Type": isJson(body) ? "application/json" : "text/plain",
          },
        }
      : {}),
  });

  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status}: ${response.text.slice(0, ERROR_BODY_PREVIEW)}`,
    );
  }

  const responseBody =
    response.contentType.includes("application/json") && isJson(response.text)
      ? JSON.parse(response.text)
      : response.text;

  return { status: response.status, body: responseBody };
};
