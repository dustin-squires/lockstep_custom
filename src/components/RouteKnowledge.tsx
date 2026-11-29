"use client";

import type { Player } from "@/generated/prisma/enums";
import type { EncounterSlot, TrainerMon } from "@/lib/battleData";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { EncounterStatus } from "@/generated/prisma/enums";
import { saveEncounter } from "@/lib/actions";
import { useDialog } from "@/components/DialogProvider";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { ENCOUNTER_METHOD_ORDER, trainerKey, type KnowledgeData, type ShownTrainer } from "@/lib/battleKnowledge";
import { translations, type Lang } from "@/lib/i18n/dictionary";
import { setTrainerBeaten } from "@/lib/actions";
import { formatActionError } from "@/lib/actionErrors";
import { useToast } from "@/components/ui/ToastProvider";
import { Spinner } from "@/components/ui/Spinner";
import { useBlindflug } from "@/components/BlindflugProvider";
import { usePokemonDetail } from "@/components/PokemonDetailProvider";
import { PokemonSprite } from "@/components/PokemonSprite";
import { Badge } from "@/components/ui/Badge";

type Names = KnowledgeData["names"];

// What a place offers and who fights there, from the game data
// (encounters.json / trainers.json), under a route's editors on the Encounter
// tab. Both lists start collapsed: the editors stay the tray's main content.
export function RouteKnowledge({
  lang,
  slots,
  trainers,
  names,
  lockedSpecies,
  playerLabel,
  soloRun,
  runKey,
  routeId,
  beaten,
  bossesOnly = false,
  players,
  routeEncounters,
  onTouched,
}: {
  lang: Lang;
  slots: readonly EncounterSlot[];
  trainers: readonly ShownTrainer[];
  names: Names;
  // Species the Species Clause has used up for every player (clauseView).
  lockedSpecies: (pokemonId: number) => boolean;
  playerLabel: (player: Player) => string;
  soloRun: boolean;
  runKey: string;
  routeId: number;
  // The route's trainers the run has ticked as beaten (trainerKey()), one tick for the whole run.
  beaten: ReadonlySet<string>;
  // The pack lists only its level-cap fights: said under the list, so a route's missing trainers are not a surprise
  bossesOnly?: boolean;
  // The run's players and what each has on this route: a tap in "found here" enters the species for one of them
  players: readonly Player[];
  routeEncounters: ReadonlyMap<Player, { pokemonId: number; status: EncounterStatus }>;
  // The Encounter tab keeps the route on screen under "Open only" once something was entered
  onTouched: (routeId: number) => void;
}) {
  const t = translations[lang].knowledge;
  if (slots.length === 0 && trainers.length === 0) return null;
  const keys = trainers.map((trainer) => trainerKey(trainer));
  const beatenCount = keys.filter((key) => beaten.has(key)).length;
  return (
    <div className="divide-y divide-line border-t border-line bg-panel">
      {slots.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden px-3 py-2 text-sm font-semibold text-ink-muted hover:bg-hover hover:text-ink sm:px-4">
            <Chevron /> {t.possible} <span className="font-mono text-xs font-normal">· {new Set(slots.map((s) => s.pokemonId)).size}</span>
          </summary>
          <EncounterList
            lang={lang}
            slots={slots}
            names={names}
            lockedSpecies={lockedSpecies}
            runKey={runKey}
            routeId={routeId}
            players={players}
            routeEncounters={routeEncounters}
            playerLabel={playerLabel}
            onTouched={onTouched}
          />
        </details>
      )}
      {trainers.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden px-3 py-2 text-sm font-semibold text-ink-muted hover:bg-hover hover:text-ink sm:px-4">
            <Chevron /> {t.trainers}{" "}
            <span className="font-mono text-xs font-normal tabular-nums">
              · {beatenCount}/{trainers.length}
            </span>
          </summary>
          <ul className="space-y-2 px-3 pb-3 sm:px-4">
            {trainers.map((trainer, i) => (
              <li key={i} className="flex items-start gap-2">
                <BeatenToggle
                  lang={lang}
                  runKey={runKey}
                  routeId={routeId}
                  trainerKey={keys[i]}
                  beaten={beaten.has(keys[i])}
                  label={t.beaten(trainerTitle(trainer, lang))}
                />
                <div className={`min-w-0 flex-1 ${beaten.has(keys[i]) ? "text-ink-muted" : ""}`}>
                  <TrainerCard lang={lang} trainer={trainer} names={names} playerLabel={playerLabel} soloRun={soloRun} />
                </div>
              </li>
            ))}
          </ul>
          {bossesOnly && <p className="px-3 pb-3 text-xs text-ink-muted sm:px-4">{t.bossesOnly}</p>}
        </details>
      )}
    </div>
  );
}

