import { getCredentialValue } from "@/features/credentials/lib/get-credential-value";
import { safeFetch } from "@/lib/safe-fetch";

import { NodeType, type WorkflowNodeConfig } from "../node-types";
import { renderTemplate } from "../templates";
import { type NodeExecutionContext, outputToText } from "./types";

type MessageNodeType = NodeType.DISCORD | NodeType.SLACK;

const DISCORD_LIMIT = 2000;
const SLACK_LIMIT = 40_000;

const WEBHOOK_HOSTS: Record<MessageNodeType, { hosts: string[]; pathPrefix: string; example: string }> = {
  [NodeType.DISCORD]: {
    hosts: ["discord.com", "discordapp.com", "canary.discord.com", "ptb.discord.com"],
    pathPrefix: "/api/webhooks/",
    example: "https://discord.com/api/webhooks/...",
  },
  [NodeType.SLACK]: {
    hosts: ["hooks.slack.com"],
    pathPrefix: "/",
    example: "https://hooks.slack.com/services/...",
  },
};

const truncate = (content: string, limit: number) =>
  content.length <= limit
    ? content
    : `${Array.from(content).slice(0, limit - 3).join("")}...`;

/** Only official webhook endpoints are accepted, so these nodes can't be used to reach other hosts. */
const assertWebhookUrl = (type: MessageNodeType, label: string, rawUrl: string) => {
  const rule = WEBHOOK_HOSTS[type];
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error(`${label}: enter a webhook URL like ${rule.example}`);
  }
  if (
    url.protocol !== "https:" ||
    !rule.hosts.includes(url.hostname) ||
    !url.pathname.startsWith(rule.pathPrefix)
  ) {
    throw new Error(`${label}: webhook URL must look like ${rule.example}`);
  }
};

export const executeMessage = async (
  type: MessageNodeType,
  label: string,
  config: WorkflowNodeConfig,
  context: NodeExecutionContext,
) => {
  const rendered =
    renderTemplate(config.message ?? "", context.scope).trim() ||
    outputToText(context.previousOutput);
  const content = truncate(
    rendered,
    type === NodeType.DISCORD ? DISCORD_LIMIT : SLACK_LIMIT,
  );

  context.recordInput({ content });

  if (!content) {
    throw new Error(`${label}: message is empty.`);
  }

  const webhookUrl = config.credentialId
    ? await getCredentialValue(context.userId, config.credentialId)
    : config.webhookUrl?.trim();

  if (!webhookUrl) {
    throw new Error(`${label}: select a credential or enter a webhook URL.`);
  }

  assertWebhookUrl(type, label, webhookUrl);

  // Slack incoming webhooks read `text`; Discord reads `content`.
  const payload = type === NodeType.SLACK ? { text: content } : { content };

  const response = await safeFetch(
    webhookUrl,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    { maxResponseBytes: 64_000 },
  );

  if (!response.ok) {
    throw new Error(`Webhook failed (${response.status}): ${response.text.slice(0, 300)}`);
  }

  return { content };
};
