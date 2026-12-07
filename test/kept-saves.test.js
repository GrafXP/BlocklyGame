import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { campaignMission } from "../src/content/missions/campaign.js";
import { programDoc, setDraft } from "../src/programming/programs.js";
import { stateHash } from "../src/sim/replay.js";

// The saves children have on their devices (PLAN.md §10, “Saves are kept”): each
// fixture here was made by the game itself as of commit a745764, which played the
// whole campaign from mission 1 and saved along the way (test/fixtures/README.md).
// Whatever changes in the game, these go on where they were, with nothing lost.
//
// If one of these fails, a change would take children's games away. Don't record
// the fixtures again: they stand for saves that can't be recorded again. Change
// the game so they still read, or write a migration for them.

function memoryStorage() {
  const items = new Map();
  return { items, getItem: (k) => (items.has(k) ? items.get(k) : null), setItem: (k, v) => items.set(k, String(v)), removeItem: (k) => items.delete(k) };
}
const fixture = (name) => readFileSync(new URL(`./fixtures/saves/${name}.json`, import.meta.url), "utf8");
const KEY = (play) => `robot-island:save.${play}`;

let reloads = 0;
// A device holding `saves` ({ play: fixture }) as the game opens on it: `fn` gets
// the session, fresh, as after an update.
async function device(saves, fn) {
  globalThis.localStorage = memoryStorage();
  try {
    for (const [play, name] of Object.entries(saves)) globalThis.localStorage.setItem(KEY(play), fixture(name));
    await fn(await import(`../src/ui/session.js?kept=${++reloads}`));
  } finally {
    delete globalThis.localStorage;
  }
}

// The mission `play` is at, solved through the session, as the editor and the
// player's choices would, and on to the next. Returns the mission it goes on to.
function solveAndGoOn(session, play) {
  const m = play.mission;
  const library = session.currentLibrary();
  for (const [id, source] of Object.entries(m.reference.programs ?? {})) {
    if (!programDoc(library, id)) continue;
    setDraft(library, id, source);
    assert.ok(session.applyProgram(id).command, `${m.id}: ${id} applies`);
  }
  for (const c of m.reference.commands ?? []) session.choose([c]);
  while (play.game.world.mission.done === null) {
    assert.ok(play.game.world.tick < m.steps * 2, `${m.id} done`);
    play.game.step();
  }
  session.savePlay();
  session.nextCampaignMission();
  return session.usePlay("campaign").mission.id;
}

// That `play` holds what save `saved` held: its step, world, programs and progress.
function assertWhole(session, play, saved, what) {
  assert.equal(play.notice, null, `${what}: not let go`);
  assert.equal(play.mission?.id ?? null, saved.mission, `${what}: its mission`);
  assert.equal(play.game.world.tick, saved.world.tick, `${what}: its step`);
  assert.equal(stateHash(play.game.world), stateHash(saved.world), `${what}: its world`);
  const revisions = (library) => library.programs.map((d) => [d.id, d.published.at(-1).revision]);
  assert.deepEqual(revisions(session.currentLibrary()), revisions(saved.library), `${what}: its programs`);
  assert.deepEqual(play.progress.completed, saved.progress.completed, `${what}: the missions done`);
}

test("a campaign saved mid-mission goes on where it was: the same mission, step, world, programs and missions done", async () => {
  for (const name of ["campaign-m031-running", "campaign-m040-running"]) {
    const saved = JSON.parse(fixture(name));
    assert.ok(saved.world.tick > 0 && saved.world.mission.done === null, `${name} is mid-mission`);
    await device({ campaign: name }, (session) => {
      const home = session.campaignStatus();
      assert.deepEqual([home.mission.id, home.done, home.tick], [saved.mission, false, saved.world.tick], `${name}: the title page goes on with it`);
      assertWhole(session, session.usePlay("campaign"), saved, name);
    });
  }
});

test("free play and a mission played again keep their saves too, beside the campaign's", async () => {
  await device({ campaign: "campaign-m040-running", replay: "replay-m010-running", free: "free-running" }, (session) => {
    assertWhole(session, session.usePlay("free"), JSON.parse(fixture("free-running")), "free play");
    assertWhole(session, session.usePlay("replay", { mission: "c2-m010" }), JSON.parse(fixture("replay-m010-running")), "the replay");
    assertWhole(session, session.usePlay("campaign"), JSON.parse(fixture("campaign-m040-running")), "the campaign");
    const open = session.unlocked();
    assert.deepEqual([open.free, open.sandbox], [true, true], "what they opened stays open");
  });
});

test("saving again keeps everything: a game read and saved is the same game", async () => {
  const saved = JSON.parse(fixture("campaign-m040-running"));
  await device({ campaign: "campaign-m040-running" }, async (session) => {
    session.usePlay("campaign");
    session.savePlay();
    const again = await import(`../src/ui/session.js?kept=${++reloads}`);
    assertWhole(again, again.usePlay("campaign"), saved, "saved again");
  });
});

test("a campaign saved with mission 30 done goes on to the free level, then to 31", async () => {
  await device({ campaign: "campaign-m030-done" }, (session) => {
    assert.equal(session.campaignStatus().mission.id, "c2-p01", "the title page offers it");
    const play = session.usePlay("campaign");
    assert.equal(play.mission.id, "c2-p01");
    assert.ok(play.progress.completed.includes("c2-m030"), "mission 30 counts as done");
    assert.equal(solveAndGoOn(session, play), "c2-m031");
  });
});

test("a child already past mission 30 keeps going, gets the free level next, and comes back to where they were", async () => {
  await device({ campaign: "campaign-m040-running" }, (session) => {
    const before = [...session.usePlay("campaign").progress.completed];
    assert.equal(solveAndGoOn(session, session.usePlay("campaign")), "c2-p01", "after the mission it's on");
    assert.equal(solveAndGoOn(session, session.usePlay("campaign")), "c2-m041", "and on from where it was");
    const { completed } = session.campaignStatus();
    for (const id of [...before, "c2-m040", "c2-p01"]) assert.ok(completed.includes(id), `${id} stays done`);
  });
  await device({ campaign: "campaign-m031-running" }, (session) => {
    assert.equal(solveAndGoOn(session, session.usePlay("campaign")), "c2-p01");
    assert.equal(solveAndGoOn(session, session.usePlay("campaign")), "c2-m032");
  });
});

test("a child who had finished the campaign has the free level to play, every mission still done", async () => {
  const saved = JSON.parse(fixture("campaign-m070-done"));
  await device({ campaign: "campaign-m070-done" }, (session) => {
    const home = session.campaignStatus();
    assert.equal(home.mission.id, "c2-p01");
    assert.ok(saved.progress.completed.every((id) => home.completed.includes(id)));
    assert.ok(home.completed.includes("c2-m070"), "the last one too");
    assert.equal(session.usePlay("campaign").mission.id, "c2-p01");
  });
});

test("every fixture says the version it was made by, so that a change to those has to reckon with them", () => {
  for (const name of ["campaign-m030-done", "campaign-m031-running", "campaign-m040-running", "campaign-m070-done", "replay-m010-running", "free-running"]) {
    const { format, schema, sim, compiler, content, mission } = JSON.parse(fixture(name));
    assert.deepEqual([format, schema, sim, compiler], ["robot-island", 3, 11, 2], name);
    assert.deepEqual(Object.keys(content), ["id", "version"], name);
    if (mission) assert.ok(campaignMission(mission), `${name}: mission ${mission} is still there`);
  }
});
