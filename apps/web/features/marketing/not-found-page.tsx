import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { PublicShell } from "@/components/marketing/public-shell";

function UndeliveredWebhook() {
  return (
    <svg viewBox="0 0 360 116" fill="none" aria-hidden="true" className="w-full max-w-90 overflow-visible">
      <rect x="8" y="8" width="56" height="56" rx="14" strokeWidth="1.5" className="fill-surface stroke-border" />
      <g className="fill-accent">
        <rect x="21.5" y="24.5" width="19" height="5" rx="1" />
        <rect x="26.5" y="33.5" width="19" height="5" rx="1" />
        <rect x="31.5" y="42.5" width="19" height="5" rx="1" />
      </g>
      <path d="M64 36H164" strokeWidth="2" strokeLinecap="round" className="stroke-accent" />
      <path d="M174 30l12 12M186 30l-12 12" strokeWidth="2.5" strokeLinecap="round" className="stroke-danger" />
      <path d="M200 36H292" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 8" className="stroke-input-border" />
      <rect x="296" y="8" width="56" height="56" rx="14" strokeWidth="1.5" strokeDasharray="5 5" className="stroke-input-border" />
      <g transform="translate(180 92)">
        <g transform="rotate(14)" className="motion-safe:animate-webhook-drop">
          <rect x="-19" y="-13" width="38" height="26" rx="6" strokeWidth="1.5" className="fill-danger-subtle stroke-danger" />
          <path
            d="M-4 -6c-3 0-2 5-5 6c3 1 2 6 5 6M4 -6c3 0 2 5 5 6c-3 1-2 6-5 6"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-danger"
          />
        </g>
      </g>
    </svg>
  );
}

export function NotFoundPage() {
  return (
    <PublicShell>
      <section aria-labelledby="not-found-heading" className="flex flex-col items-center py-[clamp(24px,6vw,88px)] text-center">
        <UndeliveredWebhook />
        <h1 id="not-found-heading" className="mt-6 text-[clamp(112px,18vw,200px)] font-medium leading-none tracking-tighter">404</h1>
        <p className="mt-4 text-muted text-[17px] leading-[1.7] text-balance">Page not found. Nothing is listening at this address.</p>
        <Link
          href="/"
          className="mt-8 inline-flex min-h-12 items-center justify-center gap-4 rounded-full border border-solid border-transparent bg-foreground px-5.25 py-3 text-sm font-medium text-background transition-colors duration-150 hover:bg-[color-mix(in_srgb,var(--foreground)_84%,var(--background))] motion-reduce:transition-none motion-safe:[&_svg]:transition-transform motion-safe:[&:hover_svg]:translate-x-0.75"
        >
          Back to home <ArrowRightIcon size={18} aria-hidden="true" />
        </Link>
      </section>
    </PublicShell>
  );
}
