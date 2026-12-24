import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { supportEmail } from "@/lib/support";
import { prose } from "@/components/styles";

export const metadata: Metadata = pageMetadata({
  path: "/privacy",
  title: "Privacy policy",
  description: "How Cascadehook handles account, endpoint, event, and delivery data: what is processed and why, service providers, retention, deletion, and your choices.",
});

export default function Page() {
  return (
    <article className={prose}>
      <h1>Privacy policy</h1>
      <p>Effective December 24, 2026. This policy describes how Cascadehook, independently operated from India, processes information while providing webhook delivery.</p>
      <h2>Information we process</h2>
      <ul>
        <li>Account identifiers, authentication information supplied by Clerk, organization memberships, and profile details needed for account and invitation features.</li>
        <li>Endpoint URLs, subscriptions to event types, event payloads, delivery and attempt metadata, and configuration you supply.</li>
        <li>API-key hashes and display prefixes, encrypted endpoint signing secrets, and encrypted invitation email payloads. API keys are disclosed once when created.</li>
        <li>For paid subscriptions: plan, billing interval, subscription status, billing country, and Dodo Payments customer and subscription references. Card and payment details are entered with Dodo Payments and are not stored by Cascadehook.</li>
        <li>Support conversations, invitation email addresses, email delivery status, and operational logs needed to operate and protect the service.</li>
      </ul>
      <h2>How information is used</h2>
      <p>We use this information to authenticate users, enforce organization access, deliver events to the endpoints you configure, send transactional messages, answer support requests, prevent abuse, and diagnose failures.</p>
      <p>You control the event payloads and receiver destinations. Avoid publishing data you do not have permission to share. Receivers independently control the data delivered to them.</p>
      <h2>Service providers</h2>
      <p>Clerk processes authentication and identity; Resend processes transactional and support email; Dodo Payments processes subscription payments, billing details, and taxes. Our hosting and database providers process application data to run the service. These providers may process data outside India under their own service terms and privacy policies.</p>
      <h2>Retention and deletion</h2>
      <p>Event payloads and delivery history are removed by scheduled retention cleanup. Active deliveries and recent replay work can delay cleanup. Aggregate usage and operational records can remain after event payloads are removed. Notification history is normally retained for 90 days.</p>
      <p>Account and organization deletion request background cleanup. Provider records and backups may persist under their retention policies. Email us for questions about support-message retention or deletion.</p>
      <h2>Webhook tester</h2>
      <p>The free webhook tester at /tools/webhook-tester stores the requests sent to each temporary URL so the browser that created it can show them: method, path, query string, headers, body, source IP address, and country. They are stored on Cloudflare infrastructure kept separate from the webhook delivery service, and the URL and its requests are deleted 24 hours after creation, or earlier when you delete them. Request contents are not logged. Signing secrets entered for signature checks stay in your browser and are never sent or saved. When you send a test delivery from the dashboard, the test endpoint&apos;s signing secret is stored with its temporary URL so the tester can answer the ownership challenge, and is deleted with it. Use the tester only for test data.</p>
      <h2>Website analytics</h2>
      <p>We use Microsoft Clarity on our public pages, such as the homepage, pricing, guides, and comparisons, to see how visitors use them and improve them. Clarity records page views, clicks, scrolling, and mouse movement, and turns them into session replays and heatmaps. It also receives technical details such as browser, device, approximate location, and the page that linked to us. Text typed into form fields is masked. Clarity does not run on the sign-in pages, the dashboard, the webhook tester, or the individual webhook tools.</p>
      <p>Clarity uses first-party and third-party cookies, and Microsoft uses some of the third-party cookies for advertising. Microsoft handles this data under the <a href="https://www.microsoft.com/privacy/privacystatement">Microsoft Privacy Statement</a>. Blocking cookies or scripts from clarity.ms does not affect Cascadehook.</p>
      <h2>Browser storage</h2>
      <p>Authentication uses Clerk-managed session mechanisms. Cascadehook also stores preferences such as theme choice. When you arrive from another site, a first-party cookie keeps a coarse source label, such as “google” or “chatgpt”, for 90 days, without the referring address. If you then create an organization, that label is saved with it so we can see which channels bring customers. Application code does not save project API keys or signing secrets in browser storage. The webhook tester keeps its temporary URL and private viewing key in local storage until the URL expires.</p>
      <h2>Your choices and contact</h2>
      <p>You can manage resources and request account deletion in the dashboard. Contact <a href={"mailto:" + supportEmail}>{supportEmail}</a> for access, correction, or deletion requests, or questions about this policy. We may verify your identity before acting on a request.</p>
      <h2>Policy updates</h2>
      <p>We will publish updates here and provide notice of material changes through the service or an appropriate contact channel.</p>
    </article>
  );
}
