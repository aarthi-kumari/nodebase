"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { useTRPC } from "@/trpc/client";

export const useSuspenseSchedules = () => {
  const trpc = useTRPC();
  return useSuspenseQuery(trpc.schedules.getMany.queryOptions());
};

export const useSetScheduleEnabled = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  return useMutation({
    ...trpc.schedules.setEnabled.mutationOptions(),
    onSuccess: async (schedule) => {
      await queryClient.invalidateQueries(trpc.schedules.getMany.queryOptions());
      toast.success(schedule.scheduleEnabled ? "Schedule resumed" : "Schedule paused");
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });
};
