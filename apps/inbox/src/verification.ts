import type { CaptureRecord } from "./capture";

// Matches the Standard Webhooks libraries and the Go sender's receiver guidance.
const toleranceSeconds = 5 * 60;
const secretPattern = /^whsec_([A-Za-z0-9+/]{43}=)$/;
const verificationType = "endpoint.verification";

export function decodeSigningSecret(value: unknown): Uint8Array | null {
  if (typeof value !== "string") return null;
  const match = secretPattern.exec(value);
  if (!match) return null;
  const bytes = Uint8Array.from(atob(match[1]!), (char) => char.charCodeAt(0));
  return bytes.byteLength === 32 ? bytes : null;
}

async function hmac(key: Uint8Array, message: Uint8Array) {
  const imported = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", imported, message));
}

function base64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function sameText(a: string, b: string) {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  return left.byteLength === right.byteLength && crypto.subtle.timingSafeEqual(left, right);
}

function header(record: CaptureRecord, name: string) {
  return record.headers.find(([key]) => key === name)?.[1] ?? null;
}

function challengeOf(body: Uint8Array) {
  try {
    const parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(body)) as { type?: unknown; data?: { challenge?: unknown } };
    return parsed.type === verificationType && typeof parsed.data?.challenge === "string" ? parsed.data.challenge : null;
  } catch {
    return null;
  }
}

// Returns the proof body only for a correctly signed, fresh ownership challenge,
// so the inbox never computes proofs for requests it can't attribute to Cascadehook.
export async function verificationProof(record: CaptureRecord, key: Uint8Array, now = Date.now()): Promise<string | null> {
  if (record.method !== "POST" || record.truncated) return null;
  const id = header(record, "webhook-id");
  const timestamp = header(record, "webhook-timestamp");
  const signatures = header(record, "webhook-signature");
  if (!id || !timestamp || !signatures || !/^\d{1,12}$/.test(timestamp)) return null;
  if (Math.abs(now / 1000 - Number(timestamp)) > toleranceSeconds) return null;
  const challenge = challengeOf(record.body);
  if (challenge === null) return null;

  const prefix = new TextEncoder().encode(`${id}.${timestamp}.`);
  const signed = new Uint8Array(prefix.byteLength + record.body.byteLength);
  signed.set(prefix);
  signed.set(record.body, prefix.byteLength);
  const expected = base64(await hmac(key, signed));
  const valid = signatures.split(" ").some((entry) => entry.startsWith("v1,") && sameText(entry.slice(3), expected));
  if (!valid) return null;

  const proof = base64(await hmac(key, new TextEncoder().encode(`cascadehook.verify.v1.${id}.${challenge}`)));
  return JSON.stringify({ proof });
}
