"use client";

import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";

import type { NodeSettingsProps } from "./types";

export const ErrorHandlingSettings = ({
  config,
  onChange,
}: Pick<NodeSettingsProps, "config" | "onChange">) => (
  <Field orientation="horizontal">
    <FieldContent>
      <FieldLabel htmlFor="continue-on-error">Continue on error</FieldLabel>
      <FieldDescription>
        Keep the run going and expose the message as an <code>error</code> output.
      </FieldDescription>
    </FieldContent>
    <Switch
      id="continue-on-error"
      checked={config.continueOnError ?? false}
      onCheckedChange={(checked) => onChange({ continueOnError: checked })}
    />
  </Field>
);
