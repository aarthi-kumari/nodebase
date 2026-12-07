"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import {
  CircleAlertIcon,
  CopyIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UnplugIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { cn } from "@/lib/utils";

import { getNodeSummary } from "../../lib/node-summary";
import {
  CONDITION_HANDLES,
  isTriggerNodeType,
  NODE_DEFINITIONS,
  NodeType,
  type WorkflowNodeData,
} from "../../lib/node-types";
import { NodeIconTile } from "../node-icon-tile";
import { useNodeActions } from "./node-actions-context";

const HANDLE_CLASS =
  "!size-3 !border-2 !border-background !bg-muted-foreground transition-colors hover:!bg-primary";

const BRANCHES = [
  { id: CONDITION_HANDLES.true, label: "True", left: "25%", className: "!bg-primary" },
  { id: CONDITION_HANDLES.false, label: "False", left: "75%", className: "!bg-destructive" },
] as const;

type NodeCardProps = {
  data: WorkflowNodeData;
  selected?: boolean;
  /** Extra visual state, e.g. a run status ring on the execution page. */
  className?: string;
  badge?: ReactNode;
  connectable?: boolean;
};

export const NodeCard = ({
  data,
  selected,
  className,
  badge,
  connectable = true,
}: NodeCardProps) => {
  const definition = NODE_DEFINITIONS[data.type];
  const isCondition = data.type === NodeType.CONDITION;
  const summary = getNodeSummary(data);

  return (
    <div
      className={cn(
        "relative w-64 rounded-xl border bg-card shadow-xs transition-[border-color,box-shadow]",
        selected
          ? "border-primary shadow-md ring-2 ring-primary/25"
          : "border-border hover:border-foreground/20 hover:shadow-md",
        className,
      )}
    >
      {definition.hasTarget ? (
        <Handle
          type="target"
          position={Position.Top}
          isConnectable={connectable}
          className={HANDLE_CLASS}
        />
      ) : null}
      <div className="flex items-center gap-2.5 px-3 pt-3 pb-2.5">
        <NodeIconTile type={data.type} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm leading-tight font-medium">
            {data.label}
          </p>
          <p className="truncate font-mono text-[0.68rem] text-muted-foreground">
            {data.key ?? definition.category}
          </p>
        </div>
        {badge}
      </div>
      <div className="border-t px-3 py-2">
        <p
          className={cn(
            "line-clamp-2 text-xs text-muted-foreground",
            summary.mono && "font-mono text-[0.7rem] break-all",
            summary.warning &&
              "flex items-center gap-1.5 text-amber-600 dark:text-amber-400",
          )}
        >
          {summary.warning ? <CircleAlertIcon className="size-3.5 shrink-0" /> : null}
          {summary.text}
        </p>
      </div>
      {isCondition ? (
        <div className="grid grid-cols-2 border-t py-1.5 pb-2 text-center text-[0.65rem] font-medium text-muted-foreground">
          {BRANCHES.map((branch) => (
            <span key={branch.id}>
              {branch.label}
              <Handle
                id={branch.id}
                type="source"
                position={Position.Bottom}
                isConnectable={connectable}
                className={cn(HANDLE_CLASS, branch.className)}
                style={{ left: branch.left }}
              />
            </span>
          ))}
        </div>
      ) : definition.hasSource ? (
        <Handle
          type="source"
          position={Position.Bottom}
          isConnectable={connectable}
          className={HANDLE_CLASS}
        />
      ) : null}
    </div>
  );
};

export const BaseNode = ({ id, data, selected }: NodeProps) => {
  const actions = useNodeActions();
  const nodeData = data as WorkflowNodeData;
  const card = <NodeCard data={nodeData} selected={selected} />;

  if (!actions) {
    return card;
  }

  // The menu closes on pointerup, so the trailing click lands on whatever node is
  // underneath and selects it; run the action after that click instead.
  const afterClick = (action: (nodeId: string) => void) => () => {
    window.setTimeout(() => action(id), 0);
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div>{card}</div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-48">
        <ContextMenuItem onSelect={afterClick(actions.configure)}>
          <SlidersHorizontalIcon />
          Configure
        </ContextMenuItem>
        <ContextMenuItem
          disabled={isTriggerNodeType(nodeData.type)}
          onSelect={afterClick(actions.duplicate)}
        >
          <CopyIcon />
          Duplicate
        </ContextMenuItem>
        <ContextMenuItem onSelect={afterClick(actions.disconnect)}>
          <UnplugIcon />
          Remove connections
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive" onSelect={afterClick(actions.remove)}>
          <Trash2Icon />
          Delete
          <ContextMenuShortcut>⌫</ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
};
