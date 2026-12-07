import Link from "next/link";
import { PlusIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

export const EntityContainer = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  return (
    <div className={cn("w-full px-4 py-3", className)}>
      {children}
    </div>
  );
};

type EntityHeaderProps = {
  description?: string;
  newButtonLabel?: string;
  disabled?: boolean;
  isCreating?: boolean;
} & (
  | { onNew: () => void; newButtonHref?: never }
  | { newButtonHref: string; onNew?: never }
  | { onNew?: never; newButtonHref?: never }
);

export const EntityHeader = ({
  description,
  newButtonLabel = "New",
  disabled,
  isCreating,
  onNew,
  newButtonHref,
}: EntityHeaderProps) => {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      {description ? (
        <p className="text-sm text-muted-foreground">{description}</p>
      ) : (
        <span />
      )}
      {onNew ? (
        <Button
          onClick={onNew}
          disabled={disabled || isCreating}
          className="shrink-0"
        >
          {isCreating ? <Spinner /> : <PlusIcon />}
          {newButtonLabel}
        </Button>
      ) : null}
      {newButtonHref ? (
        <Button asChild disabled={disabled} className="shrink-0">
          <Link href={newButtonHref}>
            <PlusIcon />
            {newButtonLabel}
          </Link>
        </Button>
      ) : null}
    </div>
  );
};

export const EntityGrid = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3",
        className,
      )}
    >
      {children}
    </div>
  );
};

export const EntityCard = ({
  href,
  title,
  subtitle,
  media,
  actions,
  className,
}: {
  href: string;
  title: string;
  subtitle?: string;
  media?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={cn(
        "group relative flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 transition-colors hover:bg-accent/40",
        className,
      )}
    >
      <Link href={href} className="absolute inset-0 cursor-pointer rounded-lg" aria-label={title} />
      {media ? (
        <div className="relative flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary [&_svg]:size-4">
          {media}
        </div>
      ) : null}
      <div className="relative min-w-0 flex-1">
        <h3 className="truncate text-sm font-medium">{title}</h3>
        {subtitle ? (
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="relative z-10 shrink-0">{actions}</div> : null}
    </div>
  );
};

export const EntityEmpty = ({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) => {
  return (
    <Empty className="border">
      <EmptyHeader>
        {icon ? <EmptyMedia variant="icon">{icon}</EmptyMedia> : null}
        <EmptyTitle>{title}</EmptyTitle>
        {description ? (
          <EmptyDescription>{description}</EmptyDescription>
        ) : null}
      </EmptyHeader>
      {action ? <EmptyContent>{action}</EmptyContent> : null}
    </Empty>
  );
};

export const EntityLoading = ({ count = 8 }: { count?: number }) => {
  return (
    <EntityGrid>
      {Array.from({ length: count }).map((_, index) => (
        <Skeleton key={index} className="h-[140px] w-full rounded-xl" />
      ))}
    </EntityGrid>
  );
};

export const EntityError = ({
  message = "Something went wrong. Please try again.",
}: {
  message?: string;
}) => {
  return (
    <Empty className="border border-destructive/30">
      <EmptyHeader>
        <EmptyTitle>Unable to load</EmptyTitle>
        <EmptyDescription>{message}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
};
