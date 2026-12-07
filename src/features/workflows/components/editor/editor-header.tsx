"use client";

import {
  ArrowLeftIcon,
  Loader2Icon,
  PlayIcon,
  Redo2Icon,
  Undo2Icon,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { WorkflowNameInput } from "./workflow-name-input";

type EditorHeaderProps = {
  workflowId: string;
  workflowName: string;
  saveStatus: "saved" | "saving" | "unsaved";
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onRun?: () => void;
  isRunning?: boolean;
};

export const EditorHeader = ({
  workflowId,
  workflowName,
  saveStatus,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onRun,
  isRunning = false,
}: EditorHeaderProps) => {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b bg-background px-3">
      <div className="flex min-w-0 items-center gap-1">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/workflows">
            <ArrowLeftIcon />
            <span className="sr-only">Back to workflows</span>
          </Link>
        </Button>
        <WorkflowNameInput
          workflowId={workflowId}
          name={workflowName}
          className="max-w-xs"
        />
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button onClick={onRun} disabled={isRunning} size="sm">
          {isRunning ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            <PlayIcon />
          )}
          Run
        </Button>
        <ButtonGroup>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                onClick={onUndo}
                disabled={!canUndo}
                aria-label="Undo"
              >
                <Undo2Icon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Undo</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                onClick={onRedo}
                disabled={!canRedo}
                aria-label="Redo"
              >
                <Redo2Icon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Redo</TooltipContent>
          </Tooltip>
        </ButtonGroup>
        <SaveStatusIndicator status={saveStatus} />
      </div>
    </header>
  );
};

const SaveStatusIndicator = ({
  status,
}: {
  status: EditorHeaderProps["saveStatus"];
}) => {
  if (status === "saving") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Loader2Icon className="size-3.5 animate-spin" />
        Saving...
      </span>
    );
  }

  if (status === "unsaved") {
    return (
      <span className="text-xs text-muted-foreground">Unsaved changes</span>
    );
  }

  return <span className="text-xs text-muted-foreground">Saved</span>;
};
