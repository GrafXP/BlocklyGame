import { test } from "node:test";
import assert from "node:assert/strict";
import { missionStart, playMission, referenceCommands } from "../src/campaign.js";
import { campaignMission } from "../src/content/missions/campaign.js";
import { advanceWorld } from "../src/sim/world.js";
import { blockFacts, explainMarkup } from "../src/ui/explain.js";

// Explaining a block (src/ui/explain.js): what a block reads on the island now,
// as rows a child can follow to its answer. Missions 43 and 44 are where
// children asked “farm needs water” and couldn't see why it never held.

const node = (type, fields) => ({ id: "b", type, fields, inputs: {}, extra: null, shadow: false });
const rows = (facts) => Object.fromEntries(facts.rows.map((r) => [r.label, r.value]));
const start = (id) => missionStart(campaignMission(id)).world;

test("a Needs of a building with no order says so, and that it's never true (mission 44)", () => {
  const facts = blockFacts(start("c2-m044"), node("sense_needs", { PLACE: "farm", ITEM: "water" }));
  assert.deepEqual(facts.rows, [{ label: "Order", value: "none", kind: "none" }]);
  assert.equal(facts.note, "Nothing of this is ordered here, so this is never true.");
});

test("a Needs of an order follows it: the order, what's there, what's being used, what's coming, and the answer (mission 43)", () => {
  const m = campaignMission("c2-m043");
  const { world, library } = missionStart(m);
  const needs = node("sense_needs", { PLACE: "farm", ITEM: "water" });
  assert.deepEqual(rows(blockFacts(world, needs)), { Order: "1 water", Has: "1 water", "On the way": "0 water", Now: "false ✗" });
  // The farm starts growing, and uses its bucket: it needs one, though it's
  // still on the shelf.
  playMission(world, referenceCommands(world, library, m), 2);
  assert.deepEqual(rows(blockFacts(world, needs)), { Order: "1 water", Has: "0 water", "Being used": "1 water", "On the way": "0 water", Now: "true ✓" });
  assert.equal(blockFacts(world, needs).rows.at(-1).kind, "true");
  assert.equal(blockFacts(world, node("sense_needs", { PLACE: "farm", ITEM: "food" })).note, "Nothing of this is ordered here, so this is never true.");
});

test("Space and How many read the shelf; Supply its building's order; a block that reads nothing there, or a place that isn't, has no rows", () => {
  const world = start("c2-m044");
  assert.deepEqual(rows(blockFacts(world, node("sense_space", { ITEM: "water", PLACE: "farm" }))), { "Shelf holds": "2 water", Has: "2 water", "Being unloaded": "0 water", Now: "0" });
  advanceWorld(world, []);
  assert.deepEqual(rows(blockFacts(world, node("sense_stock", { ITEM: "water", PLACE: "farm" }))), { Now: "2" }, "what's in use is still there");
  assert.equal(blockFacts(world, node("robot_supply", { PLACE: "farm" })).note, "This building orders nothing, so Supply brings nothing.");
  const station = start("c2-m042");
  assert.deepEqual(rows(blockFacts(station, node("robot_supply", { PLACE: "station" }))), { Order: "1 water, 2 food", "Still needs": "1 water, 2 food" });
  assert.equal(blockFacts(world, node("robot_go_to", { PLACE: "farm" })), null);
  assert.equal(blockFacts(world, node("sense_needs", { PLACE: "moon", ITEM: "water" })), null);
  assert.equal(blockFacts(null, node("sense_needs", { PLACE: "farm", ITEM: "water" })), null);
});

test("the card shows the chip, what the block does, its rows and what they mean, its words escaped", () => {
  const html = explainMarkup({ chip: "<span class=chip>farm needs water</span>", text: "True <while> …", facts: { rows: [{ label: "Order", value: "none", kind: "none" }], note: "Never true." } });
  assert.match(html, /<span class=chip>farm needs water<\/span>/);
  assert.match(html, /True &lt;while&gt; …/);
  assert.match(html, /<div class="none"><dt>Order<\/dt><dd>none<\/dd><\/div>/);
  assert.match(html, /<p class="explain-note">Never true\.<\/p>/);
  assert.match(html, /data-explain="close"/);
  assert.doesNotMatch(explainMarkup({ chip: "", text: "", facts: null }), /explain-facts|explain-note|explain-text/);
});
