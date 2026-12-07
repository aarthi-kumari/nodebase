"use client";

import { BracesIcon } from "lucide-react";
import { useState } from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { InputGroupButton } from "@/components/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import type { TemplateVariableGroup } from "../../../lib/template-variables";
import { NodeIconTile } from "../../node-icon-tile";

type VariablePickerProps = {
  groups: TemplateVariableGroup[];
  onInsert: (token: string) => void;
};

export const VariablePicker = ({ groups, onInsert }: VariablePickerProps) => {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <InputGroupButton size="xs" aria-label="Insert variable">
          <BracesIcon data-icon="inline-start" />
          Variable
        </InputGroupButton>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-0">
        <Command>
          <CommandInput placeholder="Search outputs..." />
          <CommandList>
            <CommandEmpty>
              {groups.length === 0
                ? "Connect a step above this one to use its output."
                : "No matching outputs."}
            </CommandEmpty>
            {groups.map((group) => (
              <CommandGroup key={group.nodeId} heading={group.nodeLabel}>
                {group.variables.map((variable) => (
                  <CommandItem
                    key={variable.token}
                    value={`${group.nodeLabel} ${variable.token} ${variable.description}`}
                    onSelect={() => {
                      onInsert(variable.token);
                      setOpen(false);
                    }}
                  >
                    <NodeIconTile type={group.nodeType} size="sm" />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate font-mono text-xs">
                        {variable.token}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {variable.description}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
