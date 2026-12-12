import type { Metadata } from "next";
import { OrganizationSettingsRoute } from "@/features/workspace/routes";

export const instant = false;

export const metadata: Metadata = { title: "Organization settings" };

export default function Page() {
  return <OrganizationSettingsRoute />;
}
