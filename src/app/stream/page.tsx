import type { Metadata } from "next";
import { getGameOrDefault } from "@/lib/data";
import { resolveRunId } from "@/lib/runs";
import { getLang } from "@/lib/i18n/getLang";
import { translations } from "@/lib/i18n/dictionary";
import { parseOverlaySettings } from "@/lib/overlay";
import { prisma } from "@/lib/prisma";
import { RunProviders } from "@/components/RunProviders";
import { RunLanding } from "@/components/RunLanding";
import { StreamSettingsView } from "@/components/StreamSettingsView";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translations[await getLang()].stream.title };
}

// The stream overlay's settings: its read-only link, a builder for the
// address of each OBS browser source with a live preview, and the overlay's
// own numbers. Linked from the run's settings, not a tab.
export default async function StreamPage({ searchParams }: { searchParams: Promise<{ run?: string }> }) {
  const { run } = await searchParams;
  const resolvedRun = await resolveRunId(run);
  if (!resolvedRun) return <RunLanding />;
  const { runId, runKey, players, gameId, settings } = resolvedRun;
  const game = getGameOrDefault(gameId);
  const lang = await getLang();
  const row = await prisma.run.findUnique({ where: { id: runId }, select: { overlayKey: true, overlayJson: true } });
  const numbers = parseOverlaySettings(row?.overlayJson);
  return (
    <RunProviders run={resolvedRun} game={game} lang={lang}>
      <StreamSettingsView
        lang={lang}
        runKey={runKey}
        overlayKey={row?.overlayKey ?? null}
        playerLabels={players.map((player) => settings.playerNames[player]?.trim() || translations[lang].player[player])}
        attempt={numbers.attempt}
        best={numbers.best}
      />
    </RunProviders>
  );
}
