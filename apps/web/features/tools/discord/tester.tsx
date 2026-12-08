"use client";

import { CaretRightIcon, CheckCircleIcon, LockSimpleIcon, PaperPlaneTiltIcon, WarningIcon, XCircleIcon } from "@phosphor-icons/react";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/button";
import { CopyButton } from "@/components/copy-button";
import { Input, Textarea } from "@/components/input";
import { cn } from "@/lib/classes";
import { fieldStyles, plainTextProps } from "../signature-verifier";
import { card, Panel } from "../verification-result";
import {
  buildPayload,
  curlCommand,
  emptyMessage,
  explainResponse,
  length,
  limits,
  messageProblems,
  parseWebhookURL,
  readRateLimit,
  webhookEndpoint,
  type MessageInput,
  type Outcome,
  type ParsedWebhook,
  type RateLimit,
} from "./webhook";

// Must match the max-[68.75rem] breakpoint below.
const stackedLayout = "(max-width: 68.75rem)";
const labelStyles = "grid gap-1.5 min-w-0 [&_>_span]:text-[13px] [&_>_span]:font-medium";
const disclosure = "group rounded-md border border-solid border-border";
const disclosureSummary = "flex min-h-10.5 cursor-pointer list-none items-center gap-2 px-3 text-[13px] font-medium [&::-webkit-details-marker]:hidden";
const sampleContent = "Test message from the Cascadehook Discord webhook tester. If you can read this, the webhook works.";

type Result =
  | { kind: "problems"; problems: string[] }
  | { kind: "network"; action: string }
  | { kind: "response"; outcome: Outcome; rateLimit: RateLimit | null };

