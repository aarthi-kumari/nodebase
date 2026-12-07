"use client";

import { formatDistanceToNow } from "date-fns";
import { CalendarClockIcon } from "lucide-react";
import Link from "next/link";

import {
  EntityContainer,
  EntityEmpty,
  EntityHeader,
  EntityLoading,
} from "@/components/entity-components";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { executionStatusVariant } from "@/features/executions/lib/status";

import { useSetScheduleEnabled, useSuspenseSchedules } from "../hooks/use-schedules";
import { DEFAULT_SCHEDULE_TIMEZONE, describeCron } from "../lib/cron";

type Schedule = ReturnType<typeof useSuspenseSchedules>["data"][number];

const NextRun = ({ schedule }: { schedule: Schedule }) => {
  if (!schedule.scheduleEnabled) {
    return <span className="text-muted-foreground">Paused</span>;
  }
  if (!schedule.nextRunAt) {
    return <span className="text-destructive">Invalid schedule</span>;
  }
  const nextRunAt = new Date(schedule.nextRunAt);
  return (
    <span title={nextRunAt.toLocaleString()}>
      {formatDistanceToNow(nextRunAt, { addSuffix: true })}
    </span>
  );
};

const ScheduleRow = ({ schedule }: { schedule: Schedule }) => {
  const setEnabled = useSetScheduleEnabled();
  const lastRun = schedule.executions[0];
  const cron = schedule.scheduleCron ?? "";

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-card px-3 py-2.5">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <CalendarClockIcon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <Link
          href={`/workflows/${schedule.id}`}
          className="block truncate text-sm font-medium hover:underline"
        >
          {schedule.name}
        </Link>
        <p className="truncate text-xs text-muted-foreground">
          {describeCron(cron)} · {schedule.scheduleTimezone ?? DEFAULT_SCHEDULE_TIMEZONE}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 text-xs sm:w-72">
        <div className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground">Next run</dt>
          <dd className="font-medium">
            <NextRun schedule={schedule} />
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-muted-foreground">Last run</dt>
          <dd>
            {lastRun ? (
              <Link href={`/executions/${lastRun.id}`} className="flex items-center gap-1.5">
                <Badge variant={executionStatusVariant(lastRun.status)}>{lastRun.status}</Badge>
                <span className="truncate text-muted-foreground">
                  {formatDistanceToNow(new Date(lastRun.startedAt), { addSuffix: true })}
                </span>
              </Link>
            ) : (
              <span className="text-muted-foreground">Never</span>
            )}
          </dd>
        </div>
      </dl>
      <Switch
        checked={schedule.scheduleEnabled}
        disabled={setEnabled.isPending}
        onCheckedChange={(enabled) =>
          setEnabled.mutate({ workflowId: schedule.id, enabled })
        }
        aria-label={schedule.scheduleEnabled ? "Pause schedule" : "Resume schedule"}
      />
    </li>
  );
};

const SchedulesList = () => {
  const { data: schedules } = useSuspenseSchedules();

  if (schedules.length === 0) {
    return (
      <EntityEmpty
        title="No schedules yet"
        description="Add a Schedule trigger to a workflow to run it automatically."
        icon={<CalendarClockIcon />}
      />
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {schedules.map((schedule) => (
        <ScheduleRow key={schedule.id} schedule={schedule} />
      ))}
    </ul>
  );
};

const DESCRIPTION = "Workflows that run automatically on a schedule";

export const SchedulesView = () => (
  <EntityContainer className="space-y-3">
    <EntityHeader description={DESCRIPTION} />
    <SchedulesList />
  </EntityContainer>
);

export const SchedulesLoading = () => (
  <EntityContainer className="space-y-3">
    <EntityHeader description={DESCRIPTION} />
    <EntityLoading count={3} />
  </EntityContainer>
);
