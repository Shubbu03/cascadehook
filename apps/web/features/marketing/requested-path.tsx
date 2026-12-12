"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export function RequestedPath() {
  const path = useSyncExternalStore(subscribe, () => window.location.pathname, () => null);
  return <>{path ?? "/…"}</>;
}
