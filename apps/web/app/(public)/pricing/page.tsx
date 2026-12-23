import type { Metadata } from "next";
import { cheapestPaidPlan, freePlan, monthlyDeliveries, monthlyPrice, pricingPath } from "@/features/marketing/limits";
import { Pricing } from "@/features/billing/pricing";
import { pageMetadata } from "@/lib/site";
export const metadata: Metadata = pageMetadata({ path: pricingPath, title: "Pricing", description: `Cascadehook pricing: ${monthlyDeliveries(freePlan)} free webhook deliveries a month, no card needed. Paid plans from ${monthlyPrice(cheapestPaidPlan)}/month. Signing, retries, and replay included.` });
export default function Page() { return <Pricing />; }
