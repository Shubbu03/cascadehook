"use client";

import { useEffect, useRef, type ReactNode } from "react";

type TrackNode = { x: number; y: number; top: number; bottom: number; section: HTMLElement | null; start: boolean };

export const cascadePulseEvent = "cascade:pulse";

// Where the travelling event sits in the viewport while scrolling.
const viewportAnchor = 0.55;
// Bezier handle length for a quarter ellipse.
const kappa = 0.5523;

function findLength(ys: number[], lens: number[], target: number) {
  if (target <= ys[0]) return 0;
  if (target >= ys[ys.length - 1]) return lens[lens.length - 1];
  let low = 0;
  let high = ys.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (ys[mid] <= target) low = mid;
    else high = mid;
  }
  const span = ys[high] - ys[low] || 1;
  return lens[low] + ((target - ys[low]) / span) * (lens[high] - lens[low]);
}

type Point = { x: number; y: number };

// Segments per bezier when flattening; keeps the polyline within a fraction of a pixel of the drawn curve.
const curveSteps = 24;

function cubicTo(points: Point[], c1: Point, c2: Point, end: Point) {
  const start = points[points.length - 1];
  for (let step = 1; step <= curveSteps; step++) {
    const t = step / curveSteps;
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const e = t * t * t;
    points.push({ x: a * start.x + b * c1.x + c * c2.x + e * end.x, y: a * start.y + b * c1.y + c * c2.y + e * end.y });
  }
}

// Samples the polyline every `spacing` px of length. getPointAtLength walks the whole path on every call, so
// sampling a page-long track with it cost hundreds of milliseconds per layout on desktop.
function sampleEvenly(points: Point[], total: number, spacing: number) {
  const cumulative = [0];
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1];
    const to = points[index];
    cumulative.push(cumulative[index - 1] + Math.hypot(to.x - from.x, to.y - from.y));
  }
  // Scale to the browser's own length so the dash offset still lines up with the drawn path.
  const scale = total / (cumulative[cumulative.length - 1] || 1);
  const steps = Math.max(2, Math.ceil(total / spacing));
  const xs: number[] = [];
  const ys: number[] = [];
  const lens: number[] = [];
  let segment = 1;
  for (let step = 0; step <= steps; step++) {
    const length = (total * step) / steps;
    const target = length / scale;
    while (segment < points.length - 1 && cumulative[segment] < target) segment++;
    const span = cumulative[segment] - cumulative[segment - 1] || 1;
    const t = Math.min(1, Math.max(0, (target - cumulative[segment - 1]) / span));
    const from = points[segment - 1];
    const to = points[segment];
    lens.push(length);
    xs.push(from.x + (to.x - from.x) * t);
    // The path only moves down or sideways, so y never decreases.
    ys.push(Math.max(from.y + (to.y - from.y) * t, ys[ys.length - 1] ?? -Infinity));
  }
  return { xs, ys, lens };
}

