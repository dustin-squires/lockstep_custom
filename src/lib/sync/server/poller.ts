// The auto-tracking's poller: one per server process (like liveBus), started
// from src/instrumentation.ts. Every few seconds it reads each connected game
// over RetroArch's network commands, turns what it sees into steps
// (reconcile.ts) and writes them through the app's own code (applySyncSteps).
// Server-only. See docs/auto-tracking.md.
import { prisma } from "@/lib/prisma";
import { Player, LinkStatus } from "@/generated/prisma/client";
import { getFakemon, getGameOrDefault, getLevelCaps, getPackLocations, getPokemonList } from "@/lib/data";
import { getEncountersForGame, getTrainersForGame, isInDex } from "@/lib/gameData";
import { getRoutesForRun } from "@/lib/runRoutes";
import { applySyncBattleSets, applySyncSteps, applySyncTeam } from "@/lib/actions";
import { battleSetFromGame } from "@/lib/sync/battleRead";
import { RetroArchClient } from "@/lib/sync/server/retroarch";
import { BridgeClient, DEFAULT_BRIDGE_PORT, startBridge } from "@/lib/sync/server/bridge";
import { syncToken } from "@/lib/sync/server/token";
import { GAME_CODE_ADDRESS, PACKS_BY_ENGINE, profileFor, type Profile } from "@/lib/sync/profiles";
import {
  choosePlayerParty,
  findBoxMons,
  findBoxMonsPaced,
  findPartyWindows,
  findPartyWindowsPaced,
  isEmptySlot,
  likelyPlayerId,
  trainerOf,
  type PartyWindow,
} from "@/lib/sync/scan";
import { findGen5Record, findSaveBlocks, flagSet, gen3Badges, gen4Badges, gen4RecordBadges, gen5BadgeByte } from "@/lib/sync/badges";
import { parseSyncPolicy } from "@/lib/sync/policy";
import {
  battleSpan,
  findBattleMons,
  findGen4BattleMons,
  findGen5Clients,
  findGen5OwnParams,
  gen4OtId,
  gen5ClientPointers,
  gen5Param,
  GEN5_CLIENTS_SPAN,
  GEN5_PARAM_HEAD,
  GEN4_BATTLE_MON_SIZE,
  GEN4_BATTLE_SPAN,
  readGen4Opponent,
  readGen5Opponent,
  readOpponent,
  type Opponent,
} from "@/lib/sync/battle";
import { setOpponent } from "@/lib/sync/server/opponents";
import { publishChange } from "@/lib/liveBus";
import { BOX_SIZE, decodeGen3Mon, gen3DecodeDiagnostics, decodeMon, decodeGen4Mon, GEN3_PARTY_SIZE, GEN4_PARTY_SIZE, PARTY_SIZE, type GameMon } from "@/lib/sync/gameMon";
import { reconcile, staticPlacesOf, teamTarget, type KnownEncounter, type Step } from "@/lib/sync/reconcile";
import { isStarterRoute } from "@/lib/battleKnowledge";

const TICK_MS = 3000;
const BACKOFF_MAX_MS = 60_000;
// The boxes are read a slice per tick, so a catch that went straight to the
// PC shows up within about a minute without slowing the team's reads
const BOX_SLICE = { 3: 0x10000, 4: 0x20000, 5: 0x20000 } as const;
// Gen 3 without a known save block copy: how often to search for one
const BADGE_RETRY_MS = 30_000;

// What the poller reads a game through: RetroArch's network commands, or a
// Lua script connected to the bridge
type MemoryClient = {
  status(): Promise<string | null>;
  read(address: number, length: number): Promise<Uint8Array | null>;
  close(): void;
};

type Live = {
  client: MemoryClient;
  // What the client was made for: a changed address or code makes a new one
  target: string;
  profile: (Profile & { language: string | null }) | null;
  gameCode: string | null;
  // Gaia's species IDs are non-sequential; this table is read from the ROM.
  speciesMap: Uint16Array | null;
  partyAddress: number | null;
  // The player's trainer id: box Pokémon count as theirs only with it
  playerId: string | null;
  badgeRead: (() => Promise<boolean[] | null>) | null;
  // Gen 3: the flag array the last badge read saw (trainer flags live there too)
  flags: Uint8Array | null;
  // Gen 3: where the battle copies are (they do not move once found), and
  // when to look again if a search came too early (the opponent's team is
  // written a few frames before the battle copies)
  battleAt: number | null;
  battleRetryAt: number;
  // Gen 4: the opponent's team in the fight going on (its personalities are
  // the fight's id), the opponent it was looked for last, and which piece of
  // memory the search for the battle copies reads next
  enemyPartyAt: number | null;
  enemySearchedFor: number | null;
  battleScan: number;
  // Gen 5: the player's battle objects seen so far (the list of battlers
  // is looked for among the pointers to them), and the opponent's records
  // read for the battle objects last listed (read again only when they change)
  ownParams: Set<number>;
  foeRecords: { key: string; records: { pid: number | null; trainer: string | null }[] } | null;
  // Gen 3: when to look for the save block's copy of the team again (the
  // badge flags' anchor), while none is known
  badgeRetryAt: number;
  box: Map<string, GameMon>;
  cursor: { region: number; offset: number };
  lastHash: string | null;
  failures: number;
  // Rounds in a row the team's place read empty
  emptyReads: number;
  nextTryAt: number;
  busy: boolean;
};

