// The public instance's ROM hack covers: looks up the image address of each
// cover chosen in data/cover-sources.json ("steamgriddb") through the
// SteamGridDB API, with the operator's key (STEAMGRIDDB_API_KEY in the Vercel
// project), and writes them to data/steamgriddb-covers.json (gitignored).
// getGameCover() links them; visitors' browsers load them only after the image
// consent, like the other covers. Run by scripts/build-public.mjs. Without a key
// or on any error the file is left out and the hacks keep the drawn tile: a
// missing cover never fails the build.
import { readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { steamGridKey, steamGridResolver } from "./steamgriddb.mjs";

const rootDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outFile = path.join(rootDir, "data", "steamgriddb-covers.json");
const USER_AGENT = "Lockstep public instance build (https://github.com/smiei/lockstep)";

async function main() {
  const key = steamGridKey(rootDir);
  if (!key) {
    await rm(outFile, { force: true });
    console.log("steamgriddb: no STEAMGRIDDB_API_KEY - ROM hacks keep the drawn tile");
    return;
  }
  // The hacks, plus the games whose box art a public instance may not link (Wikipedia's)
  const { steamgriddb = {}, steamgriddbPublic = {} } = JSON.parse(await readFile(path.join(rootDir, "data", "cover-sources.json"), "utf-8"));
  const resolve = steamGridResolver(key, USER_AGENT);
  const urls = {};
  for (const [gameId, src] of Object.entries({ ...steamgriddb, ...steamgriddbPublic })) {
    try {
      urls[gameId] = Array.isArray(src) ? await Promise.all(src.map(resolve)) : await resolve(src);
    } catch (err) {
      console.log(`steamgriddb: ${gameId} failed (${err.message})`);
    }
  }
  await writeFile(outFile, JSON.stringify(urls, null, 1) + "\n");
  console.log(`steamgriddb: ${Object.keys(urls).length} cover addresses`);
}

main().catch((err) => console.log(`steamgriddb: skipped (${err.message})`));
