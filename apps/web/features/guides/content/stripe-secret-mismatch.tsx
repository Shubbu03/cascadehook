import Link from "next/link";
import type { Guide } from "../guide-page";
import { stripeTool } from "./stripe-shared";

export const stripeSecretMismatch: Guide = {
  slug: "stripe-webhook-signing-secret-mismatch",
  provider: "stripe",
  title: "Stripe: “Webhook signature verification failed. This request may not have originated from Stripe”",
  shortTitle: "This request may not have originated from Stripe (wrong signing secret)",
  metaTitle: "Stripe “This request may not have originated from Stripe”: Wrong Signing Secret",
  description:
    "Stripe's libraries say “This request may not have originated from Stripe” when your whsec_ signing secret isn't the one for that webhook destination. How to read the message and find the right secret: CLI vs Dashboard, test vs live, rolled secrets.",
  updated: "2026-12-18",
  libraries: "stripe-node, stripe-python (recent versions)",
  messages: [
    {
      source: "Node.js and Python (stripe)",
      text: "Webhook signature verification failed. This request may not have originated from Stripe.\n\nThe signing secret you provided is <length> characters long and ends in `<last 4>`. However, the signing secret for this destination is <length> characters long and looks like `<masked secret>`. Ensure you're using the signing secret for this destination, as shown on the Dashboard: https://dashboard.stripe.com/webhooks/<destination>",
    },
  ],
  answer: (
    <>
      <p>
        The signing secret you passed isn&apos;t the one Stripe used for this webhook destination. Stripe&apos;s newer libraries can tell, because the header carries a masked copy
        of the expected secret, and they print its length and last four characters next to yours.
      </p>
      <p>
        Open the destination linked at the end of the message, reveal its signing secret, and check it ends in the same four characters the message shows. Then update the
        environment variable your running code actually reads, and redeploy if your host only applies new variables on deploy.
      </p>
    </>
  ),
  body: (
    <>
      <h2>Read the message first</h2>
      <p>
        The numbers in it are your best clue. If the lengths differ, you&apos;re probably using a secret from a different kind of source: a CLI secret where a Dashboard one is
        expected, or a value with an extra character such as a trailing newline. If the lengths match but the last four characters don&apos;t, it&apos;s the right kind of secret
        from the wrong endpoint or the wrong mode.
      </p>

      <h2>Where the wrong secret usually comes from</h2>
      <h3>The Stripe CLI secret in production, or the reverse</h3>
      <p>
        <code>stripe listen</code> prints <code>Ready! Your webhook signing secret is whsec_…</code>. That secret signs only the events the CLI forwards. A real Dashboard
        endpoint signs with its own secret, so the value in your local <code>.env</code> fails once deployed, and the production value fails locally.
      </p>
      <h3>Test mode and live mode</h3>
      <p>
        Test-mode and live-mode destinations are separate objects with separate secrets, even when they point at the same URL. Going live means copying a new secret, not
        reusing the test one.
      </p>
      <h3>More than one destination</h3>
      <p>
        If two destinations send to the same URL (one per environment, or an old one nobody deleted), each event is signed with the secret of the destination that sent it.
        The Dashboard link at the end of the message tells you which one this was. Delete the duplicates, or verify against each secret you expect.
      </p>
      <h3>A rolled secret</h3>
      <p>
        When you roll a signing secret, Stripe keeps signing with the old one too until the expiry you chose, then stops. If your deployed code still holds the old value,
        webhooks start failing at exactly that moment.
      </p>
      <h3>The variable never reached the running process</h3>
      <p>
        On many hosts a changed environment variable takes effect only after a redeploy or restart, and some scope variables per environment (preview vs production). Log the
        length and last four characters of the secret your code loads, never the whole value, and compare them with the message.
      </p>

      <h2>When the message is shorter</h2>
      <p>
        Older library versions, and requests where Stripe didn&apos;t include the extra metadata, report the same problem as{" "}
        <Link href="/guides/stripe-no-signatures-found-matching-expected-signature">“No signatures found matching the expected signature for payload”</Link>. The causes above still
        apply, as does a body that was parsed before verification.
      </p>
    </>
  ),
  tool: stripeTool,
  related: [
    "stripe-no-signatures-found-matching-expected-signature",
    "stripe-webhook-request-body-differs",
    "stripe-timestamp-outside-tolerance-zone",
  ],
};
