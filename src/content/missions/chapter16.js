import { ref } from "../../i18n/index.js";
import { robo } from "./island.js";
import { named, program } from "./write.js";
import { blank } from "./chapter1.js";
import { always, onTeam } from "./chapter15.js";

// Chapter 16, “Neighbours” (docs/campaign-part2.md): the rival, the computer's
// side, lives in the east of the wide island. Its camp, buildings and robots
// run programs, the mission's, which the child can open and read but not
// change; its robots follow the same rules as the child's. Camps get shields,
// and a battle is won by bringing a building's shield to nothing while the
// camp's holds (src/sim/combat.js). The chapter's battles are practice:
// announced in the briefing, with the rival's plans there to read.

const rival = (n) => ref("entity.rival", { n });
const defenders = ref("role.defenders");
const squad = ref("role.squad");
const raiders = ref("role.raiders");
const keepers = ref("role.keepers");
const guard1 = ref("entity.guard", { n: 1 });

// A guard's job: protect `place`, going home to repair whenever the shield is
// low; and the same, advancing on `place`.
const protect = (p, place) => p.forever(p.when(p.low(), [p.repair()], [p.guard(place)]));
const attack = (p, place) => p.forever(p.when(p.low(), [p.repair()], [p.advance(place)]));
// A program of mission `n` whose job is `blocks(p)` under its start, for `who`.
const job = (id, n, who, blocks) => named(id, n, who, program(id, (p) => p.workspace(p.start(...blocks(p)))));