type Stored = { lastTakenNicknames?: Record<string, string> };

const holder = globalThis as typeof globalThis & { __lockstepSync?: { timer: NodeJS.Timeout; live: Map<string, Live> } };

export function startSyncPoller(): void {
  if (holder.__lockstepSync) return;
  const live = new Map<string, Live>();
  const port = Number(process.env.LOCKSTEP_BRIDGE_PORT) || DEFAULT_BRIDGE_PORT;
  startBridge(port, async (code) => (await prisma.syncSource.count({ where: { pairCode: code, kind: "script" } })) > 0);
  const timer = setInterval(() => void tick(live), TICK_MS);
  timer.unref?.();
  holder.__lockstepSync = { timer, live };
}

async function tick(live: Map<string, Live>): Promise<void> {
  let sources;
  try {
    sources = await prisma.syncSource.findMany({ where: { enabled: true } });
  } catch {
    return; // the database is not ready yet (first start, a migration)
  }
  const wanted = new Set(sources.map((s) => `${s.runId}:${s.player}`));
  for (const [key, l] of live) {
    if (!wanted.has(key)) {
      l.client.close();
      live.delete(key);
    }
  }
  const partiesByRun = new Map<number, Map<Player, GameMon[] | null>>();
  await Promise.all(
    sources.map(async (source) => {
      const key = `${source.runId}:${source.player}`;
      let l = live.get(key);
      const target = source.kind === "script" ? `script:${source.pairCode}` : `retroarch:${source.host}:${source.port}`;
      if (!l || l.target !== target) {
        l?.client.close();
        l = fresh(target, source.kind === "script" ? new BridgeClient(source.pairCode) : new RetroArchClient(source.host, source.port));
        live.set(key, l);
      }
      if (!partiesByRun.has(source.runId)) partiesByRun.set(source.runId, new Map());
      const parties = partiesByRun.get(source.runId)!;
      // A game that cannot be read this round blocks the shared team rule for its run
      parties.set(source.player, null);
      if (l.busy || Date.now() < l.nextTryAt) return;
      l.busy = true;
      try {
        parties.set(source.player, await poll(source, l));
      } catch (error) {
        console.error("auto-tracking:", error);
      } finally {
        l.busy = false;
      }
    }),
  );
  for (const [runId, parties] of partiesByRun) await followTeam(runId, parties);
}

function fresh(target: string, client: MemoryClient): Live {
  return {
    client,
    target,
    profile: null,
    gameCode: null,
    speciesMap: null,
    partyAddress: null,
    playerId: null,
    badgeRead: null,
    flags: null,
    battleAt: null,
    battleRetryAt: 0,
    enemyPartyAt: null,
    enemySearchedFor: null,
    battleScan: 0,
    ownParams: new Set(),
    foeRecords: null,
    badgeRetryAt: 0,
    box: new Map(),
    cursor: { region: 0, offset: 0 },
    lastHash: null,
    failures: 0,
    emptyReads: 0,
    nextTryAt: 0,
    busy: false,
  };
}

async function fail(source: { runId: number; player: Player }, l: Live, error: string): Promise<null> {
  l.failures++;
  l.nextTryAt = Date.now() + Math.min(BACKOFF_MAX_MS, 3000 * 2 ** Math.min(l.failures, 5));
  l.profile = null;
  l.partyAddress = null;
  l.battleAt = null;
  l.enemyPartyAt = null;
  l.ownParams.clear();
  l.foeRecords = null;
  await prisma.syncSource
    .update({ where: { runId_player: { runId: source.runId, player: source.player } }, data: { lastError: error } })
    .catch(() => {});
  return null;
}

async function readGameCode(l: Live): Promise<string | null> {
  for (const generation of [3, 4] as const) {
    const bytes = await l.client.read(GAME_CODE_ADDRESS[generation], 4);
    if (!bytes) continue;
    const code = String.fromCharCode(...bytes);
    if (profileFor(code)) return code;
  }
  return null;
}

