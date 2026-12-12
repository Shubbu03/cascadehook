"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";

export function useRevealObserver(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let observer: IntersectionObserver | undefined;

    const observeSections = () => {
      observer?.disconnect();
      if (motionPreference.matches || !("IntersectionObserver" in window)) return;

      observer = new IntersectionObserver(
        (entries, currentObserver) => {
          for (const entry of entries) {
            if (!entry.isIntersecting && entry.boundingClientRect.top >= window.innerHeight) {
              entry.target.setAttribute("data-visible", "false");
              continue;
            }
            entry.target.setAttribute("data-visible", "true");
            currentObserver.unobserve(entry.target);
          }
        },
        { rootMargin: "0px 0px -10% 0px" },
      );

      root
        .querySelectorAll("[data-motion]:not([data-visible='true'])")
        .forEach((section) => observer?.observe(section));
    };

    observeSections();
    motionPreference.addEventListener("change", observeSections);

    return () => {
      observer?.disconnect();
      motionPreference.removeEventListener("change", observeSections);
    };
  }, [ref]);
}

export function LandingMotion({ children }: { children: ReactNode; }) {
  const page = useRef<HTMLDivElement>(null);
  useRevealObserver(page);

  return (
    <div className={"[--landing-header-height:96px] min-h-svh bg-background text-foreground max-[53.125rem]:[--landing-header-height:88px] max-[37.5rem]:[--landing-header-height:80px] motion-safe:[&_[data-motion='reveal'][data-visible='false']]:opacity-0 motion-safe:[&_[data-motion='reveal'][data-visible='true']]:animate-landing-content-reveal"} ref={page}>
      {children}
    </div>
  );
}
