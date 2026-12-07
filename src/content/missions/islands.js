import { BASE, THINGS } from "./island.js";
import { WIDE_BASE, WIDE_THINGS } from "./wide.js";

// The campaign's islands (docs/campaign-part2.md): the first, for missions 1–70
// (island.js), and the wide island, for 71 on (wide.js). A mission names its
// island (`island`, campaign.js), the first unless it says; its world is made
// from that island's base, with things from its catalogue (src/campaign.js).
// Both are the campaign's content, { id: "campaign", version: 1 }, so a save
// on either is read alike (src/storage/saves.js).
export const ISLANDS = {
  home: { base: BASE, things: THINGS },
  wide: { base: WIDE_BASE, things: WIDE_THINGS },
};

// Mission `mission`'s island: { base, things }.
export const islandOf = (mission) => {
  const island = ISLANDS[mission.island ?? "home"];
  if (!island) throw new Error(`${mission.id}: no island ${mission.island}`);
  return island;
};
