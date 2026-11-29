import { siteName } from "@/lib/site";
import { competitors } from "./competitors";

export const comparePath = "/compare";
export const compareUpdated = "2026-11-28";

export const compareTitle = `Compare ${siteName}`;
export const compareMetaTitle = `${siteName} vs Svix, Hookdeck, Convoy, Hook0, and Webhook Admin`;
export const compareDescription =
  `Side-by-side comparisons of ${siteName} with Svix, Hookdeck Outpost, Convoy, Hook0, Webhook Admin, and building webhook delivery yourself: pricing, retries, signing, and when each one fits.`;
export const compareIntro =
  "Each of these ways to send webhooks to your customers wins somewhere. Each page lays out the numbers, says where the other option is the better choice, and covers what switching takes.";

const owners = competitors.flatMap((competitor) => (competitor.owner ? [competitor.owner] : []));
export const compareTrademark = `${owners.slice(0, -1).join(", ")}, and ${owners.at(-1)} are trademarks of their respective owners. ${siteName} isn't affiliated with or endorsed by any of them.`;
export const compareDisclosure = `${siteName} wrote these pages and has tried to keep them fair.`;
