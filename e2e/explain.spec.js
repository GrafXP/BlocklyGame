import { test, expect } from "@playwright/test";
import { letsGo, seedCampaign } from "./campaign-seed.js";
import { program } from "../src/content/missions/write.js";

// Explaining a block (src/ui/explain.js, src/blockly/notes.js), in mission 44,
// where the farm has room on its shelf and no order: “farm needs water” says
// “no order” under its item; tapped, it has a “?” beside it, which opens a card
// of what it does and what it reads, the order none, never true. The block's
// menu explains a toolbox's block too.

const NEEDS = program("c2-m044", (p) =>
  p.workspace(p.start(p.forever(p.when(p.needs("farm", "water"), [p.go("well"), p.pickUp("water"), p.go("farm"), p.unload()])))),
);
const island = (page, fn, arg) => page.evaluate(fn, arg);
const needsId = (page) => island(page, () => window.islandPage.editor().workspace.getAllBlocks(false).find((b) => b.type === "sense_needs").id);
// Where text `words` of block `id` is on the page, of the block itself, not of
// those Blockly draws inside its group (the next ones); with `flyout`, of the
// toolbox's block of type `id`.
const wordsAt = async (page, id, words, flyout = false) => {
  const find = ([b, w, f]) => {
    const ws = window.islandPage.editor().workspace;
    const block = f ? ws.getToolbox().getFlyout().getWorkspace().getTopBlocks(false).find((x) => x.type === b) : ws.getBlockById(b);
    const text = block && [...block.getSvgRoot().querySelectorAll("text")].find((t) => t.closest("g[data-id]")?.dataset.id === block.id && t.textContent.replace(/\s+/g, " ").trim() === w);
    return text ? text.getBoundingClientRect().toJSON() : null;
  };
  await page.waitForFunction(find, [id, words, flyout]);
  return island(page, find, [id, words, flyout]);
};
const shot = (page, name) => (process.env.SHOTS ? page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }) : null);

async function openNeeds(page, mission = "c2-m044") {
  await seedCampaign(page, mission);
  await page.goto("/play?dev");
  await page.waitForFunction(() => window.islandPage);
  await letsGo(page);
  await island(page, (m) => window.islandPage.open("editor", m), mission);
  await page.waitForFunction(() => document.querySelector(".code-host .blocklySvg"));
  await island(page, (s) => window.islandPage.editor().load(s), { ...NEEDS, blocks: JSON.parse(JSON.stringify(NEEDS.blocks).replaceAll("c2-m044", mission)) });
}

// On a tablet, taps: Safari has no click after a touch whose pointer down was
// cancelled, which a mouse's click wouldn't show.
const press = (page, hasTouch, x, y) => (hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
const pressOn = (locator, hasTouch) => (hasTouch ? locator.tap() : locator.click());

test("“farm needs water” says the farm has no order, and its “?” explains it: never true", async ({ page, hasTouch }) => {
  await openNeeds(page);
  const note = page.locator(".code-host .blocklyText.block-note");
  await expect(note).toHaveText("no order");
  await expect(note).toHaveClass(/none/);
  await expect(page.locator(".explain-button")).toBeHidden();

  // Tapped, the block has a “?” to its left, which opens the card below it.
  const id = await needsId(page);
  const box = await island(page, (b) => window.islandPage.editor().workspace.getBlockById(b).pathObject.svgPath.getBoundingClientRect().toJSON(), id);
  const word = await wordsAt(page, id, "needs");
  await press(page, hasTouch, word.x + word.width / 2, word.y + word.height / 2);
  const button = page.getByRole("button", { name: "Explain this block" });
  await expect(button).toBeVisible();
  const at = await button.boundingBox();
  expect(at.x + at.width).toBeLessThanOrEqual(box.x + 1);
  await pressOn(button, hasTouch);
  const card = page.locator(".explain-card");
  await expect(card).toBeVisible();
  await expect(card.locator(".chip")).toHaveText("farm needs water");
  await expect(card.locator(".explain-text")).toContainText("order still needs");
  await expect(card.locator(".explain-facts")).toHaveText("Ordernone");
  await expect(card.locator(".explain-note")).toHaveText("Nothing of this is ordered here, so this is never true.");
  await shot(page, "explain-needs");

  // It closes with its button, or when another block is chosen.
  await pressOn(card.getByRole("button", { name: "Close" }), hasTouch);
  await expect(card).toBeHidden();
  await expect(button).toBeVisible();
  await pressOn(button, hasTouch);
  await expect(card).toBeVisible();
  await press(page, hasTouch, box.x + 40, box.y - 60);
  await expect(card).toBeHidden();

  // The note isn't part of the program: the draft is the blocks alone.
  const draft = await island(page, () => JSON.stringify(window.islandPage.editor().workspace && window.islandPage.library().programs.find((d) => d.id === "c2-m044").draft));
  expect(draft).not.toContain("no order");
});

test("in mission 43, where the farm orders a bucket, the note is its order", async ({ page }) => {
  await openNeeds(page, "c2-m043");
  const note = page.locator(".code-host .blocklyText.block-note");
  await expect(note).toHaveText("order: 1");
  await expect(note).toHaveClass(/order/);
  // Asking of food, which it doesn't order, says so.
  await island(page, () => window.islandPage.editor().workspace.getBlockById("c2-m043-needs").getField("ITEM").setValue("food"));
  await expect(note).toHaveText("no order");
});

test("a block's menu has Explain, for the toolbox's blocks too", async ({ page }) => {
  await openNeeds(page);
  // Mission 44's farm orders nothing; the well isn't a building that orders.
  const id = await needsId(page);
  await island(page, (b) => window.islandPage.editor().workspace.getBlockById(b).getField("PLACE").setValue("well"), id);
  await expect(page.locator(".code-host .blocklyText.block-note")).toHaveText("no order");
  // Explain from the menu, on the robot's Go To.
  const goWords = await wordsAt(page, "c2-m044-go-well", "go to");
  await page.mouse.click(goWords.x + goWords.width / 2, goWords.y + goWords.height / 2, { button: "right" });
  await page.locator(".blocklyContextMenu").getByText("Explain", { exact: true }).click();
  const card = page.locator(".explain-card");
  await expect(card.locator(".chip")).toHaveText("go to well");
  await expect(card.locator(".explain-text")).toHaveText("Walk to a place on the island.");
  await expect(card.locator(".explain-facts")).toHaveCount(0);
  // And on a block in the toolbox.
  await page.getByRole("treeitem", { name: "Sensing" }).click();
  const space = await wordsAt(page, "sense_space", "at", true);
  await page.mouse.click(space.x + space.width / 2, space.y + space.height / 2, { button: "right" });
  await page.locator(".blocklyContextMenu").getByText("Explain", { exact: true }).click();
  await expect(card.locator(".explain-text")).toHaveText("How many more of this the building has room for.");
  await expect(card.locator(".explain-facts")).toBeVisible();
  await shot(page, "explain-toolbox");
});
