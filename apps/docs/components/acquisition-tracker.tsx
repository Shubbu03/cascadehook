"use client";

import { useEffect } from "react";
import { acquisitionCookie, classifyAcquisition } from "../../web/features/marketing/acquisition";

// Same origin as the web app, so onboarding reads this cookie when a docs visitor signs up.
export function AcquisitionTracker() {
  useEffect(() => {
    if (document.cookie.split("; ").some((cookie) => cookie.startsWith(acquisitionCookie + "="))) return;
    const source = classifyAcquisition(new URL(window.location.href), document.referrer);
    if (!source) return;
    document.cookie = `${acquisitionCookie}=${source}; Path=/; Max-Age=${60 * 60 * 24 * 90}; SameSite=Lax; Secure`;
  }, []);
  return null;
}
