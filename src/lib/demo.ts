// The public instance's demo (/demo): every visitor who starts it gets a copy
// of one example run of their own, made from the backup in data/demo and
// deleted by the daily cleanup once it is a day old. Server-only.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { applyBackup, parseBackup } from "@/lib/backup";
import { prisma } from "@/lib/prisma";

export const DEMO_LIFETIME_MS = 24 * 60 * 60 * 1000;

// The three example runs a visitor can pick from: an official game, a ROM
// hack and a fan game. data/ is traced into every server bundle (next.config.ts).
export const DEMO_GAMES = ["firered", "radical-red", "infinite-fusion-classic"] as const;
export type DemoGame = (typeof DEMO_GAMES)[number];

export function isDemoGame(value: unknown): value is DemoGame {
  return typeof value === "string" && (DEMO_GAMES as readonly string[]).includes(value);
}

const demoFile = (game: DemoGame) => path.join(process.cwd(), "data", "demo", `demo-${game}.json`);

export function demoExpiry(now: number): Date {
  return new Date(now + DEMO_LIFETIME_MS);
}

// Creates one demo copy of the chosen game's example run and returns its run key
export async function createDemoRun(game: DemoGame, now: number = Date.now()): Promise<string> {
  const backup = parseBackup(await readFile(demoFile(game), "utf8"));
  if (!backup || backup.runs.length !== 1) throw new Error(`data/demo/demo-${game}.json is not a one-run backup`);
  const [key] = await applyBackup(backup);
  await prisma.run.update({ where: { accessKey: key }, data: { demoExpiresAt: demoExpiry(now) } });
  return key;
}
