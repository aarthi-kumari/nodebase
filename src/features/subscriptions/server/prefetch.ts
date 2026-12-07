import { prefetch, trpc } from "@/trpc/server";

export const prefetchUsage = () => {
  return prefetch(trpc.usage.get.queryOptions());
};
