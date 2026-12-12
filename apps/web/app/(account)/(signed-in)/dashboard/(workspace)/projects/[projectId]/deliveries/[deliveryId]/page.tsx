import type { Metadata } from "next";
import { DeliveryRoute } from "@/features/workspace/routes";

export const instant = false;

export const metadata: Metadata = { title: "Delivery details" };

export default function Page() {
  return <DeliveryRoute />;
}
