"use client";

import { useSyncExternalStore } from "react";

const changeEvent = "cascadehook-test-delivery-dismissed";
// Keeps the card hidden for this page's lifetime when localStorage is unavailable.
const dismissedInMemory = new Set<string>();

function storageKey(projectId: string) {
  return "cascadehook-test-delivery-dismissed:" + projectId;
}

function subscribe(onChange: () => void) {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(projectId: string) {
  if (dismissedInMemory.has(projectId)) return true;
  try { return localStorage.getItem(storageKey(projectId)) === "1"; } catch { return false; }
}

export function dismissTestDelivery(projectId: string) {
  dismissedInMemory.add(projectId);
  try { localStorage.setItem(storageKey(projectId), "1"); } catch { /* in-memory fallback applies */ }
  window.dispatchEvent(new Event(changeEvent));
}

export function useTestDeliveryDismissed(projectId: string) {
  // Report dismissed on the server so the card never flashes in before hydration hides it.
  return useSyncExternalStore(subscribe, () => read(projectId), () => true);
}
