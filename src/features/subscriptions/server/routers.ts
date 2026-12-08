import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

import { getUsageSummary } from "./plan";

export const usageRouter = createTRPCRouter({
  get: protectedProcedure.query(({ ctx }) => getUsageSummary(ctx.auth.user.id)),
});
