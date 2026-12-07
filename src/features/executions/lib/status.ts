import type { ExecutionStatus, ExecutionTrigger } from "@/generated/prisma/enums";
import type { ExecutionLogStatus } from "@/features/workflows/lib/execute-node";

type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

export const executionStatusVariant = (status: ExecutionStatus): BadgeVariant => {
  switch (status) {
    case "SUCCESS":
      return "default";
    case "FAILED":
      return "destructive";
    case "RUNNING":
      return "secondary";
    case "PENDING":
      return "outline";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
};

export const EXECUTION_TRIGGER_LABELS: Record<ExecutionTrigger, string> = {
  MANUAL: "Manual",
  WEBHOOK: "Webhook",
  SCHEDULE: "Schedule",
};

export const stepStatusVariant = (status: ExecutionLogStatus): BadgeVariant => {
  switch (status) {
    case "success":
      return "default";
    case "failed":
      return "destructive";
    case "skipped":
      return "outline";
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
};

export const formatDuration = (ms: number | undefined) => {
  if (ms === undefined) {
    return null;
  }
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
};
