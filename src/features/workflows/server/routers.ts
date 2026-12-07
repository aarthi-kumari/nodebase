import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { getScheduleUpdate } from "@/features/schedules/server/sync-schedule";
import { assertCanCreateWorkflow } from "@/features/subscriptions/server/plan";
import prisma from "@/lib/db";
import { generateWebhookSecret } from "@/lib/webhook-secret";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

import { ensureWorkflowWebhookSecret } from "../lib/ensure-webhook-secret";
import { createWorkflowNode, parseWorkflowNodes } from "../lib/graph";
import { createNodeData, NodeType } from "../lib/node-types";
import { toPrismaJson } from "../lib/serialize-graph";
import { startWorkflowExecution } from "../lib/start-workflow-execution";

const MAX_NODES = 100;
const MAX_EDGES = 300;
const MAX_GRAPH_BYTES = 512 * 1024;
const graphIdSchema = z.string().min(1).max(100);

const graphNodeSchema = z
  .object({
    id: graphIdSchema,
    type: z.string().max(50),
    position: z.object({ x: z.number(), y: z.number() }),
    data: z.record(z.string(), z.unknown()),
  })
  .passthrough();

const graphEdgeSchema = z
  .object({
    id: graphIdSchema,
    source: graphIdSchema,
    target: graphIdSchema,
  })
  .passthrough();

const updateGraphSchema = z
  .object({
    id: z.string(),
    nodes: z
      .array(graphNodeSchema)
      .max(MAX_NODES, `Workflows can have up to ${MAX_NODES} nodes.`),
    edges: z
      .array(graphEdgeSchema)
      .max(MAX_EDGES, `Workflows can have up to ${MAX_EDGES} connections.`),
  })
  .refine(
    ({ nodes, edges }) =>
      Buffer.byteLength(JSON.stringify({ nodes, edges })) <= MAX_GRAPH_BYTES,
    `Workflow is too large to save (max ${MAX_GRAPH_BYTES / 1024} KB).`,
  );

const defaultManualTriggerNode = () =>
  createWorkflowNode(
    NodeType.MANUAL_TRIGGER,
    { x: 0, y: 0 },
    createNodeData(NodeType.MANUAL_TRIGGER),
  );

export const workflowsRouter = createTRPCRouter({
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().trim().min(1).max(120).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await assertCanCreateWorkflow(ctx.auth.user.id);

      return prisma.workflow.create({
        data: {
          name: input.name?.trim() || "Untitled workflow",
          userId: ctx.auth.user.id,
          nodes: toPrismaJson([defaultManualTriggerNode()]),
          edges: toPrismaJson([]),
        },
      });
    }),
  remove: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ ctx, input }) => {
      return prisma.workflow.delete({
        where: {
          id: input.id,
          userId: ctx.auth.user.id,
        },
      });
    }),
  updateName: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().trim().min(1).max(120),
      }),
    )
    .mutation(({ ctx, input }) => {
      return prisma.workflow.update({
        where: {
          id: input.id,
          userId: ctx.auth.user.id,
        },
        data: {
          name: input.name,
        },
      });
    }),
  updateGraph: protectedProcedure
    .input(updateGraphSchema)
    .mutation(async ({ ctx, input }) => {
      const current = await prisma.workflow.findFirst({
        where: { id: input.id, userId: ctx.auth.user.id },
        select: { scheduleCron: true, scheduleTimezone: true, nextRunAt: true },
      });

      if (!current) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Workflow not found" });
      }

      return prisma.workflow.update({
        where: {
          id: input.id,
          userId: ctx.auth.user.id,
        },
        data: {
          nodes: toPrismaJson(input.nodes),
          edges: toPrismaJson(input.edges),
          ...getScheduleUpdate(parseWorkflowNodes(input.nodes), current),
        },
      });
    }),
  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const workflow = await prisma.workflow.findUnique({
        where: {
          id: input.id,
          userId: ctx.auth.user.id,
        },
      });

      if (!workflow) {
        return null;
      }

      const withSecret = await ensureWorkflowWebhookSecret(workflow.id);
      if (!withSecret) {
        return null;
      }

      // Clients parse the graph themselves; exposing Prisma's recursive JsonValue
      // makes tRPC's inferred types deep enough to hit TS2589.
      return {
        ...withSecret,
        nodes: withSecret.nodes as unknown,
        edges: withSecret.edges as unknown,
      };
    }),
  regenerateWebhookSecret: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const workflow = await prisma.workflow.findFirst({
        where: { id: input.id, userId: ctx.auth.user.id },
      });

      if (!workflow) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Workflow not found",
        });
      }

      const nodes = parseWorkflowNodes(workflow.nodes);
      const hasWebhookTrigger = nodes.some(
        (node) => node.data.type === NodeType.WEBHOOK_TRIGGER,
      );

      if (!hasWebhookTrigger) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Add a Webhook Trigger node first.",
        });
      }

      return prisma.workflow.update({
        where: { id: input.id },
        data: { webhookSecret: generateWebhookSecret() },
      });
    }),
  getMany: protectedProcedure.query(({ ctx }) => {
    return prisma.workflow.findMany({
      where: { userId: ctx.auth.user.id },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        updatedAt: true,
      },
    });
  }),
  execute: protectedProcedure
    .input(z.object({ workflowId: z.string() }))
    .mutation(({ ctx, input }) =>
      startWorkflowExecution({
        workflowId: input.workflowId,
        userId: ctx.auth.user.id,
        trigger: "MANUAL",
      }),
    ),
});
