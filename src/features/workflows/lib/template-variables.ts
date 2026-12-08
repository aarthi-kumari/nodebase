import { getUpstreamNodes, type WorkflowEdge, type WorkflowNode } from "./graph";
import { getNodeKey } from "./node-keys";
import { NODE_DEFINITIONS, type NodeType } from "./node-types";
import { formatTemplateReference } from "./templates";

export type TemplateVariable = {
  token: string;
  path: string | null;
  description: string;
};

export type TemplateVariableGroup = {
  nodeId: string;
  nodeKey: string;
  nodeLabel: string;
  nodeType: NodeType;
  variables: TemplateVariable[];
};

/** Variables a node can reference: outputs of every node with a path into it. */
export const getTemplateVariableGroups = (
  nodeId: string,
  nodes: WorkflowNode[],
  edges: WorkflowEdge[],
): TemplateVariableGroup[] =>
  getUpstreamNodes(nodeId, nodes, edges).map((node) => {
    const definition = NODE_DEFINITIONS[node.data.type];
    const key = getNodeKey(node);
    const fields = node.data.config?.continueOnError
      ? [...definition.outputs, { path: "error", description: "Error message, if the step failed" }]
      : definition.outputs;

    return {
      nodeId: node.id,
      nodeKey: key,
      nodeLabel: node.data.label,
      nodeType: node.data.type,
      variables: [
        ...fields.map((field) => ({
          token: formatTemplateReference(key, field.path),
          path: field.path,
          description: field.description,
        })),
        {
          token: formatTemplateReference(key),
          path: null,
          description: "Entire output",
        },
      ],
    };
  });