// One round for one player's game. Returns the team as read (for the shared
// team rule), or null when nothing could be read.
async function poll(source: { runId: number; player: Player; stateJson: string; kind: string }, l: Live): Promise<GameMon[] | null> {
  const run = await prisma.run.findUnique({ where: { id: source.runId } });
  if (!run) return null;
  if (!l.profile) {
    const status = await l.client.status();
    if (status === null) return fail(source, l, source.kind === "script" ? "scriptOffline" : "unreachable");
    if (!/PLAYING|PAUSED/i.test(status)) return fail(source, l, "noGame");
    const code = await readGameCode(l);
    const profile = code ? profileFor(code) : null;
    if (!code || !profile) return fail(source, l, "unknownGame");
    if (!PACKS_BY_ENGINE[profile.engine].includes(run.gameId)) return fail(source, l, `wrongGame:${code}`);
    l.profile = profile;
    l.gameCode = code;
  }
  const profile = l.profile;
  const size = PARTY_SIZE[profile.generation];

  if (l.partyAddress === null && !(await locate(l))) return fail(source, l, "teamNotFound");

  const raw = await l.client.read(l.partyAddress!, size * 6);
  if (!raw) return fail(source, l, "unreachable");
  const party: GameMon[] = [];
  for (let s = 0; s < 6; s++) {
    const mon = decodeMon(profile.generation, raw.subarray(s * size, s * size + size), l.speciesMap ?? undefined);
    if (mon) party.push(mon);
    else break;
  }
  if (party.length === 0) {
    // Moved (Gen 4 heap) or a new game: search again. Not after a single empty
    // read: the game rewrites the team for a moment (a fight starting, Gen 5),
    // and a search of the whole memory takes a while.
    if (++l.emptyReads >= EMPTY_READS_BEFORE_SEARCH) {
      l.partyAddress = null;
      l.emptyReads = 0;
    }
    return null;
  }
  l.emptyReads = 0;
  await readBoxSlice(l);
  // The fight going on
  if (profile.generation === 3) await readFight(l, source);
  else if (profile.generation === 4) await readFight4(l, source, party);
  else await readFight5(l, source, party);
  // Gen 3 finds its badge flags through the save block's copy of the team,
  // which exists only after the first save: look again now and then
  if (profile.generation === 3 && !l.badgeRead && Date.now() >= l.badgeRetryAt) {
    l.badgeRetryAt = Date.now() + BADGE_RETRY_MS;
    await anchorGen3BadgesFresh(l, party);
  }
  const badges = l.badgeRead ? await l.badgeRead() : null;
  // Which level-cap opponents the game shows as defeated (Gen 3: their trainer flags)
  const trainerStart = profile.badgeFlags?.trainerFlags;
  const trainerCaps = packDataFor(run.gameId).trainerCaps;
  const wonTrainers =
    badges && l.flags && trainerStart !== undefined ? [...trainerCaps.keys()].filter((id) => flagSet(l.flags!, trainerStart + id)) : null;

  // Two equal reads in a row before anything is written: a read in the middle
  // of the game writing would otherwise see half a Pokémon
  const hash = JSON.stringify([party.map((m) => [m.gameKey, m.species, m.hp, m.nickname]), badges, wonTrainers, [...l.box.keys()].sort()]);
  const stable = hash === l.lastHash;
  l.lastHash = hash;
  l.failures = 0;
  await prisma.syncSource.update({
    where: { runId_player: { runId: source.runId, player: source.player } },
    data: { lastSeenAt: new Date(), lastError: null, gameCode: l.gameCode },
  });
  if (!stable) return party;

  // The team's battle sets (damage-calc export), after the steps below have
  // entered any new catch: a catch gets its set on the next round
  const battleSets = party
    .filter((m) => !m.isEgg)
    .map((m) => ({ gameKey: m.gameKey, set: battleSetFromGame(m, profile.generation) }));

  const steps = await stepsFor(run, source.player, party, [...l.box.values()], badges, wonTrainers, source.stateJson);
  if (steps.length > 0) {
    const { nicknames } = await applySyncSteps(syncToken(), run.id, source.player, steps);
    if (Object.keys(nicknames).length > 0) {
      const stored = parseStored(source.stateJson);
      stored.lastTakenNicknames = { ...stored.lastTakenNicknames, ...nicknames };
      await prisma.syncSource.update({
        where: { runId_player: { runId: source.runId, player: source.player } },
        data: { stateJson: JSON.stringify(stored) },
      });
    }
  }
  await applySyncBattleSets(syncToken(), run.id, source.player, profile.generation, battleSets);
  return party;
}

