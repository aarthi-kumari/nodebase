import type { WorkflowNode } from "./graph";
import { NODE_DEFINITIONS, type NodeType, isTriggerNodeType } from "./node-types";

export const TRIGGER_KEY = "trigger";

const NODE_KEY_PATTERN = /^[a-z][a-z0-9_]*$/;

export const isValidNodeKey = (key: string) => NODE_KEY_PATTERN.test(key);

export const nextNodeKey = (type: NodeType, takenKeys: Iterable<string>) => {
  if (isTriggerNodeType(type)) {
    return TRIGGER_KEY;
  }

  const taken = new Set(takenKeys);
  const prefix = NODE_DEFINITIONS[type].keyPrefix;

  if (!taken.has(prefix)) {
    return prefix;
  }

  let index = 2;
  while (taken.has(`${prefix}_${index}`)) {
    index += 1;
  }
  return `${prefix}_${index}`;
};

/**
 * Assigns keys to nodes saved before keys existed. Deterministic for a given
 * node order, so the editor and the runner derive the same keys even if the
 * graph has not been re-saved yet.
 */
export const withNodeKeys = (nodes: WorkflowNode[]): WorkflowNode[] => {
  const taken = new Set(
    nodes.flatMap((node) => (node.data.key ? [node.data.key] : [])),
  );

  return nodes.map((node) => {
    if (node.data.key) {
      return node;
    }

    const key = nextNodeKey(node.data.type, taken);
    taken.add(key);
    return { ...node, data: { ...node.data, key } };
  });
};

export const getNodeKey = (node: WorkflowNode) =>
  node.data.key ?? NODE_DEFINITIONS[node.data.type].keyPrefix;
