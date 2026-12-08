/** Outputs of completed steps, keyed by node key (e.g. `trigger`, `groq`). */
export type TemplateScope = Record<string, unknown>;

const TEMPLATE_PATTERN = /\{\{\s*([^{}]+?)\s*\}\}/g;

/** Splits `body.items[0].name` into `["body", "items", "0", "name"]`. */
const toPathSegments = (path: string) =>
  path
    .replace(/\[(\w+)\]/g, ".$1")
    .split(".")
    .filter(Boolean);

export const getValueAtPath = (source: unknown, path: string): unknown => {
  let current = source;

  for (const segment of toPathSegments(path)) {
    if (current === null || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }

  return current;
};

export const stringifyTemplateValue = (value: unknown): string => {
  if (value === undefined || value === null) {
    return "";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value, null, 2);
};

export const resolveTemplateReference = (
  reference: string,
  scope: TemplateScope,
) => {
  const [key, ...rest] = toPathSegments(reference);
  if (!key || !(key in scope)) {
    return undefined;
  }
  return rest.length === 0 ? scope[key] : getValueAtPath(scope[key], rest.join("."));
};

/** Replaces every `{{key.path}}` with the matching step output. Unknown references render as empty strings. */
export const renderTemplate = (template: string, scope: TemplateScope) =>
  template.replace(TEMPLATE_PATTERN, (_match, reference: string) =>
    stringifyTemplateValue(resolveTemplateReference(reference, scope)),
  );

export const getTemplateReferences = (template: string) =>
  Array.from(template.matchAll(TEMPLATE_PATTERN), (match) => match[1].trim());

export const getReferencedKey = (reference: string) =>
  toPathSegments(reference)[0] ?? "";

export const formatTemplateReference = (key: string, path?: string) =>
  path ? `{{${key}.${path}}}` : `{{${key}}}`;
