import { test } from "node:test";
import assert from "node:assert/strict";
import { missionStart } from "../src/campaign.js";
import { campaignMission, isCampaignMission } from "../src/content/missions/campaign.js";
import { RANGE, REBOOT_TICKS } from "../src/sim/combat.js";
import { applyCommand } from "../src/sim/commands.js";
import { compile, COMPILER_VERSION } from "../src/programming/compiler.js";
import { createMission } from "../src/sim/objectives.js";
import { checkWorld } from "../src/sim/validate.js";
import { createWorld, reasonOf } from "../src/sim/world.js";
import { makeSave, readSave } from "../src/storage/saves.js";
import { byId, run, runUntil } from "./helpers.js";
import { advance, assemble, forever, go, program } from "./programs.js";

// The rival (docs/campaign-part2.md): the opponent's buildings, teams and
// programs; buildings with shields, which Advance brings down and Guard
// leaves be; each side's robots at home at its own camp, using its own
// buildings; programs of the rival's that the player can't change; the
// goals of a battle; and the wide island's rule that a robot knocked out
// loses what it carries.

// A field 20 by 5, x 1–18 and z 1–3 walkable: the player's camp at its west,
// the rival's at its east, a tower of the rival's between them, and a marker
// beyond it.
const FIELD = ["~~~~~~~~~~~~~~~~~~~~", "~..................~", "~..................~", "~..................~", "~~~~~~~~~~~~~~~~~~~~"];
const camp = (extra = {}) => ({ id: "camp", type: "camp", name: "camp", area: { x: 1, z: 1, w: 1, d: 1 }, access: [[2, 1]], caps: { plank: 4, pack: 2, wood: 4 }, ...extra });
const rivalCamp = (extra = {}) => ({ id: "rival", type: "camp", side: "opponent", name: "rival", area: { x: 18, z: 1, w: 1, d: 1 }, access: [[17, 1]], caps: { plank: 4, pack: 2, wood: 4 }, ...extra });
const tower = (shield = 2) => ({ id: "tower", type: "tower", side: "opponent", name: "tower", area: { x: 9, z: 1, w: 1, d: 1 }, access: [[9, 2]], caps: {}, shield });
const post = { id: "post", type: "crossing", name: "post", area: { x: 15, z: 3, w: 1, d: 1 }, access: [[15, 2]], caps: {} };
const scripted = (steps, loop = false) => ({ script: { steps, loop } });
const guardAt = (id, cell, extra = {}) => ({ id, type: "guard", name: id, cell, ...extra });
const rivalGuard = (id, cell, extra = {}) => guardAt(id, cell, { side: "opponent", ...extra });

const world = ({ entities, nodes = [post], programs = {}, roles = [], limit, rules, mission }) =>
  createWorld({ id: "test", version: 1, terrain: FIELD, entities, nodes, roles, limit, rules, mission, programs: Object.entries(programs).map(([id, source]) => ({ id, source })) });
const advances = (n, target = "post") => Array.from({ length: n }, () => ({ type: "advance", target }));

test("Advance with no robot near sends its pulse at a building of the other side in range, until it has fallen; then it walks on", () => {
  const w = world({ entities: [camp(), tower(2), guardAt("g1", [7, 2], scripted(advances(3)))] });
  run(w, 1);
  assert.deepEqual([byId(w, "g1").action.type, byId(w, "g1").action.at], ["fire", "tower"]);
  runUntil(w, (it) => byId(it, "tower").shield === 0);
  assert.deepEqual(checkWorld(w), []);
  runUntil(w, (it) => byId(it, "g1").action?.type === "move" || byId(it, "g1").runtime.at >= 3);
  assert.equal(byId(w, "g1").action?.type, "move", "a fallen building isn't hit again");
  // A robot of the other side in range comes first.
  const both = world({ entities: [camp(), tower(2), guardAt("g1", [7, 2], scripted(advances(1))), rivalGuard("x1", [7, 3], scripted([]))] });
  run(both, 1);
  assert.equal(byId(both, "g1").action.at, "x1");
  // Out of range, it walks.
  const far = world({ entities: [camp(), tower(2), guardAt("g1", [9 - RANGE - 2, 2], scripted(advances(1)))] });
  run(far, 1);
  assert.equal(byId(far, "g1").action.type, "move");
});

test("Guard never sends a pulse at a building; nor does anyone at a building of its own side, or one without a shield", () => {
  const w = world({ entities: [camp(), tower(2), guardAt("g1", [9, 2], scripted([{ type: "guard", target: "tower" }]))] });
  run(w, 1);
  assert.equal(byId(w, "g1").action.type, "watch");
  const own = world({ entities: [camp({ shield: 3 }), rivalGuard("x1", [3, 1], scripted(advances(1, "camp"))), guardAt("g1", [2, 2], scripted(advances(1, "post")))] });
  run(own, 1);
  assert.deepEqual([byId(own, "g1").action.type, byId(own, "g1").action.at], ["fire", "x1"], "its own camp is no target");
  const bare = world({ entities: [camp(), rivalGuard("x1", [2, 1], scripted(advances(1, "camp")))] });
  run(bare, 1);
  assert.equal(byId(bare, "x1").action.type, "watch", "a camp without a shield isn't hit");
});

