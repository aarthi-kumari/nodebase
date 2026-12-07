import { credentialsRouter } from "@/features/credentials/server/routers";
import { executionsRouter } from "@/features/executions/server/routers";
import { schedulesRouter } from "@/features/schedules/server/routers";
import { usageRouter } from "@/features/subscriptions/server/routers";
import { workflowsRouter } from "@/features/workflows/server/routers";
import { createTRPCRouter } from "../init";

export const appRouter = createTRPCRouter({
  workflows: workflowsRouter,
  executions: executionsRouter,
  credentials: credentialsRouter,
  schedules: schedulesRouter,
  usage: usageRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;
