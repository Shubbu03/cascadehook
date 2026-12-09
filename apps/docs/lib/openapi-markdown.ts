import { apiOrigin } from "./examples";

type Schema = {
  $ref?: string;
  type?: string | string[];
  format?: string;
  enum?: unknown[];
  items?: Schema;
  properties?: Record<string, Schema>;
  required?: string[];
  description?: string;
  default?: unknown;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  minItems?: number;
  maxItems?: number;
};

type Parameter = { $ref?: string; name: string; in: string; required?: boolean; description?: string; schema?: Schema };
type Media = { schema?: Schema; example?: unknown };
type Response = { $ref?: string; description?: string; content?: Record<string, Media> };
type Operation = {
  summary?: string;
  description?: string;
  parameters?: Parameter[];
  requestBody?: { required?: boolean; content?: Record<string, Media> };
  responses?: Record<string, Response>;
  "x-required-scope"?: string;
};
type PathItem = { parameters?: Parameter[] } & Record<string, Operation | Parameter[] | undefined>;
type Document = { paths?: Record<string, PathItem>; components?: Record<string, Record<string, unknown>> };

function resolve<T extends { $ref?: string }>(doc: Document, value: T): T {
  if (!value.$ref) return value;
  const [, , group, name] = value.$ref.split("/");
  const target = doc.components?.[group]?.[name] as T | undefined;
  if (!target) throw new Error(`Unresolved OpenAPI reference ${value.$ref}`);
  return resolve(doc, target);
}

function refName(schema: Schema) {
  return schema.$ref?.split("/").pop();
}

function cell(text: string) {
  return text.replace(/\|/g, "\\|").replace(/\s*\n\s*/g, " ");
}

function typeLabel(doc: Document, schema: Schema): string {
  const name = refName(schema);
  const resolved = resolve(doc, schema);
  if (name && resolved.type === "object") return name;
  if (resolved.enum) return resolved.enum.map((value) => `\`${String(value)}\``).join(", ");
  const types = Array.isArray(resolved.type) ? resolved.type : [resolved.type ?? "any"];
  return types
    .map((type) => {
      if (type === "array" && resolved.items) return `array of ${typeLabel(doc, resolved.items)}`;
      if (type === "string" && resolved.format) return `string (${resolved.format})`;
      return type;
    })
    .join(" or ");
}

function range(min: number | undefined, max: number | undefined, unit: string) {
  if (min !== undefined && max !== undefined) return `${min}–${max}${unit}`;
  if (min !== undefined) return `min ${min}${unit}`;
  return max !== undefined ? `max ${max}${unit}` : "";
}

function constraints(schema: Schema) {
  const out: string[] = [];
  if (schema.default !== undefined) out.push(`default ${JSON.stringify(schema.default)}`);
  out.push(range(schema.minimum, schema.maximum, ""));
  out.push(range(schema.minLength, schema.maxLength, " chars"));
  out.push(range(schema.minItems, schema.maxItems, " items"));
  if (schema.pattern && !schema.format) out.push(`pattern \`${schema.pattern}\``);
  return out.filter(Boolean).join(", ");
}

function describe(doc: Document, schema: Schema) {
  const resolved = resolve(doc, schema);
  const items = resolved.items && resolve(doc, resolved.items).type !== "object" ? constraints(resolve(doc, resolved.items)) : "";
  const limits = [constraints(resolved), items && `each ${items}`].filter(Boolean).join(", ");
  return [resolved.description, limits].filter(Boolean).join(" ");
}

// Field tables go one level deep; nested object schemas are listed once below the table that uses them.
function fieldTable(doc: Document, schema: Schema, nested: Map<string, Schema>) {
  const resolved = resolve(doc, schema);
  const properties = Object.entries(resolved.properties ?? {});
  if (properties.length === 0) return "";
  const required = new Set(resolved.required ?? []);
  const rows = properties.map(([field, property]) => {
    const target = property.items ?? property;
    const name = refName(target);
    if (name && resolve(doc, target).type === "object") nested.set(name, target);
    return `| \`${field}\` | ${cell(typeLabel(doc, property))} | ${required.has(field) ? "yes" : "no"} | ${cell(describe(doc, property))} |`;
  });
  return ["| Field | Type | Required | Description |", "| --- | --- | --- | --- |", ...rows].join("\n");
}

