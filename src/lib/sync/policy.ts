// What the auto-tracking may do on its own, chosen per run on the /sync page:
// for each kind of change, enter it ("auto"), only show it as a note to
// confirm ("propose"), or leave it alone ("off"). Stored as Run.syncPolicyJson.
// Client-safe and pure.
export const SYNC_MODES = ["auto", "propose", "off"] as const;
export type SyncMode = (typeof SYNC_MODES)[number];

export const SYNC_POLICY_KEYS = ["catches", "badges", "deaths"] as const;
export type SyncPolicyKey = (typeof SYNC_POLICY_KEYS)[number];

// catches: new catches (evolutions and nicknames of entered Pokémon follow
// them unless "off"); badges: a won badge ticks its fight; deaths: a Pokémon
// at 0 HP. Deaths default to a note: a revive or an older save would
// otherwise kill a Pokémon in the run by mistake.
export type SyncPolicy = Record<SyncPolicyKey, SyncMode>;

export const DEFAULT_SYNC_POLICY: SyncPolicy = { catches: "auto", badges: "auto", deaths: "propose" };

function isMode(value: unknown): value is SyncMode {
  return typeof value === "string" && (SYNC_MODES as readonly string[]).includes(value);
}

export function parseSyncPolicy(json: string | null | undefined): SyncPolicy {
  let raw: unknown = null;
  try {
    raw = JSON.parse(json || "{}");
  } catch {
    raw = null;
  }
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const policy = { ...DEFAULT_SYNC_POLICY };
  for (const key of SYNC_POLICY_KEYS) if (isMode(source[key])) policy[key] = source[key];
  return policy;
}

// Only valid keys and modes survive; anything else falls back to the default
export function cleanSyncPolicy(input: unknown): SyncPolicy {
  return parseSyncPolicy(JSON.stringify(input ?? {}));
}
