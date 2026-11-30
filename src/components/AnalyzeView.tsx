"use client";

import { useEffect, useMemo, useSyncExternalStore, useTransition } from "react";
import { claimFightAction } from "@/lib/syncActions";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Pokemon } from "@/lib/data";
import type { EffectivenessTable } from "@/lib/effectiveness";
import type { Learnset } from "@/lib/learnset";
import type { Player, RunMode } from "@/generated/prisma/client";
import type { RunSettings } from "@/lib/runSettings";
import { usePersistentState } from "@/lib/usePersistentState";
import { baseSpeciesId, displayNameWithForm } from "@/lib/forms";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { translations } from "@/lib/i18n/dictionary";
import { PokemonCombobox } from "@/components/PokemonCombobox";
import { PokemonInfoButton } from "@/components/PokemonDetailProvider";
import {
  CatchCardBody,
  newCatchBody,
  type CatchBodyState,
  type CatchSharedProps,
  type OpenSlot,
} from "@/components/CatchRateView";
import { BattleCardBody, type BattleSharedProps } from "@/components/BattleView";
import { useBlindflug } from "@/components/BlindflugProvider";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Input";
import type { StatusId } from "@/lib/catchrate";
import { PageHeader } from "@/components/ui/Page";
import type { TeamMember } from "@/components/TeamWeaknessesView";

type SubView = "wild" | "trainer";

// One combined card: a Pokémon picked once at the top, a Wild/Trainer toggle,
// and either the catch calculator (Wild) or the battle scout (Trainer) below.
// Wild and Trainer keep their own level (a caught wild's vs a scouted trainer's
// are different numbers), but share the Pokémon selection.
// How far "Use" reaches (a per-device choice in the "In the game" box):
// that one Pokémon, the whole fight (every Pokémon the opponent sends out),
// or every fight of that player from now on
type FollowScope = "pokemon" | "fight" | "always";

const DEVICE_KEY = "nuzlocke:deviceId";
const noSubscription = () => () => {};
// A random id for this browser, made once and kept; "" where storage is unavailable
function readDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY);
    if (!id) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join("");
      localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

// What a card follows, as stored on it: "<player>|<pid>|<opponent's team>".
// How far that reaches is the device's current choice, applied when matching,
// so switching to "always" carries an existing link on to the next fight.
function followKeyFor(f: { player: Player; pid: number; battle: string }): string {
  return `${f.player}|${f.pid}|${f.battle}`;
}

function followedPlayer(key: string): Player | null {
  const [player] = key.split("|");
  return /^PLAYER\d$/.test(player) ? (player as Player) : null; // an older key shape follows nothing
}

// The fight a stored follow key matches right now under a scope, if any
function followedFight<T extends { player: Player; pid: number; battle: string }>(key: string, fights: T[], scope: FollowScope): T | undefined {
  const player = followedPlayer(key);
  if (!player) return undefined;
  const [, pid, battle] = key.split("|");
  return fights.find(
    (f) => f.player === player && (scope === "always" || (scope === "fight" ? f.battle === battle : String(f.pid) === pid)),
  );
}

// A fight's HP as the catch calculator's share (1-100)
function hpShare(f: { hp: number; maxHp: number }): number {
  return f.maxHp > 0 ? Math.min(100, Math.max(1, Math.round((f.hp / f.maxHp) * 100))) : 100;
}

// A fight read from a player's game (src/lib/sync/battle.ts), for the line above the cards
export type Fight = {
  player: Player;
  pid: number;
  battle: string;
  label: string; // the player's name
  species: number;
  level: number;
  hp: number;
  maxHp: number;
  status: Exclude<StatusId, "none"> | null;
  wild: boolean;
};

type AnalyzeCardState = {
  id: number;
  selectedId: number | null;
  // Infinite Fusion only: the optional body of the Pokémon picked above, so
  // the card analyses the fusion. Optional so card sets stored before it
  // existed load unchanged.
  bodyId?: number | null;
  view: SubView;
  wild: CatchBodyState;
  battleLevel: number;
  // Set by "Use" on a fight read from the game ("<player>:<the opponent's
  // team>"): while that fight lasts, the card shows whatever the opponent has
  // out, live (species, level, HP, status); the next fight - even with the
  // same species - needs a new "Use". A hand change ends it.
  followKey?: string | null;
};

