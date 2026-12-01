"use server";

// The auto-tracking's actions for the interface (docs/auto-tracking.md): which
// address each player's game runs at, a connection test, and the notes to
// confirm. Every action finds its run by key like any other.
import { lookup } from "node:dns/promises";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { findRunByKey, markRunChanged } from "@/lib/runAccess";
import { getViewer, mayDeleteRun } from "@/lib/auth";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { runPlayers } from "@/lib/players";
import { hostShaped, ipAllowed } from "@/lib/sync/hosts";
import { RetroArchClient, DEFAULT_PORT } from "@/lib/sync/server/retroarch";
import { GAME_CODE_ADDRESS, profileFor } from "@/lib/sync/profiles";
import { saveEncounter, markDead, toggleLevelCapDefeated } from "@/lib/actions";
import { cleanSyncPolicy, type SyncPolicy } from "@/lib/sync/policy";
import { claimFight } from "@/lib/sync/server/opponents";
import { publishChange } from "@/lib/liveBus";
import { EncounterStatus, type Player } from "@/generated/prisma/client";
import type { ActionError, ActionResult } from "@/lib/actionErrors";
import type { Step } from "@/lib/sync/reconcile";

const RUN_NOT_FOUND = { success: false, error: { key: "runNotFound" } } as const;

function syncOff(): boolean {
  return IS_PUBLIC_INSTANCE || (process.env.LOCKSTEP_SYNC ?? "").toLowerCase() === "off";
}

// A host counts when one of its addresses is on the allowlist; the client
// later sends only to such an address (RetroArchClient.resolve), so a name
// that answers differently later cannot steer packets elsewhere
async function allowedAddress(host: string): Promise<boolean> {
  if (!hostShaped(host)) return false;
  try {
    const answers = await lookup(host, { all: true });
    return answers.some((answer) => ipAllowed(answer.address));
  } catch {
    return false;
  }
}

async function ownRun(runKey: string) {
  const run = await findRunByKey(runKey);
  if (!run) return null;
  // With accounts on, only the run's owner (or the first account) sets addresses
  return (await mayDeleteRun(run.id, await getViewer())) ? run : null;
}

export async function setSyncSource(
  runKey: string,
  player: Player,
  host: string,
  port: number,
  enabled: boolean,
): Promise<ActionResult> {
  if (syncOff()) return { success: false, error: { key: "syncOff" } };
  const run = await ownRun(runKey);
  if (!run) return RUN_NOT_FOUND;
  if (!runPlayers(run.mode, run.playerCount).includes(player)) return { success: false, error: { key: "playerNotInRun" } };
  const cleanHost = host.trim();
  const cleanPort = Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_PORT;
  if (!(await allowedAddress(cleanHost))) return { success: false, error: { key: "syncHostNotAllowed" } };
  await prisma.syncSource.upsert({
    where: { runId_player: { runId: run.id, player } },
    create: { runId: run.id, player, kind: "retroarch", host: cleanHost, port: cleanPort, enabled },
    update: { kind: "retroarch", pairCode: null, host: cleanHost, port: cleanPort, enabled, lastError: null },
  });
  revalidatePath("/settings");
  await markRunChanged(run.id);
  return { success: true };
}

export async function removeSyncSource(runKey: string, player: Player): Promise<ActionResult> {
  const run = await ownRun(runKey);
  if (!run) return RUN_NOT_FOUND;
  await prisma.syncSource.deleteMany({ where: { runId: run.id, player } });
  await prisma.syncProposal.deleteMany({ where: { runId: run.id, player } });
  await markRunChanged(run.id);
  return { success: true };
}

export type SyncTestResult =
  | { success: true; reachable: boolean; status: string | null; gameCode: string | null; known: boolean }
  | { success: false; error: ActionError };

// One look at the address: does RetroArch answer, and which game is loaded
export async function testSyncSource(runKey: string, host: string, port: number): Promise<SyncTestResult> {
  if (syncOff()) return { success: false, error: { key: "syncOff" } };
  const run = await ownRun(runKey);
  if (!run) return RUN_NOT_FOUND;
  const cleanHost = host.trim();
  if (!(await allowedAddress(cleanHost))) return { success: false, error: { key: "syncHostNotAllowed" } };
  const client = new RetroArchClient(cleanHost, Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_PORT);
  try {
    const status = await client.status();
    if (status === null) return { success: true, reachable: false, status: null, gameCode: null, known: false };
    let gameCode: string | null = null;
    for (const generation of [3, 4] as const) {
      const bytes = await client.read(GAME_CODE_ADDRESS[generation], 4);
      if (!bytes) continue;
      const code = String.fromCharCode(...bytes);
      if (/^[A-Z0-9]{4}$/.test(code)) {
        gameCode = code;
        if (profileFor(code)) break;
      }
    }
    return { success: true, reachable: true, status, gameCode, known: gameCode !== null && profileFor(gameCode) !== null };
  } finally {
    client.close();
  }
}

// A catch the app could not place: entered on the route the player picked
export async function acceptCatchProposal(runKey: string, proposalId: number, routeId: number): Promise<ActionResult> {
  const run = await findRunByKey(runKey);
  if (!run) return RUN_NOT_FOUND;
  const proposal = await prisma.syncProposal.findUnique({ where: { id: proposalId } });
  if (!proposal || proposal.runId !== run.id || proposal.kind !== "CATCH") return { success: false, error: { key: "proposalNotFound" } };
  const step = JSON.parse(proposal.payloadJson) as Extract<Step, { kind: "proposeCatch" }>;
  const result = await saveEncounter({
    runKey,
    routeId,
    player: proposal.player,
    pokemonId: step.pokemonId,
    status: EncounterStatus.CAUGHT,
    nickname: step.nickname,
    shiny: step.shiny,
  });
  if (!result.success) return result;
  await prisma.encounter.update({
    where: { runId_routeId_player: { runId: run.id, routeId, player: proposal.player } },
    data: { gameKey: proposal.gameKey },
  });
  await prisma.syncProposal.delete({ where: { id: proposal.id } });
  await markRunChanged(run.id);
  return { success: true };
}

