"use client";

import { Loader2Icon } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { ExecutionLogEntry } from "@/features/workflows/lib/execute-node";
import { NODE_DEFINITIONS } from "@/features/workflows/lib/node-types";
import { formatTemplateReference } from "@/features/workflows/lib/templates";
import { cn } from "@/lib/utils";

import { formatDuration, stepStatusVariant } from "../lib/status";
import { StepStatusIcon } from "./step-status-icon";

const isEmptyValue = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === "object" && Object.keys(value as object).length === 0);

const JsonBlock = ({ value }: { value: unknown }) => (
  <pre className="max-h-72 overflow-auto rounded-md border bg-muted/50 p-3 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">
    {typeof value === "string" ? value : JSON.stringify(value, null, 2)}
  </pre>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-2">
    <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
      {title}
    </h3>
    {children}
  </section>
);

const StepDetails = ({ log }: { log: ExecutionLogEntry }) => (
  <div className="flex flex-col gap-4 p-4">
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{log.nodeLabel}</p>
        <p className="text-xs text-muted-foreground">
          {NODE_DEFINITIONS[log.nodeType]?.label ?? log.nodeType}
          {log.nodeKey ? (
            <>
              {" · "}
              <code className="font-mono">{formatTemplateReference(log.nodeKey)}</code>
            </>
          ) : null}
          {log.durationMs !== undefined ? ` · ${formatDuration(log.durationMs)}` : null}
        </p>
      </div>
      <Badge variant={stepStatusVariant(log.status)}>{log.status}</Badge>
    </div>

    {log.message ? (
      <Section title={log.status === "skipped" ? "Reason" : "Error"}>
        <p
          className={cn(
            "rounded-md border p-3 text-xs break-words",
            log.status === "failed"
              ? "border-destructive/30 bg-destructive/5 text-destructive"
              : "text-muted-foreground",
          )}
        >
          {log.message}
        </p>
      </Section>
    ) : null}

    {!isEmptyValue(log.input) ? (
      <Section title="Input">
        <JsonBlock value={log.input} />
      </Section>
    ) : null}

    {log.output !== undefined ? (
      <Section title="Output">
        <JsonBlock value={log.output} />
      </Section>
    ) : null}
  </div>
);

type StepInspectorProps = {
  logs: ExecutionLogEntry[];
  isRunning: boolean;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
};

export const StepInspector = ({
  logs,
  isRunning,
  selectedNodeId,
  onSelectNode,
}: StepInspectorProps) => {
  const selectedLog = logs.find((log) => log.nodeId === selectedNodeId);

  return (
    <aside className="flex min-h-0 w-full flex-col border-t bg-background lg:w-96 lg:border-t-0 lg:border-l">
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">Steps</h2>
        <p className="text-xs text-muted-foreground">
          Select a step to see what went in and what came out.
        </p>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <ol className="flex flex-col gap-0.5 p-2">
          {logs.map((log) => (
            <li key={log.nodeId}>
              <button
                type="button"
                onClick={() => onSelectNode(log.nodeId)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent/60",
                  log.nodeId === selectedNodeId && "bg-accent",
                )}
              >
                <StepStatusIcon status={log.status} />
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate",
                    log.status === "skipped" && "text-muted-foreground",
                  )}
                >
                  {log.nodeLabel}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {formatDuration(log.durationMs)}
                </span>
              </button>
            </li>
          ))}
          {isRunning ? (
            <li className="flex items-center gap-2.5 px-2 py-1.5 text-sm text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" />
              Running next step...
            </li>
          ) : null}
          {!isRunning && logs.length === 0 ? (
            <li className="px-2 py-1.5 text-sm text-muted-foreground">
              No steps were recorded.
            </li>
          ) : null}
        </ol>
        {selectedLog ? (
          <div className="border-t">
            <StepDetails log={selectedLog} />
          </div>
        ) : null}
      </ScrollArea>
    </aside>
  );
};
