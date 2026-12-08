import type { WorkflowEdge, WorkflowNode } from "./graph";
import { NodeType, isTriggerNodeType } from "./node-types";

export class WorkflowExecutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WorkflowExecutionError";
  }
}

export const findTriggerNode = (
  nodes: WorkflowNode[],
  preferredType?: NodeType,
): WorkflowNode => {
  const triggers = nodes.filter((node) => isTriggerNodeType(node.data.type));
  const trigger =
    triggers.find((node) => node.data.type === preferredType) ?? triggers[0];

  if (!trigger) {
    throw new WorkflowExecutionError(
      "Workflow must have a trigger node to run.",
    );
  }

  return trigger;
};

/**
 * Topological order of every node reachable from the trigger. A node always
 * comes after all of its reachable parents, so merges see every upstream output.
 */
export const getExecutionOrder = (
  trigger: WorkflowNode,
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
): WorkflowNode[] => {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const outgoing = new Map<string, string[]>();
  for (const edge of edges) {
    if (byId.has(edge.source) && byId.has(edge.target)) {
      outgoing.set(edge.source, [...(outgoing.get(edge.source) ?? []), edge.target]);
    }
  }

  const reachable = new Set<string>([trigger.id]);
  const stack = [trigger.id];
  while (stack.length > 0) {
    const current = stack.pop() as string;
    for (const target of outgoing.get(current) ?? []) {
      if (!reachable.has(target)) {
        reachable.add(target);
        stack.push(target);
      }
    }
  }

  const inDegree = new Map<string, number>(
    Array.from(reachable, (id) => [id, 0]),
  );
  for (const id of reachable) {
    for (const target of outgoing.get(id) ?? []) {
      inDegree.set(target, (inDegree.get(target) ?? 0) + 1);
    }
  }

  const queue = [trigger.id];
  const order: WorkflowNode[] = [];
  while (queue.length > 0) {
    const id = queue.shift() as string;
    order.push(byId.get(id) as WorkflowNode);
    for (const target of outgoing.get(id) ?? []) {
      const remaining = (inDegree.get(target) ?? 0) - 1;
      inDegree.set(target, remaining);
      if (remaining === 0) {
        queue.push(target);
      }
    }
  }

  if (order.length !== reachable.size) {
    throw new WorkflowExecutionError(
      "Workflow contains a loop. Remove the connection that points back to an earlier step.",
    );
  }

  return order;
};

/** Edges a finished node activates. Condition nodes only follow the branch matching their result. */
export const getActivatedEdges = (
  node: WorkflowNode,
  output: unknown,
  edges: WorkflowEdge[],
): WorkflowEdge[] => {
  const outgoing = edges.filter((edge) => edge.source === node.id);

  if (node.data.type !== NodeType.CONDITION) {
    return outgoing;
  }

  const result =
    output && typeof output === "object" && "result" in output
      ? Boolean((output as { result: unknown }).result)
      : false;

  return outgoing.filter((edge) => edge.sourceHandle === String(result));
};