export function DiscordWebhookTester() {
  const id = useId();
  const [url, setURL] = useState("");
  const [message, setMessage] = useState<MessageInput>({ ...emptyMessage, content: sampleContent });
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState<"" | "send" | "check" | "delete">("");
  const [sent, setSent] = useState<{ webhook: ParsedWebhook; threadId: string; messageId: string } | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const parsed = useMemo(() => parseWebhookURL(url), [url]);
  const payload = useMemo(() => buildPayload(message), [message]);
  const threadId = message.threadId.trim() || (parsed.ok ? parsed.webhook.threadId : "");
  const endpoint = parsed.ok ? webhookEndpoint(parsed.webhook, { wait: true, threadId }) : "";

  useEffect(() => {
    if (!result || !window.matchMedia(stackedLayout).matches) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }, [result]);

  function update<K extends keyof MessageInput>(name: K, value: MessageInput[K]) {
    setMessage((current) => ({ ...current, [name]: value }));
  }

  // The request goes from this browser straight to Discord; the webhook URL never reaches Cascadehook.
  async function call(kind: "send" | "check" | "delete", requestURL: string, init: RequestInit) {
    setBusy(kind);
    try {
      const response = await fetch(requestURL, { ...init, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
      const body = response.status === 204 ? "" : await response.text();
      const outcome = explainResponse(kind, response.status, body);
      setResult({ kind: "response", outcome, rateLimit: readRateLimit(response.headers) });
      return outcome;
    } catch {
      setResult({ kind: "network", action: kind === "check" ? "check the webhook" : kind === "delete" ? "delete the message" : "send the message" });
      return null;
    } finally {
      setBusy("");
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problems = [...(parsed.ok ? [] : [parsed.problem]), ...messageProblems(message)];
    if (problems.length > 0 || !parsed.ok) {
      setResult({ kind: "problems", problems });
      return;
    }
    const outcome = await call("send", endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSent(outcome?.messageId ? { webhook: parsed.webhook, threadId, messageId: outcome.messageId } : null);
  }

  async function check() {
    if (!parsed.ok) {
      setResult({ kind: "problems", problems: [parsed.problem] });
      return;
    }
    await call("check", webhookEndpoint(parsed.webhook), { method: "GET" });
  }

  async function deleteSent() {
    if (!sent) return;
    const outcome = await call("delete", webhookEndpoint(sent.webhook, { threadId: sent.threadId, messageId: sent.messageId }), { method: "DELETE" });
    if (outcome?.tone === "success") setSent(null);
  }

  function clear() {
    setURL("");
    setMessage({ ...emptyMessage, content: sampleContent });
    setResult(null);
    setSent(null);
  }

  const contentLength = length(message.content);

  return (
    <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-start gap-5 max-[68.75rem]:grid-cols-1">
      <form onSubmit={(event) => void send(event)} autoComplete="off" className={cn(card, "grid gap-4")}>
        <label className={labelStyles} htmlFor={`${id}-url`}>
          <span>Webhook URL</span>
          <Input
            id={`${id}-url`}
            className={fieldStyles}
            value={url}
            placeholder="https://discord.com/api/webhooks/…"
            {...plainTextProps}
            onChange={(event) => {
              setURL(event.target.value);
              setSent(null);
            }}
          />
          {url.trim() && !parsed.ok && <p className="text-warning text-[12px] leading-[1.6]">{parsed.problem}</p>}
          {parsed.ok && parsed.webhook.removedSuffix && (
            <p className="text-muted text-[12px] leading-[1.6]">
              The URL ends in /{parsed.webhook.removedSuffix}, which expects {parsed.webhook.removedSuffix === "github" ? "GitHub's" : "Slack's"} payload format. The tester sends Discord&apos;s own format, so it posts without that suffix.
            </p>
          )}
        </label>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 max-[37.5rem]:grid-cols-1">
          <label className={labelStyles} htmlFor={`${id}-username`}>
            <span>Username <span className="font-normal text-muted">(optional)</span></span>
            <Input id={`${id}-username`} className={fieldStyles} value={message.username} placeholder="The webhook's default name" {...plainTextProps} onChange={(event) => update("username", event.target.value)} />
          </label>
          <label className={labelStyles} htmlFor={`${id}-avatar`}>
            <span>Avatar URL <span className="font-normal text-muted">(optional)</span></span>
            <Input id={`${id}-avatar`} className={fieldStyles} value={message.avatarURL} placeholder="https://…/avatar.png" {...plainTextProps} onChange={(event) => update("avatarURL", event.target.value)} />
          </label>
          <label className={cn(labelStyles, "col-span-2 max-[37.5rem]:col-span-1")} htmlFor={`${id}-content`}>
            <span className="flex items-baseline justify-between gap-3">
              Message
              <span className={cn("font-normal text-[12px] tabular-nums", contentLength > limits.content ? "text-danger" : "text-muted")}>{contentLength} / {limits.content}</span>
            </span>
            <Textarea
              id={`${id}-content`}
              className={cn(fieldStyles, "min-h-28 resize-y leading-[1.65] font-sans")}
              value={message.content}
              placeholder="Markdown works: **bold**, `code`, > quotes"
              onChange={(event) => update("content", event.target.value)}
            />
          </label>
        </div>

        <details className={disclosure} open={message.includeEmbed} onToggle={(event) => update("includeEmbed", event.currentTarget.open)}>
          <summary className={disclosureSummary}>
            <CaretRightIcon size={13} aria-hidden="true" className="shrink-0 text-muted motion-safe:transition-transform group-open:rotate-90" />
            Add an embed <span className="font-normal text-muted">(optional)</span>
          </summary>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-3.5 px-3 pb-3 max-[37.5rem]:grid-cols-1">
            <label className={labelStyles} htmlFor={`${id}-embed-title`}>
              <span>Title</span>
              <Input id={`${id}-embed-title`} className={fieldStyles} value={message.embedTitle} placeholder="Deploy finished" {...plainTextProps} onChange={(event) => update("embedTitle", event.target.value)} />
            </label>
            <label className={labelStyles} htmlFor={`${id}-embed-color`}>
              <span>Color</span>
              <input
                id={`${id}-embed-color`}
                type="color"
                value={message.embedColor}
                className="h-10.5 w-16 cursor-pointer rounded-md border border-solid border-border bg-surface-hover p-1"
                onChange={(event) => update("embedColor", event.target.value)}
              />
            </label>
            <label className={cn(labelStyles, "col-span-2 max-[37.5rem]:col-span-1")} htmlFor={`${id}-embed-description`}>
              <span>Description</span>
              <Textarea id={`${id}-embed-description`} className={cn(fieldStyles, "min-h-20 resize-y leading-[1.65] font-sans")} value={message.embedDescription} placeholder="Up to 4,096 characters, with Markdown." onChange={(event) => update("embedDescription", event.target.value)} />
            </label>
            <label className={cn(labelStyles, "col-span-2 max-[37.5rem]:col-span-1")} htmlFor={`${id}-embed-url`}>
              <span>Title link <span className="font-normal text-muted">(optional)</span></span>
              <Input id={`${id}-embed-url`} className={fieldStyles} value={message.embedURL} placeholder="https://…" {...plainTextProps} onChange={(event) => update("embedURL", event.target.value)} />
            </label>
          </div>
        </details>

        <details className={disclosure}>
          <summary className={disclosureSummary}>
            <CaretRightIcon size={13} aria-hidden="true" className="shrink-0 text-muted motion-safe:transition-transform group-open:rotate-90" />
            Threads and mentions
          </summary>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 px-3 pb-3 max-[37.5rem]:grid-cols-1">
            <label className={labelStyles} htmlFor={`${id}-thread-id`}>
              <span>Thread ID</span>
              <Input id={`${id}-thread-id`} className={fieldStyles} value={message.threadId} placeholder={parsed.ok && parsed.webhook.threadId ? parsed.webhook.threadId : "Post into an existing thread"} {...plainTextProps} onChange={(event) => update("threadId", event.target.value)} />
            </label>
            <label className={labelStyles} htmlFor={`${id}-thread-name`}>
              <span>Thread name</span>
              <Input id={`${id}-thread-name`} className={fieldStyles} value={message.threadName} placeholder="Start a forum post" {...plainTextProps} onChange={(event) => update("threadName", event.target.value)} />
            </label>
            <label className="col-span-2 flex items-start gap-2.5 text-[13px] leading-[1.6] max-[37.5rem]:col-span-1">
              <input type="checkbox" className="mt-1 size-4 shrink-0 accent-accent" checked={message.blockMentions} onChange={(event) => update("blockMentions", event.target.checked)} />
              <span>Don&apos;t ping anyone. Sends <code className="font-mono text-[12px]">allowed_mentions</code> with no types, so <code className="font-mono text-[12px]">@everyone</code> and role mentions show as text.</span>
            </label>
          </div>
        </details>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={busy !== ""}>
            <PaperPlaneTiltIcon size={16} aria-hidden="true" />
            {busy === "send" ? "Sending…" : "Send test message"}
          </Button>
          <Button type="button" variant="secondary" disabled={busy !== ""} onClick={() => void check()}>{busy === "check" ? "Checking…" : "Check URL only"}</Button>
          <Button type="button" variant="quiet" onClick={clear}>Clear</Button>
        </div>
        <p className="flex items-start gap-2 text-muted text-[12px] leading-[1.6]">
          <LockSimpleIcon size={14} aria-hidden="true" className="shrink-0 mt-0.5" />
          Your browser sends the request straight to discord.com. The webhook URL never reaches Cascadehook and isn&apos;t saved.
        </p>
      </form>

      <div ref={resultRef} className="sticky top-6 grid gap-3 scroll-mt-6 max-[68.75rem]:static">
        <div aria-live="polite" className="grid gap-3">
          {result ? <ResultView result={result} sent={sent} deleting={busy === "delete"} onDelete={() => void deleteSent()} /> : <EmptyResult />}
        </div>
        <RequestPreview endpoint={endpoint} payload={payload} />
      </div>
    </div>
  );
}

function ResultView({ result, sent, deleting, onDelete }: { result: Result; sent: { messageId: string } | null; deleting: boolean; onDelete: () => void }) {
  if (result.kind === "problems") {
    return (
      <Panel tone="warning" icon={<WarningIcon size={22} aria-hidden="true" />} title="Fix these before sending">
        <ul className="mt-2 pl-5 [list-style:disc] text-[14px] leading-[1.7]">
          {result.problems.map((problem) => <li key={problem}>{problem}</li>)}
        </ul>
      </Panel>
    );
  }
  if (result.kind === "network") {
    return (
      <Panel tone="danger" icon={<XCircleIcon size={22} weight="fill" aria-hidden="true" />} title="Couldn't reach Discord">
        <p className="mt-1.5 text-[14px] leading-[1.7]">The browser couldn&apos;t {result.action}. You may be offline, or an extension, firewall, or network that blocks discord.com stopped the request.</p>
      </Panel>
    );
  }

  const { outcome, rateLimit } = result;
  const icon = outcome.tone === "success"
    ? <CheckCircleIcon size={22} weight="fill" aria-hidden="true" />
    : outcome.tone === "warning" ? <WarningIcon size={22} aria-hidden="true" /> : <XCircleIcon size={22} weight="fill" aria-hidden="true" />;
  const details: [string, string][] = [
    ["HTTP status", String(outcome.status)],
    ...(outcome.webhookName ? [["Webhook name", outcome.webhookName] as [string, string]] : []),
    ...(outcome.channelId ? [["Channel ID", outcome.channelId] as [string, string]] : []),
    ...(outcome.messageId ? [["Message ID", outcome.messageId] as [string, string]] : []),
    ...(rateLimit ? [["Rate limit", `${rateLimit.remaining} of ${rateLimit.limit} left, resets in ${rateLimit.resetAfter}s`] as [string, string]] : []),
  ];

  return (
    <>
      <Panel tone={outcome.tone} icon={icon} title={outcome.title}>
        <p className="mt-1.5 text-[14px] leading-[1.7]">{outcome.detail}</p>
        {outcome.fieldErrors.length > 0 && (
          <ul className="mt-2 pl-5 [list-style:disc] font-mono text-[12.5px] leading-[1.7]">
            {outcome.fieldErrors.map((error) => <li key={error}>{error}</li>)}
          </ul>
        )}
        {sent && outcome.messageId === sent.messageId && (
          <Button type="button" variant="secondary" size="small" className="mt-3" disabled={deleting} onClick={onDelete}>
            {deleting ? "Deleting…" : "Delete this test message"}
          </Button>
        )}
      </Panel>
      <dl className={cn(card, "grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-[13px] [&_dt]:text-muted [&_dd]:min-w-0 [&_dd]:font-mono [&_dd]:text-[12.5px] [&_dd]:break-all")}>
        {details.map(([label, value]) => (
          <div key={label} className="contents">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        {outcome.body && (
          <div className="col-span-2 mt-2">
            <dt>Response body</dt>
            <dd className="mt-1.5">
              <code className="block max-h-60 overflow-auto rounded-md bg-surface-hover px-3 py-2.5 text-[12px] leading-[1.7] whitespace-pre">{prettyBody(outcome.body)}</code>
            </dd>
          </div>
        )}
      </dl>
    </>
  );
}

function prettyBody(body: string) {
  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}

function EmptyResult() {
  return (
    <div className={cn(card, "border-dashed bg-transparent")}>
      <span className="flex size-10 items-center justify-center rounded-[10px] bg-accent-subtle text-accent">
        <PaperPlaneTiltIcon size={22} aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-[16px] font-medium leading-[1.4]">Discord&apos;s answer shows up here</h2>
      <p className="mt-1.5 text-muted text-[14px] leading-[1.7]">
        Paste a webhook URL from <strong className="font-medium text-foreground">Server Settings → Integrations → Webhooks</strong>, then send the sample message. If Discord rejects it, you see the error code, the field at fault, and what to change.
      </p>
    </div>
  );
}

function RequestPreview({ endpoint, payload }: { endpoint: string; payload: ReturnType<typeof buildPayload> }) {
  const json = JSON.stringify(payload, null, 2);
  const curl = curlCommand(endpoint || "https://discord.com/api/webhooks/<id>/<token>?wait=true", payload);
  return (
    <details className={cn(card, "group p-0 max-[37.5rem]:p-0")}>
      <summary className={cn(disclosureSummary, "min-h-12 px-5 max-[37.5rem]:px-4")}>
        <CaretRightIcon size={13} aria-hidden="true" className="shrink-0 text-muted motion-safe:transition-transform group-open:rotate-90" />
        Request that will be sent
      </summary>
      <div className="grid gap-3 px-5 pb-5 max-[37.5rem]:px-4 max-[37.5rem]:pb-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-medium text-muted">JSON body</p>
            <CopyButton value={json} iconOnly label="Copy JSON body" />
          </div>
          <code className="mt-1.5 block max-h-60 overflow-auto rounded-md bg-surface-hover px-3 py-2.5 font-mono text-[12px] leading-[1.7] whitespace-pre">{json}</code>
        </div>
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[12px] font-medium text-muted">curl</p>
            <CopyButton value={curl} iconOnly label="Copy curl command" />
          </div>
          <code className="mt-1.5 block max-h-60 overflow-auto rounded-md bg-surface-hover px-3 py-2.5 font-mono text-[12px] leading-[1.7] whitespace-pre">{curl}</code>
          {endpoint && <p className="mt-1.5 text-muted text-[12px] leading-[1.6]">The curl command contains your webhook token. Anyone with it can post to the channel.</p>}
        </div>
      </div>
    </details>
  );
}