// The tick beside a trainer: beaten or not, for the whole run. Saves at once;
// the box waits (spinner) until the server has the change.
function BeatenToggle({
  lang,
  runKey,
  routeId,
  trainerKey: key,
  beaten,
  label,
}: {
  lang: Lang;
  runKey: string;
  routeId: number;
  trainerKey: string;
  beaten: boolean;
  label: string;
}) {
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  return (
    <label className="mt-1.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center">
      {pending ? (
        <Spinner className="h-4 w-4" />
      ) : (
        <input
          type="checkbox"
          checked={beaten}
          aria-label={label}
          onChange={(e) => {
            const next = e.target.checked;
            startTransition(async () => {
              const result = await setTrainerBeaten(runKey, routeId, key, next);
              if (!result.success) toast.error(formatActionError(result.error, lang));
            });
          }}
          className="h-4 w-4 accent-success"
        />
      )}
    </label>
  );
}

function trainerTitle(trainer: ShownTrainer, lang: Lang): string {
  const className = trainer.class ? (trainer.class[lang] ?? trainer.class.en) : null;
  const personName = trainer.name[lang] ?? trainer.name.en;
  return className && className.toLowerCase() !== personName.toLowerCase() ? `${className} ${personName}` : personName;
}

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="mr-1 inline-block h-3 w-3 align-[-1px] transition-transform group-open:rotate-90 motion-reduce:transition-none"
    >
      <path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function EncounterList({
  lang,
  slots,
  names,
  lockedSpecies,
  runKey,
  routeId,
  players,
  routeEncounters,
  playerLabel,
  onTouched,
}: {
  lang: Lang;
  slots: readonly EncounterSlot[];
  names: Names;
  lockedSpecies: (pokemonId: number) => boolean;
  runKey: string;
  routeId: number;
  players: readonly Player[];
  routeEncounters: ReadonlyMap<Player, { pokemonId: number; status: EncounterStatus }>;
  playerLabel: (player: Player) => string;
  onTouched: (routeId: number) => void;
}) {
  const t = translations[lang].knowledge;
  const detail = usePokemonDetail();
  const router = useRouter();
  const toast = useToast();
  const { confirm } = useDialog();
  const [pending, startTransition] = useTransition();
  // The species whose player choice is open (two or more players)
  const [choosing, setChoosing] = useState<number | null>(null);
  const nameOf = (id: number) => names.pokemon[id] ?? `#${id}`;

  // Enter the species for a player, as picking it in the route's search field does: a different
  // species than the one there drops its nickname and shiny mark, the status stays (new: caught).
  // Replacing what the player already has asks first; the confirm runs outside the transition.
  async function enter(player: Player, pokemonId: number) {
    const current = routeEncounters.get(player);
    if (current && current.pokemonId !== pokemonId) {
      const ok = await confirm({ message: t.pickOverwrite(playerLabel(player), nameOf(current.pokemonId), nameOf(pokemonId)) });
      if (!ok) return;
    }
    onTouched(routeId);
    startTransition(async () => {
      const result = await saveEncounter({
        runKey,
        routeId,
        player,
        pokemonId,
        status: current?.status ?? EncounterStatus.CAUGHT,
        ...(current && current.pokemonId === pokemonId ? {} : { nickname: null, shiny: false }),
      });
      if (result.success) router.refresh();
      else toast.error(formatActionError(result.error, lang));
    });
  }

  function pick(pokemonId: number) {
    if (players.length === 1) void enter(players[0], pokemonId);
    else setChoosing(pokemonId);
  }
  // Groups in table order: the area (a floor of a merged route), then the method.
  const groups: { key: string; area?: string; method: EncounterSlot["method"]; slots: EncounterSlot[] }[] = [];
  for (const slot of slots) {
    const area = slot.area ? (slot.area[lang] ?? slot.area.en) : undefined;
    const key = `${area ?? ""}|${slot.method}`;
    const group = groups.find((g) => g.key === key);
    if (group) group.slots.push(slot);
    else groups.push({ key, area, method: slot.method, slots: [slot] });
  }
  // Areas in table order; within an area the methods in the one order every game shares
  const areaOrder = [...new Set(groups.map((g) => g.area ?? ""))];
  groups.sort(
    (a, b) =>
      areaOrder.indexOf(a.area ?? "") - areaOrder.indexOf(b.area ?? "") ||
      ENCOUNTER_METHOD_ORDER.indexOf(a.method) - ENCOUNTER_METHOD_ORDER.indexOf(b.method),
  );
  return (
    <div className="space-y-3 px-3 pb-3 sm:px-4">
      {groups.map((group) => (
        <section key={group.key}>
          <h4 className="mb-1 text-xs font-semibold text-ink-muted">
            {group.area ? `${group.area} · ` : ""}
            {t.methods[group.method]}
          </h4>
          <ul className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
            {group.slots.map((slot, i) => {
              const name = names.pokemon[slot.pokemonId] ?? `#${slot.pokemonId}`;
              const locked = lockedSpecies(slot.pokemonId);
              const label = (
                <>
                  {/* Only the picture fades for a locked species; the state is said in words. */}
                  <span className={locked ? "opacity-40" : undefined}>
                    <PokemonSprite pokemonId={slot.pokemonId} name={name} size="sm" />
                  </span>
                  <span className={`min-w-0 flex-1 truncate ${locked ? "text-ink-muted" : "text-ink"}`}>
                    {name}
                    {locked && <span className="ml-1 text-xs">({t.clauseLocked})</span>}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-ink-muted">{t.level(slot.minLevel, slot.maxLevel)}</span>
                  {slot.chance !== undefined && (
                    <span className="w-10 text-right font-mono text-xs tabular-nums text-ink-muted">{slot.chance} %</span>
                  )}
                  {slot.time && <Badge>{t.times[slot.time]}</Badge>}
                  {slot.season && <Badge>{t.seasons[slot.season]}</Badge>}
                  {slot.version && <Badge tone="info">{slot.version}</Badge>}
                </>
              );
              return (
                <li key={i} className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => pick(slot.pokemonId)}
                    aria-label={t.pick(name)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 text-left text-sm hover:bg-hover disabled:cursor-wait"
                  >
                    {label}
                  </button>
                  {detail && (
                    <button
                      type="button"
                      onClick={() => detail.open(slot.pokemonId)}
                      aria-label={t.info(name)}
                      title={t.info(name)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-hover hover:text-ink"
                    >
                      <InfoGlyph />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {pending && (
        <p className="flex items-center gap-2 text-xs text-ink-muted" role="status">
          <Spinner className="h-3 w-3" /> {translations[lang].dialog.saving}
        </p>
      )}
      <Modal
        open={choosing !== null}
        onClose={() => setChoosing(null)}
        title={choosing !== null ? t.pickFor(nameOf(choosing)) : ""}
        footer={
          <Button variant="secondary" onClick={() => setChoosing(null)}>
            {translations[lang].dialog.cancel}
          </Button>
        }
      >
        <div className="flex flex-col gap-2">
          {players.map((player) => {
            const current = routeEncounters.get(player);
            return (
              <Button
                key={player}
                variant="secondary"
                className="justify-between"
                onClick={() => {
                  const id = choosing;
                  setChoosing(null);
                  if (id !== null) void enter(player, id);
                }}
              >
                <span>{playerLabel(player)}</span>
                {current && <span className="text-xs text-ink-muted">{t.pickCurrent(nameOf(current.pokemonId))}</span>}
              </Button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}

// The "i" beside a species in "found here": its info card (a tap on the species itself enters it)
function InfoGlyph() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4">
      <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 7.2v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="4.9" r="0.95" fill="currentColor" />
    </svg>
  );
}

// One opponent: class and name, flags, the team as sprites with levels; the
// details (item, ability, nature, moves) open below. Blindflug hides moves and
// abilities - sprites and levels stay.
export function TrainerCard({
  lang,
  trainer,
  names,
  playerLabel,
  soloRun,
}: {
  lang: Lang;
  trainer: ShownTrainer;
  names: Names;
  playerLabel: (player: Player) => string;
  soloRun: boolean;
}) {
  const t = translations[lang].knowledge;
  const blind = useBlindflug();
  // Class and name; once when the game names a trainer after its class (HeartGold's "Rivale")
  const title = trainerTitle(trainer, lang);
  const variant = trainer.forPlayers
    ? trainer.forPlayers.length === 0
      ? t.variants[trainer.variant as keyof typeof t.variants]
      : soloRun
        ? t.starterYours
        : t.starterFor(trainer.forPlayers.map(playerLabel).join(", "))
    : null;
  return (
    <details className="group/trainer rounded-md border border-line">
      <summary className="flex cursor-pointer list-none [&::-webkit-details-marker]:hidden flex-wrap items-center gap-x-3 gap-y-1 px-2 py-1.5 hover:bg-hover">
        <span className="text-sm font-semibold text-ink">{title}</span>
        {trainer.double && <Badge tone="info">{t.double}</Badge>}
        {trainer.optional && <Badge>{t.optional}</Badge>}
        {trainer.partner && (
          <span className="text-xs text-ink-muted">{t.partner(trainer.partner[lang] ?? trainer.partner.en)}</span>
        )}
        {variant && (
          <span className="text-xs text-ink-muted" title={t.starterInfo}>
            {variant}
          </span>
        )}
        <span className="flex w-full flex-wrap gap-1 sm:ml-auto sm:w-auto">
          {trainer.team.map((mon, i) => (
            <span key={i} className="inline-flex flex-col items-center">
              <PokemonSprite pokemonId={mon.pokemonId} bodyId={mon.bodyId ?? null} name={monName(mon, names)} size="sm" />
              <span className="font-mono text-xs tabular-nums text-ink-muted">{mon.level}</span>
            </span>
          ))}
        </span>
      </summary>
      <div className="border-t border-line px-2 py-2">
        {blind && <p className="mb-2 text-xs text-ink-muted">{t.hiddenByBlindflug}</p>}
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {trainer.team.map((mon, i) => (
            <li key={i}>
              <MonDetail lang={lang} mon={mon} names={names} blind={blind} />
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

// A fusion's name: head and body, the way the game's own Pokédex lists a pair
function monName(mon: TrainerMon, names: Names): string {
  const one = (id: number) => names.pokemon[id] ?? `#${id}`;
  return mon.bodyId != null ? `${one(mon.pokemonId)}/${one(mon.bodyId)}` : one(mon.pokemonId);
}

function MonDetail({ lang, mon, names, blind }: { lang: Lang; mon: TrainerMon; names: Names; blind: boolean }) {
  const t = translations[lang].knowledge;
  const name = monName(mon, names);
  const rows: [string, string][] = [];
  if (mon.item) rows.push([t.item, names.items[mon.item] ?? mon.item]);
  if (mon.ability && !blind) rows.push([t.ability, names.abilities[mon.ability] ?? mon.ability]);
  if (mon.nature) rows.push([t.nature, names.natures[mon.nature] ?? mon.nature]);
  return (
    <div className="flex gap-2 text-sm">
      <PokemonSprite pokemonId={mon.pokemonId} bodyId={mon.bodyId ?? null} name={name} size="md" />
      <div className="min-w-0">
        <p className="font-semibold text-ink">
          {name} <span className="font-mono text-xs font-normal text-ink-muted">{t.level(mon.level, mon.level)}</span>
        </p>
        {rows.map(([label, value]) => (
          <p key={label} className="text-xs text-ink-muted">
            {label}: <span className="text-ink">{value}</span>
          </p>
        ))}
        {!blind && mon.moves && mon.moves.length > 0 && (
          <p className="text-xs text-ink-muted">
            {t.moves}: <span className="text-ink">{mon.moves.map((m) => names.moves[m] ?? m).join(", ")}</span>
          </p>
        )}
      </div>
    </div>
  );
}
