// Translates the Oak Challenge's section titles (Mewlax's English, in
// data/games/*/oak.json) into the app's other languages: data/oak-titles.json,
// { "<English title>": { de, fr, es, it } }. Place, person, move and Pokémon
// names come from the app's own data (routes, level caps, moves, Pokémon), so
// they match the rest of the app; the sentence around them is a template per
// language. Titles the templates do not cover are in FIXED below.
// Usage: node scripts/generate-oak-titles.mjs   (prints what it could not read)
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const GAMES = path.join(ROOT, "data", "games");
const LANGS = ["de", "fr", "es", "it"];
const read = (...p) => JSON.parse(fs.readFileSync(path.join(ROOT, ...p), "utf-8"));

// English name -> names in every language, from every pack's routes and caps
const names = new Map();
// A ROM hack's pack can carry a place under its English name in every
// language: a localized entry from another pack wins over it.
const untranslated = (n) => LANGS.every((l) => n[l] === n.en);
const remember = (n) => {
  if (!n?.en || !LANGS.every((l) => n[l])) return;
  const had = names.get(n.en);
  if (!had || (untranslated(had) && !untranslated(n))) names.set(n.en, n);
};
for (const id of fs.readdirSync(GAMES)) {
  for (const file of ["routes.json", "levelcaps.json"]) {
    const p = path.join(GAMES, id, file);
    if (!fs.existsSync(p)) continue;
    for (const entry of JSON.parse(fs.readFileSync(p, "utf-8"))) {
      remember(entry.names);
      remember(entry.location);
    }
  }
}
for (const move of Object.values(read("data", "moves.json"))) remember(move?.names);
const pokemon = new Map(read("data", "pokemon.json").map((p) => [p.names.en, p.names]));

// Mewlax's spellings that differ from the games'
const SPELLING = { Fuschia: "Fuchsia" };

// Places the packs only name inside longer names ("Spikeford-Arena")
const PLACES = {
  Spikemuth: { de: "Spikeford", fr: "Smashings", es: "Pueblo Crampón", it: "Spikeville" },
  Hammerlocke: { de: "Claw City", fr: "Kickenham", es: "Ciudad Artejo", it: "Knuckleburgh" },
};

function place(stem) {
  stem = SPELLING[stem] ?? stem;
  if (PLACES[stem]) return PLACES[stem];
  for (const cand of [`${stem} City`, `${stem} Town`, stem, `${stem} Island`]) if (names.has(cand)) return names.get(cand);
  return null;
}

// "Arena Azuria City", "Arène d'Azuria", "Gimnasio de Ciudad Celeste", "Palestra di Celestopoli"
const vowel = (s) => /^[aeiouhàâéèêîïôûAEIOUHÉÈ]/.test(s);
const de_ = (s) => (vowel(s) ? `d'${s}` : `de ${s}`);
const and = { de: "und", fr: "et", es: "y", it: "e" };
const list = (items, lang) =>
  items.length === 1 ? items[0] : `${items.slice(0, -1).join(", ")} ${lang === "es" && /^h?i/i.test(items.at(-1)) ? "e" : and[lang]} ${items.at(-1)}`;
function gyms(stems, lang) {
  const local = stems.map((s) => place(s)?.[lang]);
  if (local.some((x) => !x)) return null;
  const one = local.length === 1;
  if (lang === "de") return `${one ? "Arena" : "Arenen"} ${list(local, lang)}`;
  if (lang === "fr") return `${one ? "Arène" : "Arènes"} ${list(local.map(de_), lang)}`;
  if (lang === "es") return `${one ? "Gimnasio" : "Gimnasios"} de ${list(local, lang)}`;
  return `${one ? "Palestra" : "Palestre"} di ${list(local, lang)}`;
}

function badges(kanto, a, b, sep, lang) {
  const range = b ? (sep === "-" || sep === "to" ? `${a}–${b}` : `${a} ${and[lang]} ${b}`) : `${a}`;
  const many = Boolean(b);
  if (lang === "de") return `Vor ${kanto ? "Kanto-" : ""}Orden ${range}`;
  if (lang === "fr") return `Avant ${many ? "les badges" : "le badge"} ${range}${kanto ? " de Kanto" : ""}`;
  if (lang === "es") return `Antes de ${many ? "las medallas" : "la medalla"} ${range}${kanto ? " de Kanto" : ""}`;
  return `Prima ${many ? "delle medaglie" : "della medaglia"} ${range}${kanto ? " di Kanto" : ""}`;
}

