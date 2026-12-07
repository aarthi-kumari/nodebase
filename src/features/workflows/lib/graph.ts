import type { Connection, Edge, Node } from "@xyflow/react";

import type { WorkflowNodeData } from "./node-types";
import { WORKFLOW_NODE_TYPE } from "./node-types";

export type WorkflowNode = Node<WorkflowNodeData>;
export type WorkflowEdge = Edge;

export const parseWorkflowNodes = (value: unknown): WorkflowNode[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value as WorkflowNode[];
};

export const parseWorkflowEdges = (value: unknown): WorkflowEdge[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value as WorkflowEdge[];
};

export const createWorkflowNode = (
  type: WorkflowNodeData["type"],
  position: { x: number; y: number },
  data: WorkflowNodeData,
): WorkflowNode => ({
  id: crypto.randomUUID(),
  type: WORKFLOW_NODE_TYPE,
  position,
  data,
});

/** Every node with a path into `nodeId`, nearest first. */
export const getUpstreamNodes = (
  nodeId: string,
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
): WorkflowNode[] => {
  const visited = new Set<string>([nodeId]);
  const queue = [nodeId];
  const upstreamIds: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift() as string;
    for (const edge of edges) {
      if (edge.target === current && !visited.has(edge.source)) {
        visited.add(edge.source);
        upstreamIds.push(edge.source);
        queue.push(edge.source);
      }
    }
  }

  const byId = new Map(nodes.map((node) => [node.id, node]));
  return upstreamIds.flatMap((id) => {
    const node = byId.get(id);
    return node ? [node] : [];
  });
};

/** True when adding `connection` would close a loop (loops aren't supported yet). */
export const createsCycle = (
  connection: Pick<Connection, "source" | "target">,
  edges: WorkflowEdge[],
) => {
  if (connection.source === connection.target) {
    return true;
  }

  const visited = new Set<string>();
  const stack = [connection.target];

  while (stack.length > 0) {
    const current = stack.pop() as string;
    if (current === connection.source) {
      return true;
    }
    if (visited.has(current)) {
      continue;
    }
    visited.add(current);
    for (const edge of edges) {
      if (edge.source === current) {
        stack.push(edge.target);
      }
    }
  }

  return false;
};
