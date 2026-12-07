import { cn } from "@/lib/utils";

import {
  NODE_DEFINITIONS,
  type NodeIconTone,
  type NodeType,
} from "../lib/node-types";

const TONE_CLASSES: Record<NodeIconTone, string> = {
  brand: "border-border bg-background text-foreground",
  trigger: "border-primary/20 bg-primary/10 text-primary",
  logic:
    "border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400",
  action: "border-sky-500/20 bg-sky-500/10 text-sky-600 dark:text-sky-400",
};

const SIZE_CLASSES = {
  sm: "size-6 rounded-md [&_svg]:size-3.5",
  md: "size-8 rounded-md [&_svg]:size-4",
  lg: "size-9 rounded-lg [&_svg]:size-[1.125rem]",
} as const;

type NodeIconTileProps = {
  type: NodeType;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
};

export const NodeIconTile = ({
  type,
  size = "md",
  className,
}: NodeIconTileProps) => {
  const definition = NODE_DEFINITIONS[type];
  const Icon = definition.icon;

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center border",
        TONE_CLASSES[definition.iconTone],
        SIZE_CLASSES[size],
        className,
      )}
    >
      <Icon />
    </span>
  );
};
