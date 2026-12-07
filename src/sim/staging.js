import { startProgram } from "../programming/runtime.js";
import { fitsSetting, programFor, roleOf, stop } from "./bindings.js";
import { knockOut } from "./combat.js";
import { insertById, makeThing, shieldOf } from "./content.js";
import { ITEMS, SETTINGS, TYPES } from "./entities.js";
import { count, makeStore, room, setCount } from "./inventory.js";
import { walkable } from "./navigation.js";
import { placedName } from "./placement.js";
import { RECIPES } from "./recipes.js";
import { script } from "./script.js";
import { areaCells, cellAt, setKind } from "./terrain.js";
import { thing } from "./things.js";

// Setting the scene for a mission (PLAN.md §9,
// “Missions stand alone”; docs/campaign-plan.md, “Checkpoints, resources, and
// reliable goals”). The campaign's island grows from mission to mission, and
// a mission's setup is written as what it changes on the island the mission
// before starts with: things that arrive, the robots it's about at their
// places with their baskets, staged stock, room made in a store, the programs
// it gives out. Its resources are reset: every building empty and every
// deposit full, as the island's catalogue starts them. Every mission starts
// from the setups up to it made in turn, nothing played between
// (src/campaign.js), so nothing the player did carries into it.
//
// A stage is plain data, as content writes it; each part is optional:
//
//   { add: [id, …]                    things from the island's catalogue that arrive
//     plots: [id, …]                  buildings from the catalogue that arrive as their
//                                     construction site, to be built (missions 27–30)
//     bridges: [site, …]              the bridges of these construction sites of the
//                                     catalogue, built, without their sites
//     stock: { at: { item: n } }      a store's exact count of each item
//     room: { at: { item: n } }       room for at least n more of each item
//     orders: { at: { item: n } }     what a building wants on its shelf, which
//                                     Supply brings (supply.js); none otherwise
//     limit: n                        the most robots the island may have (setup only)
//     robots: { id: { at, basket, shield } }   a robot at a place (or cell [x, z]), its basket
//                                     exactly, its shield's segments (whole unless said)
//     settings: { id: { slot: v } }   a robot's settings
//     defaultSettings: { id: { slot: v } }   the same, for slots nothing is chosen for yet
//     shields: { id: n }              a building's shield, n segments, whole (combat.js)
//     teams: [{ id, name, program, side? }]   the teams there are (a mission's setup
//                                     only); a rival team's side is "opponent"
//     defaults: [{ type, program }]   the programs every building of a type runs (setup only)
//     roles: { robot: team }          robots on teams (setup only)
//     run: { id: program }            programs given to one robot or building alone
//     parked: [id, …]                 those whose program waits to be started
//     scripts: { id: { steps, loop } }   robots that follow a script, a practice
//                                     visitor's visit (script.js; setup only)
//     rebooting: [id, …]              robots knocked out, rebooting at home from the
//                                     start (combat.js; setup only) }
//
// Things are named by id; maps are applied in order of id, so a stage does the
// same whatever order its keys were written in.

