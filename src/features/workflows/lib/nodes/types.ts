import type { ExecutionTrigger } from "@/generated/prisma/enums";

import type { TemplateScope } from "../templates";

export type NodeInput = Record<string, unknown>;

export type NodeExecutionContext = {
  userId: string;
  /** Output of the step that activated this node. Used when optional fields are left blank. */
  previousOutput: unknown;
  scope: TemplateScope;
  trigger: {
    kind: ExecutionTrigger;
    input: unknown;
  };
  /** Records the resolved input so it shows up in the run log, even if the step later fails. */
  recordInput: (input: NodeInput) => void;
  /** Whether this user's runs may fall back to the platform's own AI keys (Pro only). */
  canUsePlatformKeys: () => Promise<boolean>;
};

/** Text representation of a step output, for fields that fall back to the previous step. */
export const outputToText = (output: unknown): string => {
  if (typeof output === "string") {
    return output;
  }
  if (output && typeof output === "object" && "text" in output) {
    return String((output as { text: unknown }).text ?? "");
  }
  return output === undefined || output === null ? "" : JSON.stringify(output);
};
