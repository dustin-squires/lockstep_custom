// Downloads the game covers into public/covers/<gameId>.webp, the same way
// download-trainers.mjs fetches the trainer pictures: once, at container start
// / `npm run setup` / the Windows app's start, onto the user's own machine -
// never into the repo or the Docker image (box art belongs to Nintendo / Game
// Freak / The Pokémon Company, or to a ROM hack's authors).
//
// Which file belongs to which game comes from data/cover-sources.json
// (game id -> URL): libretro-thumbnails' box art, and for the Switch games the
// infobox image of their English Wikipedia article. Each picture is scaled to
// fit 400x400 and saved as WebP with sharp, so a cover costs tens of
// kilobytes, not the hundreds a PNG of a photo would.
//
// A source is one picture ("<url>"), or for a pack of two games both games'
// covers in one picture split diagonally (["<url A>", "<url B>"]: A top left,
// B bottom right, in A's format), or one half of a picture showing two games
// side by side ({ "url", "half": "left" | "right" }, Sword and Shield's shared
// Wikipedia image), or such a picture's two halves split diagonally
// ({ "url", "halves": true }).
//
// The user's own pictures always win: an existing public/covers/<gameId>.webp
// or .png is never touched (GameCover reads either), which is also how a ROM
// hack without a source gets one. The one exception: a cover this script made
// itself is made again when its source changed (public/covers/.generated.json
// remembers what each was made from); a combined source with no record yet was
// made by an older version of this script, as a single picture, and is
// replaced once.
// ROM hacks and fan games: data/cover-sources.json's "steamgriddb" section names
// one chosen SteamGridDB grid per game (portrait box art made by its uploader).
// Those are fetched through the SteamGridDB API, and only with the user's own
// key (STEAMGRIDDB_API_KEY in the environment or in .env): SteamGridDB grants
// its images to its users through the service, so every install asks with its
// own key. Without a key they keep the drawn tile. A portrait picture is set on
// a square with a blurred, darkened copy of itself behind it, so it fills the
// tile like the official games' box art.
//
// Off with COVERS=off. A read-only covers mount only produces one warning.
// Failures never stop the start; GameCover then draws its tile.
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { constants, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, "..");
const outDir = path.join(rootDir, "public", "covers");
const mapFile = path.join(rootDir, "data", "cover-sources.json");
// Wikimedia asks for a User-Agent that names the tool and how to reach its author.
const USER_AGENT = "Lockstep cover download (https://github.com/smiei/lockstep; self-hosted, one-time)";
const SIZE = 400;
const SGDB_API = "https://www.steamgriddb.com/api/v2";

// The user's SteamGridDB key: the environment (Docker, Unraid, Windows), else
// a STEAMGRIDDB_API_KEY= line in the app's .env (npm run setup, Pinokio)
function steamGridKey() {
  const fromEnv = (process.env.STEAMGRIDDB_API_KEY || "").trim();
  if (fromEnv) return fromEnv;
  try {
    const line = readFileSync(path.join(rootDir, ".env"), "utf-8").split(/\r?\n/).find((l) => /^\s*STEAMGRIDDB_API_KEY\s*=/.test(l));
    return line ? line.slice(line.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "") : "";
  } catch {
    return "";
  }
}
const CONCURRENCY = 4;

// libretro-thumbnails keeps many box arts as git symlinks to another region's
// file; raw.githubusercontent.com serves those as a short text body holding
// the target's file name. Follow such a link (relative to the same folder)
// instead of handing the text to sharp.
async function download(url, hops = 0) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = Buffer.from(await res.arrayBuffer());
  const type = res.headers.get("content-type") || "";
  if (type.startsWith("text/plain") && body.length < 300 && hops < 3) {
    const target = body.toString("utf-8").trim();
    if (/\.(png|jpe?g|webp)$/i.test(target) && !target.includes("\n")) {
      return download(new URL(encodeURIComponent(target).replace(/%2F/g, "/"), url).href, hops + 1);
    }
  }
  return body;
}

const signature = (src) => JSON.stringify(src);

async function half(buf, side) {
  const { width, height } = await sharp(buf).metadata();
  const w = Math.floor(width / 2);
  return sharp(buf).extract({ left: side === "left" ? 0 : width - w, top: 0, width: w, height }).png().toBuffer();
}

// Two covers in one: A's format (fitted into SIZE x SIZE), B cut to the same
// size, B's bottom-right triangle over A, a thin light line along the cut.
async function diagonal(a, b) {
  const { data: base, info } = await sharp(a).resize(SIZE, SIZE, { fit: "inside" }).png().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const triangle = Buffer.from(`<svg width="${W}" height="${H}"><polygon points="${W},0 ${W},${H} 0,${H}" fill="#fff"/></svg>`);
  const lower = await sharp(await sharp(b).resize(W, H, { fit: "cover" }).png().toBuffer())
    .ensureAlpha()
    .composite([{ input: triangle, blend: "dest-in" }])
    .png()
    .toBuffer();
  const cut = Buffer.from(
    `<svg width="${W}" height="${H}"><line x1="${W}" y1="0" x2="0" y2="${H}" stroke="#fff" stroke-opacity="0.85" stroke-width="3"/></svg>`,
  );
  return sharp(base).composite([{ input: lower }, { input: cut }]).webp({ quality: 82 }).toBuffer();
}

