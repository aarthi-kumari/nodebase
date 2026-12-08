import type { ConditionConfig, ConditionOperator } from "../node-types";
import { renderTemplate } from "../templates";
import type { NodeExecutionContext } from "./types";

const EMPTY_VALUES = new Set(["", "null", "undefined", "[]", "{}"]);

const toNumber = (value: string, side: string) => {
  const parsed = Number(value.trim());
  if (value.trim() === "" || Number.isNaN(parsed)) {
    throw new Error(`Condition: ${side} value "${value}" is not a number.`);
  }
  return parsed;
};

export const evaluateCondition = (
  operator: ConditionOperator,
  value: string,
  compareTo: string,
): boolean => {
  switch (operator) {
    case "contains":
      return value.toLowerCase().includes(compareTo.toLowerCase());
    case "not_contains":
      return !value.toLowerCase().includes(compareTo.toLowerCase());
    case "equals":
      return value.trim() === compareTo.trim();
    case "not_equals":
      return value.trim() !== compareTo.trim();
    case "greater_than":
      return toNumber(value, "left") > toNumber(compareTo, "right");
    case "less_than":
      return toNumber(value, "left") < toNumber(compareTo, "right");
    case "is_empty":
      return EMPTY_VALUES.has(value.trim());
    case "is_not_empty":
      return !EMPTY_VALUES.has(value.trim());
    default: {
      const exhaustive: never = operator;
      throw new Error(`Unsupported operator: ${exhaustive}`);
    }
  }
};

export const executeCondition = (
  condition: ConditionConfig | undefined,
  context: NodeExecutionContext,
) => {
  const operator = condition?.operator ?? "contains";
  const value = renderTemplate(condition?.left ?? "", context.scope);
  const compareTo = renderTemplate(condition?.right ?? "", context.scope);

  context.recordInput({ value, operator, compareTo });

  return { result: evaluateCondition(operator, value, compareTo), value };
};
