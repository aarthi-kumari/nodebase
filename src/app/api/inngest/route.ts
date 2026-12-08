import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { executeWorkflow } from "@/inngest/functions/execute-workflow";
import { runScheduledWorkflows } from "@/inngest/functions/run-scheduled-workflows";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [executeWorkflow, runScheduledWorkflows],
});
