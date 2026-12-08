"use client";

import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useMemo } from "react";

import { NodeCard } from "@/features/workflows/components/editor/base-node";
import type { ExecutionLogEntry } from "@/features/workflows/lib/execute-node";
import type { WorkflowEdge, WorkflowNode } from "@/features/workflows/lib/graph";
import { WORKFLOW_NODE_TYPE, type WorkflowNodeData } from "@/features/workflows/lib/node-types";
import { cn } from "@/lib/utils";

import { StepStatusIcon } from "./step-status-icon";

type RunNodeData = WorkflowNodeData & { log?: ExecutionLogEntry };

const STATUS_RING: Record<ExecutionLogEntry["status"], string> = {
  success: "border-primary/60",
  failed: "border-destructive ring-2 ring-destructive/25",
  skipped: "opacity-50 border-dashed",
};

const RunNode = ({ data, selected }: NodeProps) => {
  const { log, ...nodeData } = data as RunNodeData;

  return (
    <NodeCard
      data={nodeData}
      selected={selected}
      connectable={false}
      className={cn(log ? STATUS_RING[log.status] : "opacity-60")}
      badge={log ? <StepStatusIcon status={log.status} /> : null}
    />
  );
};

const nodeTypes = { [WORKFLOW_NODE_TYPE]: RunNode };

/** An edge was taken when both ends ran and, for conditions, it matches the branch result. */
const isEdgeTaken = (edge: WorkflowEdge, logsByNode: Map<string, ExecutionLogEntry>) => {
  const source = logsByNode.get(edge.source);
  const target = logsByNode.get(edge.target);
  if (!source || !target || source.status === "skipped" || target.status === "skipped") {
    return false;
  }
  if (!edge.sourceHandle) {
    return true;
  }
  const result = (source.output as { result?: unknown } | undefined)?.result;
  return edge.sourceHandle === String(result);
};

type RunCanvasProps = {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  logs: ExecutionLogEntry[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
};

const RunCanvasInner = ({
  nodes,
  edges,
  logs,
  selectedNodeId,
  onSelectNode,
}: RunCanvasProps) => {
  const logsByNode = useMemo(
    () => new Map(logs.map((log) => [log.nodeId, log])),
    [logs],
  );

  const flowNodes = useMemo(
    () =>
      nodes.map((node) => ({
        ...node,
        type: WORKFLOW_NODE_TYPE,
        selected: node.id === selectedNodeId,
        data: { ...node.data, log: logsByNode.get(node.id) } satisfies RunNodeData,
      })),
    [nodes, logsByNode, selectedNodeId],
  );

  const flowEdges = useMemo(
    () =>
      edges.map((edge) => {
        const taken = isEdgeTaken(edge, logsByNode);
        return {
          ...edge,
          animated: taken,
          style: taken ? { stroke: "var(--primary)" } : { opacity: 0.35 },
        };
      }),
    [edges, logsByNode],
  );

  return (
    <ReactFlow
      className="h-full w-full bg-muted/40"
      nodes={flowNodes}
      edges={flowEdges}
      nodeTypes={nodeTypes}
      nodesDraggable={false}
      nodesConnectable={false}
      edgesFocusable={false}
      onNodeClick={(_event, node) => onSelectNode(node.id)}
      fitView
      fitViewOptions={{ padding: 0.3, maxZoom: 1 }}
      minZoom={0.25}
      maxZoom={1.5}
      proOptions={{ hideAttribution: true }}
    >
      <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
      <Controls
        showInteractive={false}
        className="overflow-hidden rounded-lg border border-border bg-background shadow-sm"
      />
    </ReactFlow>
  );
};

export const RunCanvas = (props: RunCanvasProps) => (
  <ReactFlowProvider>
    <RunCanvasInner {...props} />
  </ReactFlowProvider>
);
