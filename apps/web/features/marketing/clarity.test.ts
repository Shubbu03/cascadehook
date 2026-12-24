import { expect, test } from "bun:test";
import { competitorPath, competitors } from "@/features/marketing/compare/competitors";
import { references, tools } from "@/features/tools/catalog";
import { isRecordedPage, mayRecordVisit } from "./clarity";

const visit = (path: string, referrer = "") => mayRecordVisit(new URL(path, "https://cascadehook.com"), referrer);

test("marketing pages are recorded", () => {
  for (const path of ["/", "/pricing", "/support", "/tools", "/guides", "/guides/some-guide", "/compare", ...competitors.map(competitorPath)]) {
    expect(isRecordedPage(path)).toBe(true);
  }
});

test("pages that can show secrets or account data are not recorded", () => {
  const account = ["/login", "/onboarding", "/onboarding/project", "/invitations/accept", "/account", "/dashboard", "/dashboard/billing", "/dashboard/projects/p1/api-keys"];
  for (const path of [...account, ...tools.map((tool) => tool.href), ...references.map((reference) => reference.href)]) {
    expect(isRecordedPage(path)).toBe(false);
  }
});

test("unknown pages are not recorded", () => {
  for (const path of ["/pricing-old", "/docs", "/new-page", "/guides/a/b"]) expect(isRecordedPage(path)).toBe(false);
});

test("a visit is not recorded when its referrer is one of our unrecorded pages", () => {
  expect(visit("/support", "https://cascadehook.com/dashboard/projects/p1")).toBe(false);
  expect(visit("/", "https://cascadehook.com/invitations/accept?__clerk_ticket=t")).toBe(false);
  expect(visit("/", "https://cascadehook.com/pricing")).toBe(true);
  expect(visit("/", "https://cascadehook.com/docs/quickstart")).toBe(true);
  expect(visit("/", "https://www.google.com/")).toBe(true);
  expect(visit("/")).toBe(true);
});
