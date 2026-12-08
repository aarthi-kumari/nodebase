"use client";

import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import type { WorkflowNodeConfig } from "../../../lib/node-types";
import { TemplateField } from "./template-field";
import type { NodeSettingsProps } from "./types";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

export const HttpSettings = ({ config, onChange, variables }: NodeSettingsProps) => {
  const method = config.method ?? "GET";

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="http-method">Method</FieldLabel>
        <Select
          value={method}
          onValueChange={(value) =>
            onChange({ method: value as WorkflowNodeConfig["method"] })
          }
        >
          <SelectTrigger id="http-method" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {METHODS.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <TemplateField
        id="http-url"
        label="URL"
        value={config.url ?? ""}
        onChange={(url) => onChange({ url })}
        variables={variables}
        placeholder="https://api.example.com/users/{{trigger.body.id}}"
      />
      {method !== "GET" ? (
        <TemplateField
          id="http-body"
          label="Body"
          value={config.body ?? ""}
          onChange={(body) => onChange({ body })}
          variables={variables}
          placeholder={'{ "summary": "{{groq.text}}" }'}
          description="Sent as JSON when it parses as JSON, otherwise as plain text."
          multiline
        />
      ) : null}
    </FieldGroup>
  );
};
