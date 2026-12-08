import { TRPCError } from "@trpc/server";

import { assertCanStartRun } from "@/features/subscriptions/server/plan";
import type { ExecutionTrigger } from "@/generated/prisma/enums";
import { inngest } from "@/inngest/client";
import prisma from "@/lib/db";

import { parseWorkflowNodes } from "./graph";
import { NodeType, isTriggerNodeType } from "./node-types";
import { toPrismaJson } from "./serialize-graph";

/** Manual runs (the editor's Run button) can start from any trigger, using empty test input. */
const REQUIRED_TRIGGER: Record<
  ExecutionTrigger,
  { type: NodeType; message: string } | null
> = {
  MANUAL: null,
  WEBHOOK: {
    type: NodeType.WEBHOOK_TRIGGER,
    message: "Add a Webhook Trigger node to this workflow.",
  },
  SCHEDULE: {
    type: NodeType.SCHEDULE_TRIGGER,
    message: "Add a Schedule trigger to this workflow.",
  },
};

const RUNS_PER_MINUTE = 20;

/** Burst guard across manual, webhook and scheduled runs, independent of the monthly plan quota. */
const assertRunRate = async (userId: string) => {
  const recentRuns = await prisma.execution.count({
    where: { userId, startedAt: { gte: new Date(Date.now() - 60_000) } },
  });

  if (recentRuns >= RUNS_PER_MINUTE) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: `Too many runs. You can start up to ${RUNS_PER_MINUTE} runs per minute.`,
    });
  }
};

export const startWorkflowExecution = async ({
  workflowId,
  userId,
  trigger,
  input,
}: {
  workflowId: string;
  userId: string;
  trigger: ExecutionTrigger;
  input?: unknown;
}) => {
  const workflow = await prisma.workflow.findFirst({
    where: { id: workflowId, userId },
  });

  if (!workflow) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Workflow not found",
    });
  }

  const nodes = parseWorkflowNodes(workflow.nodes);
  const required = REQUIRED_TRIGGER[trigger];
  const hasTrigger = required
    ? nodes.some((node) => node.data.type === required.type)
    : nodes.some((node) => isTriggerNodeType(node.data.type));

  if (!hasTrigger) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: required?.message ?? "Add a trigger node before running this workflow.",
    });
  }

  if (trigger === "WEBHOOK" && !workflow.webhookSecret) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Generate a webhook secret in the editor first.",
    });
  }

  await assertRunRate(userId);
  await assertCanStartRun(userId);

  const execution = await prisma.execution.create({
    data: {
      workflowId: workflow.id,
      userId,
      status: "PENDING",
      trigger,
      ...(input !== undefined ? { input: toPrismaJson(input) } : {}),
    },
  });

  await inngest.send({
    name: "workflow/execute",
    data: { executionId: execution.id },
  });

  return execution;
};
