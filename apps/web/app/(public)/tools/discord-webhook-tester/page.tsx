import type { Metadata } from "next";
import { discordWebhookTesterContent } from "@/features/tools/content/discord-webhook-tester";
import { DiscordWebhookTesterPage, discordWebhookTesterMetadata } from "@/features/tools/discord/page";

export const metadata: Metadata = discordWebhookTesterMetadata(discordWebhookTesterContent);

export default function Page() {
  return <DiscordWebhookTesterPage content={discordWebhookTesterContent} />;
}
