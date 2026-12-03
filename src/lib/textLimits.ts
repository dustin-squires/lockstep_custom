// How long free text may be, wherever it enters: the actions and a backup
// import alike (an import used to skip the actions' caps). Client-safe.
export const RUN_NAME_MAX = 80;
export const RULES_MAX = 20_000;
export const NICKNAME_MAX = 10;
export const DEATH_CAUSE_MAX = 80;
export const CUSTOM_ROUTE_NAME_MAX = 60;
// teamJson of a won fight: six members per player, a few hundred characters
export const TEAM_JSON_MAX = 8_000;

// How much one backup may bring, per run and in runs: far above any real run
// (a finished SoulLink has a few hundred rows) and low enough that one import
// cannot flood the database
export const BACKUP_LIMITS = {
  runs: 50,
  soulLinks: 1_000,
  encounters: 3_000,
  levelCapProgress: 300,
  customRoutes: 300,
  routeEntries: 5_000,
  trainerChecks: 5_000,
  oakChecks: 8_000,
};

export function clip(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

// A game id has the shape of a pack folder name; anything else (a path) is not one
export function isGameIdShaped(value: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
}
