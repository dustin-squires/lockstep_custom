import { subscribe } from "@/lib/liveBus";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { getViewer, isLockedOut, visibleRunsWhere } from "@/lib/auth";
import { findRunByOverlayKey } from "@/lib/runAccess";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Server-Sent Events stream: every browser keeps one connection open and
// gets a small event whenever any client changes run data (see
// publishChange calls in src/lib/actions.ts). The client then refreshes its
// current view, so two players see each other's edits live.
export async function GET(request: Request) {
  // A serverless host runs many short-lived instances: the stream would stay
  // open on one while changes are published on another, and bill the open
  // connection the whole time. Public instances poll Run.version instead.
  if (IS_PUBLIC_INSTANCE) return new Response(null, { status: 404 });
  // With accounts on, only a logged-in visitor hears that something changed -
  // or a stream overlay holding its run's read-only key (?overlay=). Each
  // hears only the runs it may see: an overlay its own run (and only while
  // its key is still the run's key), an account the runs it is a member of;
  // without accounts, and for the admin, every run is everybody's.
  const viewer = await getViewer();
  let overlay: { runId: number; key: string } | null = null;
  if (isLockedOut(viewer)) {
    const key = new URL(request.url).searchParams.get("overlay");
    const run = await findRunByOverlayKey(key);
    if (!run || !key) return new Response(null, { status: 401 });
    overlay = { runId: run.id, key };
  }
  const memberOf = visibleRunsWhere(viewer) && viewer.user ? new Set<number>() : null;
  if (memberOf) {
    const runs = await prisma.run.findMany({ where: visibleRunsWhere(viewer), select: { id: true } });
    for (const run of runs) memberOf.add(run.id);
  }
  const userId = viewer.user?.id ?? null;
  // A run joined after the stream opened (its link was opened) is looked up once
  const mayHear = async (runId: number): Promise<boolean> => {
    if (overlay) return runId === overlay.runId;
    if (!memberOf || runId === 0) return true;
    if (memberOf.has(runId)) return true;
    if (userId === null) return false;
    if ((await prisma.runMember.count({ where: { runId, userId } })) === 0) return false;
    memberOf.add(runId);
    return true;
  };
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const send = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          closed = true;
        }
      };

      send(`: connected\n\n`);
      const unsubscribe = subscribe((payload, runId) => {
        mayHear(runId)
          .then((ok) => {
            if (ok) send(`data: ${payload}\n\n`);
          })
          .catch(() => {});
      });

      // Heartbeat: keeps idle proxies from dropping the connection, and -
      // deliberately a NAMED event rather than a bare `: ping` comment - it
      // lets the client see the stream is still alive. A comment produces no
      // JS-visible event at all, and on iOS 18 the client has nothing else to
      // go on: WebKit leaves readyState at OPEN and fires no error once the
      // connection has actually died (see LiveRefresh). `event: ping` does not
      // trigger onmessage, so it never causes a refresh of its own.
      const heartbeat = setInterval(async () => {
        // A replaced overlay key ends the streams opened with the old one
        try {
          if (overlay && (await findRunByOverlayKey(overlay.key))?.id !== overlay.runId) {
            stop();
            return;
          }
        } catch {
          // the database hiccuped: try again on the next beat
        }
        send(`event: ping\ndata: 1\n\n`);
      }, 20000);

      function stop() {
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      }
      request.signal.addEventListener("abort", stop);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