function newAnalyzeCard(id: number): AnalyzeCardState {
  return { id, selectedId: null, view: "trainer", wild: newCatchBody(), battleLevel: 100 };
}

function AnalyzeCard({
  catchShared,
  battleShared,
  fusionEnabled,
  state,
  onChange,
  onRemove,
}: {
  catchShared: CatchSharedProps;
  battleShared: BattleSharedProps;
  fusionEnabled: boolean;
  state: AnalyzeCardState;
  onChange: (patch: Partial<AnalyzeCardState>) => void;
  onRemove?: () => void;
}) {
  const { lang } = useLanguage();
  const t = translations[lang].typen;
  const tCatch = translations[lang].catchrate;
  const blindflug = useBlindflug();
  const { selectedId, view, battleLevel } = state;
  // A body stored on a card is ignored in a game without fusions.
  const bodyId = fusionEnabled ? (state.bodyId ?? null) : null;

  const selected = catchShared.pokemonList.find((p) => p.id === selectedId) ?? null;
  const body =
    bodyId !== null ? (catchShared.pokemonList.find((p) => p.id === bodyId) ?? null) : null;
  const components = [selected, body].filter((p): p is Pokemon => p !== null);
  const isLocked = components.some((p) => catchShared.lockedFamilies.has(p.family_id));
  // Shown regardless of Wild/Trainer sub-view, since it matters for a wild
  // catch too (it can blow up before you land the ball). A fusion can use
  // either component's moves.
  const explosive =
    components
      .map((p) => battleShared.explosiveMap[baseSpeciesId(p)])
      .find((boom) => boom !== undefined) ?? null;

  return (
    <Card className="relative">
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="×"
          className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-md text-ink-subtle transition-colors hover:bg-hover hover:text-ink"
        >
          ✕
        </button>
      )}

      {/* Shared Pokémon picker */}
      <div className="mb-3 flex items-center gap-2 pr-12">
        <div className="min-w-0 flex-1">
          <PokemonCombobox
            lang={lang}
            pokemonList={catchShared.pokemonList}
            selectedId={selectedId}
            onSelect={(id) =>
              onChange(
                id === selectedId
                  ? { selectedId: id }
                  : { selectedId: id, wild: { ...state.wild, ball: "poke", status: "none", hpPercent: 100 } },
              )
            }
            onClear={() =>
              onChange({
                selectedId: null,
                wild: { ...state.wild, ball: "poke", status: "none", hpPercent: 100 },
              })
            }
            lockedFamilyIds={catchShared.lockedFamilies}
          />
        </div>
        <PokemonInfoButton pokemonId={selectedId} label={selected ? displayNameWithForm(selected, lang) : ""} />
      </div>
      {/* Infinite Fusion: opposing trainers field fusions, and a wild fusion
          catches differently - the picker above is then the head. */}
      {fusionEnabled && (
        <div className="mb-3 flex items-end gap-2 pr-12">
          <div className="min-w-0 flex-1">
            <span className="mb-1 block text-xs font-medium text-ink-muted">{t.bodyPickerLabel}</span>
            <PokemonCombobox
              lang={lang}
              pokemonList={catchShared.pokemonList}
              selectedId={bodyId}
              onSelect={(id) => onChange({ bodyId: id })}
              onClear={() => onChange({ bodyId: null })}
              lockedFamilyIds={catchShared.lockedFamilies}
            />
          </div>
          <PokemonInfoButton pokemonId={bodyId} label={body ? displayNameWithForm(body, lang) : ""} />
        </div>
      )}
      {isLocked && (
        <p className="mb-3 text-xs text-warning">⚠ {tCatch.lockWarning}</p>
      )}
      {/* Knowing the opponent can blow up in your face is move knowledge. */}
      {explosive && !blindflug && (
        <p
          className={`mb-3 rounded-md px-2.5 py-1.5 text-sm font-medium ${
            explosive.level <= battleLevel
              ? "border border-danger-line bg-danger-bg text-danger"
              : "border border-warning-line bg-warning-bg text-warning"
          }`}
        >
          {t.explosionWarn(explosive.name, explosive.level)}
        </p>
      )}

      {/* Wild / Trainer toggle */}
      <div className="mb-4 inline-flex rounded-md border border-line p-0.5">
        {(["trainer", "wild"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => onChange({ view: v })}
            aria-pressed={view === v}
            className={`h-10 rounded-md px-4 text-sm font-medium transition-colors ${
              view === v
                ? "bg-accent text-accent-ink"
                : "text-ink-muted hover:bg-hover hover:text-ink"
            }`}
          >
            {v === "wild" ? t.viewWild : t.viewTrainer}
          </button>
        ))}
      </div>

      {view === "wild" ? (
        <CatchCardBody
          shared={catchShared}
          selectedId={selectedId}
          bodyId={bodyId}
          state={state.wild}
          onChange={(patch) => onChange({ wild: { ...state.wild, ...patch } })}
        />
      ) : (
        <BattleCardBody
          shared={battleShared}
          selectedId={selectedId}
          bodyId={bodyId}
          level={state.battleLevel}
          onChange={(patch) => onChange({ battleLevel: patch.level })}
        />
      )}
    </Card>
  );
}

