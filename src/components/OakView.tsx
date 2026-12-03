"use client";

import { useState } from "react";
import type { Player } from "@/generated/prisma/enums";
import type { Lang } from "@/lib/i18n/dictionary";
import { translations } from "@/lib/i18n/dictionary";
import { usePersistentState } from "@/lib/usePersistentState";
import { usePlayerLabel } from "@/components/PlayerNamesProvider";
import { PokemonSprite } from "@/components/PokemonSprite";
import { BadgeIcon } from "@/components/BadgeIcon";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, PageHeader, Section } from "@/components/ui/Page";
import { cn } from "@/components/ui/cn";

export type OakViewSection = {
  key: string;
  title: string;
  badges: { en: string; label: string }[];
  species: { id: number; name: string; how: string }[];
};

// The sections follow Mewlax's guides, used with their permission on the
// condition of this credit (THIRD_PARTY_NOTICES.md): the link is the master
// post they asked for.
const MEWLAX_GUIDES = "https://www.reddit.com/r/ProfessorOak/comments/bj6yeh/professor_oak_challenge_guides/";

// A tick drawn like the app's other icons (24 viewBox, 1.75 stroke)
function Tick() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

export function OakView({
  lang,
  runKey,
  players,
  sections,
  owned,
  available,
}: {
  lang: Lang;
  runKey: string;
  players: Player[];
  sections: OakViewSection[];
  // Species each player's catches went through (from the run, read-only here)
  owned: Record<string, number[]>;
  available: boolean;
}) {
  const t = translations[lang].oak;
  const playerLabel = usePlayerLabel();
  const [player, setPlayer] = useState<Player>(players[0]);
  const [missingOnly, setMissingOnly] = useState(false);
  // Prototype: ticks live on this device, per run and player
  const [ticks, setTicks] = usePersistentState<Record<string, number[]>>(`nuzlocke:oak:${runKey}`, {});
  const fromRun = new Set(owned[player] ?? []);
  const ticked = new Set(ticks[player] ?? []);
  const toggle = (id: number) =>
    setTicks((prev) => {
      const list = prev[player] ?? [];
      return { ...prev, [player]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
    });

  if (!available) {
    return (
      <div>
        <PageHeader title={t.heading} />
        <EmptyState title={t.unavailable} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={t.heading} description={t.intro}>
        <div className="flex flex-wrap items-center gap-2">
          {players.length > 1 && (
            <div className="inline-flex rounded-md border border-line p-0.5">
              {players.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlayer(p)}
                  aria-pressed={player === p}
                  className={cn(
                    "h-10 rounded-md px-4 text-sm font-medium transition-colors",
                    player === p ? "bg-accent text-accent-ink" : "text-ink-muted hover:bg-hover hover:text-ink",
                  )}
                >
                  {playerLabel(p)}
                </button>
              ))}
            </div>
          )}
          <Button size="sm" aria-pressed={missingOnly} onClick={() => setMissingOnly((v) => !v)}>
            {t.missingOnly}
          </Button>
        </div>
      </PageHeader>
      <p className="-mt-3 mb-6 max-w-prose text-xs text-ink-subtle">
        {t.prototype} {t.gaps}
        <br />
        {t.creditPrefix}
        <a href={MEWLAX_GUIDES} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2 hover:text-ink">
          Mewlax
        </a>
      </p>

      {sections.map((section) => {
        const have = section.species.filter((s) => fromRun.has(s.id) || ticked.has(s.id)).length;
        const total = section.species.length;
        const shown = missingOnly ? section.species.filter((s) => !fromRun.has(s.id) && !ticked.has(s.id)) : section.species;
        return (
          <Section
            key={section.key}
            title={section.title}
            actions={
              <div className="flex items-center gap-2">
                {section.badges.map((badge) => (
                  <BadgeIcon key={badge.en} nameEn={badge.en} label={badge.label} earned={have === total} size={28} />
                ))}
                <Badge tone={have === total ? "success" : "neutral"}>
                  {have} / {total}
                  {have === total && ` · ${t.complete}`}
                </Badge>
              </div>
            }
          >
            {shown.length > 0 && (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-2">
                {shown.map((species) => {
                  const auto = fromRun.has(species.id);
                  const done = auto || ticked.has(species.id);
                  const body = (
                    <>
                      <PokemonSprite pokemonId={species.id} name={species.name} size="md" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1 text-sm font-semibold text-ink">
                          <span className="truncate">{species.name}</span>
                          {done && (
                            <span className="text-success">
                              <Tick />
                            </span>
                          )}
                        </span>
                        <span className="block text-xs text-ink-muted">{auto ? t.fromRun : species.how}</span>
                      </span>
                    </>
                  );
                  const tile = cn(
                    "flex h-full w-full items-center gap-2 rounded-md border p-2 text-left",
                    done ? "border-success-line bg-success-bg" : "border-line bg-panel",
                  );
                  return (
                    <li key={species.id}>
                      {auto ? (
                        <div className={tile}>{body}</div>
                      ) : (
                        <button
                          type="button"
                          aria-pressed={done}
                          aria-label={t.mark(species.name)}
                          onClick={() => toggle(species.id)}
                          className={cn(tile, "transition-colors hover:bg-hover")}
                        >
                          {body}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Section>
        );
      })}
    </div>
  );
}
