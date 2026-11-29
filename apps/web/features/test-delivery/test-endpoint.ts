import type { Delivery } from "@/features/activity/types";
import { projectPath } from "@/features/activity/types";
import { preparePublication, publishEvent } from "@/features/activity/publication";
import { endpointPath, type Endpoint, type SigningSecretReceipt } from "@/features/endpoints/types";
import { createInbox, deleteInbox, inboxBaseURL, saveStoredInbox, type StoredInbox } from "@/features/tools/webhook-tester/inbox-client";
import type { Project } from "@/features/workspace/types";
import { apiRequest, ApiError } from "@/lib/api";
import { isExpiredTestEndpoint, isTestEndpoint, testEventType } from "./identity";

export type TestStep = "inbox" | "endpoint" | "verify" | "publish" | "deliver";

export type TestResult = { delivery: Delivery; inbox: StoredInbox; seconds: number };

type GetToken = () => Promise<string | null>;
type Page<T> = { data: T[] };

const pollIntervalMs = 1500;
const pollTimeoutMs = 45_000;

function inboxFailure(code: string) {
  return new ApiError(
    code === "rate_limited"
      ? "Too many test inboxes were created from your network. Wait a minute and try again."
      : "The test inbox couldn't be created. Please try again shortly.",
    0,
    "test_inbox_" + code,
  );
}

async function setInboxSecret(base: string, inbox: StoredInbox, secret: string) {
  let response: Response;
  try {
    response = await fetch(`${base}/_api/inboxes/${inbox.inboxId}/signing-secret`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${inbox.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ signing_secret: secret }),
    });
  } catch {
    throw inboxFailure("network");
  }
  if (!response.ok) throw inboxFailure("secret_failed");
}

const pause = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  const timer = setTimeout(resolve, ms);
  signal?.addEventListener("abort", () => {
    clearTimeout(timer);
    reject(signal.reason);
  }, { once: true });
});

async function awaitDelivery(projectId: string, eventId: string, getToken: GetToken, signal?: AbortSignal) {
  const deadline = Date.now() + pollTimeoutMs;
  for (;;) {
    const page = await apiRequest<Page<Delivery>>(projectPath(projectId, "deliveries"), getToken, {
      params: { event_id: eventId, limit: 1 },
      signal,
    });
    const delivery = page.data[0];
    if (delivery && delivery.state !== "pending" && delivery.state !== "leased") return delivery;
    if (Date.now() > deadline) {
      if (delivery) return delivery;
      throw new ApiError("The test event was accepted but no delivery appeared yet. Check Deliveries in a moment.");
    }
    await pause(pollIntervalMs, signal);
  }
}

// Earlier test endpoints are replaced so repeated tests don't use up the plan's endpoint allowance.
export async function runTestDelivery({ project, previous, getToken, onStep, signal }: {
  project: Pick<Project, "id" | "role">;
  previous: Endpoint[];
  getToken: GetToken;
  onStep: (step: TestStep) => void;
  signal?: AbortSignal;
}): Promise<TestResult> {
  const base = inboxBaseURL;
  if (!base) throw new ApiError("Test deliveries aren't available in this environment.");
  const started = Date.now();

  onStep("inbox");
  let inbox: StoredInbox;
  try {
    inbox = await createInbox(base);
  } catch (error) {
    throw inboxFailure(error instanceof Error ? error.message : "create_failed");
  }

  let endpoint: Endpoint | null = null;
  try {
    for (const old of previous.filter((item) => isTestEndpoint(item, base))) {
      await apiRequest(endpointPath(project.id, old.id), getToken, { method: "DELETE", signal }).catch(() => {});
    }
    onStep("endpoint");
    endpoint = await apiRequest<Endpoint>(endpointPath(project.id), getToken, {
      method: "POST",
      data: JSON.stringify({ url: inbox.url, event_types: [testEventType] }),
      signal,
    });
    const secret = await apiRequest<SigningSecretReceipt>(endpointPath(project.id, endpoint.id) + "/signing-secret", getToken, { method: "POST", signal });

    onStep("verify");
    await setInboxSecret(base, inbox, secret.signing_secret);
    await apiRequest<Endpoint>(endpointPath(project.id, endpoint.id) + "/verify", getToken, { method: "POST", signal });
    await apiRequest<Endpoint>(endpointPath(project.id, endpoint.id), getToken, {
      method: "PATCH",
      data: JSON.stringify({ enabled: true }),
      signal,
    });

    onStep("publish");
    const receipt = await publishEvent(project, preparePublication(
      testEventType,
      JSON.stringify({ message: "Hello from Cascadehook", sent_from: "dashboard test" }),
      "dashboard-test-" + crypto.randomUUID(),
    ), getToken, signal);

    onStep("deliver");
    const delivery = await awaitDelivery(project.id, receipt.id, getToken, signal);
    // Lets the webhook tester page open this inbox with its live view.
    saveStoredInbox(inbox);
    return { delivery, inbox, seconds: Math.max(1, Math.round((Date.now() - started) / 1000)) };
  } catch (error) {
    if (endpoint) await apiRequest(endpointPath(project.id, endpoint.id), getToken, { method: "DELETE" }).catch(() => {});
    await deleteInbox(base, inbox);
    throw error;
  }
}

// Frees the endpoint slots held by test endpoints whose inbox has expired.
export async function removeExpiredTestEndpoints(projectId: string, endpoints: Endpoint[], getToken: () => Promise<string | null>) {
  const now = Date.now();
  const expired = endpoints.filter((endpoint) => isExpiredTestEndpoint(endpoint, now));
  await Promise.all(expired.map((endpoint) =>
    apiRequest(endpointPath(projectId, endpoint.id), getToken, { method: "DELETE" }).catch(() => {})));
  return expired.length;
}
