// Screenshots of the app for the landing page's device frames. They show
// Pokémon sprites, so they never live in this repository: the maintainer
// uploads them as GitHub attachments (like the README's images) and pastes the
// URLs here. An empty URL draws the frame's built-in illustration instead.
// Sources: the gitignored release-assets/website/ folder. The run shown names
// its players Red and Green (never real names).
export type Shot = { laptop: string; phone: string };

export const SHOTS: Record<"track" | "together" | "game", Shot> = {
  // Encounter tab (laptop) + the same run's Team tab (phone)
  track: { laptop: "", phone: "" },
  // A SoulLink with two players: Team tab with linked pairs (laptop) + Memorial (phone)
  together: { laptop: "", phone: "" },
  // Battle & Catch following a fight from the emulator (laptop) + the stream overlay (phone or second shot)
  game: { laptop: "", phone: "" },
};