export const CHAPTER_16 = [
  // The rival lives in the east: its helpers bring wood to its sawmill and
  // planks to its camp, and Rival 3 guards the middle mine. Robo 1 brings
  // iron ore to the smelter, and mustn't be hit: from the home mine, which is
  // slow, or from the middle mine, once Guard 1 has made it safe.
  {
    id: "c2-m076",
    island: "wide",
    workspace: "build",
    focus: "c2-m076",
    setup: {
      add: ["smelter", "mine", "midmine", "rival", "rival-sawmill", "rival-grove", "r1", "x1", "x2", "x3", "g1"],
      stock: { smelter: { charcoal: 4, water: 4 } },
      robots: { x3: { at: "midmine" } },
      run: {
        r1: "c2-m076",
        g1: "c2-m076-guard",
        smelter: "c2-m076-smelter",
        x1: "c2-m076-rival-wood",
        x2: "c2-m076-rival-planks",
        x3: "c2-m076-rival-guard",
        "rival-sawmill": "c2-m076-rival-sawmill",
      },
    },
    programs: [
      blank("c2-m076", 76, robo(1)),
      blank("c2-m076-guard", 76, guard1),
      always("c2-m076-smelter", 76, ref("entity.smelter"), (p) => [p.make("iron")]),
      always("c2-m076-rival-wood", 76, rival(1), (p) => [p.go("rival-grove"), p.repeat(2, p.pickUp("wood")), p.go("rival-sawmill"), p.unload()]),
      always("c2-m076-rival-planks", 76, rival(2), (p) => [p.go("rival-sawmill"), p.repeat(2, p.pickUp("plank")), p.go("rival"), p.unload()]),
      job("c2-m076-rival-guard", 76, rival(3), (p) => [protect(p, "midmine")]),
      always("c2-m076-rival-sawmill", 76, ref("entity.rivalSawmill"), (p) => [p.make()]),
    ],
    blocks: [],
    goals: [{ id: "ore", type: "delivered", to: "smelter", item: "ironOre", by: "r1", count: 6, safe: "r1" }],
    look: "x3",
    predict: "point",
    reference: { programs: { "c2-m076": program("c2-m076", (p) => p.workspace(p.start(p.forever(p.go("mine"), p.repeat(2, p.pickUp("ironOre")), p.go("smelter"), p.unload())))) } },
    budget: { ironOre: 8 },
    steps: 1200,
  },
  // The camp has a shield. Two rival guards, the Raiders, come for it again
  // and again: knocked out, they start again at their camp, and come back.
  // One program for both defenders.
  {
    id: "c2-m077",
    island: "wide",
    workspace: "build",
    focus: "c2-m077",
    setup: {
      add: ["rival", "nbridge", "sbridge", "g1", "g2", "x3", "x4"],
      shields: { camp: 8 },
      teams: [
        { id: "defenders", name: defenders, program: "c2-m077" },
        { id: "raiders", name: raiders, program: "c2-m077-raid", side: "opponent" },
      ],
      roles: { ...onTeam("defenders", ["g1", "g2"]), ...onTeam("raiders", ["x3", "x4"]) },
      run: { x3: "c2-m077-first" },
    },
    programs: [
      blank("c2-m077", 77, defenders),
      job("c2-m077-raid", 77, raiders, (p) => [p.wait(120), p.forever(p.advance("camp"))]),
      job("c2-m077-first", 77, rival(3), (p) => [p.forever(p.advance("camp"))]),
    ],
    blocks: [],
    goals: [{ id: "knocked", type: "knocked", count: 3, hold: "camp" }],
    look: "nbridge",
    predict: "point",
    reference: { programs: { "c2-m077": program("c2-m077", (p) => p.workspace(p.start(protect(p, "camp")))) } },
    steps: 1500,
  },
  // The middle mine is the richest on the island, and the rival wants it:
  // its guards come to hold it, one after another. Robo 1 and Robo 2 bring
  // its ore to the smelter, but only while nobody shoots at them there.
  {
    id: "c2-m078",
    island: "wide",
    workspace: "build",
    focus: "c2-m078",
    setup: {
      add: ["smelter", "midmine", "rival", "nbridge", "sbridge", "r1", "r2", "g1", "g2", "g3", "x3", "x4", "x5"],
      teams: [
        { id: "squad", name: squad, program: "c2-m078" },
        { id: "keepers", name: keepers, program: "c2-m078-keep", side: "opponent" },
      ],
      robots: { x3: { at: "midmine" }, x4: { at: "midmine" } },
      roles: { ...onTeam("squad", ["g1", "g2", "g3"]), ...onTeam("keepers", ["x3", "x4", "x5"]) },
      run: { r1: "c2-m078-ore", r2: "c2-m078-ore", x5: "c2-m078-third" },
    },
    programs: [
      blank("c2-m078", 78, squad),
      named("c2-m078-ore", 78, ref("role.carriers"), program("c2-m078-ore", (p) => p.workspace(p.start(p.forever(p.go("midmine"), p.repeat(2, p.pickUp("ironOre")), p.go("smelter"), p.unload()))))),
      job("c2-m078-keep", 78, keepers, (p) => [protect(p, "midmine")]),
      job("c2-m078-third", 78, rival(5), (p) => [p.wait(300), protect(p, "midmine")]),
    ],
    blocks: [],
    goals: [{ id: "ore", type: "delivered", to: "smelter", item: "ironOre", count: 8 }],
    look: "midmine",
    predict: "point",
    reference: { programs: { "c2-m078": program("c2-m078", (p) => p.workspace(p.start(protect(p, "midmine")))) } },
    budget: { ironOre: 12 },
    steps: 2000,
  },
  // The first attack: the rival's outpost, a watchtower with a shield in the
  // middle land, and two rival guards that protect it.
  {
    id: "c2-m079",
    island: "wide",
    workspace: "build",
    focus: "c2-m079",
    setup: {
      add: ["outpost", "rival", "g1", "g2", "g3", "x3", "x4"],
      shields: { outpost: 10 },
      robots: { x3: { at: "outpost" }, x4: { at: "outpost" } },
      teams: [
        { id: "squad", name: squad, program: "c2-m079" },
        { id: "keepers", name: keepers, program: "c2-m079-keep", side: "opponent" },
      ],
      roles: { ...onTeam("squad", ["g1", "g2", "g3"]), ...onTeam("keepers", ["x3", "x4"]) },
    },
    programs: [blank("c2-m079", 79, squad), job("c2-m079-keep", 79, keepers, (p) => [protect(p, "outpost")])],
    blocks: [],
    goals: [{ id: "outpost", type: "fallen", at: "outpost" }],
    look: "outpost",
    predict: "point",
    reference: { programs: { "c2-m079": program("c2-m079", (p) => p.workspace(p.start(attack(p, "outpost")))) } },
    steps: 1500,
  },
  // A test battle, camp against camp. The rival keeps two guards at its camp,
  // sends a raider, and makes two more at its workshop. The workshop here can
  // pay for two more guards; who attacks, who defends, and when, is the
  // child's plan.
  {
    id: "c2-m080",
    island: "wide",
    workspace: "build",
    focus: "c2-m080",
    setup: {
      add: ["workshop", "rival", "rival-workshop", "nbridge", "sbridge", "g1", "g2", "g3", "x3", "x4", "x5"],
      shields: { camp: 10, rival: 8 },
      stock: { workshop: { kit: 2, iron: 2, pack: 2 }, "rival-workshop": { kit: 2, iron: 2, pack: 2 } },
      robots: { x3: { at: "rival" }, x4: { at: "rival" } },
      teams: [
        { id: "squad", name: squad, program: "c2-m080" },
        { id: "defenders", name: defenders, program: "c2-m080-defenders" },
        { id: "keepers", name: keepers, program: "c2-m080-keep", side: "opponent" },
        { id: "raiders", name: raiders, program: "c2-m080-raid", side: "opponent" },
      ],
      roles: { ...onTeam("squad", ["g1", "g2", "g3"]), ...onTeam("keepers", ["x3", "x4"]), x5: "raiders" },
      run: { workshop: "c2-m080-workshop", "rival-workshop": "c2-m080-rival-workshop" },
    },
    programs: [
      blank("c2-m080", 80, squad),
      blank("c2-m080-defenders", 80, defenders),
      blank("c2-m080-workshop", 80, ref("entity.workshop")),
      job("c2-m080-keep", 80, keepers, (p) => [protect(p, "rival")]),
      job("c2-m080-raid", 80, raiders, (p) => [p.forever(p.advance("camp"))]),
      job("c2-m080-rival-workshop", 80, ref("entity.rivalWorkshop"), (p) => [p.repeat(2, p.wait(250), p.assemble("raiders", "guard"))]),
    ],
    blocks: [],
    goals: [{ id: "rival", type: "fallen", at: "rival", hold: "camp" }],
    look: "rival",
    predict: true,
    reference: {
      programs: {
        "c2-m080": program("c2-m080", (p) => p.workspace(p.start(p.forever(p.advance("rival"))))),
        "c2-m080-workshop": program("c2-m080-workshop", (p) => p.workspace(p.start(p.repeat(2, p.assemble("squad", "guard"))))),
      },
    },
    steps: 3000,
    milestone: true,
  },
];
