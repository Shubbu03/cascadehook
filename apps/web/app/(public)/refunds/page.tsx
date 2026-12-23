import type { Metadata } from "next";
import { prose } from "@/components/styles";
import { pageMetadata } from "@/lib/site";
import { supportEmail } from "@/lib/support";

export const metadata: Metadata = pageMetadata({
  path: "/refunds",
  title: "Refunds and cancellation",
  description: "Cascadehook refunds and cancellation: get a full refund within seven days of your first purchase, and see how renewals and cancelling a subscription work.",
});
export default function Page() {
  return (
    <article className={prose}>
      <h1>Refunds &amp; cancellation</h1>
      <p>Effective November 2, 2026.</p>
      <h2>First-purchase refunds</h2>
      <p>You can request a full refund within seven calendar days of your first paid Cascadehook purchase. This applies to both monthly and annual subscriptions. Email <a href={"mailto:" + supportEmail}>{supportEmail}</a> from your billing email address and include your organization ID and order or subscription reference. Do not include card details.</p>
      <p>We review the request and process eligible refunds through Dodo Payments. Once a refund is issued, the refunded subscription’s paid access ends. The time for funds to appear depends on the payment method and payment provider.</p>
      <h2>Renewals and later requests</h2>
      <p>The seven-day first-purchase window does not restart on renewal or a plan change. Outside that window, payments are generally non-refundable, including unused portions of an annual term, except where applicable law requires otherwise or we agree to an exception. Contact us if a charge appears incorrect.</p>
      <h2>Stopping future renewals</h2>
      <p>Organization owners can open Billing, select Manage subscription, and cancel future renewals. Your paid access continues through the end of the paid period. Cancelling does not itself request a refund.</p>
      <h2>After paid access ends</h2>
      <p>The organization moves to Free allowances. Existing resources are not automatically deleted to meet lower resource limits, but new creation or publications can be blocked until usage fits or you upgrade. History and payloads become subject to Free retention. Finish any needed exports before your paid period ends.</p>
      <h2>Need help?</h2>
      <p>If you cannot access Billing, contact <a href={"mailto:" + supportEmail}>{supportEmail}</a>. Please contact us before requesting account deletion so we can resolve any recurring subscription.</p>
    </article>
  );
}
