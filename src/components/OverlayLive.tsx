"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { EventStreamRefresh } from "@/components/LiveRefresh";

// Keeps the stream overlay current. Privately it listens to the same event
// stream as the app (with its read-only key); a public instance has none and
// asks for the run's change counter instead, every 15 s: an overlay runs for
// hours in OBS with nobody touching it, so the app's own back-off and idle
// pause would leave it stale.
const OVERLAY_POLL_MS = 15_000;

export function OverlayLive({ overlayKey }: { overlayKey: string }) {
  if (!IS_PUBLIC_INSTANCE) return <EventStreamRefresh url={`/api/events?overlay=${encodeURIComponent(overlayKey)}`} />;
  return <OverlayPolling overlayKey={overlayKey} />;
}

function OverlayPolling({ overlayKey }: { overlayKey: string }) {
  const router = useRouter();
  useEffect(() => {
    let seen: number | null = null;
    let stopped = false;
    const timer = setInterval(async () => {
      try {
        const response = await fetch(`/api/runs/${encodeURIComponent(overlayKey)}/version`, { cache: "no-store" });
        if (!response.ok || stopped) return;
        const { version } = (await response.json()) as { version: number };
        if (seen !== null && version !== seen) router.refresh();
        seen = version;
      } catch {
        // Offline for a moment: the next tick tries again.
      }
    }, OVERLAY_POLL_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [overlayKey, router]);
  return null;
}
