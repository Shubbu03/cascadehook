"use client";

import { useEffect, useRef, type ComponentProps } from "react";

// SMIL animations tick on the main thread every frame even off screen, so pause them while out of view.
export function OffscreenPausedSvg(props: Omit<ComponentProps<"svg">, "ref">) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const apply = () => {
      if (visible && !reduced.matches) svg.unpauseAnimations();
      else svg.pauseAnimations();
    };
    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
        visible = entry?.isIntersecting ?? true;
        apply();
      }, { rootMargin: "100px 0px" })
      : undefined;
    observer?.observe(svg);
    reduced.addEventListener("change", apply);
    apply();
    return () => {
      observer?.disconnect();
      reduced.removeEventListener("change", apply);
    };
  }, []);

  return <svg {...props} ref={ref} />;
}
