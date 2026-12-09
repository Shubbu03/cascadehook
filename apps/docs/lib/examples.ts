import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { apiBaseURL } from "./api-schema";

export const receiverFiles = ["receiver-core.mjs", "node-receiver.mjs", "bun-receiver.mjs"] as const;
export type ReceiverFile = (typeof receiverFiles)[number];

export function apiOrigin() {
  return apiBaseURL() ?? "https://YOUR_API_HOST";
}

export function publishExampleCode() {
  return [
    "curl -X POST " + apiOrigin() + "/v1/events \\",
    '  -H "Authorization: Bearer YOUR_PROJECT_API_KEY" \\',
    '  -H "Content-Type: application/json" \\',
    '  -H "Idempotency-Key: invoice-inv_1024-paid" \\',
    `  -d '{"type":"invoice.paid","data":{"invoice_id":"inv_1024"}}'`,
  ].join("\n");
}

export function receiverSource(file: ReceiverFile) {
  return readFile(join(process.cwd(), "public/examples", file), "utf8");
}
