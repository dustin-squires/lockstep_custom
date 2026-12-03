import type { Metadata } from "next";
import { getEvolutions, getGameOrDefault, getLevelCaps, getOakPlan, getPackEncounters } from "@/lib/data";
import { prisma } from "@/lib/prisma";
import { resolveRunId } from "@/lib/runs";
import { getRoutesForRun } from "@/lib/runRoutes";
import { getLang } from "@/lib/i18n/getLang";
import { translations } from "@/lib/i18n/dictionary";
import { localizeName, pokemonName } from "@/lib/i18n/localize";
import { getPokemonByIdForGame } from "@/lib/gameData";
import { formatEvolutionMethod } from "@/lib/evolutionMethods";
import { computeOakSections, type OakSource } from "@/lib/oakChallenge";
import { EncounterStatus } from "@/generated/prisma/client";
import { RunProviders } from "@/components/RunProviders";
import { RunLanding } from "@/components/RunLanding";
import { OakView, type OakViewSection } from "@/components/OakView";

// The Professor Oak Challenge (prototype, linked from the Overview): what
// can be caught and evolved before each badge, and what the run already has.
// The sections come from the pack's oak.json (oakChallenge.ts).
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return { title: translations[await getLang()].oak.heading };
}

export default async function OakPage({ searchParams }: { searchParams: Promise<{ run?: string }> }) {
  const { run } = await searchParams;
  const resolvedRun = await resolveRunId(run);
  if (!resolvedRun) return <RunLanding />;
  const { runId, runKey, players, gameId } = resolvedRun;
  const game = getGameOrDefault(gameId);
  const lang = await getLang();
  const t = translations[lang].oak;

  const plan = getOakPlan(gameId);
  const evolutions = getEvolutions({ gameId, impossible: false, easier: false, timeBased: false });
  const evoById = new Map(evolutions.map((entry) => [entry.id, entry]));
  const name = (id: number) => {
    const pokemon = getPokemonByIdForGame(game, id);
    return pokemon ? pokemonName(pokemon, lang) : `#${id}`;
  };

  let sections: OakViewSection[] = [];
  if (plan) {
    const routes = await getRoutesForRun(runId, gameId);
    const routeName = new Map(routes.map((route) => [route.id, localizeName(route.names, lang)]));
    const methods = translations[lang].knowledge.methods as Record<string, string>;
    const caps = new Map(getLevelCaps(gameId).map((cap) => [cap.id, cap]));
    const how = (source: OakSource): string => {
      switch (source.kind) {
        case "catch": {
          const place = routeName.get(source.routeId) ?? `#${source.routeId}`;
          const quiet = ["walk", "gift", "static"].includes(source.method);
          return t.catchAt(place, quiet ? null : (methods[source.method] ?? source.method));
        }
        case "evolve":
          return t.evolveFrom(name(source.from), source.method ? formatEvolutionMethod(source.method, lang) : null);
        case "trade":
          return t.tradeFor(name(source.wants), routeName.get(source.routeId) ?? `#${source.routeId}`);
        case "breed":
          return t.breedFrom(name(source.from));
      }
    };
    sections = computeOakSections(plan, getPackEncounters(gameId) ?? {}, evolutions).map((section) => {
      const fights = section.capIds.map((id) => caps.get(id)).filter((cap) => cap !== undefined);
      const gyms = fights.filter((cap) => cap.badge);
      const named = (gyms.length > 0 ? gyms : fights).map((cap) => localizeName(cap.names, lang));
      return {
        key: section.key,
        title: named.length > 0 ? t.before(named.join(", ")) : t.postgame,
        badges: gyms.map((cap) => ({ en: cap.badge!.en, label: localizeName(cap.badge!, lang) })),
        species: section.added.map((species) => ({
          id: species.id,
          name: name(species.id),
          how: species.sources.slice(0, 3).map(how).join(" · "),
        })),
      };
    });
  }

  // What each player already has: every species an encounter of the run went
  // through, from the one caught to the one it is now
  const encounters = await prisma.encounter.findMany({
    where: { runId, status: EncounterStatus.CAUGHT },
    select: { player: true, pokemonId: true, currentPokemonId: true },
  });
  const owned: Record<string, number[]> = Object.fromEntries(players.map((player) => [player, [] as number[]]));
  for (const e of encounters) {
    const list = (owned[e.player] ??= []);
    list.push(e.pokemonId);
    for (let id: number | null = e.currentPokemonId, guard = 0; id !== null && id !== e.pokemonId && guard < 5; guard++) {
      list.push(id);
      id = evoById.get(id)?.evolvesFrom ?? null;
    }
  }

  return (
    <RunProviders run={resolvedRun} game={game} lang={lang}>
      <OakView lang={lang} runKey={runKey} players={players} sections={sections} owned={owned} available={plan !== null} />
    </RunProviders>
  );
}