// A portrait (or any non-square) picture centred on a SIZE x SIZE square, the
// rest filled with a blurred, darkened copy of the same picture
async function square(buf) {
  const front = await sharp(buf).resize(SIZE, SIZE, { fit: "inside" }).png().toBuffer();
  const back = await sharp(buf).resize(SIZE, SIZE, { fit: "cover" }).blur(16).modulate({ brightness: 0.6 }).png().toBuffer();
  return sharp(back).composite([{ input: front, gravity: "centre" }]).webp({ quality: 82 }).toBuffer();
}

// One SteamGridDB game's grids, asked once per game: the chosen grid's image
// address, or the best-rated portrait grid when that one was removed
function steamGridResolver(key) {
  const games = new Map();
  const grids = (game) => {
    if (!games.has(game)) {
      games.set(
        game,
        (async () => {
          const res = await fetch(`${SGDB_API}/grids/game/${game}?dimensions=600x900&types=static&nsfw=false&humor=false`, {
            headers: { Authorization: `Bearer ${key}`, "User-Agent": USER_AGENT },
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

async function renderSteamGrid(src, load, resolve) {
  if (Array.isArray(src)) return square(await diagonal(await load(await resolve(src[0])), await load(await resolve(src[1]))));
  return square(await load(await resolve(src)));
}

async function render(src, load) {
  if (Array.isArray(src)) return diagonal(await load(src[0]), await load(src[1]));
  if (typeof src === "object" && src.halves) {
    const buf = await load(src.url);
    return diagonal(await half(buf, "left"), await half(buf, "right"));
  }
  const picture = typeof src === "object" ? await half(await load(src.url), src.half) : await load(src);
  return sharp(picture).resize(SIZE, SIZE, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
}

async function main() {
  if ((process.env.COVERS || "").trim().toLowerCase() === "off") {
    console.log("covers: COVERS=off - skipped");
    return;
  }
  const { covers, steamgriddb = {} } = JSON.parse(await readFile(mapFile, "utf-8"));
  const madeFile = path.join(outDir, ".generated.json");
  const made = existsSync(madeFile) ? JSON.parse(await readFile(madeFile, "utf-8")) : {};
  const needed = ([gameId, src]) => {
    const webp = existsSync(path.join(outDir, `${gameId}.webp`));
    if (!webp && !existsSync(path.join(outDir, `${gameId}.png`))) return true;
    if (!webp) return false;   // the user's own .png
    if (made[gameId] !== undefined) return made[gameId] !== signature(src);
    return typeof src !== "string";
  };
  const key = steamGridKey();
  // A hack's .webp without a record is the user's own picture and never
  // replaced - unless the game also has a box-art source above, which made it
  const hackTodo = Object.entries(steamgriddb)
    .map(([gameId, src]) => [gameId, { steamgriddb: src }])
    .filter(([gameId, src]) =>
      existsSync(path.join(outDir, `${gameId}.webp`)) && made[gameId] === undefined && !covers[gameId] ? false : needed([gameId, src]),
    );
  // With a key, a game's SteamGridDB choice wins over its box-art source (Glazed)
  const boxArt = Object.entries(covers).filter(([gameId]) => !(key && steamgriddb[gameId]));
  const todo = [...boxArt.filter(needed), ...(key ? hackTodo : [])];
  if (!key && hackTodo.length > 0) {
    console.log(`covers: ${hackTodo.length} ROM hack covers need your own SteamGridDB key (STEAMGRIDDB_API_KEY) - they show a drawn tile`);
  }
  if (todo.length === 0) {
    console.log("covers: all present");
    return;
  }

  try {
    await mkdir(outDir, { recursive: true });
    await access(outDir, constants.W_OK);
  } catch {
    console.log("covers: " + outDir + " is not writable (read-only mount?) - skipped");
    return;
  }

  // Sword and Shield share one picture: fetch each URL once.
  const fetched = new Map();
  const load = (url) => {
    if (!fetched.has(url)) fetched.set(url, download(url));
    return fetched.get(url);
  };

  const resolve = key ? steamGridResolver(key) : null;

  let done = 0;
  let failed = 0;
  const queue = [...todo];
  async function worker() {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [gameId, src] = next;
      try {
        const picture = src.steamgriddb ? await renderSteamGrid(src.steamgriddb, load, resolve) : await render(src, load);
        await writeFile(path.join(outDir, `${gameId}.webp`), picture);
        made[gameId] = signature(src);
        done++;
      } catch (err) {
        failed++;
        console.log(`covers: ${gameId} <- ${JSON.stringify(src)} failed (${err.message})`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  await writeFile(madeFile, JSON.stringify(made, null, 1) + "\n");
  console.log(`covers: ${done} downloaded` + (failed ? `, ${failed} failed` : ""));
  if (failed) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
