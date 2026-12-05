// The Western character tables of Generation 3 (one byte per character) and
// Generation 4 (two bytes), enough for nicknames in English, German, French,
// Italian and Spanish games. Japanese and Korean games use other tables: their
// nicknames decode as null and the app keeps its own. Client-safe.

const GEN3 = new Map<number, string>([[0x00, " "]]);
"0123456789".split("").forEach((c, i) => GEN3.set(0xa1 + i, c));
"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach((c, i) => GEN3.set(0xbb + i, c));
"abcdefghijklmnopqrstuvwxyz".split("").forEach((c, i) => GEN3.set(0xd5 + i, c));
for (const [code, c] of Object.entries({
  0x01: "À", 0x02: "Á", 0x03: "Â", 0x04: "Ç", 0x05: "È", 0x06: "É", 0x07: "Ê", 0x08: "Ë", 0x09: "Ì", 0x0b: "Î",
  0x0c: "Ï", 0x0d: "Ò", 0x0e: "Ó", 0x0f: "Ô", 0x10: "Œ", 0x11: "Ù", 0x12: "Ú", 0x13: "Û", 0x14: "Ñ", 0x15: "ß",
  0x16: "à", 0x17: "á", 0x19: "ç", 0x1a: "è", 0x1b: "é", 0x1c: "ê", 0x1d: "ë", 0x1e: "ì", 0x20: "î", 0x21: "ï",
  0x22: "ò", 0x23: "ó", 0x24: "ô", 0x25: "œ", 0x26: "ù", 0x27: "ú", 0x28: "û", 0x29: "ñ", 0x2d: "&", 0x2e: "+",
  0x35: "=", 0x36: ";", 0x5a: "Í", 0x5b: "%", 0x5c: "(", 0x5d: ")", 0x68: "â", 0x6f: "í",
  0xab: "!", 0xac: "?", 0xad: ".", 0xae: "-", 0xb0: "…", 0xb1: "“", 0xb2: "”", 0xb3: "‘", 0xb4: "'", 0xb5: "♂",
  0xb6: "♀", 0xb8: ",", 0xba: "/", 0xf0: ":", 0xf1: "Ä", 0xf2: "Ö", 0xf3: "Ü", 0xf4: "ä", 0xf5: "ö", 0xf6: "ü",
})) {
  GEN3.set(Number(code), c);
}
export const GEN3_TERMINATOR = 0xff;

const GEN4 = new Map<number, string>([[0x01de, " "]]);
"0123456789".split("").forEach((c, i) => GEN4.set(0x0121 + i, c));
"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach((c, i) => GEN4.set(0x012b + i, c));
"abcdefghijklmnopqrstuvwxyz".split("").forEach((c, i) => GEN4.set(0x0145 + i, c));
"ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿŒœŞşªº"
  .split("")
  .forEach((c, i) => GEN4.set(0x015f + i, c));
for (const [code, c] of Object.entries({
  0x01ab: "!", 0x01ac: "?", 0x01ad: ",", 0x01ae: ".", 0x01af: "…", 0x01b0: "·", 0x01b1: "/", 0x01b2: "‘", 0x01b3: "’",
  0x01b4: "“", 0x01b5: "”", 0x01b6: "„", 0x01b7: "«", 0x01b8: "»", 0x01b9: "(", 0x01ba: ")", 0x01bb: "♂", 0x01bc: "♀",
  0x01bd: "+", 0x01be: "-", 0x01bf: "*", 0x01c0: "#", 0x01c1: "=", 0x01c2: "&", 0x01c3: "~", 0x01c4: ":", 0x01c5: ";",
  0x01d0: "@", 0x01d2: "%", 0x01e8: "°",
})) {
  GEN4.set(Number(code), c);
}
export const GEN4_TERMINATOR = 0xffff;

// null when a character is outside the Western table (a Japanese game, a
// half-written save): better no nickname than a wrong one.
export function decodeGen3(bytes: Uint8Array): string | null {
  let out = "";
  for (const b of bytes) {
    if (b === GEN3_TERMINATOR) break;
    const c = GEN3.get(b);
    if (c === undefined) return null;
    out += c;
  }
  return out;
}

export function decodeGen4(words: Uint16Array | number[]): string | null {
  let out = "";
  for (const w of words) {
    if (w === GEN4_TERMINATOR) break;
    const c = GEN4.get(w);
    if (c === undefined) return null;
    out += c;
  }
  return out;
}

// The reverse, for the tests' encoders
export function encodeGen3(text: string, length: number): Uint8Array {
  const rev = new Map([...GEN3].map(([k, v]) => [v, k]));
  const out = new Uint8Array(length).fill(GEN3_TERMINATOR);
  [...text].slice(0, length).forEach((c, i) => (out[i] = rev.get(c) ?? 0));
  return out;
}

export function encodeGen4(text: string, length: number): number[] {
  const rev = new Map([...GEN4].map(([k, v]) => [v, k]));
  const out = new Array<number>(length).fill(GEN4_TERMINATOR);
  [...text].slice(0, length - 1).forEach((c, i) => (out[i] = rev.get(c) ?? 0x01de));
  return out;
}

// Gen 5 stores text as UTF-16, ended by 0xFFFF (or 0). Only the gender signs
// sit elsewhere, on two circled-number codes (PKHeX StringConverter4Util:
// 0x246D is ♂, 0x246E is ♀).
const GEN5_TERMINATOR = 0xffff;
const GEN5_SPECIAL = new Map([
  [0x246d, "♂"],
  [0x246e, "♀"],
]);

export function decodeGen5(words: Uint16Array | number[]): string | null {
  let out = "";
  for (const w of words) {
    if (w === GEN5_TERMINATOR || w === 0) break;
    if (w >= 0xd800 && w <= 0xdfff) return null;
    out += GEN5_SPECIAL.get(w) ?? String.fromCharCode(w);
  }
  return out;
}

export function encodeGen5(text: string, length: number): number[] {
  const rev = new Map([...GEN5_SPECIAL].map(([k, v]) => [v, k]));
  const out = new Array<number>(length).fill(GEN5_TERMINATOR);
  [...text].slice(0, length - 1).forEach((c, i) => (out[i] = rev.get(c) ?? c.charCodeAt(0)));
  return out;
}
