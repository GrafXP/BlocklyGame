import { COMPILER_VERSION, compile } from "../programming/compiler.js";
import { checkLibrary, prunedLibrary, sourceAt } from "../programming/programs.js";
import { canonicalJson } from "../sim/replay.js";
import { checkWorld } from "../sim/validate.js";
import { SIM_VERSION } from "../sim/world.js";

// A saved game (PLAN.md §10, Persistence): one envelope of plain data, made at a
// tick boundary, holding everything a play needs to go on exactly where it was
// after a reload. Plays are the campaign, a mission replayed on its own, free
// play, and Phase 5's bridge slice (src/ui/session.js), each saved apart.
//
//   { format: "robot-island", schema, sim, compiler, mission, content: { id, version },
//     world, library, checkpoint, progress: { completed: [mission id, …] } }
//
// - schema: SAVE_SCHEMA, the shape of this envelope; sim and compiler: the
//   SIM_VERSION and COMPILER_VERSION that made the world and its programs.
// - mission: the mission being played, or null in free play; content: what the
//   play's worlds are made from (the campaign's island, the slice, free play).
// - world: the world as it stands, with its runtimes, actions and holds.
// - library: the program library (src/programming/programs.js), keeping only
//   the revisions the world or the checkpoint run, and each program's newest.
//   A newer revision than the world runs is an Apply waiting for the next tick;
//   it's applied again when the game goes on (src/ui/session.js).
// - checkpoint: the world at the mission's start, which Start again goes back
//   to (PLAN.md §9).
// - progress: the missions done at least once.
//
// A save is read back only by a game of the same versions: one from another
// version is let go whole, the missions done with it, and the play starts
// afresh (PLAN.md §11, Phase 5); but a save of schema 2 is read, and the session
// keeps no more of a mission's than its progress (src/ui/session.js). Every
// part is checked before the game uses any of it.
//
// Children have saves now, and they're kept (PLAN.md §10, “Saves are kept”):
// a change to SAVE_SCHEMA, SIM_VERSION or COMPILER_VERSION, or to anything else
// checked here, needs a migration for the saves there are, in the same change.
// test/kept-saves.test.js reads saves made by the game they were made with.

export const SAVE_FORMAT = "robot-island";
// 2: a play's save names its content and its mission apart, for the campaign
//    and free play.
// 3: every mission stands alone, its library holding its own programs (decided
//    17 October 2026); in a save of 2 a mission's library holds every mission's
//    before it.
// A new schema needs a migration from this one: children have saves of 3.
export const SAVE_SCHEMA = 3;
const READ_SCHEMAS = [2, SAVE_SCHEMA];

const copy = (value) => JSON.parse(JSON.stringify(value));

// The save of a play of `content` ({ id, version }), at mission `mission` (an
// id, or null).
export function makeSave({ content, mission = null, world, library, checkpoint, progress }) {
  const runs = (id) => [world, checkpoint].flatMap((w) => w.programs.filter((p) => p.id === id).map((p) => p.revision));
  return {
    format: SAVE_FORMAT,
    schema: SAVE_SCHEMA,
    sim: SIM_VERSION,
    compiler: COMPILER_VERSION,
    mission,
    content: { id: content.id, version: content.version },
    world: copy(world),
    library: prunedLibrary(library, runs),
    checkpoint: copy(checkpoint),
    progress: { completed: [...progress.completed] },
  };
}

// Save `save`, read for a play of `content` ({ id, version }) whose missions
// are those `missions(id)` accepts (null: a play without missions). Returns {
// schema, mission, world, library, checkpoint, progress }, or { problem } when it can't
// be used, which names the first part that's wrong: "format", "version"
// (another schema, simulation or compiler), "mission" (another content, another
// version of it, or a mission it hasn't), "library", "world", "checkpoint" or
// "programs" (a world runs something its library's blocks don't compile to),
// "progress".
export function readSave(save, { content, missions = null }) {
  if (!save || typeof save !== "object" || save.format !== SAVE_FORMAT) return { problem: "format" };
  if (!READ_SCHEMAS.includes(save.schema) || save.sim !== SIM_VERSION || save.compiler !== COMPILER_VERSION) return { problem: "version" };
  const ref = { id: content.id, version: content.version };
  if (canonicalJson(save.content) !== canonicalJson(ref)) return { problem: "mission" };
  if (missions ? typeof save.mission !== "string" || !missions(save.mission) : save.mission !== null) return { problem: "mission" };
  const { world, library, checkpoint, progress } = save;
  if (checkLibrary(library).length) return { problem: "library" };
  for (const [name, w] of [
    ["world", world],
    ["checkpoint", checkpoint],
  ]) {
    if (!w || typeof w !== "object" || canonicalJson(w.content) !== canonicalJson(ref) || (w.mission?.id ?? null) !== save.mission) return { problem: name };
    if (checkWorld(w).length) return { problem: name };
  }
  if (checkpoint.tick > world.tick) return { problem: "checkpoint" };
  if (!programsMatch(world, library) || !programsMatch(checkpoint, library)) return { problem: "programs" };
  if (!Array.isArray(progress?.completed) || !progress.completed.every((id) => typeof id === "string")) return { problem: "progress" };
  return { schema: save.schema, mission: save.mission, world, library, checkpoint, progress: { completed: [...progress.completed] } };
}

// Whether every program `world` runs is what its revision's blocks in `library`
// compile to, instruction for instruction (PLAN.md §10: published workspaces are
// compiled again on load). The places a program names aren't checked against
// the island: one can name a building still to be placed (src/campaign.js,
// mission 28), and they don't change what it compiles to.
function programsMatch(world, library) {
  return world.programs.every((p) => {
    const source = sourceAt(library, p.id, p.revision);
    const { program } = source ? compile(source) : {};
    return !!program && canonicalJson({ id: p.id, revision: p.revision, ...program }) === canonicalJson(p);
  });
}
