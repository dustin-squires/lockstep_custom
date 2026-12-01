import { prisma } from "@/lib/prisma";
import { parseRunBudget, takeBudget } from "@/lib/runThrottle";

// Keeping a public instance from filling up with runs nobody plays.

// Takes `weight` units of src/lib/runThrottle.ts's budget, or answers false
// when the site has used it up for this minute. The budget is one AppSetting
// row, changed only by a compare-and-swap on its previous value, so two
// requests that read the same budget cannot both take the last units.
const BUDGET_KEY = "newRunBudget";
export async function reserveNewRuns(weight: number, now: number = Date.now()): Promise<boolean> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await prisma.appSetting.findUnique({ where: { key: BUDGET_KEY } });
    const next = takeBudget(parseRunBudget(row?.value), weight, now);
    if (!next) return false;
    const value = JSON.stringify(next);
    if (!row) {
      try {
        await prisma.appSetting.create({ data: { key: BUDGET_KEY, value } });
        return true;
      } catch {
        continue; // another request created it first: read again
      }
    }
    const { count } = await prisma.appSetting.updateMany({ where: { key: BUDGET_KEY, value: row.value }, data: { value } });
    if (count === 1) return true;
  }
  return false;
}

// A run that was created and then never used: never given a catch, a level-cap
// tick or a custom route, and never changed since creation. Rename, rule or
// settings edits all bump Run.version, so anything somebody configured but left
// empty stays - deleting that would be a surprise, while an untouched run costs
// a few rows. 30 days because a run is often set up before the game is started.
export const ABANDONED_AFTER_DAYS = 30;

export async function deleteAbandonedRuns(now: number = Date.now()): Promise<number> {
  const cutoff = new Date(now - ABANDONED_AFTER_DAYS * 24 * 60 * 60 * 1000);
  const { count } = await prisma.run.deleteMany({
    where: {
      createdAt: { lt: cutoff },
      // createRun's own markRunChanged is the one bump an untouched run has.
      version: { lte: 1 },
      encounters: { none: {} },
      soulLinks: { none: {} },
      levelCapProgress: { none: {} },
      customRoutes: { none: {} },
      routeEntries: { none: {} },
    },
  });
  return count;
}

// Demo copies (/demo, src/lib/demo.ts) once their day is over - whatever was
// done with them. The cron runs once a day, so one lives one to two days.
export async function deleteExpiredDemoRuns(now: number = Date.now()): Promise<number> {
  const { count } = await prisma.run.deleteMany({ where: { demoExpiresAt: { lt: new Date(now) } } });
  return count;
}
