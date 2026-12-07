"use client";

import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { NodeType } from "../../../lib/node-types";
import { TemplateField } from "./template-field";
import type { NodeSettingsProps } from "./types";

type MessageSettingsProps = NodeSettingsProps & {
  nodeType: NodeType.DISCORD | NodeType.SLACK;
};

export const MessageSettings = ({
  nodeType,
  config,
  onChange,
  variables,
}: MessageSettingsProps) => (
  <FieldGroup>
    <TemplateField
      id="message-content"
      label="Message"
      value={config.message ?? ""}
      onChange={(message) => onChange({ message })}
      variables={variables}
      placeholder="New signup: {{trigger.body.email}}"
      description="Leave empty to send the previous step's output."
      multiline
    />
    <Field>
      <FieldLabel htmlFor="webhook-url">Webhook URL</FieldLabel>
      <Input
        id="webhook-url"
        value={config.webhookUrl ?? ""}
        onChange={(event) => onChange({ webhookUrl: event.target.value })}
        placeholder={
          nodeType === NodeType.DISCORD
            ? "https://discord.com/api/webhooks/..."
            : "https://hooks.slack.com/services/..."
        }
      />
      <FieldDescription>Not needed when a credential is selected.</FieldDescription>
    </Field>
  </FieldGroup>
);
