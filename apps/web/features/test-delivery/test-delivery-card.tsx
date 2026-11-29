"use client";

import { useAuth } from "@clerk/nextjs";
import { ArrowRightIcon, CheckCircleIcon, CircleNotchIcon, PaperPlaneTiltIcon, XIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/button";
import { errorText, textLink } from "@/components/styles";
import type { Endpoint } from "@/features/endpoints/types";
import { projectHref, useProject } from "@/features/projects/project-workspace";
import { useSessionUserId } from "@/features/workspace/session";
import { endpointKeys } from "@/features/endpoints/types";
import { queryKeys } from "@/lib/query-keys";
import { dismissTestDelivery } from "./dismissal";
import { testEventType } from "./identity";
import { runTestDelivery, type TestResult, type TestStep } from "./test-endpoint";

const stepLabels: Record<TestStep, string> = {
  inbox: "Creating a test inbox",
  endpoint: "Registering the test endpoint",
  verify: "Answering the ownership challenge",
  publish: "Publishing a test event",
  deliver: "Waiting for the delivery",
};

type State =
  | { status: "idle" }
  | { status: "running"; step: TestStep }
  | { status: "done"; result: TestResult }
  | { status: "error"; message: string };

export function TestDeliveryCard({ endpoints }: { endpoints: Endpoint[] }) {
  const { project } = useProject();
  const userId = useSessionUserId();
  const { getToken } = useAuth();
  const client = useQueryClient();
  const [state, setState] = useState<State>({ status: "idle" });
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  async function start() {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setState({ status: "running", step: "inbox" });
    try {
      const result = await runTestDelivery({
        project,
        previous: endpoints,
        getToken,
        onStep: (step) => setState({ status: "running", step }),
        signal: current.signal,
      });
      setState({ status: "done", result });
    } catch (error) {
      if (current.signal.aborted) return;
      setState({ status: "error", message: error instanceof Error ? error.message : "The test delivery didn't complete. Please try again." });
    } finally {
      if (!current.signal.aborted) {
        await Promise.all([
          endpointKeys.lists(userId, project.id),
          queryKeys.events(userId, project.id),
          queryKeys.deliveries(userId, project.id),
          ["project-overview", userId, project.id],
        ].map((queryKey) => client.invalidateQueries({ queryKey })));
      }
    }
  }

  const href = projectHref(project.id);
  const running = state.status === "running";
  const result = state.status === "done" ? state.result : null;
  const succeeded = result?.delivery.state === "succeeded";

  return (
    <section data-ui="test-delivery" className="mb-6 rounded-[9px] bg-surface border border-solid border-border py-4 px-5 @max-[27.5rem]/project-overview:px-4" aria-labelledby="test-delivery-heading">
      <div className="flex items-start justify-between flex-wrap gap-y-3 gap-x-5">
        <div className="flex-[1_1_280px]">
          <span className="font-medium font-mono tracking-[0.02em] text-accent text-[10px]">Try it first</span>
          <h2 id="test-delivery-heading" className="mt-0.75 text-[14px] font-medium">
            {succeeded ? "Your first delivery worked" : "See a delivery work before you write any code"}
          </h2>
          <p className="mt-1 text-muted text-[12px] leading-[1.65]">
            {succeeded
              ? `Delivered in ${result.seconds}s. Cascadehook verified the test endpoint, signed the request, sent it, and recorded the attempt.`
              : <>Cascadehook creates a temporary endpoint on its webhook tester, verifies it, and sends one signed test event. The test endpoint only receives <code className="font-mono text-[0.95em]">{testEventType}</code> events, replaces any earlier one, and stops working after 24 hours.</>}
          </p>
        </div>
        <div className="flex items-start gap-2">
          {!succeeded && (
            <Button type="button" data-ui="button" size="small" className="leading-[1.4]" disabled={running} onClick={() => void start()}>
              {running
                ? <CircleNotchIcon size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                : <PaperPlaneTiltIcon size={16} aria-hidden="true" />}
              {state.status === "error" ? "Try again" : "Send a test delivery"}
            </Button>
          )}
          <Button
            type="button"
            data-ui="button" variant="quiet" size="small" className="leading-[1.4] shrink-0 p-2 -mr-2 -mt-1"
            aria-label="Dismiss test delivery"
            disabled={running}
            onClick={() => dismissTestDelivery(project.id)}
          >
            <XIcon size={16} aria-hidden="true" />
          </Button>
        </div>
      </div>
      <p className="mt-3 text-[12px] text-muted min-h-4.5" role="status" aria-live="polite">
        {running && <>{stepLabels[state.step]}…</>}
        {result && !succeeded && (
          <>The test delivery ended as <strong className="font-medium text-foreground">{result.delivery.state}</strong>. Open it to see each attempt.</>
        )}
      </p>
      {state.status === "error" && <p className={errorText} role="alert">{state.message}</p>}
      {result && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-2 text-[12px]">
          {succeeded && <CheckCircleIcon size={18} className="text-success" aria-hidden="true" />}
          <Link className={textLink} href={href + "/deliveries/" + encodeURIComponent(result.delivery.id)}>
            View the delivery and its attempt
          </Link>
          <a className={textLink} href="/tools/webhook-tester" target="_blank" rel="noopener">
            See the signed request in the webhook tester
          </a>
          <Link className={textLink + " inline-flex items-center gap-1"} href={href + "/endpoints/new"}>
            Next: connect your own receiver <ArrowRightIcon size={13} aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}
