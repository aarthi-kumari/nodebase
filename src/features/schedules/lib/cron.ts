import { CronExpressionParser } from "cron-parser";
import cronstrue from "cronstrue";

export const DEFAULT_SCHEDULE_CRON = "0 * * * *";
export const DEFAULT_SCHEDULE_TIMEZONE = "UTC";

export const SCHEDULE_PRESETS = [
  { label: "Every 15 minutes", cron: "*/15 * * * *" },
  { label: "Every hour", cron: "0 * * * *" },
  { label: "Every day at 9:00", cron: "0 9 * * *" },
  { label: "Weekdays at 9:00", cron: "0 9 * * 1-5" },
  { label: "Every Monday at 9:00", cron: "0 9 * * 1" },
  { label: "First day of the month", cron: "0 9 1 * *" },
] as const;

/** The scheduler ticks once a minute, so sub-minute (6-field) expressions are rejected. */
const isFiveFieldCron = (cron: string) => cron.trim().split(/\s+/).length === 5;

export const getNextRunAt = (
  cron: string,
  timezone: string = DEFAULT_SCHEDULE_TIMEZONE,
  from: Date = new Date(),
) =>
  CronExpressionParser.parse(cron, { currentDate: from, tz: timezone })
    .next()
    .toDate();

export const validateCron = (
  cron: string,
  timezone: string = DEFAULT_SCHEDULE_TIMEZONE,
): string | null => {
  if (!isFiveFieldCron(cron)) {
    return "Use 5 fields: minute hour day-of-month month day-of-week.";
  }
  try {
    getNextRunAt(cron, timezone);
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : "Invalid cron expression.";
  }
};

export const describeCron = (cron: string) => {
  try {
    return cronstrue.toString(cron, { use24HourTimeFormat: true });
  } catch {
    return cron;
  }
};

export const getBrowserTimezone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_SCHEDULE_TIMEZONE;
