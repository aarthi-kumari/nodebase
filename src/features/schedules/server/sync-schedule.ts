import type { WorkflowNode } from "@/features/workflows/lib/graph";
import { NodeType } from "@/features/workflows/lib/node-types";

import {
  DEFAULT_SCHEDULE_CRON,
  DEFAULT_SCHEDULE_TIMEZONE,
  getNextRunAt,
  validateCron,
} from "../lib/cron";

type StoredSchedule = {
  scheduleCron: string | null;
  scheduleTimezone: string | null;
  nextRunAt: Date | null;
};

/**
 * Derives the workflow's schedule columns from its Schedule trigger node.
 * Invalid expressions keep the cron text but clear `nextRunAt`, so autosave
 * never fails mid-edit and a broken schedule simply doesn't fire.
 */
export const getScheduleUpdate = (
  nodes: WorkflowNode[],
  current: StoredSchedule,
): StoredSchedule => {
  const scheduleNode = nodes.find(
    (node) => node.data.type === NodeType.SCHEDULE_TRIGGER,
  );

  if (!scheduleNode) {
    return { scheduleCron: null, scheduleTimezone: null, nextRunAt: null };
  }

  const cron = scheduleNode.data.config?.schedule?.cron?.trim() || DEFAULT_SCHEDULE_CRON;
  const timezone =
    scheduleNode.data.config?.schedule?.timezone || DEFAULT_SCHEDULE_TIMEZONE;

  if (validateCron(cron, timezone)) {
    return { scheduleCron: cron, scheduleTimezone: timezone, nextRunAt: null };
  }

  const unchanged =
    current.scheduleCron === cron &&
    current.scheduleTimezone === timezone &&
    current.nextRunAt !== null;

  return {
    scheduleCron: cron,
    scheduleTimezone: timezone,
    nextRunAt: unchanged ? current.nextRunAt : getNextRunAt(cron, timezone),
  };
};
