"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { toast } from "sonner";

import { isPlanLimitMessage, PLAN_LIMIT_ERROR_PREFIX } from "../lib/plan-limits";

const formatPlanMessage = (message: string) => {
  const text = message.slice(PLAN_LIMIT_ERROR_PREFIX.length).trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Shows mutation errors, with an upgrade path when a plan limit was hit. */
export const usePlanErrorToast = () => {
  const router = useRouter();

  return useCallback(
    (message: string) => {
      if (!isPlanLimitMessage(message)) {
        toast.error(message);
        return;
      }

      toast.error(formatPlanMessage(message), {
        action: { label: "View usage", onClick: () => router.push("/usage") },
      });
    },
    [router],
  );
};