function parseStored(json: string): Stored {
  try {
    const value = JSON.parse(json) as Stored;
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

// The whole of the game's memory once: where the team is, the badges, the boxes
// A pause for the paced searches that also keeps the longest stretch the
// server was busy without a break; over SLOW_PIECE_MS it is worth a log line
// (a slow home server, or a search grown too big)
const SLOW_PIECE_MS = 100;
function pacer() {
  let since = performance.now();
  let worst = 0;
  return {
    pause: async () => {
      worst = Math.max(worst, performance.now() - since);
      await new Promise<void>((resolve) => setImmediate(resolve));
      since = performance.now();
    },
    // After waiting for the emulator: that time the server was free
    restart: () => {
      since = performance.now();
    },
    report: (what: string) => {
      worst = Math.max(worst, performance.now() - since);
      if (worst > SLOW_PIECE_MS) console.warn(`auto-tracking: ${what} kept the server busy for ${Math.round(worst)} ms at a stretch`);
    },
  };
}

async function locate(l: Live): Promise<boolean> {
  const pace = pacer();
  try {
    return await locateIn(l, pace.pause, pace.restart);
  } finally {
    pace.report(`searching ${l.gameCode ?? "the game"}`);
  }
}

async function locateIn(l: Live, pause: () => Promise<void>, restart: () => void): Promise<boolean> {
  const profile = l.profile!;
  const regions: { base: number; mem: Uint8Array }[] = [];
  for (const [base, length] of profile.regions) {
    const mem = await l.client.read(base, length);
    if (mem) regions.push({ base, mem });
  }
  restart();

  // Gaia v3.2 uses FireRed rev-0's verified live-party globals, but its
  // species IDs need the ROM's own species-to-National table.
  if (l.gameCode === "GAIA") {
    const base = 0x02000000;
    const region = regions.find((r) => r.base === base && r.mem.length >= 0x25000);
    if (!region) {
      console.warn("auto-tracking: Gaia party probe: FireRed EWRAM region unavailable");
      return false;
    }
    const count = region.mem[0x02024029 - base];
    const partyAt = 0x02024284;
    if (count < 1 || count > 6) {
      console.warn(`auto-tracking: Gaia party probe: invalid party count ${count} at 0x02024029`);
      return false;
    }
    if (!l.speciesMap) {
      const table = await l.client.read(0x0993c1d0, 934 * 2);
      if (table && table.length >= 934 * 2) {
        const view = new DataView(table.buffer, table.byteOffset, table.byteLength);
        const map = new Uint16Array(935);
        for (let i = 1; i <= 934; i++) map[i] = view.getUint16((i - 1) * 2, true);
        l.speciesMap = map;
        console.info("auto-tracking: Gaia species map loaded from ROM (934 entries)");
      } else {
        console.warn("auto-tracking: Gaia species map could not be read from ROM; only standard Gen 3 species can decode");
      }
    }
    const offset = partyAt - base;
    const mons: GameMon[] = [];
    for (let slot = 0; slot < count; slot++) {
      const at = offset + slot * GEN3_PARTY_SIZE;
      const mon = decodeGen3Mon(region.mem.subarray(at, at + GEN3_PARTY_SIZE), l.speciesMap ?? undefined);
      if (!mon) {
        console.warn(`auto-tracking: Gaia party probe: slot ${slot + 1}/${count} decode failed`, gen3DecodeDiagnostics(region.mem.subarray(at, at + GEN3_PARTY_SIZE), l.speciesMap ?? undefined));
        return false;
      }
      mons.push(mon);
    }
    l.partyAddress = partyAt;
    l.playerId = trainerOf(mons[0]);
    anchorGen3Badges(l, region.mem, base, [], { address: partyAt, mons });
    console.info(`auto-tracking: Gaia party found at 0x${partyAt.toString(16)} (${count} Pokémon)`);
    return true;
  }

  for (const { base, mem } of regions) {
    const windows = await findPartyWindowsPaced(mem, base, profile.generation, pause);
    const isTeamOrEmptyAt = (address: number) => {
      const at = address - base;
      if (at < 0 || at + 6 * PARTY_SIZE[profile.generation] > mem.length) return false;
      return windows.some((w) => w.address === address) || isEmptySlot(mem, at, profile.generation);
    };
    const isSaveCopy = (w: { address: number; mons: unknown[] }) => {
      const at = w.address - base;
      return profile.generation === 3 && at >= 4 && new DataView(mem.buffer, mem.byteOffset + at - 4, 4).getUint32(0, true) === w.mons.length;
    };
    const player = choosePlayerParty(windows, profile, isTeamOrEmptyAt, isSaveCopy);
    if (!player) continue;
    l.partyAddress = player.address;
    l.playerId = likelyPlayerId(windows);
    if (profile.generation === 3) {
      anchorGen3Badges(l, mem, base, windows, player);
    } else if (profile.generation === 5) {
      anchorGen5Badges(l, mem, base, likelyPlayerId(windows) ?? trainerOf(player.mons[0]));
    } else {
      const id = likelyPlayerId(windows) ?? trainerOf(player.mons[0]);
      if (gen4Badges(mem, id)) {
        const view = new DataView(mem.buffer, mem.byteOffset, mem.byteLength);
        const wantId = (parseInt(id.slice(4), 16) << 16) | parseInt(id.slice(0, 4), 16);
        let recordAt = -1;
        for (let at = 0x10; at + 0x1c <= mem.length; at += 4) {
          if (view.getUint32(at, true) >>> 0 === wantId >>> 0) {
            recordAt = at - 0x10;
            break;
          }
        }
        if (recordAt >= 0) {
          const address = base + recordAt;
          l.badgeRead = async () => {
            // Still the player's record (the id at +0x10)? Otherwise look for it again
            const record = await l.client.read(address, 0x20);
            if (!record) return null;
            if (new DataView(record.buffer, record.byteOffset).getUint32(0x10, true) >>> 0 !== wantId >>> 0) {
              l.badgeRead = null;
              l.partyAddress = null;
              return null;
            }
            return gen4RecordBadges(record);
          };
        }
      }
    }
    for (const mon of await findBoxMonsPaced(mem, profile.generation, pause)) if (trainerOf(mon) === l.playerId) l.box.set(mon.gameKey, mon);
    return true;
  }
  return false;
}

// Gen 5: the player's record, found by their id and name, and the badge byte
// a fixed distance behind it in the save's misc block (profiles.ts). Every
// read checks that the record is still there; if not, both are looked for again.
function anchorGen5Badges(l: Live, mem: Uint8Array, base: number, playerId: string): void {
  const distance = l.profile!.gen5BadgesFromRecord;
  const recordAt = findGen5Record(mem, playerId);
  if (distance === undefined || recordAt === null || recordAt + distance >= mem.length) return;
  const address = base + recordAt;
  const wantId = new DataView(mem.buffer, mem.byteOffset + recordAt + 0x14, 4).getUint32(0, true) >>> 0;
  l.badgeRead = async () => {
    const record = await l.client.read(address, 0x18);
    if (!record || new DataView(record.buffer, record.byteOffset).getUint32(0x14, true) >>> 0 !== wantId) {
      l.badgeRead = null;
      l.partyAddress = null;
      return null;
    }
    const byte = await l.client.read(address + distance, 1);
    return byte ? gen5BadgeByte(byte[0]) : null;
  };
}

// Gen 3's badge flags sit a fixed distance behind the save block's copy of
// the team. FireRed/LeafGreen and Emerald move the save block now and then
// (on warps), so every read first checks that the copy is still where it was;
// if not, the anchor is dropped and looked for again.
function anchorGen3Badges(l: Live, mem: Uint8Array, base: number, windows: PartyWindow[], player: PartyWindow): void {
  const profile = l.profile!;
  const spec = profile.badgeFlags;
  if (!spec) return;
  // First the route that needs no save: SaveBlock2 by the player's id and name
  const at = player.address - base;
  if (at >= 0 && at + GEN3_PARTY_SIZE <= mem.length && spec.flagsInSaveBlock1 !== undefined && spec.hasPokemonFlag !== undefined) {
    const otId = new DataView(mem.buffer, mem.byteOffset + at + 4, 4).getUint32(0, true);
    const otName = mem.slice(at + 0x14, at + 0x14 + 7);
    const blocks = findSaveBlocks(mem, base, otId, otName, spec);
    if (blocks) {
      const flagsAt = blocks.saveBlock1 + spec.flagsInSaveBlock1;
      const probe = spec.hasPokemonFlag;
      l.badgeRead = async () => {
        // Still there? (FireRed/LeafGreen and Emerald move the save blocks on warps)
        const head = await l.client.read(blocks.saveBlock2 + 0x0a, 4);
        const flags = head ? await l.client.read(flagsAt, 0x200) : null;
        const ok = head && flags && new DataView(head.buffer, head.byteOffset, 4).getUint32(0, true) >>> 0 === otId >>> 0 && flagSet(flags, probe);
        if (!ok) {
          if (head) {
            l.badgeRead = null; // moved: look for the blocks again on the next round
            l.badgeRetryAt = 0;
          }
          l.flags = null;
          return null;
        }
        l.flags = flags;
        return Array.from({ length: spec.count }, (_, i) => flagSet(flags!, spec.firstFlag + i));
      };
      return;
    }
  }
  // Otherwise through the save's copy of the team (exists after the first save)
  if (!gen3Badges(mem, base, windows, player, profile)) return;
  const copy = windows.find((w) => {
    if (w.address === player.address || w.address - base < 4) return false;
    const count = new DataView(mem.buffer, mem.byteOffset + w.address - base - 4, 4).getUint32(0, true);
    return count === w.mons.length && w.mons.some((m) => player.mons.some((p) => p.gameKey === m.gameKey));
  });
  if (!copy) return;
  const copyAt = copy.address;
  const flagsAt = copyAt + spec.flagsFromParty;
  l.badgeRead = async () => {
    const head = await l.client.read(copyAt - 4, 4 + GEN3_PARTY_SIZE);
    const first = head ? decodeGen3Mon(head.subarray(4), l.speciesMap ?? undefined) : null;
    const count = head ? new DataView(head.buffer, head.byteOffset, 4).getUint32(0, true) : 0;
    if (!head || !first || count < 1 || count > 6 || trainerOf(first) !== l.playerId) {
      if (head) {
        l.badgeRead = null; // moved: look for the copy again on the next round
        l.badgeRetryAt = 0;
      }
      return null;
    }
    const flags = await l.client.read(flagsAt, 0x200);
    l.flags = flags;
    if (!flags) return null;
    return Array.from({ length: spec.count }, (_, i) => flagSet(flags, spec.firstFlag + i));
  };
}

async function anchorGen3BadgesFresh(l: Live, party: GameMon[]): Promise<void> {
  const profile = l.profile!;
  for (const [base, length] of profile.regions) {
    const mem = await l.client.read(base, length);
    if (!mem) continue;
    const windows = findPartyWindows(mem, base, 3);
    const player = windows.find((w) => w.address === l.partyAddress) ?? { address: l.partyAddress ?? -1, mons: party };
    anchorGen3Badges(l, mem, base, windows, player);
    if (l.badgeRead) return;
  }
}

// Gen 3: the opponent of a fight going on, for Kampf & Fang (battle.ts).
// The opponent's team sits beside the player's; the battle copies are looked
// for (a 256 KB search) until found, at most every BATTLE_RETRY_MS, then read
// each round.
const BATTLE_RETRY_MS = 10_000;
async function readFight(l: Live, source: { runId: number; player: Player }): Promise<void> {
  const profile = l.profile!;
  const span = battleSpan(profile.engine);
  const playerId = l.playerId ? parseInt(l.playerId, 16) : NaN;
  if (span === null || l.partyAddress === null || Number.isNaN(playerId)) return;
  const enemyAt = profile.playerPartyFirst ? l.partyAddress + 600 : l.partyAddress - 600;
  // One after the other: a client waits for one answer at a time (RetroArch's UDP replies)
  const enemy = await l.client.read(enemyAt, 600);
  const own = enemy ? await l.client.read(l.partyAddress, 600) : null;
  if (!enemy || !own) return;
  const pids = (mem: Uint8Array) =>
    Array.from({ length: 6 }, (_, i) => mem.subarray(i * GEN3_PARTY_SIZE, (i + 1) * GEN3_PARTY_SIZE))
      .filter((slot) => decodeGen3Mon(slot, l.speciesMap ?? undefined) !== null)
      .map((slot) => new DataView(slot.buffer, slot.byteOffset, 4).getUint32(0, true));
  const enemyPids = pids(enemy);
  let opponent: Opponent | null = null;
  if (enemyPids.length > 0) {
    if (l.battleAt === null && Date.now() >= l.battleRetryAt) {
      l.battleRetryAt = Date.now() + BATTLE_RETRY_MS;
      for (const [base, length] of profile.regions) {
        const mem = await l.client.read(base, length);
        const at = mem ? findBattleMons(mem, base, enemyPids, pids(own)) : null;
        if (at !== null) {
          l.battleAt = at;
          break;
        }
      }
    }
    if (l.battleAt !== null) {
      const battle = await l.client.read(l.battleAt, span);
      opponent = battle ? readOpponent(battle, profile.engine, enemyPids, playerId) : null;
    }
  }
  if (setOpponent(source.runId, source.player, opponent)) publishChange(source.runId);
}

// Gen 4: the battle copies sit on the heap and exist only while a fight
// lasts. Once found, their place is read each round (HeartGold and Platinum
// used the same place for every fight); with no fight there, one piece of
// memory is searched every GEN4_BATTLE_RETRY_MS, every other time the piece
// where both games had them, so a first fight shows within about ten seconds
// and an array somewhere else is still found.
const GEN4_BATTLE_RETRY_MS = 5_000;
const EMPTY_READS_BEFORE_SEARCH = 3;
const GEN4_BATTLE_PIECE = 0x40000;
const GEN4_BATTLE_HINT = 0x022c0000;
// How far behind the battle copies the opponent's team is looked for
// (HeartGold 0x5254, Platinum 0x48a4)
const GEN4_ENEMY_PARTY_REACH = 0x8000;
async function readFight4(l: Live, source: { runId: number; player: Player }, party: GameMon[]): Promise<void> {
  if (!l.playerId || !/^[0-9a-f]{8}$/.test(l.playerId)) return;
  const otId = gen4OtId(l.playerId);
  const pids = party.map((m) => parseInt(m.gameKey.slice(0, 8), 16) >>> 0);
  let opponent: Opponent | null = null;
  if (l.battleAt !== null) {
    const battle = await l.client.read(l.battleAt, GEN4_BATTLE_SPAN);
    if (battle) {
      const enemy = l.enemyPartyAt !== null ? await partyPids(l, l.enemyPartyAt) : null;
      opponent = readGen4Opponent(battle, pids, otId, enemy);
      // A new opponent outside the known team: find its team once (a new fight)
      if (opponent && !enemy?.includes(opponent.pid) && l.enemySearchedFor !== opponent.pid) {
        l.enemySearchedFor = opponent.pid;
        l.enemyPartyAt = null;
        const near = await l.client.read(l.battleAt, GEN4_ENEMY_PARTY_REACH);
        const found = near ? findPartyWindows(near, l.battleAt, 4).find((w) => w.mons.some((m) => pidOf(m) === opponent!.pid)) : undefined;
        if (found) {
          l.enemyPartyAt = found.address;
          opponent = readGen4Opponent(battle, pids, otId, found.mons.map(pidOf));
        }
      }
    }
  }
  if (!opponent && Date.now() >= l.battleRetryAt) {
    l.battleRetryAt = Date.now() + GEN4_BATTLE_RETRY_MS;
    const [base, length] = l.profile!.regions[0];
    const pieces = Math.ceil(length / GEN4_BATTLE_PIECE);
    const hint = Math.min(pieces - 1, Math.max(0, Math.floor((GEN4_BATTLE_HINT - base) / GEN4_BATTLE_PIECE)));
    // Every other search reads the piece where the games keep them, the
    // others walk through the rest of memory
    const step = l.battleScan++;
    const from = (step % 2 === 0 ? hint : (hint + 1 + (step >> 1)) % pieces) * GEN4_BATTLE_PIECE;
    // A little more than the piece, so an array at its end is seen whole
    const mem = await l.client.read(base + from, Math.min(GEN4_BATTLE_PIECE + 2 * GEN4_BATTLE_MON_SIZE, length - from));
    const at = mem ? findGen4BattleMons(mem, base + from, pids, otId) : null;
    if (at !== null && at !== l.battleAt) {
      l.battleAt = at;
      l.enemyPartyAt = null;
      l.enemySearchedFor = null;
      l.battleRetryAt = 0; // read it right away next round
    }
  }
  if (setOpponent(source.runId, source.player, opponent)) publishChange(source.runId);
}

// Gen 5: the battle objects live on the heap while a fight lasts (as in
// Gen 4). Found by structure, piece by piece as in Gen 4 and every other time
// in the piece where White kept its battle (main module at 0x0226978C in
// PokeDaisy's captures): first the player's own battle objects, then the
// battle's lists of battlers pointing at them, whose second list is the
// opponent's. Each battle object points at the record it was built from,
// which gives the opponent's personality and trainer.
const GEN5_BATTLE_HINT = 0x02260000;
async function readFight5(l: Live, source: { runId: number; player: Player }, party: GameMon[]): Promise<void> {
  if (!l.playerId) return;
  let opponent: Opponent | null = null;
  if (l.battleAt !== null) {
    opponent = await gen5OpponentAt(l, l.battleAt, party);
    if (!opponent) {
      l.battleAt = null;
      l.foeRecords = null;
    }
  }
  if (!opponent && Date.now() >= l.battleRetryAt) {
    l.battleRetryAt = Date.now() + GEN4_BATTLE_RETRY_MS;
    const [base, length] = l.profile!.regions[0];
    const pieces = Math.ceil(length / GEN4_BATTLE_PIECE);
    const hint = Math.min(pieces - 1, Math.max(0, Math.floor((GEN5_BATTLE_HINT - base) / GEN4_BATTLE_PIECE)));
    const step = l.battleScan++;
    const from = (step % 2 === 0 ? hint : (hint + 1 + (step >> 1)) % pieces) * GEN4_BATTLE_PIECE;
    const mem = await l.client.read(base + from, Math.min(GEN4_BATTLE_PIECE + GEN5_CLIENTS_SPAN, length - from));
    if (mem) {
      // This piece's battle objects replace what was seen there before
      for (const at of l.ownParams) if (at >= base + from && at < base + from + mem.length) l.ownParams.delete(at);
      for (const at of findGen5OwnParams(mem, base + from, party)) l.ownParams.add(at);
      const at = findGen5Clients(mem, base + from, l.ownParams);
      if (at !== null) {
        opponent = await gen5OpponentAt(l, at, party);
        if (opponent) l.battleAt = at;
      }
    }
  }
  if (setOpponent(source.runId, source.player, opponent)) publishChange(source.runId);
}

async function gen5OpponentAt(l: Live, at: number, party: GameMon[]): Promise<Opponent | null> {
  const clients = await l.client.read(at, GEN5_CLIENTS_SPAN);
  const pointers = clients ? gen5ClientPointers(clients) : null;
  if (!pointers) return null;
  // The player's Pokémon out must still be one of the team's
  const ownHead = await l.client.read(pointers.own, GEN5_PARAM_HEAD);
  const own = ownHead ? gen5Param(ownHead) : null;
  if (!own || own.id >= 6 || party[own.id]?.species !== own.species) return null;
  const params = [];
  for (const pointer of pointers.foes) {
    const head = await l.client.read(pointer, GEN5_PARAM_HEAD);
    const param = head ? gen5Param(head) : null;
    if (!param) return null;
    params.push(param);
  }
  // The records behind them, read again only when the list changes
  const key = pointers.foes.join(".");
  if (l.foeRecords?.key !== key) {
    const records = [];
    for (const param of params) {
      const raw = await l.client.read(param.src, PARTY_SIZE[5]);
      const mon = raw ? decodeMon(5, raw) : null;
      records.push({ pid: mon ? pidOf(mon) : null, trainer: mon ? trainerOf(mon) : null });
    }
    l.foeRecords = { key, records };
  }
  const records = l.foeRecords!.records;
  return readGen5Opponent(
    params.map((param, i) => ({ param, ...records[i] })),
    l.playerId!,
  );
}

function pidOf(mon: GameMon): number {
  return parseInt(mon.gameKey.slice(0, 8), 16) >>> 0;
}

async function partyPids(l: Live, address: number): Promise<number[] | null> {
  const raw = await l.client.read(address, GEN4_PARTY_SIZE * 6);
  if (!raw) return null;
  const out: number[] = [];
  for (let s = 0; s < 6; s++) {
    const mon = decodeGen4Mon(raw.subarray(s * GEN4_PARTY_SIZE, (s + 1) * GEN4_PARTY_SIZE));
    if (!mon) break;
    out.push(pidOf(mon));
  }
  return out;
}

async function readBoxSlice(l: Live): Promise<void> {
  const profile = l.profile!;
  const [base, length] = profile.regions[l.cursor.region % profile.regions.length];
  const slice = Math.min(BOX_SLICE[profile.generation], length - l.cursor.offset);
  // Two slots more than the slice, so a Pokémon at its end can be checked against its neighbour
  const extra = Math.min(2 * BOX_SIZE[profile.generation], length - l.cursor.offset - slice);
  const mem = await l.client.read(base + l.cursor.offset, slice + extra);
  if (mem) for (const mon of findBoxMons(mem, profile.generation, slice)) if (trainerOf(mon) === l.playerId) l.box.set(mon.gameKey, mon);
  l.cursor.offset += slice;
  if (l.cursor.offset >= length) l.cursor = { region: l.cursor.region + 1, offset: 0 };
}

// The pack's data each round needs: data.ts caches its files per request
// (React's cache), and the poller has no request, so every lookup would parse
// pokemon.json again - thousands of times a round for HeartGold's encounter
// table, which stalled the whole server for seconds. Built once per game and
// kept a minute, so an edited /data still arrives.
const PACK_DATA_TTL_MS = 60_000;
type PackData = {
  at: number;
  familyOf: (species: number) => number;
  names: (species: number) => string[];
  families: Map<number, Set<number>>;
  locations: Record<string, number[]>;
  caps: ReturnType<typeof getLevelCaps>;
  // A level-cap opponent's trainer number in the game -> its fight (trainers.json gameTrainerId)
  trainerCaps: Map<number, number>;
};
const packData = new Map<string, PackData>();

function packDataFor(gameId: string): PackData {
  const kept = packData.get(gameId);
  if (kept && Date.now() - kept.at < PACK_DATA_TTL_MS) return kept;
  const game = getGameOrDefault(gameId);
  const byId = new Map([...getPokemonList(), ...getFakemon()].map((p) => [p.id, p]));
  const familyOf = (species: number) => byId.get(species)?.family_id ?? species;
  const families = new Map<number, Set<number>>();
  for (const [routeId, slots] of Object.entries(getEncountersForGame(game) ?? {})) {
    families.set(Number(routeId), new Set(slots.map((slot) => familyOf(slot.pokemonId))));
  }
  const data: PackData = {
    at: Date.now(),
    familyOf,
    names: (species) => Object.values(byId.get(species)?.names ?? {}).map((n) => String(n).toUpperCase()),
    families,
    locations: getPackLocations(gameId) ?? {},
    caps: getLevelCaps(gameId),
    trainerCaps: new Map(
      Object.values(getTrainersForGame(game) ?? {})
        .flat()
        .filter((t) => t.levelCapId !== undefined && t.gameTrainerId !== undefined)
        .map((t) => [t.gameTrainerId!, t.levelCapId!]),
    ),
  };
  packData.set(gameId, data);
  return data;
}

async function stepsFor(
  run: { id: number; gameId: string; syncPolicyJson: string },
  player: Player,
  party: GameMon[],
  box: GameMon[],
  badges: boolean[] | null,
  wonTrainers: number[] | null,
  stateJson: string,
): Promise<Step[]> {
  const game = getGameOrDefault(run.gameId);
  const routes = (await getRoutesForRun(run.id, run.gameId)).filter((r) => !r.hidden);
  const { familyOf, families, names, locations, caps, trainerCaps } = packDataFor(run.gameId);
  const rows = await prisma.encounter.findMany({ where: { runId: run.id, player }, include: { soulLink: true } });
  const encounters: KnownEncounter[] = rows.map((e) => ({
    id: e.id,
    routeId: e.routeId,
    pokemonId: e.pokemonId,
    currentPokemonId: e.currentPokemonId,
    nickname: e.nickname,
    gameKey: e.gameKey,
    alive: e.soulLink !== null && e.soulLink.status !== LinkStatus.DEAD,
  }));
  const proposals = await prisma.syncProposal.findMany({ where: { runId: run.id, player } });
  const defeated = await prisma.levelCapProgress.findMany({ where: { runId: run.id, defeated: true }, select: { levelCapId: true } });
  return reconcile(
    { party, box, badges, wonTrainers },
    {
      encounters,
      locations,
      routeIds: routes.map((r) => r.id),
      staticRouteIds: new Set(routes.filter((r) => r.type === "static").map((r) => r.id)),
      staticPlaces: staticPlacesOf(routes),
      starterRouteId: routes.find(isStarterRoute)?.id ?? null,
      routeFamilies: (routeId) => families.get(routeId) ?? new Set(),
      familyOf,
      inDex: (species) => isInDex(game, species),
      badgeCaps: caps.filter((c) => c.badge).slice(0, 8).map((c) => c.id),
      trainerCaps,
      defeatedCapIds: new Set(defeated.map((d) => d.levelCapId)),
      isDefaultName: (species, name) => names(species).includes(name.toUpperCase()),
      lastTakenNicknames: parseStored(stateJson).lastTakenNicknames ?? {},
      openDeathKeys: new Set(proposals.filter((p) => p.kind === "DEATH").map((p) => p.gameKey)),
      openCatchKeys: new Set(proposals.filter((p) => p.kind === "CATCH").map((p) => p.gameKey)),
      openBadgeKeys: new Set(proposals.filter((p) => p.kind === "BADGE").map((p) => p.gameKey)),
      policy: parseSyncPolicy(run.syncPolicyJson),
    },
  );
}

// SoulLink: the shared team follows the games once every connected player agrees
async function followTeam(runId: number, parties: Map<Player, GameMon[] | null>): Promise<void> {
  // Every connected player's game must have been read this round
  if ([...parties.values()].some((party) => party === null)) return;
  const keys = [...parties.values()].flatMap((p) => p ?? []).map((m) => m.gameKey);
  if (keys.length === 0) return;
  // Catches "off": the auto-tracking leaves the run alone, the team included
  const run = await prisma.run.findUnique({ where: { id: runId }, select: { syncPolicyJson: true } });
  if (!run || parseSyncPolicy(run.syncPolicyJson).catches === "off") return;
  const rows = await prisma.encounter.findMany({ where: { runId, gameKey: { in: keys } }, select: { gameKey: true, soulLinkId: true } });
  const linkOf = new Map(rows.map((r) => [r.gameKey!, r.soulLinkId]));
  // A game whose team holds none of this run's Pokémon (another save loaded,
  // a new game) says nothing about the run's team: never empty it from that
  if ([...parties.values()].some((party) => party !== null && party.length > 0 && !party.some((m) => linkOf.has(m.gameKey)))) return;
  const perPlayer = [...parties.values()].map((party) =>
    party === null ? null : party.map((m) => linkOf.get(m.gameKey)).filter((id): id is number => typeof id === "number"),
  );
  const target = teamTarget(perPlayer);
  if (target) await applySyncTeam(syncToken(), runId, target);
}
