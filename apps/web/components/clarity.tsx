"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { isRecordedPage, mayRecordVisit } from "@/features/marketing/clarity";
import { siteURL } from "@/lib/site";

const scriptURL = "https://www.clarity.ms/tag/zxzxkpnsm9?ref=bwt";

type ClarityQueue = { (...args: unknown[]): void; q?: unknown[] };

declare global {
  interface Window {
    clarity?: ClarityQueue;
  }
}

function loadClarity() {
  const queue: ClarityQueue = (...args) => {
    (queue.q ??= []).push(args);
  };
  window.clarity = queue;
  const script = document.createElement("script");
  script.async = true;
  script.src = scriptURL;
  document.head.append(script);
}

// Clarity survives client-side navigation, so only a full load keeps it off unrecorded pages.
function leaveWithFullLoad(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
  if (link.origin !== window.location.origin || isRecordedPage(link.pathname)) return;
  event.preventDefault();
  window.location.assign(link.href);
}

export function Clarity() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.location.origin !== siteURL || !mayRecordVisit(new URL(window.location.href), document.referrer)) return;
    if (!window.clarity) loadClarity();
    window.addEventListener("click", leaveWithFullLoad, true);
    return () => window.removeEventListener("click", leaveWithFullLoad, true);
  }, []);

  // Catches navigation that did not start from a link.
  useEffect(() => {
    if (window.clarity && !isRecordedPage(pathname)) window.location.reload();
  }, [pathname]);

  return null;
}
