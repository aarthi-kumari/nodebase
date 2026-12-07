"use client";

import { CheckIcon, ChevronsUpDownIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DEFAULT_SCHEDULE_CRON,
  DEFAULT_SCHEDULE_TIMEZONE,
  describeCron,
  getNextRunAt,
  SCHEDULE_PRESETS,
  validateCron,
} from "@/features/schedules/lib/cron";

import type { ScheduleConfig } from "../../../lib/node-types";
import type { NodeSettingsProps } from "./types";

const CUSTOM_PRESET = "custom";
const PREVIEW_COUNT = 3;

const TIMEZONES = Intl.supportedValuesOf("timeZone");

const getUpcomingRuns = (cron: string, timezone: string) => {
  const runs: Date[] = [];
  let from = new Date();
  for (let index = 0; index < PREVIEW_COUNT; index += 1) {
    from = getNextRunAt(cron, timezone, from);
    runs.push(from);
  }
  return runs;
};

const formatInTimezone = (date: Date, timezone: string) =>
  date.toLocaleString(undefined, {
    timeZone: timezone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const TimezonePicker = ({
  value,
  onChange,
}: {
  value: string;
  onChange: (timezone: string) => void;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id="schedule-timezone"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal"
        >
          <span className="truncate">{value}</span>
          <ChevronsUpDownIcon data-icon="inline-end" className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
        <Command>
          <CommandInput placeholder="Search timezone..." />
          <CommandList>
            <CommandEmpty>No timezone found.</CommandEmpty>
            {TIMEZONES.map((timezone) => (
              <CommandItem
                key={timezone}
                value={timezone}
                onSelect={() => {
                  onChange(timezone);
                  setOpen(false);
                }}
              >
                <span className="truncate">{timezone}</span>
                {timezone === value ? <CheckIcon className="ml-auto" /> : null}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export const ScheduleSettings = ({
  config,
  onChange,
}: Pick<NodeSettingsProps, "config" | "onChange">) => {
  const schedule = config.schedule ?? {};
  const cron = schedule.cron ?? DEFAULT_SCHEDULE_CRON;
  const timezone = schedule.timezone ?? DEFAULT_SCHEDULE_TIMEZONE;
  const preset =
    SCHEDULE_PRESETS.find((item) => item.cron === cron)?.cron ?? CUSTOM_PRESET;

  const error = validateCron(cron, timezone);
  const upcoming = useMemo(
    () => (error ? [] : getUpcomingRuns(cron, timezone)),
    [cron, timezone, error],
  );

  const update = (patch: Partial<ScheduleConfig>) =>
    onChange({ schedule: { ...schedule, cron, timezone, ...patch } });

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="schedule-preset">Runs</FieldLabel>
        <Select
          value={preset}
          onValueChange={(value) => {
            if (value !== CUSTOM_PRESET) {
              update({ cron: value });
            }
          }}
        >
          <SelectTrigger id="schedule-preset" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SCHEDULE_PRESETS.map((item) => (
              <SelectItem key={item.cron} value={item.cron}>
                {item.label}
              </SelectItem>
            ))}
            <SelectItem value={CUSTOM_PRESET}>Custom (cron)</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <Field data-invalid={Boolean(error)}>
        <FieldLabel htmlFor="schedule-cron">Cron expression</FieldLabel>
        <Input
          id="schedule-cron"
          value={cron}
          onChange={(event) => update({ cron: event.target.value })}
          aria-invalid={Boolean(error)}
          className="font-mono text-xs"
          placeholder="0 9 * * 1-5"
        />
        <FieldDescription className={error ? "text-destructive" : undefined}>
          {error ?? describeCron(cron)}
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="schedule-timezone">Timezone</FieldLabel>
        <TimezonePicker value={timezone} onChange={(value) => update({ timezone: value })} />
      </Field>
      {upcoming.length > 0 ? (
        <Field>
          <FieldLabel>Next runs</FieldLabel>
          <ul className="flex flex-col gap-1 text-xs text-muted-foreground">
            {upcoming.map((date) => (
              <li key={date.toISOString()} className="tabular-nums">
                {formatInTimezone(date, timezone)}
              </li>
            ))}
          </ul>
          <FieldDescription>
            Schedules run while the workflow is saved and enabled on the Schedules page.
          </FieldDescription>
        </Field>
      ) : null}
    </FieldGroup>
  );
};
