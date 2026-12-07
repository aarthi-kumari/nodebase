"use client";

import { useMemo, useRef } from "react";

import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupTextarea,
} from "@/components/ui/input-group";

import type { TemplateVariableGroup } from "../../../lib/template-variables";
import { getReferencedKey, getTemplateReferences } from "../../../lib/templates";
import { VariablePicker } from "./variable-picker";

type TemplateFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  variables: TemplateVariableGroup[];
  placeholder?: string;
  description?: string;
  multiline?: boolean;
  rows?: number;
};

/** Text input that accepts `{{key.path}}` references to upstream step outputs. */
export const TemplateField = ({
  id,
  label,
  value,
  onChange,
  variables,
  placeholder,
  description,
  multiline = false,
  rows = 4,
}: TemplateFieldProps) => {
  const controlRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  // Last caret position; null until the user focuses the field, so inserts append.
  const caretRef = useRef<{ start: number; end: number } | null>(null);

  const unknownReferences = useMemo(() => {
    const available = new Set(variables.map((group) => group.nodeKey));
    return getTemplateReferences(value).filter(
      (reference) => !available.has(getReferencedKey(reference)),
    );
  }, [value, variables]);

  const insertToken = (token: string) => {
    const control = controlRef.current;
    const { start, end } = caretRef.current ?? { start: value.length, end: value.length };
    const caret = start + token.length;
    onChange(`${value.slice(0, start)}${token}${value.slice(end)}`);
    caretRef.current = { start: caret, end: caret };

    requestAnimationFrame(() => {
      control?.focus();
      control?.setSelectionRange(caret, caret);
    });
  };

  const rememberCaret = (event: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => {
    const { selectionStart, selectionEnd } = event.currentTarget;
    if (selectionStart !== null && selectionEnd !== null) {
      caretRef.current = { start: selectionStart, end: selectionEnd };
    }
  };

  const isInvalid = unknownReferences.length > 0;
  const controlProps = {
    id,
    ref: controlRef,
    value,
    placeholder,
    "aria-invalid": isInvalid,
    className: "font-mono text-xs",
    onSelect: rememberCaret,
  };

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup>
        {multiline ? (
          <InputGroupTextarea
            {...controlProps}
            rows={rows}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : (
          <InputGroupInput
            {...controlProps}
            onChange={(event) => onChange(event.target.value)}
          />
        )}
        <InputGroupAddon align={multiline ? "block-end" : "inline-end"}>
          <VariablePicker groups={variables} onInsert={insertToken} />
        </InputGroupAddon>
      </InputGroup>
      {isInvalid ? (
        <FieldDescription className="text-destructive">
          Not available here: {unknownReferences.map((ref) => `{{${ref}}}`).join(", ")}.
          Only steps connected above this one can be referenced.
        </FieldDescription>
      ) : description ? (
        <FieldDescription>{description}</FieldDescription>
      ) : null}
    </Field>
  );
};
