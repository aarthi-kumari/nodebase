import { getUserPlan } from "@/features/subscriptions/server/plan";
import type { ExecutionTrigger } from "@/generated/prisma/enums";
import prisma from "@/lib/db";

import {
  executeNode,
  type ExecutionLogEntry,
  type NodeExecutionContext,
  type NodeInput,
} from "./execute-node";
import {
  findTriggerNode,
  getActivatedEdges,
  getExecutionOrder,
  WorkflowExecutionError,
} from "./execution-order";
import { parseWorkflowEdges, parseWorkflowNodes } from "./graph";
import { getNodeKey, withNodeKeys } from "./node-keys";
import { NodeType } from "./node-types";
import { toPrismaJson } from "./serialize-graph";
import type { TemplateScope } from "./templates";

const PREFERRED_TRIGGER: Record<ExecutionTrigger, NodeType | undefined> = {
  MANUAL: undefined,
  WEBHOOK: NodeType.WEBHOOK_TRIGGER,
  SCHEDULE: NodeType.SCHEDULE_TRIGGER,
};

const MAX_ERROR_LENGTH = 500;

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

export const runWorkflowExecution = async (executionId: string) => {
  const execution = await prisma.execution.findUnique({
    where: { id: executionId },
    include: { workflow: true },
  });

  if (!execution) {
    throw new WorkflowExecutionError("Execution not found.");
  }

  // Inngest may redeliver the event; never run a finished execution twice.
  if (execution.status === "SUCCESS" || execution.status === "FAILED") {
    return { status: execution.status };
  }

  await prisma.execution.update({
    where: { id: executionId },
    data: { status: "RUNNING" },
  });

  const logs: ExecutionLogEntry[] = [];
  const saveLogs = () =>
    prisma.execution.update({
      where: { id: executionId },
      data: { logs: toPrismaJson(logs) },
    });

  try {
    const nodes = withNodeKeys(parseWorkflowNodes(execution.workflow.nodes));
    const edges = parseWorkflowEdges(execution.workflow.edges);
    const trigger = findTriggerNode(nodes, PREFERRED_TRIGGER[execution.trigger]);
    const order = getExecutionOrder(trigger, nodes, edges);

    const scope: TemplateScope = {};
    let platformKeysAllowed: Promise<boolean> | undefined;
    const canUsePlatformKeys = () => {
      platformKeysAllowed ??= getUserPlan(execution.userId).then((plan) => plan === "pro");
      return platformKeysAllowed;
    };
    // Node id -> output of the step that activated it.
    const activatedBy = new Map<string, unknown>([[trigger.id, null]]);

    for (const node of order) {
      const base = {
        nodeId: node.id,
        nodeKey: getNodeKey(node),
        nodeLabel: node.data.label,
        nodeType: node.data.type,
      };

      if (!activatedBy.has(node.id)) {
        logs.push({
          ...base,
          status: "skipped",
          message: "Not reached: a condition took the other branch.",
          completedAt: new Date().toISOString(),
        });
        continue;
      }

      const startedAt = new Date();
      let input: NodeInput | undefined;
      const context: NodeExecutionContext = {
        userId: execution.userId,
        previousOutput: activatedBy.get(node.id),
        scope,
        trigger: { kind: execution.trigger, input: execution.input },
        recordInput: (value) => {
          input = value;
        },
        canUsePlatformKeys,
      };

      let output: unknown;
      let failure: string | undefined;

      try {
        output = await executeNode(node.data, context);
      } catch (error) {
        failure = errorMessage(error, "Node execution failed").slice(0, MAX_ERROR_LENGTH);
        output = { error: failure };
      }

      const completedAt = new Date();
      logs.push({
        ...base,
        status: failure ? "failed" : "success",
        message: failure,
        input,
        output: failure ? undefined : output,
        startedAt: startedAt.toISOString(),
        completedAt: completedAt.toISOString(),
        durationMs: completedAt.getTime() - startedAt.getTime(),
      });

      if (failure && !node.data.config?.continueOnError) {
        throw new WorkflowExecutionError(`${node.data.label}: ${failure}`);
      }

      scope[base.nodeKey] = output;
      for (const edge of getActivatedEdges(node, output, edges)) {
        if (!activatedBy.has(edge.target)) {
          activatedBy.set(edge.target, output);
        }
      }

      await saveLogs();
    }

    await prisma.execution.update({
      where: { id: executionId },
      data: {
        status: "SUCCESS",
        logs: toPrismaJson(logs),
        completedAt: new Date(),
      },
    });

    return { status: "SUCCESS" as const };
  } catch (error) {
    await prisma.execution.update({
      where: { id: executionId },
      data: {
        status: "FAILED",
        error: errorMessage(error, "Workflow execution failed"),
        logs: toPrismaJson(logs),
        completedAt: new Date(),
      },
    });

    // Step failures are recorded above; only infrastructure errors should make Inngest retry.
    if (error instanceof WorkflowExecutionError) {
      return { status: "FAILED" as const };
    }
    throw error;
  }
};
