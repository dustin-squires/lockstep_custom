// Takes a translated export (translation-export.mjs) back into the site:
// pages to src/content/docs/<lang>/, the components' words to src/i18n/<lang>.json.
// Checks every file against the English source first and writes nothing if
// one fails: same markers, same link targets, code blocks, inline code and
// component tags, frontmatter present, and the JSON with the same keys.
//
//   node scripts/translation-import.mjs <lang> <translated file> [--write]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const site = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const [lang, file] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const write = process.argv.includes("--write");
if (!/^[a-z]{2}$/.test(lang ?? "") || lang === "en" || !file) {
  console.error("usage: node scripts/translation-import.mjs <lang, e.g. fr> <translated file> [--write]");
  process.exit(2);
}

function split(text) {
  const parts = new Map();
  const re = /^=== FILE: (\S+) ===$/gm;
  const marks = [...text.matchAll(re)];
  marks.forEach((m, i) => parts.set(m[1], text.slice(m.index + m[0].length, i + 1 < marks.length ? marks[i + 1].index : undefined).trim()));
  return parts;
}

const source = split(fs.readFileSync(path.join(site, "..", "release-assets", "website-translation", "lockstep-website-en.md"), "utf-8"));
const translated = split(fs.readFileSync(file, "utf-8").replace(/\r\n/g, "\n"));
const problems = [];
const list = (re, text) => [...text.matchAll(re)].map((m) => m[1] ?? m[0]).sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

for (const name of source.keys()) if (!translated.has(name)) problems.push(`${name}: missing`);
for (const name of translated.keys()) if (!source.has(name)) problems.push(`${name}: not in the English export`);

function shape(value) {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).map((k) => [k, shape(value[k])]));
  return typeof value;
}

const outputs = [];
for (const [name, en] of source) {
  const text = translated.get(name);
  if (text === undefined) continue;
  if (name.endsWith(".json")) {
    let json;
    try {
      json = JSON.parse(text.replace(/^```(?:json)?\n|\n```$/g, ""));
    } catch (e) {
      problems.push(`${name}: not valid JSON (${e.message})`);
      continue;
    }
    if (!same(shape(json), shape(JSON.parse(en)))) problems.push(`${name}: keys or structure differ from en.json`);
    if ((JSON.stringify(json).match(/\{version\}/g) ?? []).length !== (en.match(/\{version\}/g) ?? []).length) problems.push(`${name}: {version} placeholder lost`);
    outputs.push([path.join(site, "src", "i18n", `${lang}.json`), JSON.stringify(json, null, 2) + "\n"]);
    continue;
  }
  if (!/^---\n[\s\S]*?\n---\n/.test(text + "\n")) problems.push(`${name}: frontmatter missing`);
  const checks = [
    ["link targets", /\]\(([^)\s]+)\)/g],
    ["code blocks", /^```/gm],
    ["inline code", /`[^`\n]+`/g],
    ["component tags", /<[A-Z][A-Za-z]*\b[^>]*>/g],
    ["frontmatter keys", /^(?:\s*)([a-z]+):/gm],
  ];
  for (const [what, re] of checks) {
    const a = list(re, en.split(/\n---\n/)[what === "frontmatter keys" ? 0 : 1] ?? en);
    const b = list(re, text.split(/\n---\n/)[what === "frontmatter keys" ? 0 : 1] ?? text);
    if (what === "inline code" ? a.length !== b.length : !same(a, b)) problems.push(`${name}: ${what} differ`);
  }
  let page = text;
  if (name.endsWith(".mdx")) page = page.replace(/from "\.\.\//g, 'from "../../').replace(/lang="en"/g, `lang="${lang}"`);
  outputs.push([path.join(site, name.replace("src/content/docs/", `src/content/docs/${lang}/`)), page + "\n"]);
}

if (problems.length) {
  console.error(`${problems.length} problem(s), nothing written:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
for (const [target, content] of outputs) {
  if (write) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
}
console.log(`${outputs.length} files ${write ? "written" : "checked (add --write to write them)"} for "${lang}". Then: npm run build and the link check.`);
