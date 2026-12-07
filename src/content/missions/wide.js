import { ref } from "../../i18n/index.js";
import { robo } from "./island.js";

// The wide island (docs/campaign-part2.md): the campaign's second island, for
// missions 71 on, twice as wide as the first and room for two settlements. Two
// rivers cut it into three lands, each crossed by two bridges, the north
// bridges in row 10 and the south ones in row 29:
//
// - the west land, the player's: the camp, and every building and deposit the
//   first island had, further apart, the bridges' ends marked (north bridge,
//   south bridge) as places to guard;
// - the middle land, nobody's: the middle mine, rich in ore, and the rival's
//   outpost, a watchtower near the east river;
// - the east land, the rival's: its camp, grove, sawmill and workshop, and an
//   iron mine of its own.
//
// The rival is the computer's side, the opponent (src/sim/entities.js, SIDES):
// its buildings say so, and so do its robots, Rival 1 to Rival 6, helpers and
// guards. They run programs the mission gives them, which the player can open
// and read, but not change (src/sim/bindings.js, isTheirs).
//
// Missions on it name it (`island: "wide"`, campaign.js) and build on WIDE_BASE
// as the first island's build on BASE, adding what they need from WIDE_THINGS
// (src/sim/staging.js). Its content is the campaign's, as BASE's is, so a save
// of a mission on it is read as any campaign mission's (src/storage/saves.js).
//
// Terrain characters are src/sim/terrain.js's KINDS; cells are [x, z], x east,
// z south, from the top left. The bridges are built ("+").
// prettier-ignore
export const WIDE_TERRAIN = [
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~", // 0
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~", // 1
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~", // 2
  "~~~~~~~~~~~,,,,,,,,,,,~~,,,,,,,,~~~,,,,,~~,,,,,,,,,,~~~~~~~~~~~~", // 3
  "~~~~~~~,,~,,.........,~~,......,,~,,...,~~,........,,~,,,~~~~~~~", // 4
  "~~~~~,,,,,,..........,~~,.......,,,....,~~,.........,,,.,,,~~~~~", // 5
  "~~~~,,...............,~~,..............,~~,...............,,~~~~", // 6
  "~~~~,................,~~,..............,~~,................,~~~~", // 7
  "~~~,,................,~~,..............,~~,................,,~~~", // 8
  "~~~,.................,~~,..............,~~,.................,~~~", // 9
  "~~~,.................,++,..............,++,.................,~~~", // 10
  "~~,,.................,~~,..............,~~,.................,,~~", // 11
  "~~,..................,~~,..............,~~,..................,~~", // 12
  "~~,..................,~~,..............,~~,..................,~~", // 13
  "~~,..................,~~,..............,~~,..................,~~", // 14
  "~~,..................,~~,..............,~~,..................,~~", // 15
  "~~,..................,~~,..............,~~,.................,,~~", // 16
  "~~,,.................,~~,..............,~~,................,,~~~", // 17
  "~~~,,................,~~,..............,~~,...............,,~~~~", // 18
  "~~~~,,...............,~~,..............,~~,...............,~~~~~", // 19
  "~~~~~,...............,~~,..............,~~,...............,,~~~~", // 20
  "~~~~,,...............,~~,..............,~~,................,,~~~", // 21
  "~~~,,................,~~,..............,~~,.................,,~~", // 22
  "~~,,.................,~~,..............,~~,..................,~~", // 23
  "~~,..................,~~,..............,~~,..................,~~", // 24
  "~~,..................,~~,..............,~~,..................,~~", // 25
  "~~,..................,~~,..............,~~,..................,~~", // 26
  "~~,..................,~~,..............,~~,..................,~~", // 27
  "~~,,.................,~~,..............,~~,.................,,~~", // 28
  "~~~,.................,++,..............,++,.................,~~~", // 29
  "~~~,.................,~~,..............,~~,.................,~~~", // 30
  "~~~,,................,~~,..............,~~,................,,~~~", // 31
  "~~~~,................,~~,..............,~~,................,~~~~", // 32
  "~~~~,,...............,~~,..............,~~,...............,,~~~~", // 33
  "~~~~~,,,.............,~~,..............,~~,.............,,,~~~~~", // 34
  "~~~~~~~,,,,,,,.......,~~,....,,,.......,~~,......,,,.,,,,~~~~~~~", // 35
  "~~~~~~~~~~,,~,,,,,,,,,~~,,,,,,~,,,,,,,,,~~,,,,,,,,~,,,~~~~~~~~~~", // 36
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~", // 37
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~", // 38
  "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~", // 39
];

const rival = (n) => ref("entity.rival", { n });
const OPPONENT = "opponent";