const ELITE = { de: "Top Vier", fr: "Conseil 4", es: "Alto Mando", it: "Superquattro" };
const PRE_ELITE = { de: "vor den Top Vier", fr: "avant le Conseil 4", es: "antes del Alto Mando", it: "prima dei Superquattro" };
const colon = (lang) => (lang === "fr" ? " : " : ": ");
const HMS = { de: "VM erhalten", fr: "CS obtenues", es: "MO obtenidas", it: "MN ottenute" };
const ANY_GYM = { de: "beliebige Arenen", fr: "arènes au choix", es: "gimnasios a elegir", it: "palestre a scelta" };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// Titan Pokémon (Scarlet/Violet's path badges), named by their Pokémon
const TITANS = {
  "Stony Cliff Titan": ["Klawf"],
  "Open Sky Titan": ["Bombirdier"],
  "Lurking Steel Titan": ["Orthworm"],
  "Quaking Earth Titan": ["Great Tusk", "Iron Treads"],
  "False Dragon Titan": ["Tatsugiri"],
};
const TITAN_WORD = { de: "Herrscher-Pokémon", fr: "Pokémon Dominant", es: "Pokémon Dominante", it: "Pokémon Dominante" };

// Alola's trials: captains and kahunas as the games name them
const PEOPLE = {
  Sophocles: { de: "Chrys", fr: "Chrys", es: "Chris", it: "Chrys" },
  Mina: { de: "Mina", fr: "Oléa", es: "Mina", it: "Mina" },
};
function person(en) {
  if (PEOPLE[en]) return PEOPLE[en];
  for (const key of [en, `Island Kahuna ${en}`, `Captain ${en}`]) if (names.has(key)) return names.get(key);
  if (pokemon.has(en)) return pokemon.get(en);
  const trial = [...names.values()].find((n) => n.en.toLowerCase() === `${en.toLowerCase()}'s trial`);
  if (trial) return Object.fromEntries(LANGS.map((l) => [l, trial[l].replace(/^(Prüfung von|Épreuve de|Prueba de|Prova di) /, "")]));
  return pokemon.get(en) ?? null;
}
function trial(who, grand, lang) {
  const n = person(who)?.[lang];
  if (!n) return null;
  if (lang === "de") return `der ${grand ? "großen Prüfung" : "Prüfung"} von ${n}`;
  if (lang === "fr") return `${grand ? "la grande épreuve" : "l'épreuve"} ${de_(n)}`;
  if (lang === "es") return `${grand ? "la gran prueba" : "la prueba"} de ${n}`;
  return `${grand ? "la grande prova" : "la prova"} di ${n}`;
}
function preTrials(parts, lang) {
  const t = parts.map(([who, grand]) => trial(who, grand, lang));
  if (t.some((x) => !x)) return null;
  const body = list(t, lang);
  if (lang === "fr") return `Avant ${body}`;
  if (lang === "es") return `Antes de ${body}`;
  // Italian repeats the preposition: "della prova di A e della grande prova di B"
  if (lang === "it") return `Prima ${t.map((x) => "del" + x).join(" e ")}`;
  return `Vor ${body}`;
}

const FIXED = {
  "Pre Elite Four": { de: "Vor den Top Vier", fr: "Avant le Conseil 4", es: "Antes del Alto Mando", it: "Prima dei Superquattro" },
  "Post Game": { de: "Nach der Hauptgeschichte", fr: "Après l'histoire principale", es: "Tras la historia principal", it: "Dopo la storia principale" },
  "Delta Episode": { de: "Delta-Episode", fr: "Épisode Delta", es: "Episodio Delta", it: "Episodio Delta" },
  "Pre Final Showdown": { de: "Vor dem großen Finale", fr: "Avant l'affrontement final", es: "Antes del enfrentamiento final", it: "Prima dello scontro finale" },
  "Pre Kanto Badges": { de: "Vor den Kanto-Orden", fr: "Avant les badges de Kanto", es: "Antes de las medallas de Kanto", it: "Prima delle medaglie di Kanto" },
  "Post Kanto Badges": { de: "Nach den Kanto-Orden", fr: "Après les badges de Kanto", es: "Después de las medallas de Kanto", it: "Dopo le medaglie di Kanto" },
  "GBA Insertion": { de: "GBA-Modul im Slot", fr: "Cartouche GBA insérée", es: "Cartucho de GBA insertado", it: "Cartuccia GBA inserita" },
  "Pre Red": { de: "Vor Red", fr: "Avant Red", es: "Antes de Rojo", it: "Prima di Rosso" },
  "Post Red": { de: "Nach Red", fr: "Après Red", es: "Después de Rojo", it: "Dopo Rosso" },
  "Pre Champion's Cup": { de: "Vor dem Champ-Cup", fr: "Avant la Coupe des Champions", es: "Antes de la Copa de Campeones", it: "Prima della Coppa Campioni" },
  "Pre Champion Battle": { de: "Vor dem Kampf gegen den Champ", fr: "Avant le combat contre le Maître", es: "Antes del combate contra el Campeón", it: "Prima della lotta con il Campione" },
  "The Way Home / Pre Area Zero Showdown": {
    de: "Der Weg nach Hause / Vor dem Kampf in Zone Null",
    fr: "Le chemin du retour / Avant l'affrontement de la Zone Zéro",
    es: "El camino a casa / Antes del combate del Área Cero",
    it: "La via di casa / Prima della sfida dell'Area Zero",
  },
};

