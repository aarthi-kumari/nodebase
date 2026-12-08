"use client";

import { Trash2Icon } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { nodeUsesCredential } from "@/features/credentials/lib/credential-types";

import type { WorkflowEdge, WorkflowNode } from "../../lib/graph";
import { getNodeKey, nextNodeKey } from "../../lib/node-keys";
import {
  createNodeData,
  isTriggerNodeType,
  NODE_CATEGORIES,
  NODE_DEFINITIONS,
  NodeType,
  type WorkflowNodeConfig,
  type WorkflowNodeData,
} from "../../lib/node-types";
import { getTemplateVariableGroups } from "../../lib/template-variables";
import { formatTemplateReference } from "../../lib/templates";
import { CredentialSelector } from "./credential-selector";
import { AiSettings } from "./node-settings/ai-settings";
import { ConditionSettings } from "./node-settings/condition-settings";
import { ErrorHandlingSettings } from "./node-settings/error-handling-settings";
import { HttpSettings } from "./node-settings/http-settings";
import { MessageSettings } from "./node-settings/message-settings";
import { ScheduleSettings } from "./node-settings/schedule-settings";
import type { NodeSettingsProps } from "./node-settings/types";
import { WebhookTriggerPanel } from "./webhook-trigger-panel";

type NodeConfigPanelProps = {
  workflowId: string;
  webhookSecret: string | null;
  selectedNode: WorkflowNode | null;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  onUpdate: (
    nodeId: string,
    data: WorkflowNodeData,
    options?: { recordHistory?: boolean },
  ) => void;
  onDelete: (nodeId: string) => void;
};

type TypeSettingsProps = NodeSettingsProps & {
  type: NodeType;
  workflowId: string;
  webhookSecret: string | null;
};

const TypeSettings = ({ type, workflowId, webhookSecret, ...props }: TypeSettingsProps) => {
  switch (type) {
    case NodeType.MANUAL_TRIGGER:
      return null;
    case NodeType.WEBHOOK_TRIGGER:
      return <WebhookTriggerPanel workflowId={workflowId} webhookSecret={webhookSecret} />;
    case NodeType.SCHEDULE_TRIGGER:
      return <ScheduleSettings config={props.config} onChange={props.onChange} />;
    case NodeType.HTTP_REQUEST:
      return <HttpSettings {...props} />;
    case NodeType.GROQ:
    case NodeType.OPENAI:
    case NodeType.ANTHROPIC:
    case NodeType.GEMINI:
      return <AiSettings {...props} />;
    case NodeType.CONDITION:
      return <ConditionSettings {...props} />;
    case NodeType.DISCORD:
    case NodeType.SLACK:
      return <MessageSettings nodeType={type} {...props} />;
    default: {
      const exhaustive: never = type;
      return exhaustive;
    }
  }
};

export const NodeConfigPanel = ({
  workflowId,
  webhookSecret,
  selectedNode,
  nodes,
  edges,
  onUpdate,
  onDelete,
}: NodeConfigPanelProps) => {
  const variables = useMemo(
    () =>
      selectedNode
        ? getTemplateVariableGroups(selectedNode.id, nodes, edges)
        : [],
    [selectedNode, nodes, edges],
  );

  if (!selectedNode) {
    return null;
  }

  const { id, data } = selectedNode;
  const config = data.config ?? {};
  const definition = NODE_DEFINITIONS[data.type];
  const isTrigger = isTriggerNodeType(data.type);

  const updateData = (patch: Partial<WorkflowNodeData>) => {
    onUpdate(id, { ...data, ...patch }, { recordHistory: false });
  };

  const updateConfig = (patch: Partial<WorkflowNodeConfig>) => {
    onUpdate(id, { ...data, config: { ...config, ...patch } }, { recordHistory: false });
  };

  const handleTypeChange = (newType: NodeType) => {
    if (newType === data.type) {
      return;
    }

    if (isTriggerNodeType(newType)) {
      const hasOtherTrigger = nodes.some(
        (node) => node.id !== id && isTriggerNodeType(node.data.type),
      );

      if (hasOtherTrigger) {
        return;
      }
    }

    const defaults = createNodeData(newType);
    const otherKeys = nodes.filter((node) => node.id !== id).map(getNodeKey);
    onUpdate(
      id,
      {
        ...defaults,
        key: nextNodeKey(newType, otherKeys),
        label: data.label || defaults.label,
      },
      { recordHistory: true },
    );
  };

  return (
    <aside className="flex w-80 shrink-0 flex-col border-l bg-background">
      <div className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">Node settings</h2>
        <p className="text-xs text-muted-foreground">{definition.description}</p>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <FieldGroup className="p-4">
          <Field>
            <FieldLabel htmlFor="node-type">Node type</FieldLabel>
            <Select value={data.type} onValueChange={handleTypeChange}>
              <SelectTrigger id="node-type" className="w-full">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {NODE_CATEGORIES.map((category) => (
                  <SelectGroup key={category}>
                    <SelectLabel>{category}</SelectLabel>
                    {Object.values(NODE_DEFINITIONS)
                      .filter((node) => node.category === category)
                      .map((option) => (
                        <SelectItem key={option.type} value={option.type}>
                          {option.label}
                        </SelectItem>
                      ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="node-label">Display name</FieldLabel>
            <Input
              id="node-label"
              value={data.label}
              onChange={(event) => updateData({ label: event.target.value })}
              placeholder="e.g. Fetch user data"
            />
            <FieldDescription>
              Later steps use this output as{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.7rem] text-foreground">
                {formatTemplateReference(getNodeKey(selectedNode))}
              </code>
            </FieldDescription>
          </Field>

          <Field>
            <FieldLabel htmlFor="node-description">Description</FieldLabel>
            <Textarea
              id="node-description"
              value={data.description ?? ""}
              onChange={(event) => updateData({ description: event.target.value })}
              placeholder="What does this step do?"
              rows={2}
            />
          </Field>

          {nodeUsesCredential(data.type) ? (
            <>
              <FieldSeparator />
              <CredentialSelector
                nodeType={data.type}
                value={config.credentialId}
                onChange={(credentialId) => updateConfig({ credentialId })}
              />
            </>
          ) : null}

          {data.type !== NodeType.MANUAL_TRIGGER ? <FieldSeparator /> : null}
          <TypeSettings
            key={id}
            type={data.type}
            workflowId={workflowId}
            webhookSecret={webhookSecret}
            config={config}
            onChange={updateConfig}
            variables={variables}
          />

          {!isTrigger && data.type !== NodeType.CONDITION ? (
            <>
              <FieldSeparator />
              <ErrorHandlingSettings config={config} onChange={updateConfig} />
            </>
          ) : null}

          <FieldSeparator />
          <Button variant="destructive" className="w-full" onClick={() => onDelete(id)}>
            <Trash2Icon data-icon="inline-start" />
            Delete node
          </Button>
        </FieldGroup>
      </ScrollArea>
    </aside>
  );
};
