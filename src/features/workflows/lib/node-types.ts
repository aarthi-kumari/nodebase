import {
  ClockIcon,
  GlobeIcon,
  MousePointerClickIcon,
  SplitIcon,
  WebhookIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import {
  ClaudeIcon,
  DiscordIcon,
  GeminiIcon,
  GroqIcon,
  OpenAIIcon,
  SlackIcon,
} from "@/components/icons/brand-icons";
import {
  DEFAULT_SCHEDULE_CRON,
  getBrowserTimezone,
} from "@/features/schedules/lib/cron";

export const WORKFLOW_NODE_TYPE = "workflow" as const;

export enum NodeType {
  MANUAL_TRIGGER = "MANUAL_TRIGGER",
  WEBHOOK_TRIGGER = "WEBHOOK_TRIGGER",
  SCHEDULE_TRIGGER = "SCHEDULE_TRIGGER",
  HTTP_REQUEST = "HTTP_REQUEST",
  GROQ = "GROQ",
  OPENAI = "OPENAI",
  ANTHROPIC = "ANTHROPIC",
  GEMINI = "GEMINI",
  DISCORD = "DISCORD",
  SLACK = "SLACK",
  CONDITION = "CONDITION",
}

export const CONDITION_OPERATORS = [
  { value: "contains", label: "contains", needsRight: true },
  { value: "not_contains", label: "does not contain", needsRight: true },
  { value: "equals", label: "equals", needsRight: true },
  { value: "not_equals", label: "does not equal", needsRight: true },
  { value: "greater_than", label: "is greater than", needsRight: true },
  { value: "less_than", label: "is less than", needsRight: true },
  { value: "is_empty", label: "is empty", needsRight: false },
  { value: "is_not_empty", label: "is not empty", needsRight: false },
] as const;

export type ConditionOperator = (typeof CONDITION_OPERATORS)[number]["value"];

export type ConditionConfig = {
  left?: string;
  operator?: ConditionOperator;
  right?: string;
};

export type ScheduleConfig = {
  cron?: string;
  timezone?: string;
};

export type WorkflowNodeConfig = {
  url?: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: string;
  prompt?: string;
  message?: string;
  webhookUrl?: string;
  credentialId?: string;
  condition?: ConditionConfig;
  schedule?: ScheduleConfig;
  /** Record the error as `{{key.error}}` and keep running instead of failing the run. */
  continueOnError?: boolean;
};

export type WorkflowNodeData = {
  type: NodeType;
  label: string;
  /** Stable variable name used in templates, e.g. `{{groq.text}}`. */
  key?: string;
  description?: string;
  config?: WorkflowNodeConfig;
};

export type NodeCategory = "Triggers" | "AI" | "Logic" | "Integrations" | "Actions";

export const TRIGGER_NODE_TYPES = [
  NodeType.MANUAL_TRIGGER,
  NodeType.WEBHOOK_TRIGGER,
  NodeType.SCHEDULE_TRIGGER,
] as const;

export const isTriggerNodeType = (type: NodeType) =>
  TRIGGER_NODE_TYPES.includes(type as (typeof TRIGGER_NODE_TYPES)[number]);

/** Condition nodes route through one of these source handles. */
export const CONDITION_HANDLES = { true: "true", false: "false" } as const;

export type NodeOutputField = {
  path: string;
  description: string;
};

export type NodeIcon = (props: { className?: string }) => ReactNode;

/** Brand logos keep their own colors; generic icons are tinted by role. */
export type NodeIconTone = "brand" | "trigger" | "logic" | "action";

export type NodeDefinition = {
  type: NodeType;
  label: string;
  description: string;
  category: NodeCategory;
  icon: NodeIcon;
  iconTone: NodeIconTone;
  hasTarget: boolean;
  hasSource: boolean;
  /** Prefix for the node's template key; triggers always use `trigger`. */
  keyPrefix: string;
  outputs: NodeOutputField[];
};

const AI_OUTPUTS: NodeOutputField[] = [
  { path: "text", description: "Generated text" },
];

const MESSAGE_OUTPUTS: NodeOutputField[] = [
  { path: "content", description: "Message that was sent" },
];

export const NODE_DEFINITIONS: Record<NodeType, NodeDefinition> = {
  [NodeType.MANUAL_TRIGGER]: {
    type: NodeType.MANUAL_TRIGGER,
    label: "Manual Trigger",
    description: "Run this workflow manually",
    category: "Triggers",
    icon: MousePointerClickIcon,
    iconTone: "trigger",
    hasTarget: false,
    hasSource: true,
    keyPrefix: "trigger",
    outputs: [{ path: "triggeredAt", description: "When the run started" }],
  },
  [NodeType.WEBHOOK_TRIGGER]: {
    type: NodeType.WEBHOOK_TRIGGER,
    label: "Webhook Trigger",
    description: "Start this workflow from an HTTP POST",
    category: "Triggers",
    icon: WebhookIcon,
    iconTone: "trigger",
    hasTarget: false,
    hasSource: true,
    keyPrefix: "trigger",
    outputs: [
      { path: "body", description: "Request body" },
      { path: "triggeredAt", description: "When the request arrived" },
    ],
  },
  [NodeType.SCHEDULE_TRIGGER]: {
    type: NodeType.SCHEDULE_TRIGGER,
    label: "Schedule",
    description: "Run this workflow on a schedule",
    category: "Triggers",
    icon: ClockIcon,
    iconTone: "trigger",
    hasTarget: false,
    hasSource: true,
    keyPrefix: "trigger",
    outputs: [
      { path: "scheduledAt", description: "Scheduled run time" },
      { path: "triggeredAt", description: "When the run started" },
    ],
  },
  [NodeType.HTTP_REQUEST]: {
    type: NodeType.HTTP_REQUEST,
    label: "HTTP Request",
    description: "Send an HTTP request",
    category: "Actions",
    icon: GlobeIcon,
    iconTone: "action",
    hasTarget: true,
    hasSource: true,
    keyPrefix: "http",
    outputs: [
      { path: "status", description: "Response status code" },
      { path: "body", description: "Response body" },
    ],
  },
  [NodeType.GROQ]: {
    type: NodeType.GROQ,
    label: "Groq",
    description: "Generate text with Groq",
    category: "AI",
    icon: GroqIcon,
    iconTone: "brand",
    hasTarget: true,
    hasSource: true,
    keyPrefix: "groq",
    outputs: AI_OUTPUTS,
  },
  [NodeType.OPENAI]: {
    type: NodeType.OPENAI,
    label: "OpenAI",
    description: "Generate text with OpenAI",
    category: "AI",
    icon: OpenAIIcon,
    iconTone: "brand",
    hasTarget: true,
    hasSource: true,
    keyPrefix: "openai",
    outputs: AI_OUTPUTS,
  },
  [NodeType.ANTHROPIC]: {
    type: NodeType.ANTHROPIC,
    label: "Claude",
    description: "Generate text with Anthropic",
    category: "AI",
    icon: ClaudeIcon,
    iconTone: "brand",
    hasTarget: true,
    hasSource: true,
    keyPrefix: "claude",
    outputs: AI_OUTPUTS,
  },
  [NodeType.GEMINI]: {
    type: NodeType.GEMINI,
    label: "Gemini",
    description: "Generate text with Google Gemini",
    category: "AI",
    icon: GeminiIcon,
    iconTone: "brand",
    hasTarget: true,
    hasSource: true,
    keyPrefix: "gemini",
    outputs: AI_OUTPUTS,
  },
  [NodeType.CONDITION]: {
    type: NodeType.CONDITION,
    label: "Condition",
    description: "Branch on true or false",
    category: "Logic",
    icon: SplitIcon,
    iconTone: "logic",
    hasTarget: true,
    hasSource: true,
    keyPrefix: "condition",
    outputs: [
      { path: "result", description: "true or false" },
      { path: "value", description: "Resolved value that was checked" },
    ],
  },
  [NodeType.DISCORD]: {
    type: NodeType.DISCORD,
    label: "Discord",
    description: "Send a Discord message",
    category: "Integrations",
    icon: DiscordIcon,
    iconTone: "brand",
    hasTarget: true,
    hasSource: true,
    keyPrefix: "discord",
    outputs: MESSAGE_OUTPUTS,
  },
  [NodeType.SLACK]: {
    type: NodeType.SLACK,
    label: "Slack",
    description: "Send a Slack message",
    category: "Integrations",
    icon: SlackIcon,
    iconTone: "brand",
    hasTarget: true,
    hasSource: true,
    keyPrefix: "slack",
    outputs: MESSAGE_OUTPUTS,
  },
};

export const NODE_TYPE_OPTIONS = Object.values(NODE_DEFINITIONS).map(
  (definition) => ({
    value: definition.type,
    label: definition.label,
    category: definition.category,
  }),
);

export const NODE_CATEGORIES: NodeCategory[] = [
  "Triggers",
  "AI",
  "Logic",
  "Integrations",
  "Actions",
];

export const getNodesByCategory = (category: NodeCategory) =>
  Object.values(NODE_DEFINITIONS).filter((node) => node.category === category);

const getDefaultConfig = (type: NodeType): WorkflowNodeConfig | undefined => {
  switch (type) {
    case NodeType.SCHEDULE_TRIGGER:
      return {
        schedule: { cron: DEFAULT_SCHEDULE_CRON, timezone: getBrowserTimezone() },
      };
    case NodeType.CONDITION:
      return { condition: { operator: "contains" } };
    case NodeType.MANUAL_TRIGGER:
    case NodeType.WEBHOOK_TRIGGER:
    case NodeType.HTTP_REQUEST:
    case NodeType.GROQ:
    case NodeType.OPENAI:
    case NodeType.ANTHROPIC:
    case NodeType.GEMINI:
    case NodeType.DISCORD:
    case NodeType.SLACK:
      return undefined;
    default: {
      const exhaustive: never = type;
      return exhaustive;
    }
  }
};

export const createNodeData = (type: NodeType): WorkflowNodeData => {
  const definition = NODE_DEFINITIONS[type];
  const config = getDefaultConfig(type);
  return {
    type,
    label: definition.label,
    description: definition.description,
    ...(config ? { config } : {}),
  };
};
