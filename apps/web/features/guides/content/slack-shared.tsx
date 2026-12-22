import type { Guide } from "../guide-page";

export const slackTool: Guide["tool"] = {
  href: "/tools/slack-request-signature-verifier",
  label: "Slack request signature verifier",
  pitch: (
    <>
      Paste <code>X-Slack-Signature</code>, <code>X-Slack-Request-Timestamp</code>, your signing secret and the raw body. The verifier tells you whether the body, the secret
      or the timestamp is the problem. It runs in your browser, so nothing you paste is sent anywhere.
    </>
  ),
};