test("each side's robots are at home at their own camp: they reboot there, and repair there", () => {
  const w = world({
    entities: [camp(), rivalCamp(), guardAt("g1", [10, 2], { ...scripted(advances(4)), shield: 1 }), rivalGuard("x1", [12, 2], { ...scripted(advances(4, "camp")), shield: 1 })],
  });
  runUntil(w, (it) => byId(it, "g1").action?.type === "reboot" && byId(it, "x1").action?.type === "reboot");
  assert.deepEqual([byId(w, "g1").cell, byId(w, "x1").cell], [w.terrain.width * 1 + 2, w.terrain.width * 1 + 17], "the player's at its camp, the rival's at the rival's");
  run(w, REBOOT_TICKS);
  assert.deepEqual([byId(w, "g1").shield, byId(w, "x1").shield], [4, 4]);
});

test("a robot uses only its own side's buildings: taking, unloading and Supply at the other side's are errors", () => {
  const w = world({ entities: [camp(), rivalCamp({ items: { wood: 2 } }), { id: "r1", type: "helper", name: "r1", cell: [17, 1], ...scripted([{ type: "pickUp", item: "wood" }]) }] });
  run(w, 1);
  assert.deepEqual(byId(w, "r1").error, { code: "error.theirs", target: "rival" });
  const unloading = world({ entities: [camp(), rivalCamp(), { id: "r1", type: "helper", name: "r1", cell: [17, 1], items: { wood: 1 }, ...scripted([{ type: "unload" }]) }] });
  run(unloading, 1);
  assert.deepEqual(byId(unloading, "r1").error, { code: "error.theirs", target: "rival" });
  const supplying = world({ entities: [camp(), rivalCamp({ order: { wood: 2 } }), { id: "r1", type: "helper", name: "r1", cell: [2, 2], ...scripted([{ type: "supply", to: "rival", from: ["camp"] }]) }] });
  run(supplying, 1);
  assert.deepEqual(byId(supplying, "r1").error, { code: "error.theirs", target: "rival" });
  // The rival's own robot takes from its camp.
  const theirs = world({ entities: [camp(), rivalCamp({ items: { wood: 2 } }), { id: "x1", type: "helper", side: "opponent", name: "x1", cell: [17, 1], ...scripted([{ type: "pickUp", item: "wood" }]) }] });
  run(theirs, 1);
  assert.equal(byId(theirs, "x1").action.type, "pickUp");
});

test("the rival's camp makes the rival's robots, for its own team, within its own count under the limit", () => {
  const raiders = { id: "raiders", name: "raiders", program: "raid", side: "opponent" };
  const w = world({
    entities: [camp(), rivalCamp({ items: { plank: 4, pack: 2 }, program: "rival-camp" }), { id: "r1", type: "helper", name: "r1", cell: [3, 2] }],
    roles: [raiders],
    limit: 1,
    programs: { "rival-camp": program(assemble("a", "raiders")), raid: program(forever("f", go("g", "camp"))) },
  });
  runUntil(w, (it) => byId(it, "x1"));
  const x1 = byId(w, "x1");
  assert.deepEqual([x1.side, x1.role, x1.name, x1.runtime.program], ["opponent", "raiders", { key: "entity.rival", params: { n: 1 } }, "raid"]);
  assert.deepEqual(checkWorld(w), [], "a robot each, at a limit of one: each side has its own count");
  // The player's camp can't make one for the rival's team.
  const mine = world({ entities: [camp({ items: { plank: 4, pack: 2 }, program: "mine" })], roles: [raiders], programs: { mine: program(assemble("a", "raiders")), raid: program() } });
  run(mine, 1);
  assert.equal(byId(mine, "camp").error.code, "error.team");
});

