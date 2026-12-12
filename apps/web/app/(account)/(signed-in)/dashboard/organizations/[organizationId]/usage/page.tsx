import { redirect } from "next/navigation";
import { billingHref } from "@/lib/plans";

export default async function Page({ params }: { params: Promise<{ organizationId: string }> }) {
  const { organizationId } = await params;
  redirect(billingHref(organizationId));
}