const entries = (map) => Object.entries(map ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

// Stops everything under way: actions cancelled, their holds let go, waits and
// errors forgotten, messages on their way or in an inbox gone (messages.js),
// and reboots too, as every robot starts with its shield whole (startAll).
// Work that ended stays done.
function stopAll(world) {
  for (const e of world.entities) {
    stop(world, e);
    if (e.action?.type === "reboot") e.action = null;
    delete e.inbox;
  }
}

// Thing `given` from the catalogue, added to `world` unless it's there, with
// no program of its own until the setup gives it one. A robot standing where a
// building now stands steps to its front. A bridge's construction site plans
// its bridge over the water as it arrives: the gap it will fill.
function addThing(world, given) {
  if (thing(world, given.id)) return;
  const t = makeThing(world.terrain, given, `stage ${given.id}`);
  if (t.kind !== "node") t.own = null;
  insertById(t.kind === "node" ? world.nodes : world.entities, t);
  if (t.gap) setKind(world.terrain, t.gap, t.built ? "+" : "=");
  if (t.area) {
    world.nav++;
    const under = new Set(areaCells(world.terrain, t.area));
    for (const r of world.entities) if (r.kind === "robot" && under.has(r.cell)) r.cell = t.access[0];
  }
}

// The bridge of construction site `given` (from the catalogue) built, and
// there without its site: its gap can be walked on.
function layBridge(world, given) {
  if (!given?.gap) throw new Error(`stage: no bridge ${given?.id} in the catalogue`);
  setKind(world.terrain, given.gap.map(([x, z]) => cellAt(world.terrain, x, z)), "+");
  world.nav++;
}

// Robot `robot` at place `at`, or cell [x, z]. A robot already at the place
// stays where it is; otherwise it takes the place's first front cell no other
// robot stands on, or its first.
function placeRobot(world, robot, at) {
  if (Array.isArray(at)) {
    robot.cell = cellAt(world.terrain, at[0], at[1]);
    return;
  }
  const place = thing(world, at);
  if (!place?.access?.length) throw new Error(`stage: no place ${at} for ${robot.id}`);
  if (place.access.includes(robot.cell)) return;
  const taken = new Set(world.entities.filter((e) => e.kind === "robot" && e !== robot).map((e) => e.cell));
  const walk = walkable(world);
  robot.cell = place.access.find((cell) => walk[cell] && !taken.has(cell)) ?? place.access[0];
}

function setSettings(world, robot, settings, onlyUnset) {
  for (const [slot, value] of entries(settings)) {
    if (!(slot in SETTINGS) || !fitsSetting(world, slot, value)) throw new Error(`stage: ${robot.id}'s ${slot} can't be ${value}`);
    if (!onlyUnset || robot.settings[slot] === null) robot.settings[slot] = value;
  }
}

const robotOf = (world, id) => {
  const r = thing(world, id);
  if (r?.kind !== "robot") throw new Error(`stage: no robot ${id}`);
  return r;
};
const storeOf = (world, id) => {
  const t = thing(world, id);
  if (!t) throw new Error(`stage: nothing called ${id}`);
  return t.store;
};

// The stage's changes to things, between ticks, with nothing under way:
// arrivals, bridges, stock, room, robots, settings. `things` is the island's
// catalogue, for `add`.
export function stage(world, spec, things = []) {
  for (const id of spec.add ?? []) {
    const given = things.find((t) => t.id === id);
    if (!given) throw new Error(`stage: no ${id} in the catalogue`);
    addThing(world, given);
  }
  for (const id of spec.plots ?? []) {
    const given = things.find((t) => t.id === id);
    if (!given || !RECIPES[given.type]?.builds) throw new Error(`stage: no building ${id} in the catalogue to build`);
    addThing(world, { ...given, type: "site", blueprint: given.type, name: placedName(given.type, 1, true), items: undefined, caps: { ...RECIPES[given.type].inputs } });
  }
  for (const id of spec.bridges ?? []) layBridge(world, things.find((t) => t.id === id));
  for (const [at, counts] of entries(spec.stock)) {
    const store = storeOf(world, at);
    for (const [item, n] of entries(counts)) {
      if (setCount(store, item, n) !== n) throw new Error(`stage: ${at} can't hold ${n} ${item}`);
    }
  }
  for (const [at, counts] of entries(spec.orders)) {
    const t = thing(world, at);
    if (t?.kind !== "building") throw new Error(`stage: an order for ${at}, which isn't a building`);
    for (const [item, n] of entries(counts)) {
      if (!ITEMS.includes(item) || !Number.isInteger(n) || n < 1 || (t.store.caps?.[item] ?? 0) < n) throw new Error(`stage: ${at} can't order ${n} ${item}`);
    }
    t.order = Object.fromEntries(entries(counts));
  }
  for (const [at, counts] of entries(spec.room)) {
    const store = storeOf(world, at);
    for (const [item, n] of entries(counts)) if (room(store, item) < n) setCount(store, item, count(store, item) - (n - room(store, item)));
  }
  for (const [id, { at, basket, shield }] of entries(spec.robots)) {
    const r = robotOf(world, id);
    if (at !== undefined) placeRobot(world, r, at);
    if (basket !== undefined) {
      r.store.items = {};
      for (const [item, n] of entries(basket)) if (setCount(r.store, item, n) !== n) throw new Error(`stage: ${id}'s basket can't hold ${n} ${item}`);
    }
    if (shield !== undefined) {
      if (!(Number.isInteger(shield) && shield >= 1 && shield <= TYPES[r.type].shield)) throw new Error(`stage: ${id}'s shield can't be ${shield}`);
      r.shield = shield;
    }
  }
  for (const [id, n] of entries(spec.shields)) {
    const b = thing(world, id);
    if (b?.kind !== "building") throw new Error(`stage: a shield for ${id}, which isn't a building`);
    Object.assign(b, shieldOf(n, `stage ${id}`));
  }
  for (const [id, settings] of entries(spec.settings)) setSettings(world, robotOf(world, id), settings, false);
  for (const [id, settings] of entries(spec.defaultSettings)) setSettings(world, robotOf(world, id), settings, true);
}

// Everyone starts the program they run from its start: a parked one stays
// parked; a robot with a script follows it. Every robot begins with an empty
// basket and its shield whole unless `robots` (the stage's) gives it a basket
// or a shield, with a program or without: nothing a mission didn't give it is
// carried into it. A robot that's `rebooting` begins knocked out, at its home.
function startAll(world, { parked = [], robots = {}, scripts = {}, rebooting = [] } = {}) {
  for (const e of world.entities) {
    const id = programFor(world, e);
    const program = id && world.programs.find((p) => p.id === id);
    if (id && !program) throw new Error(`stage: ${e.id} runs ${id}, which the world hasn't got`);
    if (e.kind === "robot" && robots[e.id]?.basket === undefined) e.store.items = {};
    if (e.kind === "robot" && robots[e.id]?.shield === undefined) e.shield = TYPES[e.type].shield;
    const given = scripts[e.id];
    if (given && (e.kind !== "robot" || id)) throw new Error(`stage: ${e.id} has a script and a program, or isn't a robot`);
    e.runtime = given ? script(given.steps.map((step) => ({ ...step })), { loop: !!given.loop }) : program ? startProgram(program, { parked: parked.includes(e.id) }) : null;
  }
  for (const id of rebooting) knockOut(world, robotOf(world, id), 0);
}

// Every building's and deposit's store as catalogue `things` starts it: a
// building empty, a deposit full. One the catalogue hasn't got, such as a
// building the player placed, is emptied. Nothing is under way, so nothing is
// promised to arrive or leave.
function restockAll(world, things) {
  for (const t of [...world.entities, ...world.nodes]) {
    if (t.kind === "robot" || !t.store) continue;
    t.store.items = makeStore({ items: things.find((given) => given.id === t.id)?.items }).items;
  }
}

// A mission's setup, made on `world`, the island as the mission before left it
// (or as the campaign starts): everything under way stops, with `restock` the
// stores start afresh (restockAll), who runs what, the buildings' orders and
// the robot limit are the setup's alone, its stage is made, and the clock
// starts from 0 again. `things` is the island's
// catalogue; `programs` the compiled programs the world has from now on
// (world.programs).
export function enter(world, setup, { things = [], programs = world.programs, restock = false } = {}) {
  stopAll(world);
  if (restock) restockAll(world, things);
  world.programs = [...programs].sort((a, b) => (a.id < b.id ? -1 : 1));
  for (const e of world.entities) {
    e.own = null;
    delete e.order;
    if (e.kind === "robot") e.role = null;
  }
  world.limit = setup.limit ?? null;
  world.roles = (setup.teams ?? []).map(({ id, name, program, side }) => ({ id, name, program: program ?? null, ...(side === "opponent" && { side }) })).sort((a, b) => (a.id < b.id ? -1 : 1));
  world.defaults = (setup.defaults ?? []).map(({ type, program }) => ({ type, program: program ?? null })).sort((a, b) => (a.type < b.type ? -1 : 1));
  stage(world, setup, things);
  for (const [id, role] of entries(setup.roles)) {
    if (!roleOf(world, role)) throw new Error(`stage: no team ${role}`);
    if ((roleOf(world, role).side ?? "player") !== robotOf(world, id).side) throw new Error(`stage: ${id} on team ${role}, of the other side`);
    robotOf(world, id).role = role;
  }
  for (const [id, program] of entries(setup.run)) {
    const e = thing(world, id);
    if (!e || e.kind === "node") throw new Error(`stage: no robot or building ${id}`);
    e.own = program;
  }
  for (const d of world.defaults) if (!TYPES[d.type] || TYPES[d.type].kind === "node") throw new Error(`stage: a default for ${d.type}`);
  startAll(world, { parked: setup.parked, robots: setup.robots, scripts: setup.scripts, rebooting: setup.rebooting });
  world.tick = 0;
  world.stall = null;
  return world;
}

