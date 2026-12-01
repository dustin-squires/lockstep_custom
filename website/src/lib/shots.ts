// Screenshots of the app for the landing page's device frames. They show
// Pokémon sprites, so they never live in this repository: the maintainer
// uploads them as GitHub attachments (like the README's images) and pastes the
// URLs here. An empty URL draws the frame's built-in illustration instead.
// Sources: the gitignored release-assets/website/ folder. The run shown names
// its players Red and Green (never real names).
export type Shot = { laptop: string; phone: string };

export const SHOTS: Record<"track" | "together" | "game", Shot> = {
  // Encounter tab (laptop) + the same run's Team tab (phone)
  track: { laptop: "https://github.com/user-attachments/assets/46a6c60c-53b2-442d-8c9a-d9de65fe20d6", phone: "https://github.com/user-attachments/assets/308e6563-632b-4ce3-be85-6d1eb7b06f5d" },
  // A SoulLink with two players: Team tab with linked pairs (laptop) + Memorial (phone)
  together: { laptop: "https://github.com/user-attachments/assets/28885065-a2cf-404f-80dd-5f19c1566cba", phone: "https://github.com/user-attachments/assets/6e16bec3-d50b-482a-b1ea-cd42a44e8774" },
  // Battle & Catch following a fight from the emulator (laptop) + the stream overlay (phone or second shot)
  game: { laptop: "https://github.com/user-attachments/assets/3c8b2817-3ce8-47c6-a0cf-b9cee3a8bc35", phone: "https://github.com/user-attachments/assets/37266a48-b175-45d4-872d-46df73fee4d3" },
};
