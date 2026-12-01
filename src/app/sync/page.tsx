import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGameOrDefault } from "@/lib/data";
import { resolveRunId } from "@/lib/runs";
import { getLang } from "@/lib/i18n/getLang";
import { translations } from "@/lib/i18n/dictionary";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { prisma } from "@/lib/prisma";
import { RunProviders } from "@/components/RunProviders";
import { RunLanding } from "@/components/RunLanding";
import { SyncSettingsView } from "@/components/SyncSettingsView";
import { parseSyncPolicy } from "@/lib/sync/policy";
import { getViewer, mayDeleteRun } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translations[await getLang()].sync.title };
}

// Auto-tracking from RetroArch (docs/auto-tracking.md): where each player's
// game runs, a connection test and the state of each connection. Linked from
// the run's settings; a public instance has no auto-tracking.
export default async function SyncPage({ searchParams }: { searchParams: Promise<{ run?: string }> }) {
  if (IS_PUBLIC_INSTANCE) notFound();
  const { run } = await searchParams;
  const resolvedRun = await resolveRunId(run);
  if (!resolvedRun) return <RunLanding />;
  const { runId, runKey, players, gameId, settings } = resolvedRun;
  const game = getGameOrDefault(gameId);
  const lang = await getLang();
  const sources = await prisma.syncSource.findMany({ where: { runId } });
  const off = (process.env.LOCKSTEP_SYNC ?? "").toLowerCase() === "off";
  // A pairing code lets its holder feed this player's game into the run, and
  // only the run's owner may set it up: other members do not see it
  const owner = await mayDeleteRun(runId, await getViewer());
  return (
    <RunProviders run={resolvedRun} game={game} lang={lang}>
      <SyncSettingsView
        lang={lang}
        runKey={runKey}
        off={off}
        bridgePort={Number(process.env.LOCKSTEP_BRIDGE_PORT) || 55356}
        policy={parseSyncPolicy((await prisma.run.findUnique({ where: { id: runId }, select: { syncPolicyJson: true } }))?.syncPolicyJson)}
        players={players.map((player) => {
          const source = sources.find((s) => s.player === player);
          return {
            player,
            label: settings.playerNames[player]?.trim() || translations[lang].player[player],
            source: source
              ? {
                  kind: source.kind,
                  pairCode: owner ? source.pairCode : null,
                  host: source.host,
                  port: source.port,
                  enabled: source.enabled,
                  gameCode: source.gameCode,
                  lastSeenAt: source.lastSeenAt?.getTime() ?? null,
                  lastError: source.lastError,
                }
              : null,
          };
        })}
      />
    </RunProviders>
  );
}
