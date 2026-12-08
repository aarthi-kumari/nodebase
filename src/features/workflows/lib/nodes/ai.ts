import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";

import { getCredentialValue } from "@/features/credentials/lib/get-credential-value";

import { NodeType, type WorkflowNodeConfig } from "../node-types";
import { renderTemplate } from "../templates";
import { type NodeExecutionContext, outputToText } from "./types";

type AiNodeType =
  | NodeType.GROQ
  | NodeType.OPENAI
  | NodeType.ANTHROPIC
  | NodeType.GEMINI;

const SYSTEM_PROMPT = "You are a helpful workflow assistant.";

const resolveSecret = async (
  context: NodeExecutionContext,
  credentialId: string | undefined,
  platformKey: string | undefined,
  label: string,
): Promise<string> => {
  if (credentialId) {
    return getCredentialValue(context.userId, credentialId);
  }

  if (platformKey && (await context.canUsePlatformKeys())) {
    return platformKey;
  }

  throw new Error(
    `${label}: add your API key in Credentials and select it on this node. Built-in keys are only included with Pro.`,
  );
};

const generateWithGroq = async (apiKey: string, prompt: string) => {
  const groq = createGroq({ apiKey });
  const { text } = await generateText({
    model: groq("openai/gpt-oss-120b"),
    system: SYSTEM_PROMPT,
    prompt,
  });
  return text;
};

const generateWithOpenAi = async (apiKey: string, prompt: string) => {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const json = await response.json();
  if (!response.ok) {
    throw new Error(json.error?.message ?? "OpenAI request failed");
  }
  return String(json.choices?.[0]?.message?.content ?? "");
};

const generateWithAnthropic = async (apiKey: string, prompt: string) => {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  const json = await response.json();
  if (!response.ok) {
    throw new Error(json.error?.message ?? "Anthropic request failed");
  }
  return String(
    json.content?.find((part: { type: string }) => part.type === "text")
      ?.text ?? "",
  );
};

const generateWithGemini = async (apiKey: string, prompt: string) => {
  const google = createGoogleGenerativeAI({ apiKey });
  const { text } = await generateText({
    model: google("gemini-2.5-flash"),
    system: SYSTEM_PROMPT,
    prompt,
  });
  return text;
};

const getProvider = (type: AiNodeType) => {
  switch (type) {
    case NodeType.GROQ:
      return {
        label: "Groq",
        env: process.env.GROQ_API_KEY,
        generate: generateWithGroq,
      };
    case NodeType.OPENAI:
      return {
        label: "OpenAI",
        env: process.env.OPENAI_API_KEY,
        generate: generateWithOpenAi,
      };
    case NodeType.ANTHROPIC:
      return {
        label: "Anthropic",
        env: process.env.ANTHROPIC_API_KEY,
        generate: generateWithAnthropic,
      };
    case NodeType.GEMINI:
      return {
        label: "Gemini",
        env: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        generate: generateWithGemini,
      };
    default: {
      const exhaustive: never = type;
      throw new Error(`Unsupported AI node: ${exhaustive}`);
    }
  }
};

export const executeAi = async (
  type: AiNodeType,
  config: WorkflowNodeConfig,
  context: NodeExecutionContext,
) => {
  const provider = getProvider(type);
  const prompt =
    renderTemplate(config.prompt ?? "", context.scope).trim() ||
    outputToText(context.previousOutput) ||
    "Hello";

  context.recordInput({ prompt });

  const apiKey = await resolveSecret(
    context,
    config.credentialId,
    provider.env,
    provider.label,
  );

  return { text: await provider.generate(apiKey, prompt) };
};
