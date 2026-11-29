// The stream overlay (/overlay/<overlayKey>): what it shows is chosen in its
// address, so every widget can be its own OBS browser source; the run only
// stores the overlay's own numbers (attempt, best). Client-safe and pure.

export const OVERLAY_WIDGETS = ["team", "graveyard", "badges", "counters", "attempt"] as const;
export type OverlayWidget = (typeof OVERLAY_WIDGETS)[number];

export const OVERLAY_LAYOUTS = ["row", "column"] as const;
export type OverlayLayout = (typeof OVERLAY_LAYOUTS)[number];

// What the run stores in Run.overlayJson. Missing or broken values read as unset.
export type OverlaySettings = {
  // "Run 2 / Best 3": the attempt this run is, and the best result so far, both typed in by hand
  attempt: number | null;
  best: number | null;
};

const MAX_NUMBER = 9999;

function cleanNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= MAX_NUMBER ? value : null;
}

export function parseOverlaySettings(json: string | null | undefined): OverlaySettings {
  let raw: unknown = null;
  try {
    raw = json ? JSON.parse(json) : null;
  } catch {
    raw = null;
  }
  const obj = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return { attempt: cleanNumber(obj.attempt), best: cleanNumber(obj.best) };
}

export function serializeOverlaySettings(settings: OverlaySettings): string {
  return JSON.stringify({ attempt: cleanNumber(settings.attempt), best: cleanNumber(settings.best) });
}

// What one overlay address asks for
export type OverlayView = {
  widgets: OverlayWidget[];
  layout: OverlayLayout;
  // Only these players (1-based, as in the address); empty = every player of the run
  players: number[];
  // Size factor, 50-300 % in the address
  scale: number;
};

export const DEFAULT_OVERLAY_VIEW: OverlayView = { widgets: [...OVERLAY_WIDGETS], layout: "row", players: [], scale: 1 };

type Params = Record<string, string | string[] | undefined> | URLSearchParams;

function param(params: Params, key: string): string | undefined {
  if (params instanceof URLSearchParams) return params.get(key) ?? undefined;
  const v = params[key];
  return Array.isArray(v) ? v[0] : v;
}

// ?w=team,badges&layout=column&p=1,2&scale=150; anything unknown is ignored
export function parseOverlayView(params: Params): OverlayView {
  const w = param(params, "w");
  const widgets = w
    ? [...new Set(w.split(",").filter((x): x is OverlayWidget => (OVERLAY_WIDGETS as readonly string[]).includes(x)))]
    : DEFAULT_OVERLAY_VIEW.widgets;
  const layoutRaw = param(params, "layout");
  const layout = (OVERLAY_LAYOUTS as readonly string[]).includes(layoutRaw ?? "") ? (layoutRaw as OverlayLayout) : "row";
  const p = param(params, "p");
  const players = p
    ? [...new Set(p.split(",").map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 4))].sort((a, b) => a - b)
    : [];
  const scaleRaw = Number(param(params, "scale"));
  const scale = Number.isFinite(scaleRaw) && scaleRaw >= 50 && scaleRaw <= 300 ? Math.round(scaleRaw) / 100 : 1;
  return { widgets: widgets.length > 0 ? widgets : DEFAULT_OVERLAY_VIEW.widgets, layout, players, scale };
}

// The query string for a view; defaults are left out so the address stays short
export function overlayQuery(view: OverlayView): string {
  const q = new URLSearchParams();
  const all = view.widgets.length === OVERLAY_WIDGETS.length && OVERLAY_WIDGETS.every((w) => view.widgets.includes(w));
  if (!all) q.set("w", view.widgets.join(","));
  if (view.layout !== "row") q.set("layout", view.layout);
  if (view.players.length > 0) q.set("p", view.players.join(","));
  if (view.scale !== 1) q.set("scale", String(Math.round(view.scale * 100)));
  const s = q.toString().replace(/%2C/g, ",");
  return s ? `?${s}` : "";
}