test("the rival's programs and teams are the player's to read, not to change, give or join", () => {
  const raiders = { id: "raiders", name: "raiders", program: "raid", side: "opponent" };
  const source = program(forever("f", advance("a", "camp")));
  const w = world({
    entities: [camp(), rivalCamp(), guardAt("x1", [16, 2], { side: "opponent", role: "raiders" }), { id: "r1", type: "helper", name: "r1", cell: [3, 2] }, guardAt("g1", [3, 1])],
    roles: [raiders, { id: "mine", name: "mine", program: null }],
    programs: { raid: source, own: source },
  });
  const compiled = (id) => ({ id, revision: 2, ...compile(source).program });
  assert.equal(compiled("raid").compiler, COMPILER_VERSION);
  assert.equal(applyCommand(w, { type: "publish", program: compiled("raid") }).ok, false, "no new revision of the rival's program");
  assert.equal(applyCommand(w, { type: "publish", program: compiled("own") }).ok, true);
  assert.equal(applyCommand(w, { type: "assign", entity: "g1", program: "raid" }).ok, false, "nor given to the player's");
  assert.equal(applyCommand(w, { type: "role", entity: "g1", role: "raiders" }).ok, false, "nor the rival's team joined");
  assert.equal(applyCommand(w, { type: "default", role: "raiders", program: "own" }).ok, false, "nor its team's program changed");
  assert.equal(applyCommand(w, { type: "assign", entity: "x1", program: "own" }).ok, false, "nor the rival's robot given one");
  assert.equal(applyCommand(w, { type: "role", entity: "g1", role: "mine" }).ok, true);
  assert.equal(byId(w, "x1").runtime.program, "raid");
});

test("a battle's goals: a building fallen, rival robots knocked out, and a camp that must hold", () => {
  const mission = { id: "battle", goals: [{ id: "down", type: "fallen", at: "tower", hold: "camp" }] };
  const w = world({ entities: [camp({ shield: 1 }), tower(1), guardAt("g1", [7, 2], scripted(advances(2)))], mission });
  runUntil(w, (it) => it.mission.done !== null);
  assert.equal(w.mission.goals[0].done, w.tick);
  // The camp falls first: the goal fails.
  const lost = world({ entities: [camp({ shield: 1 }), tower(1), rivalGuard("x1", [3, 1], scripted(advances(2, "camp"))), guardAt("g1", [16, 2], scripted(advances(4)))], mission });
  runUntil(lost, (it) => it.mission.goals[0].failed !== null, 200);
  assert.equal(lost.mission.done, null);
  // Knocked out: only the rival's count, and only a mission that counts them keeps the tally.
  const knocked = { id: "k", goals: [{ id: "k", type: "knocked", count: 1 }] };
  const k = world({ entities: [camp(), rivalCamp(), guardAt("g1", [10, 2], scripted(advances(4))), rivalGuard("x1", [12, 2], { ...scripted(advances(4, "camp")), shield: 1 })], mission: knocked });
  runUntil(k, (it) => it.mission.done !== null);
  assert.deepEqual(k.mission.tally.knocked, { x1: 1 });
  assert.equal("knocked" in createMission({ id: "m", goals: [{ id: "r", type: "reached", robot: "g1", at: "post" }] }).tally, false, "no tally of knockouts where nothing counts them");
});

test("on an island whose rules say so, a robot knocked out loses what it carries; elsewhere it keeps it", () => {
  const make = (rules) =>
    world({ rules, entities: [camp(), rivalCamp(), { id: "r1", type: "helper", name: "r1", cell: [12, 2], items: { wood: 2 }, shield: 1 }, rivalGuard("x1", [13, 2], scripted(advances(2, "camp")))] });
  const spilled = make({ spill: true });
  runUntil(spilled, (it) => byId(it, "r1").action?.type === "reboot");
  assert.deepEqual(byId(spilled, "r1").store.items, {});
  const kept = make(undefined);
  runUntil(kept, (it) => byId(it, "r1").action?.type === "reboot");
  assert.deepEqual(byId(kept, "r1").store.items, { wood: 2 });
  assert.equal("rules" in kept, false, "a world without rules has none");
});

test("a building's side and shield are checked: the opponent's or nobody's, a shield within its whole one", () => {
  const w = world({ entities: [camp({ shield: 2 }), tower(3)] });
  assert.deepEqual(checkWorld(w), []);
  byId(w, "tower").shield = 4;
  byId(w, "camp").side = "player";
  const problems = checkWorld(w);
  assert.ok(problems.some((p) => p.includes("tower's shield is 4 of 3")));
  assert.ok(problems.some((p) => p.includes("camp is a building on side player")));
  assert.throws(() => world({ entities: [camp({ side: "player" })] }), /side "player"/);
  assert.throws(() => world({ entities: [camp({ shield: 0 })] }), /shield can't be 0/);
});

test("a mission on the wide island saves and loads as any campaign mission does", () => {
  const m = campaignMission("c2-m080");
  const { world: w, library } = missionStart(m);
  run(w, 50);
  const save = JSON.parse(JSON.stringify(makeSave({ content: { id: "campaign", version: 1 }, mission: m.id, world: w, library, checkpoint: missionStart(m).world, progress: { completed: [] } })));
  const read = readSave(save, { content: { id: "campaign", version: 1 }, missions: isCampaignMission });
  assert.equal(read.problem, undefined);
  assert.deepEqual(read.world, JSON.parse(JSON.stringify(w)));
  assert.equal(reasonOf(byId(read.world, "x3")), null);
});
