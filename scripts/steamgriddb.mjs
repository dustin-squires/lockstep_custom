// SteamGridDB, shared by scripts/download-covers.mjs (a self-hosted install
// downloads the ROM hack covers) and scripts/resolve-steamgriddb-covers.mjs
// (the public instance's build looks up their image addresses). Both ask the
// official API with a key of their own: the user's, or the operator's.
import { readFileSync } from "node:fs";
import path from "node:path";

const SGDB_API = "https://www.steamgriddb.com/api/v2";

// The user's SteamGridDB key: the environment (Docker, Unraid, Windows), else
// a STEAMGRIDDB_API_KEY= line in the app's .env (npm run setup, Pinokio)
export function steamGridKey(rootDir) {
  const fromEnv = (process.env.STEAMGRIDDB_API_KEY || "").trim();
  if (fromEnv) return fromEnv;
  try {
    const line = readFileSync(path.join(rootDir, ".env"), "utf-8").split(/\r?\n/).find((l) => /^\s*STEAMGRIDDB_API_KEY\s*=/.test(l));
    return line ? line.slice(line.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "") : "";
  } catch {
    return "";
  }
}

// One SteamGridDB game's grids, asked once per game: the chosen grid's image
// address, or the best-rated portrait grid when that one was removed
export function steamGridResolver(key, userAgent) {
  const games = new Map();
  const grids = (game) => {
    if (!games.has(game)) {
      games.set(
        game,
        (async () => {
          const res = await fetch(`${SGDB_API}/grids/game/${game}?dimensions=600x900&types=static&nsfw=false&humor=false`, {
            headers: { Authorization: `Bearer ${key}`, "User-Agent": userAgent },
          });
          if (res.status === 401 || res.status === 403) throw new Error("SteamGridDB refused the key (STEAMGRIDDB_API_KEY)");
          if (!res.ok) throw new Error(`SteamGridDB HTTP ${res.status}`);
          return (await res.json()).data ?? [];
        })(),
      );
    }
    return games.get(game);
  };
  return async ({ game, grid }) => {
    const list = await grids(game);
    const pick = list.find((g) => g.id === grid) ?? list[0];
    if (!pick) throw new Error(`no SteamGridDB grid for game ${game}`);
    return pick.url;
  };
}
