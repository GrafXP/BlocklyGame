import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { letsGo, solveMission } from "./campaign-seed.js";

// A child's saved game in the real game, on the device's own storage: a save
// made by the game as of commit a745764 (test/fixtures/README.md), opened after
// an update. test/kept-saves.test.js checks every part of these; this checks
// that the page opens on them.

const fixture = (name) => readFileSync(new URL(`../test/fixtures/saves/${name}.json`, import.meta.url), "utf8");

// A device holding the campaign saved as `name`, on the title page.
async function deviceWith(page, name) {
  await page.goto("/?dev");
  await page.evaluate((text) => {
    localStorage.clear();
    localStorage.setItem("robot-island:save.campaign", text);
  }, fixture(name));
  await page.goto("/?dev");
  await page.waitForSelector(".home .chapter");
}

const opened = (page) => page.waitForFunction(() => window.islandPage && document.querySelector(".tag:not([hidden])"));

test("a child past mission 30 finds their game where it was, plays on, gets the free level next, and comes back", async ({ page }) => {
  await deviceWith(page, "campaign-m040-running");
  await expect(page.locator(".home .play")).toHaveText(/^Mission 40: /);
  await expect(page.locator(".missions .chapter li.done")).toHaveCount(39);
  await page.locator(".home .play").click();
  await opened(page);
  expect(await page.evaluate(() => window.islandPage.game.world.tick), "the step it was saved at").toBe(12);
  await expect(page.locator(".briefing")).toBeHidden();
  await expect(page.locator(".mission-notice")).toBeHidden();

  // Its programs were written before it was saved: they just go on.
  await page.evaluate(() => {
    const { game } = window.islandPage;
    while (game.world.mission.done === null && game.world.tick < 3000) game.step();
  });
  await page.locator(".win").getByRole("button", { name: "Next mission" }).click();
  await opened(page);
  await expect(page.locator(".briefing h2")).toHaveText("Your Own Factory");
  await solveMission(page);
  await page.locator(".win").getByRole("button", { name: "Next mission" }).click();
  await opened(page);
  expect(await page.evaluate(() => window.islandPage.play().mission.id)).toBe("c2-m041");
  await letsGo(page);
  await page.getByRole("link", { name: "Home" }).click();
  await expect(page.locator(".missions .chapter li.done")).toHaveCount(41);
});

test("a child who had finished the campaign keeps every star, and has the free level to play", async ({ page }) => {
  await deviceWith(page, "campaign-m070-done");
  await expect(page.locator(".home .play")).toHaveText("Your Own Factory");
  await expect(page.locator(".missions .chapter li.done")).toHaveCount(70);
  await expect(page.locator(".missions .chapter li.current")).toHaveText("Your Own FactoryYou're here");
});
