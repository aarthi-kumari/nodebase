"use client";

import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  CONDITION_OPERATORS,
  type ConditionConfig,
  type ConditionOperator,
} from "../../../lib/node-types";
import { TemplateField } from "./template-field";
import type { NodeSettingsProps } from "./types";

export const ConditionSettings = ({
  config,
  onChange,
  variables,
}: NodeSettingsProps) => {
  const condition = config.condition ?? {};
  const operator = condition.operator ?? "contains";
  const needsRight =
    CONDITION_OPERATORS.find((item) => item.value === operator)?.needsRight ?? true;

  const update = (patch: Partial<ConditionConfig>) =>
    onChange({ condition: { ...condition, ...patch } });

  return (
    <FieldGroup>
      <TemplateField
        id="condition-left"
        label="Value"
        value={condition.left ?? ""}
        onChange={(left) => update({ left })}
        variables={variables}
        placeholder="{{http.error}}"
      />
      <Field>
        <FieldLabel htmlFor="condition-operator">Operator</FieldLabel>
        <Select
          value={operator}
          onValueChange={(value) => update({ operator: value as ConditionOperator })}
        >
          <SelectTrigger id="condition-operator" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CONDITION_OPERATORS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {needsRight ? (
        <TemplateField
          id="condition-right"
          label="Compare to"
          value={condition.right ?? ""}
          onChange={(right) => update({ right })}
          variables={variables}
          placeholder="error"
        />
      ) : null}
      <FieldDescription>
        Connect the <span className="font-medium text-foreground">True</span> and{" "}
        <span className="font-medium text-foreground">False</span> handles to
        choose what runs next. &ldquo;Contains&rdquo; ignores case.
      </FieldDescription>
    </FieldGroup>
  );
};
