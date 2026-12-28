import { clerkMiddleware } from "@clerk/nextjs/server";
import {
  NextResponse,
  type NextFetchEvent,
  type NextRequest,
} from "next/server";
import { prefersMarkdown } from "@/lib/negotiation";
import { isMissingPublicPage } from "@/lib/public-slugs";
import { isAuthConfigured } from "@/lib/server/auth";

const clerkHandler = clerkMiddleware();

function markdownTarget(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/index.md") return "/md";
  if (pathname === "/compare.md") return "/md/compare";
  if (pathname === "/tools.md" || pathname === "/guides.md" || ((pathname.startsWith("/tools/") || pathname.startsWith("/compare/") || pathname.startsWith("/guides/")) && pathname.endsWith(".md"))) {
    return "/md" + pathname.slice(0, -".md".length);
  }
  if (!prefersMarkdown(request.headers.get("accept"))) return undefined;
  if (pathname === "/") return "/md";
  if (pathname === "/compare" || pathname.startsWith("/compare/")) return "/md" + pathname;
  if (pathname === "/tools" || pathname.startsWith("/tools/")) return "/md" + pathname;
  if (pathname === "/guides" || pathname.startsWith("/guides/")) return "/md" + pathname;
  return undefined;
}

function isMarkdownCapable(pathname: string) {
  return pathname === "/" || pathname === "/compare" || pathname === "/compare.md" || pathname.startsWith("/compare/") || pathname === "/tools" || pathname.startsWith("/tools/") || pathname === "/index.md" || pathname === "/tools.md"
    || pathname === "/guides" || pathname === "/guides.md" || pathname.startsWith("/guides/");
}

export default function middleware(request: NextRequest, event: NextFetchEvent) {
  if (isMarkdownCapable(request.nextUrl.pathname)) {
    // Once the page starts streaming its status is fixed at 200, so unknown slugs go to a path with no route.
    const target = markdownTarget(request) ?? (isMissingPublicPage(request.nextUrl.pathname) ? "/not-found" : undefined);
    const response = target ? NextResponse.rewrite(new URL(target, request.url)) : NextResponse.next();
    response.headers.append("Vary", "Accept");
    return response;
  }
  if (!isAuthConfigured()) return NextResponse.next();
  return clerkHandler(request, event);
}

export const config = {
  matcher: [
    "/",
    "/index.md",
    "/compare",
    "/compare.md",
    "/compare/:path*",
    "/tools",
    "/tools.md",
    "/tools/:path*",
    "/guides",
    "/guides.md",
    "/guides/:path*",
    "/login(.*)",
    "/sign-in(.*)",
    "/sign-up(.*)",
    "/onboarding(.*)",
    "/invitations/accept(.*)",
    "/dashboard(.*)",
    "/account(.*)",
    "/__clerk/(.*)",
  ],
};
