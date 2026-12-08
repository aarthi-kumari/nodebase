import { EntityError } from "@/components/entity-components";
import {
  SchedulesLoading,
  SchedulesView,
} from "@/features/schedules/components/schedules";
import { prefetchSchedules } from "@/features/schedules/server/prefetch";
import { requireAuth } from "@/lib/auth-utils";
import { HydrateClient } from "@/trpc/server";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";

const Page = async () => {
  await requireAuth();
  prefetchSchedules();

  return (
    <HydrateClient>
      <ErrorBoundary fallback={<EntityError />}>
        <Suspense fallback={<SchedulesLoading />}>
          <SchedulesView />
        </Suspense>
      </ErrorBoundary>
    </HydrateClient>
  );
};

export default Page;
