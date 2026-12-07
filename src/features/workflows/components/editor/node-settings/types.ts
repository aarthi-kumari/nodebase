import type { WorkflowNodeConfig } from "../../../lib/node-types";
import type { TemplateVariableGroup } from "../../../lib/template-variables";

export type NodeSettingsProps = {
  config: WorkflowNodeConfig;
  onChange: (patch: Partial<WorkflowNodeConfig>) => void;
  variables: TemplateVariableGroup[];
};
