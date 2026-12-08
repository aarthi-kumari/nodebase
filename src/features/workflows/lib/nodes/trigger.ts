import { NodeType } from "../node-types";
import type { NodeExecutionContext } from "./types";

type TriggerNodeType =
  | NodeType.MANUAL_TRIGGER
  | NodeType.WEBHOOK_TRIGGER
  | NodeType.SCHEDULE_TRIGGER;

const readScheduledAt = (input: unknown) =>
  input && typeof input === "object" && "scheduledAt" in input
    ? (input as { scheduledAt: unknown }).scheduledAt
    : undefined;

export const executeTrigger = (
  type: TriggerNodeType,
  context: NodeExecutionContext,
) => {
  const triggeredAt = new Date().toISOString();

  switch (type) {
    case NodeType.MANUAL_TRIGGER:
      return { triggeredAt };

    case NodeType.WEBHOOK_TRIGGER:
      return { body: context.trigger.input ?? {}, triggeredAt };

    case NodeType.SCHEDULE_TRIGGER:
      return {
        scheduledAt: readScheduledAt(context.trigger.input) ?? triggeredAt,
        triggeredAt,
      };

    default: {
      const exhaustive: never = type;
      throw new Error(`Unsupported trigger type: ${exhaustive}`);
    }
  }
};
