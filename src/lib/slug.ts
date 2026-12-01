export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// A trainer picture's file names: one per person. A levelcaps.json `sprite`
// may name several, split by "|", for a fight whose opponent depends on
// something the app does not know (Emerald's rival is Brendan or May, by the
// player's gender): both are shown.
export function spriteSlugs(canonicalName: string): string[] {
  return canonicalName.split("|").map(slugify).filter(Boolean);
}
