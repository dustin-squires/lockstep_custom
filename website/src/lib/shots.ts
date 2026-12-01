// Screenshots of the app for the landing page's device frames. They show
// Pokémon sprites, so they never live in this repository: they are files of
// the "website-assets" pre-release (release attachments load without a GitHub
// login; comment attachments do not). An empty URL, or one that fails to load,
// draws the frame's built-in illustration instead; a spread without a phone
// shot shows the monitor alone.
// Sources: the gitignored release-assets/website/ folder (desktop 1440x900,
// phone 390x823 at 2x, English, light theme). The runs shown name their
// players Red and Leaf, Ethan and Lyra, Kai and Mira, Juno and Rex (never
// real names).
export type Shot = { desktop: string; phone: string };
export type ShotKey = "track" | "together" | "solo" | "battle" | "games" | "game";

const FILES = "https://github.com/smiei/lockstep/releases/download/website-assets/";
const both = (key: string): Shot => ({ desktop: `${FILES}${key}-desktop.png`, phone: `${FILES}${key}-phone.png` });

export const SHOTS: Record<ShotKey, Shot> = {
  // Encounter tab + the same run's Team tab
  track: both("track"),
  // A SoulLink with two players: Team tab with linked pairs + Memorial
  together: both("together"),
  // A Classic run: Team tab + Encounter tab
  solo: both("solo"),
  // Battle & Catch in HeartGold: Aggron against both teams + a wild catch chance
  battle: both("battle"),
  // Infinite Fusion's Team tab with fusions + a Radical Red run
  games: both("games"),
  // Battle & Catch following a fight from the emulator; on a PC only
  game: { desktop: `${FILES}game-desktop.png`, phone: "" },
};
