import { EntityError } from "@/components/entity-components";
import { UsageLoading, UsageView } from "@/features/subscriptions/components/usage";
import { prefetchUsage } from "@/features/subscriptions/server/prefetch";
import { requireAuth } from "@/lib/auth-utils";
import { HydrateClient } from "@/trpc/server";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";

const Page = async () => {
  await requireAuth();
  prefetchUsage();

  return (
    <HydrateClient>
      <ErrorBoundary fallback={<EntityError />}>
        <Suspense fallback={<UsageLoading />}>
          <UsageView />
        </Suspense>
      </ErrorBoundary>
    </HydrateClient>
  );
};

export default Page;
