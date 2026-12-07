"use client";

import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

import {
  getNodesByCategory,
  isTriggerNodeType,
  NODE_CATEGORIES,
  type NodeType,
} from "../../lib/node-types";
import { NodeIconTile } from "../node-icon-tile";

export const NODE_DRAG_TYPE = "application/reactflow";

type NodeSelectorProps = {
  onSelect: (type: NodeType) => void;
  disabled?: boolean;
  hasTrigger?: boolean;
};

export const NodeSelector = ({
  onSelect,
  disabled,
  hasTrigger = false,
}: NodeSelectorProps) => {
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r bg-background">
      <div className="border-b px-3 py-2">
        <h2 className="text-sm font-medium">Nodes</h2>
        <p className="text-xs text-muted-foreground">Drag onto the canvas</p>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-3 p-2">
          {NODE_CATEGORIES.map((category) => {
            const nodes = getNodesByCategory(category);

            if (nodes.length === 0) {
              return null;
            }

            return (
              <div key={category} className="flex flex-col gap-0.5">
                <p className="px-2 py-1 text-[0.625rem] font-medium tracking-wide text-muted-foreground uppercase">
                  {category}
                </p>
                {nodes.map((node) => {
                  const unavailable =
                    disabled || (hasTrigger && isTriggerNodeType(node.type));

                  return (
                    <Item
                      key={node.type}
                      size="xs"
                      role="button"
                      tabIndex={unavailable ? -1 : 0}
                      draggable={!unavailable}
                      onDragStart={(event) => {
                        event.dataTransfer.setData(NODE_DRAG_TYPE, node.type);
                        event.dataTransfer.effectAllowed = "move";
                      }}
                      onClick={() => {
                        if (!unavailable) {
                          onSelect(node.type);
                        }
                      }}
                      className={cn(
                        "cursor-grab active:cursor-grabbing",
                        unavailable && "pointer-events-none opacity-40",
                      )}
                    >
                      <ItemMedia>
                        <NodeIconTile type={node.type} />
                      </ItemMedia>
                      <ItemContent>
                        <ItemTitle>{node.label}</ItemTitle>
                        <ItemDescription className="line-clamp-1">
                          {node.description}
                        </ItemDescription>
                      </ItemContent>
                    </Item>
                  );
                })}
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </aside>
  );
};