// Draws one line through every [data-cascade-node] inside, stepping sideways between sections the way the
// logo's bars step down, and moves the published event along it with the scroll position.
export function CascadeTrack({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const layer = useRef<SVGSVGElement>(null);
  const base = useRef<SVGPathElement>(null);
  const fill = useRef<SVGPathElement>(null);
  const comet = useRef<SVGCircleElement>(null);
  const dot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = root.current;
    const canvas = svg.current;
    const fillCanvas = layer.current;
    const basePath = base.current;
    const fillPath = fill.current;
    const cometDot = comet.current;
    const eventDot = dot.current;
    if (!container || !canvas || !fillCanvas || !basePath || !fillPath || !cometDot || !eventDot) return;

    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let nodes: TrackNode[] = [];
    let nodeLengths: number[] = [];
    let ys: number[] = [];
    let scrollYs: number[] = [];
    let xs: number[] = [];
    let lens: number[] = [];
    let total = 0;
    let frame = 0;
    let cometFrame = 0;
    // Layout is read only in measure() and the scroll/resize handlers, never inside the per-frame update.
    let originTop = 0;
    let scrollTop = window.scrollY;
    let viewportHeight = window.innerHeight;
    let drawn = -1;
    const active: boolean[] = [];

    // Interpolates between samples; snapping to the nearest one moved the event in 6px steps.
    const pointAt = (length: number) => {
      const last = lens.length - 1;
      if (last < 1) return { x: xs[0] ?? 0, y: ys[0] ?? 0 };
      const position = Math.min(last, Math.max(0, (length / (total || 1)) * last));
      const index = Math.min(last - 1, Math.floor(position));
      const t = position - index;
      return { x: xs[index] + (xs[index + 1] - xs[index]) * t, y: ys[index] + (ys[index + 1] - ys[index]) * t };
    };

    const measure = () => {
      const box = container.getBoundingClientRect();
      scrollTop = window.scrollY;
      viewportHeight = window.innerHeight;
      originTop = box.top + scrollTop;
      nodes = Array.from(container.querySelectorAll<HTMLElement>("[data-cascade-node]"))
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => {
          const rect = element.getBoundingClientRect();
          const section = element.closest("section");
          const sectionRect = section?.getBoundingClientRect() ?? rect;
          return {
            x: rect.left + rect.width / 2 - box.left,
            y: rect.top + rect.height / 2 - box.top,
            top: sectionRect.top - box.top,
            bottom: sectionRect.bottom - box.top,
            section,
            start: element.dataset.cascadeNode === "start",
          };
        });

      canvas.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
      fillCanvas.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
      drawn = -1;
      active.length = 0;
      if (nodes.length < 2) {
        basePath.removeAttribute("d");
        fillPath.removeAttribute("d");
        total = 0;
        return;
      }

      let d = `M${nodes[0].x} ${nodes[0].y}`;
      const points: Point[] = [{ x: nodes[0].x, y: nodes[0].y }];
      const lineTo = (x: number, y: number) => {
        d += ` L${x} ${y}`;
        points.push({ x, y });
      };
      const curveTo = (x1: number, y1: number, x2: number, y2: number, x: number, y: number) => {
        d += ` C${x1} ${y1} ${x2} ${y2} ${x} ${y}`;
        cubicTo(points, { x: x1, y: y1 }, { x: x2, y: y2 }, { x, y });
      };
      const crossings: [number, number][] = [];
      for (let index = 0; index < nodes.length - 1; index++) {
        const from = nodes[index];
        const to = nodes[index + 1];
        const dx = to.x - from.x;
        if (Math.abs(dx) < 1) {
          lineTo(to.x, to.y);
          continue;
        }
        // A rounded step: turn out of the column, run level through the gap between sections, and curve
        // down into the next marker. The level run sits just above the boundary, below any content.
        const run = Math.min(from.bottom - 8, to.y - 24);
        const direction = Math.sign(dx);
        const rx = Math.min(160, Math.abs(dx) / 2);
        const ryOut = Math.max(12, Math.min(120, run - from.y));
        const ryIn = Math.max(12, Math.min(120, to.y - run));
        const leave = run - ryOut;
        const turnOut = from.x + direction * rx;
        const turnIn = to.x - direction * rx;
        lineTo(from.x, leave);
        curveTo(from.x, leave + kappa * ryOut, turnOut - direction * kappa * rx, run, turnOut, run);
        lineTo(turnIn, run);
        curveTo(turnIn + direction * kappa * rx, run, to.x, run + ryIn - kappa * ryIn, to.x, run + ryIn);
        if (run + ryIn < to.y) lineTo(to.x, to.y);
        crossings.push([leave, run + ryIn]);
      }
      basePath.setAttribute("d", d);
      fillPath.setAttribute("d", d);
      total = basePath.getTotalLength();
      fillPath.style.strokeDasharray = `${total} ${total}`;
      ({ xs, ys, lens } = sampleEvenly(points, total, 6));
      // Level runs have no vertical extent, so spread each whole crossing over the scroll distance it spans.
      // Otherwise the event would jump across the page in a single frame.
      scrollYs = ys.slice();
      for (const [top, bottom] of crossings) {
        const first = ys.findIndex((y) => y >= top - 0.5);
        const last = ys.findIndex((y, index) => index > first && y >= bottom - 0.5);
        if (first < 0 || last <= first) continue;
        const span = lens[last] - lens[first] || 1;
        for (let index = first; index <= last; index++) {
          scrollYs[index] = top + ((lens[index] - lens[first]) / span) * (bottom - top);
        }
      }
      nodeLengths = nodes.map((node) => findLength(scrollYs, lens, node.y));
    };

    const update = () => {
      if (!total) return;
      const reduced = reducedQuery.matches;
      const anchor = viewportHeight * viewportAnchor - (originTop - scrollTop);
      const length = reduced ? total : Math.min(total, Math.max(0, findLength(scrollYs, lens, anchor)));
      // Repaint the line only when it actually grows or shrinks by a visible amount.
      if (Math.abs(length - drawn) < 0.5) return;
      drawn = length;
      fillPath.style.strokeDashoffset = String(total - length);
      const point = pointAt(length);
      eventDot.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
      eventDot.style.opacity = reduced ? "0" : "1";
      nodes.forEach((node, index) => {
        if (!node.section || node.start) return;
        const reached = length >= nodeLengths[index] - 2;
        if (active[index] === reached) return;
        active[index] = reached;
        node.section.dataset.active = String(reached);
      });
    };

    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        update();
      });
    };

    const onScroll = () => {
      scrollTop = window.scrollY;
      schedule();
    };

    const onResize = () => {
      scrollTop = window.scrollY;
      viewportHeight = window.innerHeight;
      schedule();
    };

    const relayout = () => {
      measure();
      update();
    };

    // The start node sits inside the hero card, whose reveal transform moves it, so measure again once that
    // reveal ends. Every other animation inside leaves the nodes where they are and must not trigger a re-measure.
    let settleFrame = 0;
    const settle = (event: AnimationEvent) => {
      if (event.animationName !== "landing-content-reveal") return;
      if (!(event.target instanceof Element) || !event.target.querySelector("[data-cascade-node]")) return;
      if (settleFrame) return;
      settleFrame = requestAnimationFrame(() => {
        settleFrame = 0;
        relayout();
      });
    };

    const pulse = (event: Event) => {
      if (reducedQuery.matches || !total) return;
      const sectionId = (event as CustomEvent<{ from: string }>).detail?.from;
      const index = nodes.findIndex((node) => node.section?.id === sectionId);
      if (index < 0 || index >= nodes.length - 1) return;
      const from = nodeLengths[index];
      const to = nodeLengths[index + 1];
      const started = performance.now();
      cancelAnimationFrame(cometFrame);
      const run = (now: number) => {
        const progress = Math.min(1, (now - started) / 1300);
        const eased = 1 - (1 - progress) ** 3;
        const point = pointAt(from + (to - from) * eased);
        cometDot.setAttribute("cx", String(point.x));
        cometDot.setAttribute("cy", String(point.y));
        cometDot.style.opacity = String(progress < 0.85 ? 1 : (1 - progress) / 0.15);
        if (progress < 1) cometFrame = requestAnimationFrame(run);
      };
      cometFrame = requestAnimationFrame(run);
    };

    relayout();
    const resizeObserver = new ResizeObserver(relayout);
    resizeObserver.observe(container);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener(cascadePulseEvent, pulse);
    reducedQuery.addEventListener("change", relayout);
    container.addEventListener("animationend", settle);

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(cometFrame);
      cancelAnimationFrame(settleFrame);
      resizeObserver.disconnect();
      container.removeEventListener("animationend", settle);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener(cascadePulseEvent, pulse);
      reducedQuery.removeEventListener("change", relayout);
    };
  }, []);

  return (
    <div ref={root} className="relative">
      <svg ref={svg} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible">
        <path ref={base} fill="none" strokeWidth={1.5} className="stroke-border" />
      </svg>
      {/* Its own layer, so redrawing the line while scrolling doesn't repaint the page content around it. */}
      <svg ref={layer} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible will-change-transform">
        <path ref={fill} fill="none" strokeWidth={2} strokeLinecap="round" className="stroke-accent" />
        <circle ref={comet} r={5} className="fill-accent" style={{ opacity: 0 }} />
      </svg>
      {children}
      <div ref={dot} aria-hidden="true" className="pointer-events-none absolute top-0 left-0 z-2 opacity-0 transition-opacity duration-300 will-change-transform">
        <span className="absolute -top-1.5 -left-1.5 size-3 rounded-full bg-accent shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_16%,transparent),0_0_8px_1px_color-mix(in_srgb,var(--accent)_20%,transparent)] after:absolute after:inset-0 after:rounded-full after:opacity-0 after:shadow-[0_0_0_8px_color-mix(in_srgb,var(--accent)_26%,transparent),0_0_30px_10px_color-mix(in_srgb,var(--accent)_55%,transparent)] after:content-[''] motion-safe:after:animate-event-glow" />
      </div>
    </div>
  );
}
