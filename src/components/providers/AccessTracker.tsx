"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const DEDUP_WINDOW_MS = 5000;

/**
 * Non-priority, fire-and-forget access tracker.
 * Runs during browser idle time with keepalive so it never delays UI navigation.
 */
export default function AccessTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/api")) return;

    const dedupKey = `access_track:${pathname}`;
    try {
      const last = sessionStorage.getItem(dedupKey);
      if (last && Date.now() - Number(last) < DEDUP_WINDOW_MS) {
        return;
      }
      sessionStorage.setItem(dedupKey, String(Date.now()));
    } catch {
      // Ignore storage access errors in restricted browsers
    }

    const send = () => {
      try {
        fetch("/api/access-logs/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: pathname, eventType: "page_view" }),
          keepalive: true,
        }).catch(() => {});
      } catch {
        // Non-priority: never disrupt user interaction
      }
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(send, { timeout: 2500 });
      return () => win.cancelIdleCallback?.(id);
    }

    const timer = window.setTimeout(send, 1200);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return null;
}
