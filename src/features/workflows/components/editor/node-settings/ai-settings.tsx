"use client";

import { TemplateField } from "./template-field";
import type { NodeSettingsProps } from "./types";

export const AiSettings = ({ config, onChange, variables }: NodeSettingsProps) => (
  <TemplateField
    id="ai-prompt"
    label="Prompt"
    value={config.prompt ?? ""}
    onChange={(prompt) => onChange({ prompt })}
    variables={variables}
    placeholder="Summarize this in one line: {{trigger.body}}"
    description="Leave empty to use the previous step's output."
    multiline
    rows={5}
  />
);
