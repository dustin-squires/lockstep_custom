// Writes every English text of the website into one file for an outside
// translator (a person or another LLM): all pages of src/content/docs (not the
// language folders) and the components' words in src/i18n/en.json, each after
// a fixed marker line. Bring the translation back with translation-import.mjs.
//
//   node scripts/translation-export.mjs [out file]
//   default: ../release-assets/website-translation/lockstep-website-en.md
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const docs = path.join(site, "src", "content", "docs");
const out = process.argv[2] ?? path.join(site, "..", "release-assets", "website-translation", "lockstep-website-en.md");
const languages = new Set(fs.readdirSync(path.join(site, "src", "i18n")).map((f) => f.replace(/\.json$/, "")));

function pages(dir, rel = "") {
  const found = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const r = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!rel && languages.has(entry.name)) continue; // de/, fr/, ...: other languages
      found.push(...pages(path.join(dir, entry.name), r));
    } else if (/\.mdx?$/.test(entry.name)) found.push(r);
  }
  return found;
}

const files = pages(docs);
const header = `# Lockstep website: text for translation

Translate this whole file from English into the language you are asked for. Rules:

1. Keep every line that starts with "=== FILE:" exactly as it is, and keep the files in this order.
2. Markdown files: translate the prose and the frontmatter values of \`title\`, \`description\`, \`tagline\` and \`label\`. Keep the frontmatter keys, \`template\`, \`order\`, every link target in (...), every \`inline code\`, every code block, every HTML tag, every import line and every component tag (<Landing ... />) unchanged.
3. The JSON file (src/i18n/en.json): translate only the string values. Keep every key, the structure, and placeholders such as {version} unchanged. Set "language" to the language's own name (for example "Français").
4. Names: Pokémon, moves, items, places and game titles take their official name in the target language. "Lockstep", "SoulLink", "Nuzlocke", RetroArch, mGBA, BizHawk, DeSmuME, OBS, Docker, Pinokio, Node.js, Unraid, GitHub and the player names Red and Green stay as they are.
5. Address the reader informally and keep sentences short, like the English. Return only the translated file, nothing before or after it.

`;
let body = header;
for (const rel of files) body += `=== FILE: src/content/docs/${rel} ===\n${fs.readFileSync(path.join(docs, rel), "utf-8").replace(/\s*$/, "")}\n\n`;
body += `=== FILE: src/i18n/en.json ===\n${fs.readFileSync(path.join(site, "src", "i18n", "en.json"), "utf-8").trim()}\n`;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, body);
console.log(`${files.length + 1} files, ${body.length} characters -> ${out}`);
