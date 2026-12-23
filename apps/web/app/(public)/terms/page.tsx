import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/site";
import { supportEmail } from "@/lib/support";
import { prose } from "@/components/styles";

export const metadata: Metadata = pageMetadata({
  path: "/terms",
  title: "Terms of use",
  description: "The terms for using Cascadehook, a webhook delivery service: your account and data, permitted use, plans and limits, paid subscriptions, and availability.",
});

export default function Page() {
  return (
    <article className={prose}>
      <h1>Terms of use</h1>
      <p>Effective November 30, 2026. These terms govern your use of Cascadehook, an independently operated webhook delivery service based in India. Contact <a href={"mailto:" + supportEmail}>{supportEmail}</a> with questions.</p>
      <h2>Your account and content</h2>
      <p>You are responsible for your account, organization members, API keys, receiver endpoints, and the data you publish. Only send data you are authorized to process and deliver. Keep credentials secure and notify us if you suspect unauthorized access.</p>
      <h2>Permitted use</h2>
      <p>Use Cascadehook for lawful application events. Do not send spam, malware, stolen credentials, or unlawful content; attack receivers or the service; bypass quotas; or use multiple accounts to evade limits. We may restrict abusive activity to protect other users and receivers.</p>
      <h2>Plans and service limits</h2>
      <p>Cascadehook offers a Free plan and paid subscriptions. Current prices and allowances are listed on the <Link href="/pricing">pricing page</Link>, and your organization’s dashboard shows the limits that apply to it. Usage and resource limits protect the service. Accepted deliveries and automatic retries can continue after new publications are blocked by a limit. There are no automatic overage charges.</p>
      <p>We may change the service, its plans, or its limits as the product develops. We will give notice before a price change applies to an existing paid subscription.</p>
      <h2>Paid subscriptions</h2>
      <p>Paid subscriptions belong to an organization. Its owner purchases and manages them from Billing in the dashboard. Payments are processed by Dodo Payments under its own terms. Prices are listed in USD; checkout can show a local currency and applicable taxes for your country. Subscriptions renew automatically each month or year until cancelled. Plan changes are scheduled for the next renewal, and promotional discounts apply only as described at checkout.</p>
      <p>Cancelling stops future renewals, and paid access continues through the end of the paid period. Refunds follow the <Link href="/refunds">refund and cancellation policy</Link>.</p>
      <h2>Delivery and availability</h2>
      <p>Webhook acceptance and receiver delivery are different outcomes. Delivery uses bounded retries and can produce duplicates. Receivers must verify signatures and handle repeated deliveries safely. History and payloads are subject to scheduled retention cleanup. Keep your own copy of information you need long term.</p>
      <p>We maintain the service with reasonable care, but do not currently offer an uptime SLA, guaranteed delivery time, or 24/7 support. Internet failures, receiver failures, maintenance, and third-party outages can affect availability. To the extent permitted by applicable law, the service is provided without additional warranties; nothing here excludes rights or liability that cannot legally be excluded.</p>
      <h2>Privacy and closing your account</h2>
      <p>Our <Link href="/privacy">privacy policy</Link> explains how data is used. You can request account or organization deletion in the dashboard, subject to ownership and membership requirements. Deletion initiates background cleanup and is not an instant erasure of provider records or backups. We may suspend access for misuse or material breaches of these terms.</p>
    </article>
  );
}
