import * as Sentry from "@sentry/nextjs";

import { startWorkflowExecution } from "@/features/workflows/lib/start-workflow-execution";
import prisma from "@/lib/db";

import { DEFAULT_SCHEDULE_TIMEZONE, getNextRunAt } from "../lib/cron";

const BATCH_SIZE = 100;

/**
 * Starts every workflow whose `nextRunAt` has passed. Each row is claimed by
 * advancing `nextRunAt` with a compare-and-set, so overlapping ticks can't
 * start the same run twice. Missed runs are not backfilled.
 */
export const dispatchDueSchedules = async (now: Date = new Date()) => {
  const due = await prisma.workflow.findMany({
    where: {
      scheduleEnabled: true,
      scheduleCron: { not: null },
      nextRunAt: { lte: now },
    },
    select: {
      id: true,
      userId: true,
      scheduleCron: true,
      scheduleTimezone: true,
      nextRunAt: true,
    },
    orderBy: { nextRunAt: "asc" },
    take: BATCH_SIZE,
  });

  let started = 0;

  for (const workflow of due) {
    if (!workflow.scheduleCron || !workflow.nextRunAt) {
      continue;
    }

    const claimed = await prisma.workflow.updateMany({
      where: { id: workflow.id, nextRunAt: workflow.nextRunAt },
      data: {
        nextRunAt: getNextRunAt(
          workflow.scheduleCron,
          workflow.scheduleTimezone ?? DEFAULT_SCHEDULE_TIMEZONE,
          now,
        ),
      },
    });

    if (claimed.count === 0) {
      continue;
    }

    try {
      await startWorkflowExecution({
        workflowId: workflow.id,
        userId: workflow.userId,
        trigger: "SCHEDULE",
        input: { scheduledAt: workflow.nextRunAt.toISOString() },
      });
      started += 1;
    } catch (error) {
      // Plan limits or a removed trigger skip this occurrence; the schedule keeps going.
      Sentry.captureException(error);
    }
  }

  return { due: due.length, started };
};
