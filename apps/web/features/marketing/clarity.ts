// An allowlist, so new pages stay unrecorded; visitors paste secrets into individual tools.
const recordedPage = /^\/(?:(?:pricing|support|terms|privacy|refunds|tools|guides|compare)?|(?:guides|compare)\/[^/]+)$/;

export function isRecordedPage(pathname: string) {
  return recordedPage.test(pathname);
}

// Clarity also reports the referrer, and account URLs carry project IDs and invitation tickets.
export function mayRecordVisit(url: URL, referrer: string) {
  if (!isRecordedPage(url.pathname)) return false;
  if (!URL.canParse(referrer)) return true;
  const from = new URL(referrer);
  return from.origin !== url.origin || isRecordedPage(from.pathname) || /^\/docs(?:\/|$)/.test(from.pathname);
}
