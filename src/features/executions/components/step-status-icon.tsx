import { CircleCheckIcon, CircleDashedIcon, CircleXIcon } from "lucide-react";

import type { ExecutionLogStatus } from "@/features/workflows/lib/execute-node";
import { cn } from "@/lib/utils";

export const StepStatusIcon = ({
  status,
  className,
}: {
  status: ExecutionLogStatus;
  className?: string;
}) => {
  const classes = cn("size-4 shrink-0", className);

  switch (status) {
    case "success":
      return <CircleCheckIcon aria-label="Succeeded" className={cn(classes, "text-primary")} />;
    case "failed":
      return <CircleXIcon aria-label="Failed" className={cn(classes, "text-destructive")} />;
    case "skipped":
      return (
        <CircleDashedIcon aria-label="Skipped" className={cn(classes, "text-muted-foreground")} />
      );
    default: {
      const exhaustive: never = status;
      return exhaustive;
    }
  }
};
