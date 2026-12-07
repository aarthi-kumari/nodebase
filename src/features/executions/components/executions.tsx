"use client";

import { formatDistanceToNow } from "date-fns";
import { HistoryIcon } from "lucide-react";
import Link from "next/link";

import {
  EntityContainer,
  EntityEmpty,
  EntityGrid,
  EntityHeader,
  EntityLoading,
} from "@/components/entity-components";
import { Badge } from "@/components/ui/badge";
import { useSuspenseExecutions } from "../hooks/use-executions";
import { EXECUTION_TRIGGER_LABELS, executionStatusVariant } from "../lib/status";

const ExecutionsList = () => {
  const { data: executions } = useSuspenseExecutions();

  if (executions.length === 0) {
    return (
      <EntityEmpty
        title="No executions yet"
        description="Run a workflow from the editor to see execution history here."
        icon={<HistoryIcon />}
      />
    );
  }

  return (
    <EntityGrid className="grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
      {executions.map((execution) => (
        <Link
          key={execution.id}
          href={`/executions/${execution.id}`}
          className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 transition-colors hover:bg-accent/40"
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <HistoryIcon className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">
              {execution.workflow.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {formatDistanceToNow(new Date(execution.startedAt), {
                addSuffix: true,
              })}
              {" · "}
              {EXECUTION_TRIGGER_LABELS[execution.trigger]}
            </p>
            {execution.error ? (
              <p className="line-clamp-1 text-xs text-destructive">
                {execution.error}
              </p>
            ) : null}
          </div>
          <Badge variant={executionStatusVariant(execution.status)}>
            {execution.status}
          </Badge>
        </Link>
      ))}
    </EntityGrid>
  );
};

export const ExecutionsView = () => {
  return (
    <EntityContainer className="space-y-3">
      <EntityHeader description="History of workflow runs" />
      <ExecutionsList />
    </EntityContainer>
  );
};

export const ExecutionsLoading = () => (
  <EntityContainer className="space-y-3">
    <EntityHeader description="History of workflow runs" />
    <EntityLoading count={6} />
  </EntityContainer>
);
