// The Primary Type Rule (a SoulLink house rule, also playable solo): no two
// cards on the team share a primary type - a Pokémon's first type - across
// every player. A card's own Pokémon (a SoulLink pair, a fusion group) may
// share one: the card counts once. Informational like every rule: the Team
// tab marks the clash, nothing refuses a team slot (runSettings.ts).
// Pure and client-safe; LinksView and TeamBar are the consumers.

export type TypedCard = {
  id: number;
  // The card's Pokémon, each with its types in order (the effective types:
  // a fusion's are the fused ones).
  encounters: { types: string[] }[];
};

// The primary types on a card, each once, in the card's order.
export function primaryTypesOf(card: TypedCard): string[] {
  const out: string[] = [];
  for (const e of card.encounters) {
    const first = e.types[0];
    if (first && !out.includes(first)) out.push(first);
  }
  return out;
}

// Per team card: the primary types it shares with another card on the team.
// A card without a clash is left out of the map.
export function teamTypeClashes(team: TypedCard[]): Map<number, string[]> {
  const holders = new Map<string, number[]>();
  for (const card of team) {
    for (const type of primaryTypesOf(card)) holders.set(type, [...(holders.get(type) ?? []), card.id]);
  }
  const out = new Map<number, string[]>();
  for (const card of team) {
    const shared = primaryTypesOf(card).filter((type) => (holders.get(type)?.length ?? 0) > 1);
    if (shared.length > 0) out.set(card.id, shared);
  }
  return out;
}

// For a card off the team: its primary types some team card already has, so
// putting it on the team would break the rule (unless it replaces that card).
export function typesTakenByTeam(team: TypedCard[], card: TypedCard): string[] {
  const taken = new Set(team.filter((other) => other.id !== card.id).flatMap(primaryTypesOf));
  return primaryTypesOf(card).filter((type) => taken.has(type));
}
