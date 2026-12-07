import { z } from "zod";

import prisma from "@/lib/db";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

export const executionsRouter = createTRPCRouter({
  getMany: protectedProcedure.query(({ ctx }) => {
    return prisma.execution.findMany({
      where: { userId: ctx.auth.user.id },
      select: {
        id: true,
        status: true,
        trigger: true,
        error: true,
        startedAt: true,
        workflow: { select: { id: true, name: true } },
      },
      orderBy: { startedAt: "desc" },
      take: 50,
    });
  }),
  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const execution = await prisma.execution.findFirst({
        where: { id: input.id, userId: ctx.auth.user.id },
        include: {
          workflow: {
            select: { id: true, name: true, nodes: true, edges: true },
          },
        },
      });

      if (!execution) {
        return null;
      }

      // JSON columns go out as `unknown` (the client parses them); Prisma's
      // recursive JsonValue makes tRPC's inferred types hit TS2589.
      return {
        ...execution,
        input: execution.input as unknown,
        logs: execution.logs as unknown,
        workflow: {
          ...execution.workflow,
          nodes: execution.workflow.nodes as unknown,
          edges: execution.workflow.edges as unknown,
        },
      };
    }),
});
