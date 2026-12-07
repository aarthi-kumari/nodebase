import { TRPCError } from "@trpc/server";
import { z } from "zod";

import prisma from "@/lib/db";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

import { DEFAULT_SCHEDULE_TIMEZONE, getNextRunAt, validateCron } from "../lib/cron";

export const schedulesRouter = createTRPCRouter({
  getMany: protectedProcedure.query(({ ctx }) => {
    return prisma.workflow.findMany({
      where: { userId: ctx.auth.user.id, scheduleCron: { not: null } },
      orderBy: [{ scheduleEnabled: "desc" }, { nextRunAt: "asc" }],
      select: {
        id: true,
        name: true,
        scheduleCron: true,
        scheduleTimezone: true,
        scheduleEnabled: true,
        nextRunAt: true,
        executions: {
          where: { trigger: "SCHEDULE" },
          orderBy: { startedAt: "desc" },
          take: 1,
          select: { id: true, status: true, startedAt: true },
        },
      },
    });
  }),
  setEnabled: protectedProcedure
    .input(z.object({ workflowId: z.string(), enabled: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const workflow = await prisma.workflow.findFirst({
        where: { id: input.workflowId, userId: ctx.auth.user.id },
        select: { id: true, scheduleCron: true, scheduleTimezone: true },
      });

      if (!workflow?.scheduleCron) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Schedule not found" });
      }

      const timezone = workflow.scheduleTimezone ?? DEFAULT_SCHEDULE_TIMEZONE;
      const isValid = validateCron(workflow.scheduleCron, timezone) === null;

      // Resuming starts from the next occurrence instead of replaying missed ones.
      return prisma.workflow.update({
        where: { id: workflow.id },
        data: {
          scheduleEnabled: input.enabled,
          nextRunAt:
            input.enabled && isValid
              ? getNextRunAt(workflow.scheduleCron, timezone)
              : null,
        },
        select: { id: true, scheduleEnabled: true, nextRunAt: true },
      });
    }),
});
