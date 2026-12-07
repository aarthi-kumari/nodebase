import "server-only";

import * as Sentry from "@sentry/nextjs";
import { TRPCError } from "@trpc/server";

import prisma from "@/lib/db";
import { polarClient } from "@/lib/polar";

import {
  FREE_PLAN_LIMITS,
  getUsagePeriod,
  PLAN_LIMIT_ERROR_PREFIX,
  type PlanName,
} from "../lib/plan-limits";

/**
 * Resolves the plan from Polar. If Polar is unreachable we fall back to the
 * free plan rather than blocking on an outage we can't verify.
 */
export const getUserPlan = async (userId: string): Promise<PlanName> => {
  try {
    const customer = await polarClient.customers.getStateExternal({
      externalId: userId,
    });
    return customer.activeSubscriptions.length > 0 ? "pro" : "free";
  } catch (error) {
    Sentry.captureException(error);
    return "free";
  }
};

const countMonthlyRuns = (userId: string) => {
  const period = getUsagePeriod();
  return prisma.execution.count({
    where: { userId, startedAt: { gte: period.start, lt: period.end } },
  });
};

export const getUsageSummary = async (userId: string) => {
  const [plan, workflows, runs] = await Promise.all([
    getUserPlan(userId),
    prisma.workflow.count({ where: { userId } }),
    countMonthlyRuns(userId),
  ]);
  const period = getUsagePeriod();
  const isPro = plan === "pro";

  return {
    plan,
    periodStart: period.start,
    periodEnd: period.end,
    workflows: { used: workflows, limit: isPro ? null : FREE_PLAN_LIMITS.workflows },
    runs: { used: runs, limit: isPro ? null : FREE_PLAN_LIMITS.runsPerMonth },
  };
};

const planLimitError = (message: string) =>
  new TRPCError({
    code: "FORBIDDEN",
    message: `${PLAN_LIMIT_ERROR_PREFIX} ${message}`,
  });

export const assertCanCreateWorkflow = async (userId: string) => {
  const count = await prisma.workflow.count({ where: { userId } });
  if (count < FREE_PLAN_LIMITS.workflows) {
    return;
  }
  if ((await getUserPlan(userId)) === "pro") {
    return;
  }
  throw planLimitError(
    `the Free plan includes ${FREE_PLAN_LIMITS.workflows} workflows. Upgrade to Pro for unlimited workflows.`,
  );
};

export const assertCanStartRun = async (userId: string) => {
  const count = await countMonthlyRuns(userId);
  if (count < FREE_PLAN_LIMITS.runsPerMonth) {
    return;
  }
  if ((await getUserPlan(userId)) === "pro") {
    return;
  }
  throw planLimitError(
    `the Free plan includes ${FREE_PLAN_LIMITS.runsPerMonth} runs per month. Upgrade to Pro for unlimited runs.`,
  );
};
