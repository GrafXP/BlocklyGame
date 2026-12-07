import { ref } from "../../i18n/index.js";
import { robo } from "./island.js";
import { named, program } from "./write.js";
import { blank } from "./chapter1.js";

// Chapter 15, “One Plan, Many Robots” (docs/campaign-part2.md): the wide
// island, and a team's program, which every robot on the team runs, each on
// its own step. Settings, “my source”, “my item”, “my destination”, let one
// program do a different job for each robot; the camp makes helpers for a
// team, and they take up its job; and the chapter ends with the whole guard
// factory: wood, stone, planks, charcoal, ore and water carried by one team
// of eight, each robot set to its route, and two guards made at the end. The
// child writes several programs in a mission from here on, and the briefings
// say what, not how.

const woodTeam = ref("role.woodTeam");
const carriers = ref("role.carriers");
const defenders = ref("role.defenders");
const sawmill = ref("entity.sawmill");
const camp = ref("entity.camp");

// A job of `blocks(p)` again and again, for `who`: background support.
export const always = (id, n, who, blocks) => named(id, n, who, program(id, (p) => p.workspace(p.start(p.forever(...blocks(p))))));

// A carrier's trip by its settings: from its source, two of its item, to its
// destination.
export const carry = (p) => [p.go(p.mine("source")), p.repeat(2, p.pickUp(p.mine("item"))), p.go(p.mine("destination")), p.unload()];

// Robots `ids` all on team `team`.
export const onTeam = (team, ids) => Object.fromEntries(ids.map((id) => [id, team]));

// Robot `id`'s settings, for the reference to choose: a command.
const choose = (entity, source, item, destination) => ({ type: "settings", entity, settings: { source, item, destination } });

// Mission 75's routes: who carries what, from where to where. The first four
// are chosen as the mission starts; the child chooses the rest.
const FACTORY = [
  ["r1", "grove", "wood", "sawmill"],
  ["r2", "sawmill", "plank", "workshop"],
  ["r3", "quarry", "stone", "workshop"],
  ["r4", "mine", "ironOre", "smelter"],
  ["r5", "grove", "wood", "kiln"],
  ["r6", "kiln", "charcoal", "smelter"],
  ["r7", "well", "water", "smelter"],
  ["r8", "smelter", "iron", "workshop"],
];
const settingsOf = ([, source, item, destination]) => ({ source, item, destination });

