import type { Metadata } from "next";
import { NotificationsRoute } from "@/features/workspace/routes";

export const instant = false;

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return <NotificationsRoute />;
}
