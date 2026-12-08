import { prefetch, trpc } from "@/trpc/server";

export const prefetchSchedules = () => {
  return prefetch(trpc.schedules.getMany.queryOptions());
};
