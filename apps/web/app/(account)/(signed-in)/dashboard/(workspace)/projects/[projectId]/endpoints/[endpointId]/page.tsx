import type { Metadata } from "next";
import { EndpointRoute } from "@/features/workspace/routes";

export const instant = false;

export const metadata: Metadata = { title: "Endpoint settings" };

export default function Page() {
  return <EndpointRoute />;
}
