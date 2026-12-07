export const FREE_PLAN_LIMITS = {
  workflows: 3,
  runsPerMonth: 50,
} as const;

export type PlanName = "free" | "pro";

export const PLAN_LIMIT_ERROR_PREFIX = "Plan limit:";

export const isPlanLimitMessage = (message: string | undefined) =>
  message?.startsWith(PLAN_LIMIT_ERROR_PREFIX) ?? false;

/** Usage is counted per calendar month in UTC. */
export const getUsagePeriod = (now: Date = new Date()) => ({
  start: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)),
  end: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)),
});
