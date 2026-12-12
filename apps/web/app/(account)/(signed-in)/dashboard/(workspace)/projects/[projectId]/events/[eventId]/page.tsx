import type { Metadata } from "next";
import { EventRoute } from "@/features/workspace/routes";

export const instant = false;

export const metadata: Metadata = { title: "Event details" };

export default function Page() {
  return <EventRoute />;
}
