"use client";

import { format } from "date-fns";
import { CheckIcon, CreditCardIcon, SparklesIcon } from "lucide-react";

import { EntityContainer, EntityHeader } from "@/components/entity-components";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

import { useUpgradeCheckout } from "../hooks/use-upgrade-checkout";
import { useSuspenseUsage } from "../hooks/use-usage";

const PRO_FEATURES = [
  "Unlimited workflows",
  "Unlimited runs every month",
  "Schedules, webhooks and every integration",
];

type MeterProps = {
  label: string;
  used: number;
  limit: number | null;
  hint: string;
};

const UsageMeter = ({ label, used, limit, hint }: MeterProps) => {
  const percent = limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const isAtLimit = limit !== null && used >= limit;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className={cn("tabular-nums", isAtLimit ? "text-destructive" : "text-muted-foreground")}>
          {used}
          {limit !== null ? ` / ${limit}` : " · unlimited"}
        </span>
      </div>
      {limit !== null ? (
        <Progress
          value={percent}
          aria-label={`${label} used`}
          className={cn(isAtLimit && "[&>[data-slot=progress-indicator]]:bg-destructive")}
        />
      ) : null}
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
};

const UsageCards = () => {
  const { data: usage } = useSuspenseUsage();
  const { startCheckout, isPending } = useUpgradeCheckout();
  const isPro = usage.plan === "pro";
  const resetsOn = format(new Date(usage.periodEnd), "MMM d");

  return (
    <div className="grid max-w-4xl gap-3 md:grid-cols-[1fr_18rem]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Current plan
            <Badge variant={isPro ? "default" : "secondary"}>{isPro ? "Pro" : "Free"}</Badge>
          </CardTitle>
          <CardDescription>
            Runs are counted per calendar month (UTC) and reset on {resetsOn}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <UsageMeter
            label="Workflows"
            used={usage.workflows.used}
            limit={usage.workflows.limit}
            hint="Total workflows in your account."
          />
          <UsageMeter
            label="Runs this month"
            used={usage.runs.used}
            limit={usage.runs.limit}
            hint="Manual, webhook and scheduled runs all count."
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{isPro ? "You're on Pro" : "Upgrade to Pro"}</CardTitle>
          <CardDescription>
            {isPro ? "Thanks for supporting Nodebase." : "Remove the Free plan limits."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-2 text-sm">
            {PRO_FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-2">
                <CheckIcon className="size-4 shrink-0 text-primary" />
                {feature}
              </li>
            ))}
          </ul>
        </CardContent>
        <CardFooter>
          {isPro ? (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => void authClient.customer.portal()}
            >
              <CreditCardIcon data-icon="inline-start" />
              Manage billing
            </Button>
          ) : (
            <Button className="w-full" disabled={isPending} onClick={() => void startCheckout()}>
              <SparklesIcon data-icon="inline-start" />
              Upgrade to Pro
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
};

const DESCRIPTION = "Plan limits and what you've used this month";

export const UsageView = () => (
  <EntityContainer className="space-y-3">
    <EntityHeader description={DESCRIPTION} />
    <UsageCards />
  </EntityContainer>
);

export const UsageLoading = () => (
  <EntityContainer className="space-y-3">
    <EntityHeader description={DESCRIPTION} />
    <div className="grid max-w-4xl gap-3 md:grid-cols-[1fr_18rem]">
      <Skeleton className="h-64 rounded-xl" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  </EntityContainer>
);