// The combined "Kampf & Fang" tab: several cards, each analysing one Pokémon as
// a wild catch or a trainer battle. Card set persists per client (never synced).
export function AnalyzeView({
  runKey,
  mode,
  players,
  pokemonList,
  generation,
  versionGroup,
  missingBalls,
  badgesEarned,
  effectiveness,
  attackTypes,
  catchRates,
  lockedFamilyIds,
  lockedFamilyIdsByPlayer,
  openSlots,
  learnset,
  teams,
  explosiveMap,
  settings,
  fusionEnabled = false,
  fights = [],
  fightClaims = {},
}: {
  runKey: string;
  mode: RunMode;
  // The run's players in order (src/lib/players.ts).
  players: Player[];
  pokemonList: Pokemon[];
  generation: number;
  versionGroup: string;
  missingBalls?: string[];
  // Gym badges the run holds - the default for Gen 8/9's catch formula.
  badgesEarned: number;
  effectiveness: EffectivenessTable;
  attackTypes: string[];
  catchRates: Record<number, number>;
  lockedFamilyIds: number[];
  // Per player: what that player may not catch (see src/lib/speciesClause.ts).
  lockedFamilyIdsByPlayer: Partial<Record<Player, number[]>>;
  openSlots: OpenSlot[];
  learnset: Learnset;
  teams: { player: Player; members: TeamMember[] }[];
  explosiveMap: Record<number, { name: string; level: number }>;
  settings: RunSettings;
  // The run's game pack has fusions (Infinite Fusion): offers a body picker.
  fusionEnabled?: boolean;
  // Who the connected players fight right now, read from their games
  fights?: Fight[];
  // Which device follows which player's fight: other devices hide that line
  fightClaims?: Partial<Record<Player, string>>;
}) {
  const { lang } = useLanguage();
  const t = translations[lang].typen;
  const lockedFamilies = useMemo(() => new Set(lockedFamilyIds), [lockedFamilyIds]);
  const lockedFamiliesByPlayer = useMemo(
    () =>
      new Map(
        Object.entries(lockedFamilyIdsByPlayer).map(([player, ids]) => [player as Player, new Set(ids)]),
      ),
    [lockedFamilyIdsByPlayer],
  );

  const catchShared: CatchSharedProps = {
    runKey,
    mode,
    players,
    pokemonList,
    catchRates,
    lockedFamilies,
    lockedFamiliesByPlayer,
    generation,
    versionGroup,
    missingBalls,
    badgesEarned,
    openSlots,
    effectiveness,
    attackTypes,
    settings,
  };
  const battleShared: BattleSharedProps = {
    pokemonList,
    table: effectiveness,
    attackTypes,
    learnset,
    teams,
    mode,
    explosiveMap,
  };

  const [cards, setCards] = usePersistentState<AnalyzeCardState[]>("nuzlocke:analyze:cards", [
    newAnalyzeCard(0),
  ]);

  // Arriving from a Pokédex info card's "Im Kampf & Fang öffnen" link:
  // ?pokemon=<id> (plus &body=<id> from a fusion's card) drops that selection
  // into the first card (resetting the catch inputs exactly like picking it by
  // hand would) and is then stripped from the URL, so a later manual change
  // isn't undone by a refresh.
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pokemonParam = searchParams.get("pokemon");
  const bodyParam = searchParams.get("body");

  useEffect(() => {
    if (!pokemonParam) return;
    const id = Number(pokemonParam);
    const bodyNumber = Number(bodyParam);
    const bodyId = Number.isFinite(bodyNumber) && bodyNumber > 0 ? bodyNumber : null;
    if (Number.isFinite(id) && id > 0) {
      setCards((cs) => {
        const [first, ...rest] = cs.length > 0 ? cs : [newAnalyzeCard(0)];
        if (first.selectedId === id && (first.bodyId ?? null) === bodyId) return cs;
        return [
          {
            ...first,
            selectedId: id,
            bodyId,
            wild: { ...first.wild, ball: "poke", status: "none", hpPercent: 100 },
          },
          ...rest,
        ];
      });
    }
    const run = searchParams.get("run");
    router.replace(run ? `${pathname}?run=${run}` : pathname, { scroll: false });
  }, [pokemonParam, bodyParam, pathname, router, searchParams, setCards]);

  // A fight read from the game, into the first card: the species, wild
  // (catch calculator with level, HP share and status) or trainer (battle view)
  const [followScope, setFollowScope] = usePersistentState<FollowScope>("nuzlocke:analyze:followScope", "fight");
  const [handStops, setHandStops] = usePersistentState<boolean>("nuzlocke:analyze:followHandStops", true);

  const playerName = (player: Player) => settings.playerNames[player]?.trim() || translations[lang].player[player];

  // This browser's id for the fight claims (no state, read once; a stable random id per device)
  const deviceId = useSyncExternalStore(noSubscription, readDeviceId, () => "");
  const [claimPending, startClaim] = useTransition();
  function claim(player: Player, follow: boolean) {
    if (!deviceId) return;
    startClaim(async () => {
      await claimFightAction(runKey, player, deviceId, follow);
    });
  }
  function stopFollowing() {
    const player = cards[0]?.followKey ? followedPlayer(cards[0].followKey) : null;
    setCards((cs) => cs.map((c, i) => (i === 0 ? { ...c, followKey: null } : c)));
    if (player) claim(player, false);
  }
  // Lines another device has taken stay hidden here
  const visibleFights = fights.filter((f) => !fightClaims[f.player] || fightClaims[f.player] === deviceId);

  function takeFight(f: Fight) {
    setCards((cs) => {
      const [first, ...rest] = cs.length > 0 ? cs : [newAnalyzeCard(0)];
      const hpPercent = hpShare(f);
      return [
        {
          ...first,
          selectedId: f.species,
          bodyId: null,
          view: f.wild ? "wild" : "trainer",
          battleLevel: f.level,
          wild: { ...first.wild, level: f.level, hpPercent, status: f.status ?? "none" },
          followKey: followKeyFor(f),
        },
        ...rest,
      ];
    });
    claim(f.player, true);
  }

  return (
    <div>
      <PageHeader title={t.analyzeHeading} />
      {visibleFights.length > 0 && (
        <Card className="mb-6">
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="flex-1 text-sm font-semibold text-ink">{t.fightsTitle}</h2>
            <label htmlFor="follow-scope" className="text-xs text-ink-muted">
              {t.followScopeLabel}
            </label>
            <Select
              id="follow-scope"
              size="sm"
              className="w-auto"
              value={followScope}
              onChange={(e) => setFollowScope(e.target.value as FollowScope)}
            >
              <option value="pokemon">{t.scopePokemon}</option>
              <option value="fight">{t.scopeFight}</option>
              <option value="always">{t.scopeAlways}</option>
            </Select>
          </div>
          <ul className="space-y-2">
            {visibleFights.map((f) => {
              const mon = pokemonList.find((p) => p.id === f.species);
              const name = mon ? displayNameWithForm(mon, lang) : `#${f.species}`;
              return (
                <li key={f.player} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink">
                  <span className="min-w-0 flex-1">
                    {t.fightRow(f.label, name, f.level, f.wild)}{" "}
                    <span className="text-ink-muted">{t.fightHp(f.hp, f.maxHp)}</span>
                  </span>
                  {cards[0]?.followKey && followedFight(cards[0].followKey, [f], followScope) ? (
                    <span className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-success">{t.followingFight}</span>
                      <Button size="sm" variant="ghost" loading={claimPending} onClick={stopFollowing}>
                        {t.stopFollow}
                      </Button>
                    </span>
                  ) : (
                    <Button size="sm" loading={claimPending} onClick={() => takeFight(f)}>
                      {t.useFight}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
          <label className="mt-3 flex items-center gap-2 text-xs text-ink-muted">
            <input type="checkbox" checked={handStops} onChange={(e) => setHandStops(e.target.checked)} className="accent-success" />
            {t.handStopsFollow}
          </label>
        </Card>
      )}
      {/* "Always" between fights: the link waits for the next one; it can be ended here too */}
      {followScope === "always" &&
        cards[0]?.followKey &&
        followedPlayer(cards[0].followKey) &&
        !followedFight(cards[0].followKey, fights, followScope) && (
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
            <span className="flex-1">{t.followIdle(playerName(followedPlayer(cards[0].followKey)!))}</span>
            <Button size="sm" variant="ghost" loading={claimPending} onClick={stopFollowing}>
              {t.stopFollow}
            </Button>
          </div>
        )}
      <div className="flex flex-col gap-6">
        {cards.map((card) => {
          // A card following a fight shows the fight's HP, status and level
          // (derived here, never copied by an effect); a hand change ends it
          const live = card.followKey ? followedFight(card.followKey, fights, followScope) : undefined;
          const shown: AnalyzeCardState = live
            ? {
                ...card,
                selectedId: live.species,
                bodyId: null,
                battleLevel: live.level,
                wild: { ...card.wild, level: live.level, hpPercent: hpShare(live), status: live.status ?? "none" },
              }
            : card;
          return (
          <AnalyzeCard
            key={card.id}
            catchShared={catchShared}
            battleShared={battleShared}
            fusionEnabled={fusionEnabled}
            state={shown}
            onChange={(patch) =>
              setCards((cs) =>
                cs.map((c) => {
                  if (c.id !== card.id) return c;
                  const next = { ...c, ...patch };
                  const handChange =
                    (patch.selectedId !== undefined && patch.selectedId !== shown.selectedId) ||
                    (patch.battleLevel !== undefined && patch.battleLevel !== shown.battleLevel) ||
                    (patch.wild !== undefined &&
                      (patch.wild.hpPercent !== shown.wild.hpPercent ||
                        patch.wild.status !== shown.wild.status ||
                        patch.wild.level !== shown.wild.level));
                  // With "my own changes end following" off, the game's values win again on the next read
                  if (handChange && handStops && c.followKey) {
                    const player = followedPlayer(c.followKey);
                    if (player) claim(player, false);
                    return { ...next, followKey: null };
                  }
                  return next;
                }),
              )
            }
            onRemove={
              cards.length > 1
                ? () => setCards((cs) => cs.filter((c) => c.id !== card.id))
                : undefined
            }
          />
          );
        })}
      </div>
      <button
        type="button"
        onClick={() =>
          setCards((cs) => [...cs, newAnalyzeCard(Math.max(-1, ...cs.map((c) => c.id)) + 1)])
        }
        className="mt-6 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong px-3 py-3 text-sm font-medium text-ink-muted transition-colors hover:bg-hover hover:text-ink"
      >
        <span className="text-lg leading-none">+</span> {t.addCard}
      </button>
    </div>
  );
}