// Everything the wide island can hold, by id, at its place. Stores are larger
// than the first island's, for longer routes and bigger orders.
export const WIDE_THINGS = [
  // The player's robots: helpers by the camp, guards beside them.
  { id: "r1", type: "helper", name: robo(1), cell: [10, 15] },
  { id: "r2", type: "helper", name: robo(2), cell: [10, 16] },
  { id: "r3", type: "helper", name: robo(3), cell: [11, 15] },
  { id: "r4", type: "helper", name: robo(4), cell: [11, 16] },
  { id: "r5", type: "helper", name: robo(5), cell: [12, 15] },
  { id: "r6", type: "helper", name: robo(6), cell: [12, 16] },
  { id: "r7", type: "helper", name: robo(7), cell: [11, 17] },
  { id: "r8", type: "helper", name: robo(8), cell: [12, 17] },
  { id: "g1", type: "guard", name: ref("entity.guard", { n: 1 }), cell: [13, 15] },
  { id: "g2", type: "guard", name: ref("entity.guard", { n: 2 }), cell: [13, 16] },
  { id: "g3", type: "guard", name: ref("entity.guard", { n: 3 }), cell: [13, 17] },
  { id: "g4", type: "guard", name: ref("entity.guard", { n: 4 }), cell: [14, 16] },
  // The rival's robots, by its camp: helpers and guards, Rival n.
  { id: "x1", type: "helper", side: OPPONENT, name: rival(1), cell: [52, 17] },
  { id: "x2", type: "helper", side: OPPONENT, name: rival(2), cell: [52, 16] },
  { id: "x3", type: "guard", side: OPPONENT, name: rival(3), cell: [51, 18] },
  { id: "x4", type: "guard", side: OPPONENT, name: rival(4), cell: [51, 19] },
  { id: "x5", type: "guard", side: OPPONENT, name: rival(5), cell: [50, 18] },
  { id: "x6", type: "guard", side: OPPONENT, name: rival(6), cell: [50, 19] },

  // The west land: the player's buildings.
  { id: "camp", type: "camp", name: ref("entity.camp"), area: { x: 8, z: 15, w: 2, d: 2 }, access: [[10, 15], [10, 16], [8, 17], [9, 17]], caps: { wood: 40, stone: 40, plank: 40, water: 40, food: 40, pack: 40, iron: 40, kit: 40 } },
  { id: "sawmill", type: "sawmill", name: ref("entity.sawmill"), area: { x: 13, z: 7, w: 3, d: 2 }, access: [[13, 9], [14, 9]], caps: { wood: 8, plank: 8 } },
  { id: "kiln", type: "kiln", name: ref("entity.kiln"), area: { x: 17, z: 6, w: 2, d: 2 }, access: [[17, 8], [18, 8]], caps: { wood: 6, charcoal: 6 } },
  { id: "well", type: "well", name: ref("entity.well"), area: { x: 12, z: 12, w: 2, d: 2 }, access: [[12, 14], [13, 14]], caps: { water: 4 } },
  { id: "smelter", type: "smelter", name: ref("entity.smelter"), area: { x: 16, z: 11, w: 3, d: 2 }, access: [[16, 13], [17, 13], [18, 13]], caps: { ironOre: 8, charcoal: 4, water: 4, iron: 8 } },
  { id: "workshop", type: "workshop", name: ref("entity.workshop"), area: { x: 15, z: 17, w: 3, d: 2 }, access: [[15, 19], [16, 19], [17, 19]], caps: { plank: 8, stone: 4, kit: 4, iron: 4, pack: 4 } },
  { id: "depot", type: "depot", name: ref("entity.depot"), area: { x: 4, z: 12, w: 2, d: 2 }, access: [[6, 12], [6, 13]], caps: { wood: 40, stone: 40, plank: 40, kit: 40, water: 40, iron: 40, pack: 40, ironOre: 40 } },
  { id: "farm", type: "farm", name: ref("entity.farm"), area: { x: 11, z: 22, w: 3, d: 2 }, access: [[11, 21], [12, 21], [13, 21]], caps: { water: 4, food: 8 } },
  { id: "station", type: "station", name: ref("entity.station"), area: { x: 16, z: 23, w: 3, d: 2 }, access: [[16, 22], [17, 22], [18, 22]], caps: { food: 8, water: 4, pack: 8 } },
  { id: "stonecutter", type: "stonecutter", name: ref("entity.stonecutter"), area: { x: 11, z: 29, w: 2, d: 2 }, access: [[11, 28], [12, 28]], caps: { stone: 6, block: 6 } },
  // The west land's deposits, and the bridges' west ends.
  { id: "grove", type: "grove", name: ref("entity.grove"), area: { x: 6, z: 7, w: 4, d: 3 }, access: [[10, 8], [10, 9], [7, 10], [8, 10]], items: { wood: 16 }, caps: { wood: 16 }, regrow: { every: 30 } },
  { id: "quarry", type: "quarry", name: ref("entity.quarry"), area: { x: 6, z: 29, w: 2, d: 2 }, access: [[8, 29], [8, 30]], items: { stone: 12 }, caps: { stone: 12 }, regrow: { every: 60 } },
  { id: "spring", type: "spring", name: ref("entity.spring"), area: { x: 6, z: 20, w: 2, d: 2 }, access: [[8, 20], [8, 21]], items: { water: 6 }, caps: { water: 6 }, regrow: { every: 40 } },
  { id: "berries", type: "berries", name: ref("entity.berries"), area: { x: 6, z: 24, w: 2, d: 2 }, access: [[8, 24], [8, 25]], items: { food: 6 }, caps: { food: 6 }, regrow: { every: 60 } },
  { id: "mine", type: "mine", name: ref("entity.mine"), area: { x: 16, z: 29, w: 2, d: 2 }, access: [[15, 29], [15, 30]], items: { ironOre: 4 }, caps: { ironOre: 4 }, regrow: { every: 60 } },
  { id: "nbridge", type: "crossing", name: ref("entity.nbridge"), area: { x: 20, z: 9, w: 1, d: 1 }, access: [[21, 10], [20, 10]], caps: {} },
  { id: "sbridge", type: "crossing", name: ref("entity.sbridge"), area: { x: 20, z: 30, w: 1, d: 1 }, access: [[21, 29], [20, 29]], caps: {} },

  // The middle land: the middle mine, the flag, and the rival's outpost.
  { id: "midmine", type: "mine", name: ref("entity.midmine"), area: { x: 31, z: 18, w: 2, d: 2 }, access: [[30, 18], [30, 19], [33, 18], [33, 19]], items: { ironOre: 12 }, caps: { ironOre: 12 }, regrow: { every: 30 } },
  { id: "flag", type: "flag", name: ref("entity.flag"), area: { x: 28, z: 14, w: 1, d: 1 }, access: [[28, 15], [27, 14]], caps: {} },
  { id: "outpost", type: "tower", side: OPPONENT, name: ref("entity.outpost"), area: { x: 36, z: 18, w: 2, d: 2 }, access: [[35, 18], [35, 19], [36, 20], [37, 20]], caps: {} },

  // The east land: the rival's.
  { id: "rival", type: "camp", side: OPPONENT, name: ref("entity.rivalCamp"), area: { x: 54, z: 18, w: 2, d: 2 }, access: [[53, 18], [53, 19], [54, 20], [55, 20]], caps: { wood: 40, stone: 40, plank: 40, pack: 40, iron: 40, kit: 40 } },
  { id: "rival-sawmill", type: "sawmill", side: OPPONENT, name: ref("entity.rivalSawmill"), area: { x: 47, z: 8, w: 3, d: 2 }, access: [[47, 10], [48, 10]], caps: { wood: 8, plank: 8 } },
  { id: "rival-workshop", type: "workshop", side: OPPONENT, name: ref("entity.rivalWorkshop"), area: { x: 47, z: 18, w: 3, d: 2 }, access: [[47, 20], [48, 20], [49, 20]], caps: { plank: 8, stone: 4, kit: 4, iron: 4, pack: 4 } },
  { id: "rival-grove", type: "grove", name: ref("entity.rivalGrove"), area: { x: 53, z: 7, w: 4, d: 3 }, access: [[52, 8], [52, 9], [54, 10], [55, 10]], items: { wood: 16 }, caps: { wood: 16 }, regrow: { every: 30 } },
  { id: "rival-mine", type: "mine", name: ref("entity.rivalMine"), area: { x: 52, z: 28, w: 2, d: 2 }, access: [[51, 28], [51, 29]], items: { ironOre: 6 }, caps: { ironOre: 6 }, regrow: { every: 60 } },
];

export const wideThing = (id) => WIDE_THINGS.find((t) => t.id === id);

// The wide island before a mission adds to it: the camp and the grove. Unlike
// the first island's base, no robot: a mission adds the robots it's about. Its
// rule for battles: a robot knocked out loses what it carries (src/sim/
// combat.js), so a raid on a courier costs its load.
export const WIDE_BASE = {
  id: "campaign",
  version: 1,
  terrain: WIDE_TERRAIN,
  rules: { spill: true },
  programs: [],
  entities: ["camp"].map(wideThing),
  nodes: ["grove"].map(wideThing),
};
