import { missionStart } from "../src/campaign.js";
import { CAMPAIGN, campaignMission } from "../src/content/missions/campaign.js";
import { missionById } from "../src/content/missions/index.js";
import { loadMessages, translate } from "../src/i18n/index.js";
import { wordStarter } from "../src/programming/programs.js";
import { makeSave } from "../src/storage/saves.js";

// Helpers for the browser tests of the campaign (not tests themselves).

// The campaign saved on the device at the start of mission `id`, every mission
// before it done, and `id` too with `done`, as if the player had played that
// far: built in node, put into the page's localStorage, which is cleared first.
// The page is the title page afterwards, in `query`'s language, the names in
// its starters worded in that language, as the game words them.
export async function seedCampaign(page, id, { done = false, query = "" } = {}) {
  const mission = campaignMission(id);
  const code = /[?&]lang=([\w-]+)/.exec(query)?.[1] ?? "en";
  const { ui } = await loadMessages(code);
  const word = (name) => translate(ui, code === "pseudo" ? "en" : code, name.key, name.params);
  const { world, library } = missionStart(mission, { word });
  const completed = CAMPAIGN.slice(0, CAMPAIGN.indexOf(mission) + (done ? 1 : 0)).map((m) => m.id);
  const save = makeSave({ content: { id: "campaign", version: 1 }, mission: id, world, library, checkpoint: world, progress: { completed } });
  await page.goto(`/?dev${query}`);
  await page.evaluate((text) => {
    localStorage.clear();
    localStorage.setItem("robot-island:save.campaign", text);
  }, JSON.stringify(save));
  await page.goto(`/?dev${query}`);
}

// Goes past the mission's briefing, if it's showing, as Let's go does
// (src/ui/mission-overlays.js).
export async function letsGo(page) {
  if ((await page.evaluate(() => window.islandPage?.overlay())) === "briefing") await page.locator('.briefing [data-overlay="go"]').click();
}

// Solves the mission the island page shows, of either campaign, as a player
// would: past its briefing, each program its reference changes loaded into the
// editor and applied, then its choices made, and steps until it's done.
// Returns the step it was done at.
export async function solveMission(page) {
  await letsGo(page);
  const id = await page.evaluate(() => window.islandPage.play().mission.id);
  const { reference } = missionById(id);
  // Its names worded in the page's language, as “Show me the whole program”
  // words them.
  const lang = await page.evaluate(() => document.documentElement.lang);
  const code = lang === "en-XA" ? "pseudo" : lang;
  const { ui } = await loadMessages(code);
  const word = (name) => translate(ui, code === "pseudo" ? "en" : code, name.key, name.params);
  for (const [program, source] of Object.entries(reference.programs ?? {})) {
    const has = await page.evaluate((p) => window.islandPage.library().programs.some((d) => d.id === p), program);
    if (!has) continue;
    await page.evaluate((p) => window.islandPage.open("editor", p), program);
    await page.evaluate((s) => window.islandPage.editor().load(s), wordStarter(source, word));
    await page.waitForTimeout(400); // the editor saves its draft
    await page.locator('[data-code="apply"]').click();
  }
  await page.evaluate(() => window.islandPage.close());
  await page.evaluate((commands) => window.islandPage.choose(commands), reference.commands ?? []);
  return page.evaluate(() => {
    const game = window.islandPage.game;
    while (game.world.mission.done === null && game.world.tick < 3000) game.step();
    return game.world.mission.done;
  });
}
