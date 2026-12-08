"use client";

import { createContext, useContext } from "react";

export type NodeActions = {
  configure: (nodeId: string) => void;
  duplicate: (nodeId: string) => void;
  disconnect: (nodeId: string) => void;
  remove: (nodeId: string) => void;
};

const NodeActionsContext = createContext<NodeActions | null>(null);

export const NodeActionsProvider = NodeActionsContext.Provider;

/** Null outside the editor (e.g. the read-only run canvas), where nodes have no actions. */
export const useNodeActions = () => useContext(NodeActionsContext);
