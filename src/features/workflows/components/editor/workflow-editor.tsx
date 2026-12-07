"use client";

import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { notFound, useRouter } from "next/navigation";
import { toast } from "sonner";

import { TooltipProvider } from "@/components/ui/tooltip";
import { usePlanErrorToast } from "@/features/subscriptions/hooks/use-plan-error-toast";

import {
  createsCycle,
  createWorkflowNode,
  parseWorkflowEdges,
  parseWorkflowNodes,
  type WorkflowEdge,
  type WorkflowNode,
} from "../../lib/graph";
import { getNodeKey, nextNodeKey, withNodeKeys } from "../../lib/node-keys";
import {
  createNodeData,
  isTriggerNodeType,
  NODE_DEFINITIONS,
  type NodeType,
  WORKFLOW_NODE_TYPE,
} from "../../lib/node-types";
import {
  useSuspenseWorkflow,
  useUpdateWorkflowGraph,
} from "../../hooks/use-workflow";
import { useExecuteWorkflow } from "../../hooks/use-execute-workflow";
import { useUndoRedo } from "../../hooks/use-undo-redo";
import type { WorkflowNodeData } from "../../lib/node-types";
import { BaseNode } from "./base-node";
import { EditorHeader } from "./editor-header";
import { type NodeActions, NodeActionsProvider } from "./node-actions-context";
import { NodeConfigPanel } from "./node-config-panel";
import { NODE_DRAG_TYPE, NodeSelector } from "./node-selector";

const nodeTypes = {
  [WORKFLOW_NODE_TYPE]: BaseNode,
};

type WorkflowEditorProps = {
  workflowId: string;
};

const isSignificantNodeChange = (changes: NodeChange<WorkflowNode>[]) =>
  changes.some(
    (change) =>
      change.type === "add" ||
      change.type === "remove" ||
      (change.type === "position" &&
        "dragging" in change &&
        change.dragging === false),
  );

const isSignificantEdgeChange = (changes: EdgeChange<WorkflowEdge>[]) =>
  changes.some((change) => change.type === "add" || change.type === "remove");

