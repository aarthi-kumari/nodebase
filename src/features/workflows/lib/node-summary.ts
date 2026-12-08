import { describeCron, validateCron } from "@/features/schedules/lib/cron";

import {
  CONDITION_OPERATORS,
  NodeType,
  type WorkflowNodeData,
} from "./node-types";

export type NodeSummary = {
  text: string;
  /** Code-like values (URLs, templates) render in a monospace font. */
  mono?: boolean;
  /** The node is missing something it needs to run. */
  warning?: boolean;
};

const PREVIEW_LENGTH = 80;

const preview = (value: string) => {
  const singleLine = value.replace(/\s+/g, " ").trim();
  return singleLine.length > PREVIEW_LENGTH
    ? `${singleLine.slice(0, PREVIEW_LENGTH - 1)}…`
    : singleLine;
};

/** One-line description of how a node is configured, shown on the canvas card. */
export const getNodeSummary = (data: WorkflowNodeData): NodeSummary => {
  const config = data.config ?? {};

  switch (data.type) {
    case NodeType.MANUAL_TRIGGER:
      return { text: "Runs when you click Run" };
    case NodeType.WEBHOOK_TRIGGER:
      return { text: "Runs on POST to its webhook URL" };
    case NodeType.SCHEDULE_TRIGGER: {
      const cron = config.schedule?.cron?.trim() ?? "";
      if (!cron || validateCron(cron, config.schedule?.timezone)) {
        return { text: "Set a valid schedule", warning: true };
      }
      return { text: describeCron(cron) };
    }
    case NodeType.HTTP_REQUEST: {
      const url = config.url?.trim();
      return url
        ? { text: `${config.method ?? "GET"} ${preview(url)}`, mono: true }
        : { text: "Add a URL", warning: true };
    }
    case NodeType.GROQ:
    case NodeType.OPENAI:
    case NodeType.ANTHROPIC:
    case NodeType.GEMINI: {
      const prompt = config.prompt?.trim();
      return prompt
        ? { text: preview(prompt) }
        : { text: "Uses the previous step's output as the prompt" };
    }
    case NodeType.CONDITION: {
      const left = config.condition?.left?.trim();
      const operator = CONDITION_OPERATORS.find(
        (option) => option.value === config.condition?.operator,
      );
      if (!left || !operator) {
        return { text: "Set a condition", warning: true };
      }
      const right = operator.needsRight
        ? ` ${config.condition?.right?.trim() || "…"}`
        : "";
      return { text: preview(`${left} ${operator.label}${right}`), mono: true };
    }
    case NodeType.DISCORD:
    case NodeType.SLACK: {
      if (!config.credentialId && !config.webhookUrl?.trim()) {
        return { text: "Add a webhook credential", warning: true };
      }
      const message = config.message?.trim();
      return message
        ? { text: preview(message) }
        : { text: "Sends the previous step's output" };
    }
    default: {
      const exhaustive: never = data.type;
      return exhaustive;
    }
  }
};
