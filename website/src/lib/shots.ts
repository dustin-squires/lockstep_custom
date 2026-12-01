// Screenshots of the app for the landing page's device frames. They show
// Pokémon sprites, so they never live in this repository: they are files of
// the "website-assets" pre-release (release attachments load without a GitHub
// login; comment attachments do not). An empty URL, or one that fails to load,
// draws the frame's built-in illustration instead.
// Sources: the gitignored release-assets/website/ folder. The run shown names
// its players Red and Green (never real names).
export type Shot = { laptop: string; phone: string };

export const SHOTS: Record<"track" | "together" | "game", Shot> = {
  // Encounter tab (laptop) + the same run's Team tab (phone)
  track: { laptop: "https://github.com/smiei/lockstep/releases/download/website-assets/track-laptop.png", phone: "https://github.com/smiei/lockstep/releases/download/website-assets/track-phone.png" },
  // A SoulLink with two players: Team tab with linked pairs (laptop) + Memorial (phone)
  together: { laptop: "https://github.com/smiei/lockstep/releases/download/website-assets/together-laptop.png", phone: "https://github.com/smiei/lockstep/releases/download/website-assets/together-phone.png" },
  // Battle & Catch following a fight from the emulator (laptop) + the stream overlay (phone or second shot)
  game: { laptop: "https://github.com/smiei/lockstep/releases/download/website-assets/game-laptop.png", phone: "https://github.com/smiei/lockstep/releases/download/website-assets/game-phone.png" },
};