const WorkflowEditorCanvas = ({ workflowId }: WorkflowEditorProps) => {
  const { data: workflow } = useSuspenseWorkflow(workflowId);
  const updateGraph = useUpdateWorkflowGraph();
  const { screenToFlowPosition } = useReactFlow();

  if (!workflow) {
    notFound();
  }

  const initialNodes = useMemo(
    () => withNodeKeys(parseWorkflowNodes(workflow.nodes)),
    [workflow.nodes],
  );
  const initialEdges = useMemo(
    () => parseWorkflowEdges(workflow.edges),
    [workflow.edges],
  );

  const [nodes, setNodes, onNodesChangeInternal] =
    useNodesState<WorkflowNode>(initialNodes);
  const [edges, setEdges, onEdgesChangeInternal] =
    useEdgesState<WorkflowEdge>(initialEdges);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">(
    "saved",
  );
  const skipSaveRef = useRef(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  const executeWorkflow = useExecuteWorkflow();
  const showError = usePlanErrorToast();
  const router = useRouter();

  const { takeSnapshot, undo, redo, canUndo, canRedo } = useUndoRedo(
    nodes,
    edges,
    setNodes,
    setEdges,
  );

  const onNodesChange = useCallback(
    (changes: NodeChange<WorkflowNode>[]) => {
      if (isSignificantNodeChange(changes)) {
        takeSnapshot();
      }
      onNodesChangeInternal(changes);
    },
    [onNodesChangeInternal, takeSnapshot],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange<WorkflowEdge>[]) => {
      if (isSignificantEdgeChange(changes)) {
        takeSnapshot();
      }
      onEdgesChangeInternal(changes);
    },
    [onEdgesChangeInternal, takeSnapshot],
  );

  useEffect(() => {
    if (skipSaveRef.current) {
      skipSaveRef.current = false;
      return;
    }

    setSaveStatus("unsaved");

    const timer = window.setTimeout(() => {
      setSaveStatus("saving");
      updateGraph.mutate(
        {
          id: workflowId,
          nodes: nodes.map((node) => ({
            ...node,
            type: node.type ?? WORKFLOW_NODE_TYPE,
          })),
          edges,
        },
        {
          onSuccess: () => setSaveStatus("saved"),
          onError: (error) => {
            setSaveStatus("unsaved");
            toast.error(error.message);
          },
        },
      );
    }, 800);

    return () => window.clearTimeout(timer);
  }, [nodes, edges, workflowId, updateGraph.mutate]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const isTyping =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if (isTyping) {
        return;
      }

      const isMod = event.ctrlKey || event.metaKey;

      if (isMod && event.key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
        return;
      }

      if (
        isMod &&
        (event.key.toLowerCase() === "y" ||
          (event.key.toLowerCase() === "z" && event.shiftKey))
      ) {
        event.preventDefault();
        redo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [undo, redo]);

  const isValidConnection = useCallback(
    (connection: Connection | WorkflowEdge) => !createsCycle(connection, edges),
    [edges],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (createsCycle(connection, edges)) {
        toast.error("Loops aren't supported yet");
        return;
      }
      takeSnapshot();
      setEdges((current) => addEdge(connection, current));
    },
    [edges, setEdges, takeSnapshot],
  );

  const hasTrigger = useMemo(
    () => nodes.some((node) => isTriggerNodeType(node.data.type)),
    [nodes],
  );

  const handleAddNode = useCallback(
    (type: NodeType, position?: { x: number; y: number }) => {
      const triggerExists = nodes.some((node) =>
        isTriggerNodeType(node.data.type),
      );

      if (isTriggerNodeType(type) && triggerExists) {
        toast.error("Only one trigger node is allowed per workflow");
        return;
      }

      takeSnapshot();

      const nextPosition =
        position ??
        screenToFlowPosition({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });

      const newNode = createWorkflowNode(type, nextPosition, {
        ...createNodeData(type),
        key: nextNodeKey(type, nodes.map(getNodeKey)),
      });

      setNodes((current) => [
        ...current.map((node) => ({ ...node, selected: false })),
        { ...newNode, selected: true },
      ]);
      setSelectedNodeId(newNode.id);
    },
    [nodes, screenToFlowPosition, setNodes, takeSnapshot],
  );

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData(NODE_DRAG_TYPE);

      if (!(type in NODE_DEFINITIONS)) {
        return;
      }

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      handleAddNode(type as NodeType, {
        x: position.x - 128,
        y: position.y - 40,
      });
    },
    [handleAddNode, screenToFlowPosition],
  );

  const handleUpdateNode = useCallback(
    (
      nodeId: string,
      data: WorkflowNodeData,
      options?: { recordHistory?: boolean },
    ) => {
      if (options?.recordHistory) {
        takeSnapshot();
      }
      setNodes((current) =>
        current.map((node) => (node.id === nodeId ? { ...node, data } : node)),
      );
    },
    [setNodes, takeSnapshot],
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      takeSnapshot();
      setNodes((current) => current.filter((node) => node.id !== nodeId));
      setEdges((current) =>
        current.filter(
          (edge) => edge.source !== nodeId && edge.target !== nodeId,
        ),
      );
      setSelectedNodeId(null);
    },
    [setNodes, setEdges, takeSnapshot],
  );

  const nodeActions = useMemo<NodeActions>(
    () => ({
      configure: (nodeId) => {
        setNodes((current) =>
          current.map((node) => ({ ...node, selected: node.id === nodeId })),
        );
        setSelectedNodeId(nodeId);
      },
      duplicate: (nodeId) => {
        const source = nodes.find((node) => node.id === nodeId);
        if (!source || isTriggerNodeType(source.data.type)) {
          return;
        }
        takeSnapshot();
        const copy = createWorkflowNode(
          source.data.type,
          { x: source.position.x + 40, y: source.position.y + 40 },
          {
            ...source.data,
            config: structuredClone(source.data.config),
            key: nextNodeKey(source.data.type, nodes.map(getNodeKey)),
          },
        );
        setNodes((current) => [
          ...current.map((node) => ({ ...node, selected: false })),
          { ...copy, selected: true },
        ]);
        setSelectedNodeId(copy.id);
      },
      disconnect: (nodeId) => {
        takeSnapshot();
        setEdges((current) =>
          current.filter(
            (edge) => edge.source !== nodeId && edge.target !== nodeId,
          ),
        );
      },
      remove: handleDeleteNode,
    }),
    [nodes, setNodes, setEdges, takeSnapshot, handleDeleteNode],
  );

  const onSelectionChange = useCallback(
    ({ nodes: selectedNodes }: { nodes: WorkflowNode[] }) => {
      setSelectedNodeId(
        selectedNodes.length === 1 ? selectedNodes[0].id : null,
      );
    },
    [],
  );

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <EditorHeader
        workflowId={workflowId}
        workflowName={workflow.name}
        saveStatus={saveStatus}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onRun={() => {
          if (!hasTrigger) {
            toast.error("Add a trigger node to run this workflow");
            return;
          }

          executeWorkflow.mutate(
            { workflowId },
            {
              onSuccess: (execution) => {
                toast.success("Workflow run started");
                router.push(`/executions/${execution.id}`);
              },
              onError: (error) => showError(error.message),
            },
          );
        }}
        isRunning={executeWorkflow.isPending}
      />
      <div className="flex min-h-0 flex-1">
        <NodeSelector
          onSelect={handleAddNode}
          disabled={updateGraph.isPending}
          hasTrigger={hasTrigger}
        />
        <div className="relative h-full min-h-0 flex-1">
          <NodeActionsProvider value={nodeActions}>
            <ReactFlow
              className="h-full w-full bg-muted/40"
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              isValidConnection={isValidConnection}
              onDragOver={onDragOver}
              onDrop={onDrop}
              onSelectionChange={onSelectionChange}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.35, maxZoom: 1 }}
              minZoom={0.25}
              maxZoom={1.5}
              proOptions={{ hideAttribution: true }}
              deleteKeyCode={["Backspace", "Delete"]}
              multiSelectionKeyCode={null}
            >
              <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
              <Controls
                showInteractive={false}
                className="overflow-hidden rounded-lg border border-border bg-background shadow-sm"
              />
              <MiniMap
                pannable
                zoomable
                bgColor="var(--background)"
                nodeColor="var(--muted-foreground)"
                maskColor="color-mix(in oklch, var(--foreground) 6%, transparent)"
                className="overflow-hidden rounded-lg border border-border shadow-sm"
              />
            </ReactFlow>
          </NodeActionsProvider>
        </div>
        <NodeConfigPanel
          workflowId={workflowId}
          webhookSecret={workflow.webhookSecret}
          selectedNode={selectedNode}
          nodes={nodes}
          edges={edges}
          onUpdate={handleUpdateNode}
          onDelete={handleDeleteNode}
        />
      </div>
    </div>
  );
};

export const WorkflowEditor = ({ workflowId }: WorkflowEditorProps) => {
  return (
    <TooltipProvider>
      <ReactFlowProvider>
        <WorkflowEditorCanvas workflowId={workflowId} />
      </ReactFlowProvider>
    </TooltipProvider>
  );
};
