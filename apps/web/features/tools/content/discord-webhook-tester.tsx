import type { ReactNode } from "react";

export type DiscordWebhookTesterContent = {
  path: string;
  title: string;
  metaTitle: string;
  description: string;
  intro: ReactNode;
  guide: ReactNode;
  errors: ReactNode;
  limits: ReactNode;
  faq: { question: string; answer: string }[];
  trademark: { name: string; owner: string };
};

export const discordWebhookTesterContent: DiscordWebhookTesterContent = {
  path: "/tools/discord-webhook-tester",
  title: "Discord webhook tester",
  metaTitle: "Discord Webhook Tester: Send a Test Message Online",
  description: "Free Discord webhook tester. Paste a webhook URL, send a test message or embed, and see why Discord rejects it. The URL never leaves your browser.",
  intro: (
    <>
      Send a test message or embed to a Discord webhook and see exactly what Discord answers. Errors come with the field at fault and what to change. No sign-up, and the request goes straight from your browser to Discord.
    </>
  ),
  guide: (
    <>
      <h3>How to test a Discord webhook</h3>
      <ol>
        <li>In Discord, open Server Settings → Integrations → Webhooks, pick a webhook or create one, and choose Copy Webhook URL.</li>
        <li>Paste the URL above. Use Check URL only to confirm it works without posting anything.</li>
        <li>Edit the message, add an embed if you need one, and choose Send test message.</li>
        <li>Check the channel. Use Delete this test message to clean up afterward.</li>
      </ol>
      <h3>What the URL contains</h3>
      <p>
        A webhook URL has the form <code>https://discord.com/api/webhooks/&lt;id&gt;/&lt;token&gt;</code>. The token works like a password: anyone who has the URL can post to the channel as the webhook. If it leaks, open the webhook in Discord and regenerate the URL, which makes the old one return <code>Invalid Webhook Token</code>.
      </p>
      <h3>Posting into threads and forum channels</h3>
      <p>
        To post in an existing thread, add its ID as a thread ID, the same as adding <code>?thread_id=</code> to the URL. A webhook that points at a forum channel can&apos;t post to the channel itself: every message has to start a post, which needs a thread name, or reply in one.
      </p>
    </>
  ),
  errors: (
    <>
      <h3>Unknown Webhook (10015)</h3>
      <p>Discord has no webhook with this ID. Someone deleted it, or the URL was cut off when it was copied. Create a new webhook and copy its URL again.</p>
      <h3>Invalid Webhook Token (50027)</h3>
      <p>The ID is right but the token isn&apos;t. That happens after someone regenerates the URL, or when the end of the token was lost while copying.</p>
      <h3>Cannot send an empty message (50006)</h3>
      <p>The body has no <code>content</code>, <code>embeds</code>, file, or poll. A common cause in code is sending the JSON without a <code>Content-Type: application/json</code> header, so Discord sees no fields at all.</p>
      <h3>Invalid Form Body (50035)</h3>
      <p>
        A field breaks a rule, and the <code>errors</code> object names it: message text over 2,000 characters, an embed title over 256, an embed description over 4,096, more than 6,000 characters across all embeds, or a username over 80 characters or one containing &ldquo;discord&rdquo; or &ldquo;clyde&rdquo;.
      </p>
      <h3>Webhooks posted to forum channels must have a thread_name or thread_id (220001)</h3>
      <p>The webhook belongs to a forum channel. Add a thread name to start a post, or a thread ID to reply in one.</p>
      <h3>You are being rate limited (429)</h3>
      <p>
        Discord allows about 5 requests every 2 seconds for each webhook, and about 30 messages a minute in a channel. The response carries <code>retry_after</code> in seconds and a <code>Retry-After</code> header. Wait that long before retrying; repeated 429s can get your IP blocked for a while.
      </p>
    </>
  ),
  limits: (
    <>
      <ul>
        <li>Your browser sends the request directly to <code>discord.com</code>. The webhook URL and the message never pass through Cascadehook&apos;s servers, and nothing is saved.</li>
        <li>Messages are sent with <code>?wait=true</code>, so Discord returns the created message and its ID. Without it, Discord answers <code>204 No Content</code>.</li>
        <li>Mentions are blocked by default with an empty <code>allowed_mentions</code>, so a test can&apos;t ping <code>@everyone</code> by accident. Turn that off to test pings.</li>
        <li>The tester sends one embed with a title, description, link, and color. For file uploads, components, or several embeds, copy the curl command and extend it.</li>
      </ul>
    </>
  ),
  faq: [
    {
      question: "Is it safe to paste my Discord webhook URL here?",
      answer: "The request goes from your browser straight to discord.com, and the URL isn't sent to Cascadehook or saved. Treat the URL as a secret anyway: anyone who has it can post to the channel. Regenerate it in Discord if you think it leaked.",
    },
    {
      question: "How do I test a Discord webhook without posting a message?",
      answer: "Use Check URL only. It sends a GET request to the webhook URL, which returns the webhook's name and channel ID if the URL works, and posts nothing.",
    },
    {
      question: "Why does my code get a 204 response with no body?",
      answer: "That's success. Discord returns 204 No Content for webhook messages unless the URL has ?wait=true, in which case it returns 200 with the created message.",
    },
    {
      question: "Can I change the webhook's name and avatar for one message?",
      answer: "Yes. Set a username and an avatar URL. They apply to that message only; the webhook's saved name and avatar stay the same. Usernames can't contain \"discord\" or \"clyde\".",
    },
    {
      question: "How do I send an embed with a Discord webhook?",
      answer: "Add an embeds array to the JSON body. Each embed can have a title, description, url, and color, where color is a decimal number such as 5793266 for #5865F2. Open Add an embed above and copy the JSON body to see the exact shape.",
    },
  ],
  trademark: { name: "Discord", owner: "Discord Inc." },
};