// A Pokémon at 0 HP: marked dead, lost by the player whose game showed it
// `cause` is the optional cause of death typed into the note, as on the Team tab
export async function acceptDeathProposal(runKey: string, proposalId: number, cause?: string | null): Promise<ActionResult> {
  const run = await findRunByKey(runKey);
  if (!run) return RUN_NOT_FOUND;
  const proposal = await prisma.syncProposal.findUnique({ where: { id: proposalId } });
  if (!proposal || proposal.runId !== run.id || proposal.kind !== "DEATH") return { success: false, error: { key: "proposalNotFound" } };
  const encounter = await prisma.encounter.findFirst({ where: { runId: run.id, gameKey: proposal.gameKey } });
  if (!encounter?.soulLinkId) {
    await prisma.syncProposal.delete({ where: { id: proposal.id } });
    return { success: false, error: { key: "proposalNotFound" } };
  }
  const result = await markDead(runKey, encounter.soulLinkId, run.mode === "SOULLINK" ? proposal.player : null, cause?.trim() || null);
  if (!result.success) return result;
  await prisma.syncProposal.delete({ where: { id: proposal.id } });
  await markRunChanged(run.id);
  return { success: true };
}

// A badge the game shows as won, with badges set to "propose": ticks its fight
export async function acceptBadgeProposal(runKey: string, proposalId: number): Promise<ActionResult> {
  const run = await findRunByKey(runKey);
  if (!run) return RUN_NOT_FOUND;
  const proposal = await prisma.syncProposal.findUnique({ where: { id: proposalId } });
  if (!proposal || proposal.runId !== run.id || proposal.kind !== "BADGE") return { success: false, error: { key: "proposalNotFound" } };
  const { levelCapId } = JSON.parse(proposal.payloadJson) as { levelCapId?: number };
  const done = typeof levelCapId === "number"
    ? await prisma.levelCapProgress.findUnique({ where: { runId_levelCapId: { runId: run.id, levelCapId } } })
    : null;
  if (typeof levelCapId === "number" && !done?.defeated) {
    const result = await toggleLevelCapDefeated(runKey, levelCapId);
    if (!result.success) return { success: false, error: result.error };
  }
  await prisma.syncProposal.delete({ where: { id: proposal.id } });
  await markRunChanged(run.id);
  return { success: true };
}

// Dismissed notes are kept, hidden, so the game does not raise the same one
// again; the poller removes them once they no longer apply
export async function dismissProposal(runKey: string, proposalId: number): Promise<ActionResult> {
  const run = await findRunByKey(runKey);
  if (!run) return RUN_NOT_FOUND;
  await prisma.syncProposal.updateMany({ where: { id: proposalId, runId: run.id }, data: { dismissed: true } });
  await markRunChanged(run.id);
  return { success: true };
}

// What the auto-tracking may do on its own in this run (src/lib/sync/policy.ts)
export async function setSyncPolicy(runKey: string, policy: SyncPolicy): Promise<ActionResult> {
  const run = await ownRun(runKey);
  if (!run) return RUN_NOT_FOUND;
  await prisma.run.update({ where: { id: run.id }, data: { syncPolicyJson: JSON.stringify(cleanSyncPolicy(policy)) } });
  await markRunChanged(run.id);
  return { success: true };
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function newPairCode(): string {
  const bytes = randomBytes(8);
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

// A Lua script in mGBA, BizHawk or DeSmuME (scripts in public/emulators/):
// the player's source becomes a script connection with a pairing code the
// script names when it connects. Keeps an existing code unless renew is set.
export async function setScriptSource(
  runKey: string,
  player: Player,
  enabled: boolean,
  renew = false,
): Promise<{ success: true; pairCode: string } | { success: false; error: ActionError }> {
  if (syncOff()) return { success: false, error: { key: "syncOff" } };
  const run = await ownRun(runKey);
  if (!run) return RUN_NOT_FOUND;
  if (!runPlayers(run.mode, run.playerCount).includes(player)) return { success: false, error: { key: "playerNotInRun" } };
  const existing = await prisma.syncSource.findUnique({ where: { runId_player: { runId: run.id, player } } });
  const pairCode = !renew && existing?.kind === "script" && existing.pairCode ? existing.pairCode : newPairCode();
  await prisma.syncSource.upsert({
    where: { runId_player: { runId: run.id, player } },
    create: { runId: run.id, player, kind: "script", pairCode, host: "", enabled },
    update: { kind: "script", pairCode, enabled, lastError: null },
  });
  await markRunChanged(run.id);
  return { success: true, pairCode };
}

// Kampf & Fang: this device follows (deviceId) or stops following (null) a
// player's fight; other devices then hide or show that player's line
export async function claimFightAction(runKey: string, player: Player, deviceId: string, follow: boolean): Promise<ActionResult> {
  const run = await findRunByKey(runKey);
  if (!run) return RUN_NOT_FOUND;
  if (!runPlayers(run.mode, run.playerCount).includes(player)) return { success: false, error: { key: "playerNotInRun" } };
  if (!/^[a-z0-9]{8,40}$/.test(deviceId)) return { success: false, error: { key: "playerNotInRun" } };
  const changed = follow ? claimFight(run.id, player, deviceId) : claimFight(run.id, player, null, deviceId);
  if (changed) publishChange(run.id);
  return { success: true };
}
