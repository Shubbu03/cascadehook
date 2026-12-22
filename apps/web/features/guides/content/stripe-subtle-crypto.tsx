import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";
import { stripeTool } from "./stripe-shared";

export const stripeSubtleCrypto: Guide = {
  slug: "stripe-subtlecryptoprovider-synchronous-context",
  provider: "stripe",
  title: "Stripe: “SubtleCryptoProvider cannot be used in a synchronous context”",
  shortTitle: "SubtleCryptoProvider cannot be used in a synchronous context",
  metaTitle: "Fix Stripe “SubtleCryptoProvider cannot be used in a synchronous context”",
  description:
    "Stripe webhook verification fails with “SubtleCryptoProvider cannot be used in a synchronous context” on Cloudflare Workers, Supabase Edge Functions, Deno, Vercel Edge and Bun. Use constructEventAsync; here's the code for each runtime.",
  updated: "2026-12-18",
  libraries: "stripe-node",
  messages: [
    {
      source: "Node.js (stripe)",
      text: "SubtleCryptoProvider cannot be used in a synchronous context.\nUse `await constructEventAsync(...)` instead of `constructEvent(...)`",
    },
  ],
  answer: (
    <>
      <p>
        Your code runs where Stripe&apos;s library uses the Web Crypto API (<code>crypto.subtle</code>), and Web Crypto only works asynchronously. The synchronous{" "}
        <code>constructEvent</code> can&apos;t use it. Call <code>await stripe.webhooks.constructEventAsync(...)</code> instead, with the same arguments.
      </p>
      <p>Same idea in tests: <code>generateTestHeaderStringAsync</code> replaces <code>generateTestHeaderString</code>.</p>
    </>
  ),
  body: (
    <>
      <h2>Where you&apos;ll see it</h2>
      <p>
        Cloudflare Workers, Supabase Edge Functions, Deno Deploy, Next.js and Vercel Edge runtime routes, and other environments without Node&apos;s <code>crypto</code> module.
        It also appears when you create a Web Crypto provider yourself with <code>Stripe.createSubtleCryptoProvider()</code> and then call the synchronous method.
      </p>

      <h2>The fix, runtime by runtime</h2>
      <h3>Supabase Edge Functions and Deno</h3>
      <CodeBlock>{String.raw`import Stripe from "npm:stripe";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
const cryptoProvider = Stripe.createSubtleCryptoProvider();

Deno.serve(async (request) => {
  const body = await request.text(); // the raw body, not request.json()
  try {
    const event = await stripe.webhooks.constructEventAsync(
      body,
      request.headers.get("stripe-signature")!,
      Deno.env.get("STRIPE_WEBHOOK_SECRET")!,
      undefined,
      cryptoProvider,
    );
    // Handle event
    return new Response(null, { status: 200 });
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
});`}</CodeBlock>
      <p>
        Supabase checks a JWT on every Edge Function request by default, and Stripe doesn&apos;t send one, so deliveries get a 401 before your code runs. Deploy the webhook
        function with JWT verification turned off (<code>supabase functions deploy your-function --no-verify-jwt</code>); the Stripe signature is the authentication.
      </p>

      <h3>Cloudflare Workers</h3>
      <CodeBlock>{String.raw`export default {
  async fetch(request, env) {
    const stripe = new Stripe(env.STRIPE_SECRET_KEY);
    const event = await stripe.webhooks.constructEventAsync(
      await request.text(),
      request.headers.get("stripe-signature"),
      env.STRIPE_WEBHOOK_SECRET,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
    // Handle event
    return new Response(null, { status: 200 });
  },
};`}</CodeBlock>

      <h3>Next.js route on the Edge runtime</h3>
      <CodeBlock>{String.raw`export const runtime = "edge";

export async function POST(request: Request) {
  const event = await stripe.webhooks.constructEventAsync(
    await request.text(),
    request.headers.get("stripe-signature")!,
    process.env.STRIPE_WEBHOOK_SECRET!,
  );
  // Handle event
  return new Response(null, { status: 200 });
}`}</CodeBlock>
      <p>
        On the default Node.js runtime, the synchronous <code>constructEvent</code> works too. If you don&apos;t need the Edge runtime for this route, removing{" "}
        <code>runtime = &quot;edge&quot;</code> is another fix.
      </p>

      <h2>After this error is gone</h2>
      <p>
        If verification now fails with{" "}
        <Link href="/guides/stripe-no-signatures-found-matching-expected-signature">“No signatures found matching the expected signature for payload”</Link>, the body or the secret is
        wrong. On these runtimes the usual cause is reading the body with <code>request.json()</code> and passing <code>JSON.stringify</code> of the result.
      </p>
    </>
  ),
  tool: stripeTool,
  related: [
    "stripe-no-signatures-found-matching-expected-signature",
    "stripe-webhook-signing-secret-mismatch",
    "stripe-no-signature-header-value",
  ],
};