function translate(title) {
  if (FIXED[title]) return FIXED[title];
  const withHms = title.match(/^(.+) \(HMs (?:obtained|Received) - (.+)\)$/i);
  if (withHms && FIXED[withHms[1]]) {
    const moves = withHms[2].split(/\s*,\s*/).map((mv) => names.get(mv));
    if (moves.some((x) => !x)) return null;
    return Object.fromEntries(LANGS.map((l) => [l, `${FIXED[withHms[1]][l]} (${HMS[l]}${colon(l)}${moves.map((mv) => mv[l]).join(", ")})`]));
  }
  let m = title.match(/^Pre (.+?)'s (Grand )?Trial\/\w+ Z(?: and (.+?)'s (Grand )?Trial\/\w+ Z)?$/);
  if (m) {
    const parts = [[m[1], Boolean(m[2])]];
    if (m[3]) parts.push([m[3], Boolean(m[4])]);
    const out = Object.fromEntries(LANGS.map((l) => [l, preTrials(parts, l)]));
    return LANGS.every((l) => out[l]) ? out : null;
  }
  m = title.match(
    /^Pre (Kanto )?Badges? #?(\d+)(?:\s*(-|and|&|to)\s*(\d+))?(?: from (.+?))?(?: \((.+?)\))?( and (?:Pre )?Elite Four)?$/,
  );
  if (!m) return null;
  const [, kanto, a, sepRaw, b, from, paren, elite] = m;
  const sep = sepRaw === "&" ? "and" : sepRaw;
  const out = {};
  for (const lang of LANGS) {
    let text = badges(Boolean(kanto), a, b, sep, lang);
    const extra = [];
    let where = from;
    let hms = null;
    if (paren) {
      const hm = paren.match(/^HMs (?:obtained|Received) - (.+)$/i);
      if (hm) hms = hm[1];
      else if (/^Any gym badges$/i.test(paren)) extra.push(ANY_GYM[lang]);
      else if (!where) where = paren;
      else return null;
    }
    if (where) {
      const titan = TITANS[where];
      if (titan) {
        extra.unshift(`${TITAN_WORD[lang]}${colon(lang)}${titan.map((p) => pokemon.get(p)?.[lang] ?? p).join("/")}`);
      } else {
        const stems = where
          .replace(/ Gyms?$/, "")
          .split(/\s*(?:,|\band\b)\s*/)
          .map((s) => s.replace(/ Gym$/, "").trim())
          .filter(Boolean);
        const g = gyms(stems, lang);
        if (!g) return null;
        extra.unshift(g);
      }
    }
    if (hms) {
      const moves = hms.split(/\s*,\s*/).map((mv) => names.get(mv)?.[lang]);
      if (moves.some((x) => !x)) return null;
      extra.push(`${HMS[lang]}${colon(lang)}${moves.join(", ")}`);
    }
    if (extra.length) text += ` (${extra.join("; ")})`;
    if (elite) text += /Pre Elite/.test(elite) ? ` ${and[lang]} ${PRE_ELITE[lang]}` : ` ${and[lang]} ${ELITE[lang]}`;
    out[lang] = cap(text);
  }
  return out;
}

const titles = new Set();
for (const id of fs.readdirSync(GAMES)) {
  const p = path.join(GAMES, id, "oak.json");
  if (!fs.existsSync(p)) continue;
  for (const edition of JSON.parse(fs.readFileSync(p, "utf-8")).editions) for (const s of edition.sections) titles.add(s.title);
}
const out = {};
const missing = [];
for (const title of [...titles].sort()) {
  const t = translate(title);
  if (t) out[title] = t;
  else missing.push(title);
}
fs.writeFileSync(path.join(ROOT, "data", "oak-titles.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`${Object.keys(out).length} titles translated, ${missing.length} not:`);
for (const t of missing) console.log("  " + t);
