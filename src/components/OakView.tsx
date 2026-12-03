"use client";

import { useState, useTransition } from "react";
import type { Player } from "@/generated/prisma/enums";
import type { Lang } from "@/lib/i18n/dictionary";
import { translations } from "@/lib/i18n/dictionary";
import { setOakCheck } from "@/lib/actions";
import { formatActionError } from "@/lib/actionErrors";
import {
  oakChoiceSettled,
  oakClosedSpecies,
  oakEditionProgress,
  oakSectionProgress,
  type OakEdition,
  type OakEntry,
  type OakGroup,
} from "@/lib/oakChallenge";
import { usePlayerLabel } from "@/components/PlayerNamesProvider";
import { PokemonSprite } from "@/components/PokemonSprite";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader, Section } from "@/components/ui/Page";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/ToastProvider";
import { cn } from "@/components/ui/cn";

// A tick drawn like the app's other icons (24 viewBox, 1.75 stroke)
function Tick() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-2 hover:text-ink-muted">
      {children}
    </a>
  );
}

// The Professor Oak Challenge list that replaces the Encounter tab in a run
// with settings.oakEdition. The list and its texts are Mewlax's (English, as
// in their guide); ticks are per player and live in the database (OakCheck),
// so every device follows along. A species the player caught in the run
// counts without a tick.
export function OakView({
  lang,
  runKey,
  players,
  edition,
  credit,
  names,
  fromRun,
  ticked,
}: {
  lang: Lang;
  runKey: string;
  players: Player[];
  edition: OakEdition;
  credit: string;
  names: Record<number, string>;
  fromRun: Record<string, number[]>;
  ticked: Record<string, number[]>;
}) {
  const t = translations[lang].oak;
  const playerLabel = usePlayerLabel();
  const [player, setPlayer] = useState<Player>(players[0]);
  const [missingOnly, setMissingOnly] = useState(false);
  const caught = new Set(fromRun[player] ?? []);
  const checked = new Set(ticked[player] ?? []);
  const owned = new Set([...caught, ...checked]);
  const overall = oakEditionProgress(edition, owned);

  return (
    <div>
      <PageHeader title={`${t.heading} · ${edition.name}`} description={t.intro}>
        <div className="flex flex-wrap items-center gap-2">
          {players.length > 1 && (
            <div role="group" aria-label={t.player} className="inline-flex rounded-md border border-line p-0.5">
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
          <Badge tone={overall.have >= overall.total ? "success" : "neutral"}>
            {t.total} {overall.have} / {overall.total}
          </Badge>
        </div>
      </PageHeader>

      <Card className="mb-8 max-w-prose">
        <p className="text-sm font-semibold text-ink">{t.tutorialTitle}</p>
        <p className="mt-1 text-sm text-ink-muted">{t.tutorialText(edition.name)}</p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <ExternalLink href={edition.guide}>{t.guideLink(edition.name)}</ExternalLink>
          <ExternalLink href={credit}>{t.rulesLink}</ExternalLink>
        </p>
        <p className="mt-3 text-xs text-ink-subtle">
          {t.creditPrefix}
          {/* The credit Mewlax asked for: their name, linked to the master
              guides post (THIRD_PARTY_NOTICES.md) */}
          <ExternalLink href={credit}>Mewlax</ExternalLink>. {t.englishOnly}
          {edition.approximate && ` ${t.approximate}`}
        </p>
      </Card>

      {edition.sections.map((section, index) => {
        const { required, optional } = oakSectionProgress(section, owned);
        const done = required.have >= required.total;
        const groups = section.groups
          .map((group) => ({ group, settled: oakChoiceSettled(group, owned), closed: oakClosedSpecies(group, owned) }))
          .map(({ group, settled, closed }) => ({
            group,
            settled,
            closed,
            shown: missingOnly
              ? group.species.filter((e) => !owned.has(e.id) && !settled && !closed.has(e.id))
              : group.species,
          }))
          .filter(({ shown }) => shown.length > 0);
        if (missingOnly && groups.length === 0) return null;
        return (
          <Section
            key={`${index}-${section.title}`}
            title={section.title}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                {section.bonus && <Badge>{t.bonus}</Badge>}
                {required.total > 0 && (
                  <Badge tone={done ? "success" : "neutral"}>
                    {required.have} / {required.total}
                    {done && ` · ${t.complete}`}
                  </Badge>
                )}
                {optional.total > 0 && (
                  <Badge>
                    {t.optional} {optional.have} / {optional.total}
                  </Badge>
                )}
              </div>
            }
          >
            {section.notes?.map((note) => (
              <p key={note} lang="en" className="mb-3 max-w-prose whitespace-pre-line text-xs text-ink-muted">
                {note}
              </p>
            ))}
            {groups.map(({ group, settled, closed, shown }, g) => (
              <OakGroupBlock
                key={g}
                group={group}
                settled={settled}
                closed={closed}
                shown={shown}
                lang={lang}
                runKey={runKey}
                player={player}
                names={names}
                caught={caught}
                checked={checked}
              />
            ))}
          </Section>
        );
      })}
    </div>
  );
}

function OakGroupBlock({
  group,
  settled,
  closed,
  shown,
  lang,
  runKey,
  player,
  names,
  caught,
  checked,
}: {
  group: OakGroup;
  settled: boolean;
  closed: Set<number>;
  shown: OakEntry[];
  lang: Lang;
  runKey: string;
  player: Player;
  names: Record<number, string>;
  caught: Set<number>;
  checked: Set<number>;
}) {
  const t = translations[lang].oak;
  const optional = group.kind === "optional" || group.optional;
  return (
    <div className="mb-4">
      {group.label && (
        <h3 className="mb-2 flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
          <span lang="en">{group.label}</span>
          {optional && group.kind === "choice" && <Badge>{t.optional}</Badge>}
        </h3>
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-2">
        {shown.map((entry) => (
          <li key={entry.id}>
            <OakTile
              entry={entry}
              name={names[entry.id] ?? `#${entry.id}`}
              lang={lang}
              runKey={runKey}
              player={player}
              caught={caught.has(entry.id)}
              checked={checked.has(entry.id)}
              notNeeded={(settled || closed.has(entry.id)) && !caught.has(entry.id) && !checked.has(entry.id)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function OakTile({
  entry,
  name,
  lang,
  runKey,
  player,
  caught,
  checked,
  notNeeded,
}: {
  entry: OakEntry;
  name: string;
  lang: Lang;
  runKey: string;
  player: Player;
  caught: boolean;
  checked: boolean;
  notNeeded: boolean;
}) {
  const t = translations[lang].oak;
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const done = caught || checked;
  const how = entry.how.split("\n");
  const body = (
    <>
      <PokemonSprite pokemonId={entry.id} name={name} size="md" className={notNeeded ? "grayscale" : ""} />
      <span className="min-w-0 flex-1">
        <span className={cn("flex items-center gap-1 text-sm font-semibold", notNeeded ? "text-ink-subtle" : "text-ink")}>
          <span className="truncate">{name}</span>
          {pending ? (
            <Spinner className="h-4 w-4" />
          ) : (
            done && (
              <span className="text-success">
                <Tick />
              </span>
            )
          )}
        </span>
        {caught ? (
          <span className="block text-xs text-ink-muted">{t.fromRun}</span>
        ) : notNeeded ? (
          <span className="block text-xs text-ink-subtle">{t.notNeeded}</span>
        ) : null}
        <span lang="en" title={entry.how} className="line-clamp-3 block text-xs text-ink-muted">
          {how.join(" · ")}
        </span>
        {entry.note && (
          <span lang="en" title={entry.note} className="mt-0.5 line-clamp-2 block text-xs italic text-ink-subtle">
            {entry.note}
          </span>
        )}
      </span>
    </>
  );
  const tile = cn(
    "flex h-full w-full items-start gap-2 rounded-md border p-2 text-left",
    done ? "border-success-line bg-success-bg" : notNeeded ? "border-dashed border-line bg-sunken" : "border-line bg-panel",
  );
  if (caught) return <div className={tile}>{body}</div>;
  return (
    <button
      type="button"
      aria-pressed={checked}
      aria-label={t.mark(name)}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await setOakCheck(runKey, player, entry.id, !checked);
          if (!result.success) toast.error(formatActionError(result.error, lang));
        })
      }
      className={cn(tile, "transition-colors hover:bg-hover disabled:cursor-wait")}
    >
      {body}
    </button>
  );
}