export const CHAPTER_15 = [
  // The wide island. Three helpers on one team share one program: write it
  // once, and all three run it, each on its own step.
  {
    id: "c2-m071",
    island: "wide",
    workspace: "build",
    focus: "c2-m071",
    setup: {
      add: ["sawmill", "r1", "r2", "r3"],
      teams: [{ id: "wood-team", name: woodTeam, program: "c2-m071" }],
      roles: onTeam("wood-team", ["r1", "r2", "r3"]),
      run: { sawmill: "c2-m071-sawmill" },
    },
    programs: [blank("c2-m071", 71, woodTeam), always("c2-m071-sawmill", 71, sawmill, (p) => [p.make()])],
    blocks: [],
    goals: [{ id: "wood", type: "delivered", to: "sawmill", item: "wood", count: 12 }],
    look: "r2",
    predict: true,
    reference: { programs: { "c2-m071": program("c2-m071", (p) => p.workspace(p.start(p.forever(p.go("grove"), p.repeat(2, p.pickUp("wood")), p.go("sawmill"), p.unload())))) } },
    budget: { wood: 20 },
    steps: 700,
  },
  // One program, three jobs: each carrier reads its own settings. Robo 3's
  // aren't chosen yet: it carries planks from the sawmill to the workshop.
  {
    id: "c2-m072",
    island: "wide",
    workspace: "build",
    focus: "c2-m072",
    tools: ["settings"],
    setup: {
      add: ["sawmill", "quarry", "workshop", "r1", "r2", "r3"],
      teams: [{ id: "carriers", name: carriers, program: "c2-m072" }],
      roles: onTeam("carriers", ["r1", "r2", "r3"]),
      settings: { r1: { source: "grove", item: "wood", destination: "sawmill" }, r2: { source: "quarry", item: "stone", destination: "workshop" } },
      run: { sawmill: "c2-m072-sawmill", workshop: "c2-m072-workshop" },
    },
    programs: [
      blank("c2-m072", 72, carriers),
      always("c2-m072-sawmill", 72, sawmill, (p) => [p.make()]),
      always("c2-m072-workshop", 72, ref("entity.workshop"), (p) => [p.make("kit")]),
    ],
    blocks: ["setting_source", "setting_item", "setting_destination"],
    goals: [{ id: "kits", type: "made", at: "workshop", item: "kit", count: 3 }],
    look: "r3",
    predict: true,
    problems: [{ entity: "r3", code: "error.setting", key: "setting" }],
    reference: {
      programs: { "c2-m072": program("c2-m072", (p) => p.workspace(p.start(p.forever(...carry(p))))) },
      commands: [choose("r3", "sawmill", "plank", "workshop")],
    },
    budget: { wood: 20, stone: 8 },
    steps: 900,
  },
  // The camp makes helpers for the Wood team, from planks and charge packs:
  // each new helper takes up the team's job, and the team grows.
  {
    id: "c2-m073",
    island: "wide",
    workspace: "build",
    focus: "c2-m073",
    setup: {
      add: ["sawmill", "r1", "r2"],
      limit: 6,
      stock: { camp: { pack: 4 } },
      teams: [{ id: "wood-team", name: woodTeam, program: "c2-m073-team" }],
      roles: onTeam("wood-team", ["r1", "r2"]),
      run: { camp: "c2-m073", sawmill: "c2-m073-sawmill" },
    },
    programs: [blank("c2-m073", 73, camp), blank("c2-m073-team", 73, woodTeam), always("c2-m073-sawmill", 73, sawmill, (p) => [p.make()])],
    blocks: [],
    goals: [{ id: "helpers", type: "assembled", at: "camp", count: 4 }],
    look: "camp",
    predict: true,
    problems: [{ entity: "camp", code: "wait.item", key: "planks" }],
    reference: {
      programs: {
        "c2-m073": program("c2-m073", (p) => p.workspace(p.start(p.repeat(4, p.assemble("wood-team", "helper"))))),
        "c2-m073-team": program("c2-m073-team", (p) =>
          p.workspace(p.start(p.forever(p.go("grove"), p.repeat(2, p.pickUp("wood")), p.go("sawmill"), p.unload(), p.repeat(2, p.pickUp("plank")), p.go("camp"), p.unload()))),
        ),
      },
    },
    budget: { wood: 24 },
    steps: 1500,
  },
  // Iron, by one team's program: ore, water and charcoal to the smelter, and
  // wood to the kiln. Two carriers have no route yet; the kiln and the
  // smelter have no job.
  {
    id: "c2-m074",
    island: "wide",
    workspace: "build",
    focus: "c2-m074",
    tools: ["settings"],
    setup: {
      add: ["kiln", "well", "smelter", "mine", "r1", "r2", "r3", "r4"],
      teams: [{ id: "carriers", name: carriers, program: "c2-m074" }],
      roles: onTeam("carriers", ["r1", "r2", "r3", "r4"]),
      settings: { r1: { source: "mine", item: "ironOre", destination: "smelter" }, r2: { source: "well", item: "water", destination: "smelter" } },
      run: { kiln: "c2-m074-kiln", smelter: "c2-m074-smelter", well: "c2-m074-well" },
    },
    programs: [
      blank("c2-m074", 74, carriers),
      blank("c2-m074-kiln", 74, ref("entity.kiln")),
      blank("c2-m074-smelter", 74, ref("entity.smelter")),
      always("c2-m074-well", 74, ref("entity.well"), (p) => [p.make("water")]),
    ],
    blocks: [],
    goals: [{ id: "iron", type: "made", at: "smelter", item: "iron", count: 6 }],
    look: "smelter",
    predict: true,
    problems: [
      { entity: "r3", code: "error.setting", key: "setting" },
      { entity: "r4", code: "error.setting", key: "setting" },
      { entity: "smelter", code: "wait.item", key: "missing" },
    ],
    reference: {
      programs: {
        "c2-m074": program("c2-m074", (p) => p.workspace(p.start(p.forever(...carry(p))))),
        "c2-m074-kiln": program("c2-m074-kiln", (p) => p.workspace(p.start(p.forever(p.make("charcoal"))))),
        "c2-m074-smelter": program("c2-m074-smelter", (p) => p.workspace(p.start(p.forever(p.make("iron"))))),
      },
      commands: [choose("r3", "kiln", "charcoal", "smelter"), choose("r4", "grove", "wood", "kiln")],
    },
    budget: { wood: 16, ironOre: 10 },
    steps: 1800,
  },
  // The guard factory: kits from planks and stone, iron from ore, charcoal
  // and water, and two guards from a kit, an iron bar and a charge pack each.
  // Eight carriers share one program; four have their routes, and the child
  // chooses the others', and writes the workshop's job.
  {
    id: "c2-m075",
    island: "wide",
    workspace: "build",
    focus: "c2-m075",
    tools: ["settings"],
    setup: {
      add: ["sawmill", "quarry", "kiln", "well", "smelter", "mine", "workshop", "r1", "r2", "r3", "r4", "r5", "r6", "r7", "r8"],
      stock: { workshop: { pack: 2 } },
      teams: [
        { id: "carriers", name: carriers, program: "c2-m075" },
        { id: "defenders", name: defenders, program: "c2-m075-defender" },
      ],
      roles: onTeam("carriers", FACTORY.map(([r]) => r)),
      settings: Object.fromEntries(FACTORY.slice(0, 4).map((route) => [route[0], settingsOf(route)])),
      run: { workshop: "c2-m075-workshop", sawmill: "c2-m075-sawmill", kiln: "c2-m075-kiln", well: "c2-m075-well", smelter: "c2-m075-smelter" },
    },
    programs: [
      blank("c2-m075", 75, carriers),
      blank("c2-m075-workshop", 75, ref("entity.workshop")),
      always("c2-m075-sawmill", 75, sawmill, (p) => [p.make()]),
      always("c2-m075-kiln", 75, ref("entity.kiln"), (p) => [p.make("charcoal")]),
      always("c2-m075-well", 75, ref("entity.well"), (p) => [p.make("water")]),
      always("c2-m075-smelter", 75, ref("entity.smelter"), (p) => [p.make("iron")]),
      always("c2-m075-defender", 75, defenders, (p) => [p.guard("camp")]),
    ],
    blocks: [],
    goals: [{ id: "guards", type: "assembled", at: "workshop", count: 2 }],
    look: "workshop",
    predict: true,
    problems: [
      { entity: "workshop", code: "wait.item", key: "missing" },
      { entity: "r5", code: "error.setting", key: "setting" },
    ],
    reference: {
      programs: {
        "c2-m075": program("c2-m075", (p) => p.workspace(p.start(p.forever(...carry(p))))),
        "c2-m075-workshop": program("c2-m075-workshop", (p) => p.workspace(p.start(p.repeat(2, p.make("kit"), p.assemble("defenders", "guard"))))),
      },
      commands: FACTORY.slice(4).map(([r, ...route]) => choose(r, ...route)),
    },
    budget: { wood: 32, stone: 10, ironOre: 8 },
    steps: 2500,
    milestone: true,
  },
];
