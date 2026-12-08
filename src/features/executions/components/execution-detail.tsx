"use client";

import { format, formatDistanceStrict } from "date-fns";
import { ExternalLinkIcon, Loader2Icon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useMemo, useState } from "react";

import { usePageBreadcrumbs } from "@/components/page-breadcrumbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ExecutionLogEntry } from "@/features/workflows/lib/execute-node";
import { parseWorkflowEdges, parseWorkflowNodes } from "@/features/workflows/lib/graph";
import { withNodeKeys } from "@/features/workflows/lib/node-keys";

import { useSuspenseExecution } from "../hooks/use-executions";
import { EXECUTION_TRIGGER_LABELS, executionStatusVariant } from "../lib/status";
import { RunCanvas } from "./run-canvas";
import { StepInspector } from "./step-inspector";

/** Failed step first, otherwise the last step that actually ran. */
const getDefaultStep = (logs: ExecutionLogEntry[]) =>
  logs.find((log) => log.status === "failed")?.nodeId ??
  logs.findLast((log) => log.status !== "skipped")?.nodeId ??
  null;

export const ExecutionDetail = ({ executionId }: { executionId: string }) => {
  const { data: execution } = useSuspenseExecution(executionId);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  usePageBreadcrumbs([
    { label: "Executions", href: "/executions" },
    { label: execution?.workflow.name ?? "Execution" },
  ]);

  const graph = useMemo(
    () => ({
      nodes: withNodeKeys(parseWorkflowNodes(execution?.workflow.nodes)),
      edges: parseWorkflowEdges(execution?.workflow.edges),
    }),
    [execution?.workflow.nodes, execution?.workflow.edges],
  );

  if (!execution) {
    notFound();
  }

  const logs = Array.isArray(execution.logs)
    ? (execution.logs as ExecutionLogEntry[])
    : [];
  const isRunning = execution.status === "PENDING" || execution.status === "RUNNING";
  const activeNodeId = selectedNodeId ?? getDefaultStep(logs);
  const startedAt = new Date(execution.startedAt);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-background px-4 py-2.5">
        <Badge variant={executionStatusVariant(execution.status)}>
          {isRunning ? <Loader2Icon data-icon="inline-start" className="animate-spin" /> : null}
          {execution.status}
        </Badge>
        <Badge variant="outline">{EXECUTION_TRIGGER_LABELS[execution.trigger]}</Badge>
        <p className="text-sm text-muted-foreground">
          Started {format(startedAt, "PPp")}
          {execution.completedAt
            ? ` · took ${formatDistanceStrict(new Date(execution.completedAt), startedAt)}`
            : null}
        </p>
        <Button asChild variant="outline" size="sm" className="ml-auto">
          <Link href={`/workflows/${execution.workflow.id}`}>
            Open workflow
            <ExternalLinkIcon data-icon="inline-end" />
          </Link>
        </Button>
      </header>

      {execution.error ? (
        <p className="border-b border-destructive/20 bg-destructive/5 px-4 py-2 text-sm text-destructive">
          {execution.error}
        </p>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="relative h-96 min-h-0 lg:h-auto lg:flex-1">
          <RunCanvas
            nodes={graph.nodes}
            edges={graph.edges}
            logs={logs}
            selectedNodeId={activeNodeId}
            onSelectNode={setSelectedNodeId}
          />
        </div>
        <StepInspector
          logs={logs}
          isRunning={isRunning}
          selectedNodeId={activeNodeId}
          onSelectNode={setSelectedNodeId}
        />
      </div>
    </div>
  );
};
