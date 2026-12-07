import { NodeType } from "@/features/workflows/lib/node-types";

export const CREDENTIAL_TYPE_LABELS = {
  GROQ: "Groq",
  OPENAI: "OpenAI",
  ANTHROPIC: "Anthropic",
  GEMINI: "Google Gemini",
  DISCORD: "Discord",
  SLACK: "Slack",
} as const;

export type CredentialTypeName = keyof typeof CREDENTIAL_TYPE_LABELS;

export const CREDENTIAL_TYPE_OPTIONS = Object.entries(
  CREDENTIAL_TYPE_LABELS,
).map(([value, label]) => ({
  value: value as CredentialTypeName,
  label,
}));

export const nodeTypeToCredentialType = (
  nodeType: NodeType,
): CredentialTypeName | null => {
  switch (nodeType) {
    case NodeType.GROQ:
      return "GROQ";
    case NodeType.OPENAI:
      return "OPENAI";
    case NodeType.ANTHROPIC:
      return "ANTHROPIC";
    case NodeType.GEMINI:
      return "GEMINI";
    case NodeType.DISCORD:
      return "DISCORD";
    case NodeType.SLACK:
      return "SLACK";
    case NodeType.MANUAL_TRIGGER:
    case NodeType.WEBHOOK_TRIGGER:
    case NodeType.SCHEDULE_TRIGGER:
    case NodeType.HTTP_REQUEST:
    case NodeType.CONDITION:
      return null;
    default: {
      const exhaustive: never = nodeType;
      return exhaustive;
    }
  }
};

export const nodeUsesCredential = (nodeType: NodeType) =>
  nodeTypeToCredentialType(nodeType) !== null;
