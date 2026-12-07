import { dispatchDueSchedules } from "@/features/schedules/server/dispatch-due-schedules";
import { inngest } from "../client";

export const runScheduledWorkflows = inngest.createFunction(
  { id: "run-scheduled-workflows", triggers: [{ cron: "* * * * *" }] },
  async ({ step }) =>
    step.run("dispatch-due-schedules", () => dispatchDueSchedules()),
);
