// Runs once per server start (Next's instrumentation hook). It starts the
// auto-tracking's poller (src/lib/sync/server/poller.ts) on a self-hosted
// install: never on a public instance, never in the Edge runtime, and not at
// all with LOCKSTEP_SYNC=off. The poller idles until a run connects a game.
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";

export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs" || IS_PUBLIC_INSTANCE) return;
  if ((process.env.LOCKSTEP_SYNC ?? "").toLowerCase() === "off") return;
  const { startSyncPoller } = await import("@/lib/sync/server/poller");
  startSyncPoller();
}
