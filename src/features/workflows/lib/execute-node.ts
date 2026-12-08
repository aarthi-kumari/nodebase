import { NodeType, type WorkflowNodeData } from "./node-types";
import { executeAi } from "./nodes/ai";
import { executeCondition } from "./nodes/condition";
import { executeHttpRequest } from "./nodes/http";
import { executeMessage } from "./nodes/message";
import { executeTrigger } from "./nodes/trigger";
import type { NodeExecutionContext, NodeInput } from "./nodes/types";

export type { NodeExecutionContext, NodeInput } from "./nodes/types";

export type ExecutionLogStatus = "success" | "failed" | "skipped";

export type ExecutionLogEntry = {
  nodeId: string;
  nodeKey?: string;
  nodeLabel: string;
  nodeType: NodeType;
  status: ExecutionLogStatus;
  /** Failure reason, or why the step was skipped. */
  message?: string;
  /** Resolved inputs after templates were rendered. */
  input?: NodeInput;
  output?: unknown;
  startedAt?: string;
  completedAt: string;
  durationMs?: number;
};

export const executeNode = async (
  data: WorkflowNodeData,
  context: NodeExecutionContext,
): Promise<unknown> => {
  const config = data.config ?? {};

  switch (data.type) {
    case NodeType.MANUAL_TRIGGER:
    case NodeType.WEBHOOK_TRIGGER:
    case NodeType.SCHEDULE_TRIGGER:
      return executeTrigger(data.type, context);

    case NodeType.HTTP_REQUEST:
      return executeHttpRequest(config, context);

    case NodeType.GROQ:
    case NodeType.OPENAI:
    case NodeType.ANTHROPIC:
    case NodeType.GEMINI:
      return executeAi(data.type, config, context);

    case NodeType.CONDITION:
      return executeCondition(config.condition, context);

    case NodeType.DISCORD:
    case NodeType.SLACK:
      return executeMessage(data.type, data.label, config, context);

    default: {
      const exhaustive: never = data.type;
      throw new Error(`Unsupported node type: ${exhaustive}`);
    }
  }
};