function json(value: unknown) {
  return "```json\n" + JSON.stringify(value, null, 2) + "\n```";
}

function curl(method: string, path: string, parameters: Parameter[], body: unknown) {
  const url = apiOrigin() + path.replace(/\{([^}]+)\}/g, (_match, name: string) => name.toUpperCase());
  const lines = [method === "get" ? `curl ${url}` : method === "head" ? `curl -I ${url}` : `curl -X ${method.toUpperCase()} ${url}`];
  lines.push('  -H "Authorization: Bearer $CASCADEHOOK_API_KEY"');
  for (const parameter of parameters) {
    if (parameter.in === "header" && parameter.required) {
      lines.push(`  -H "${parameter.name}: YOUR_${parameter.name.toUpperCase().replace(/-/g, "_")}"`);
    }
  }
  if (body !== undefined) {
    lines.push('  -H "Content-Type: application/json"');
    lines.push(`  -d '${JSON.stringify(body)}'`);
  }
  return "```bash\n" + lines.join(" \\\n") + "\n```";
}

// Accepts the bundled schema from fumadocs-openapi, whose types are stricter than this reader needs.
export function operationMarkdown(schema: object, path: string, method: string) {
  const doc = schema as Document;
  const item = doc.paths?.[path];
  const operation = item?.[method] as Operation | undefined;
  if (!item || !operation) throw new Error(`OpenAPI operation ${method.toUpperCase()} ${path} is missing.`);

  const parameters = [...(item.parameters ?? []), ...(operation.parameters ?? [])].map((parameter) => resolve(doc, parameter));
  const request = operation.requestBody?.content?.["application/json"];
  const nested = new Map<string, Schema>();
  const out: string[] = [`\`${method.toUpperCase()} ${apiOrigin()}${path}\``];

  if (operation.description) out.push(operation.description);
  const scope = operation["x-required-scope"];
  if (scope) out.push(`Required API key scope: \`${scope}\`${scope === "full" ? "" : " or `full`"}.`);

  if (parameters.length > 0) {
    out.push(
      "## Parameters",
      [
        "| Name | In | Required | Type | Description |",
        "| --- | --- | --- | --- | --- |",
        ...parameters.map((parameter) => {
          const schema = parameter.schema ?? {};
          const text = [parameter.description, constraints(resolve(doc, schema))].filter(Boolean).join(" ");
          return `| \`${parameter.name}\` | ${parameter.in} | ${parameter.required ? "yes" : "no"} | ${cell(typeLabel(doc, schema))} | ${cell(text)} |`;
        }),
      ].join("\n"),
    );
  }

  if (request?.schema) {
    out.push("## Request body", fieldTable(doc, request.schema, nested));
    const description = resolve(doc, request.schema).description;
    if (description) out.push(description);
  } else if (method === "post") {
    out.push("## Request body", "Send no body.");
  }

  out.push("## Example request", curl(method, path, parameters, request?.example));

  out.push("## Responses");
  for (const [status, value] of Object.entries(operation.responses ?? {})) {
    if (status === "default") {
      out.push("Errors return `application/problem+json` with a stable `code`. See [errors and pagination](/docs/api/errors-pagination).");
      continue;
    }
    const response = resolve(doc, value);
    out.push(`### ${status}`);
    if (response.description) out.push(response.description);
    const media = response.content?.["application/json"];
    if (media?.schema) {
      const table = fieldTable(doc, media.schema, nested);
      if (table) out.push(table);
    }
    if (media?.example !== undefined) out.push(json(media.example));
  }

  for (const [name, schema] of nested) {
    const table = fieldTable(doc, schema, new Map());
    if (table) out.push(`### ${name}`, table);
  }

  out.push(`The full contract is in the [OpenAPI schema](/openapi.json).`);
  return out.join("\n\n");
}
