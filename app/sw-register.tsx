"use client";

import { useEffect } from "react";

// Registers the service worker so the app is installable as a PWA.
export function ServiceWorkerRegister() {
  useEffect(() => {
    // Only register in production — a service worker in dev interferes with
    // Next's HMR and can throw "TypeError: Load failed" in some browsers.
    if (
      process.env.NODE_ENV === "production" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Registration failures are non-fatal; the app still works online.
      });
    } else if ("serviceWorker" in navigator) {
      // Clean up any SW registered by a previous dev session.
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((r) => r.unregister()))
        .catch(() => {});
    }
  }, []);
  return null;
}
