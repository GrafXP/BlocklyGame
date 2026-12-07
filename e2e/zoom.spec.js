import { test, expect } from "@playwright/test";
import { letsGo, seedCampaign } from "./campaign-seed.js";
import { openDrawer, openMenu } from "./ui.js";

// The page never zooms on a touch screen, whatever it's pinched or double-tapped
// on (index.html, src/style/base.css, src/main.js): children on an iPad zoomed it
// by accident on the menus. The island and the block editor pinch as ever: those
// are their own zooms, not the page's. These test what each part of that asks of
// the browser, not the zoom itself: an automated browser won't zoom a page by a
// pinch, even with its viewport limits taken away, so a test that pinched the
// page would pass with or without them. A real iPad is the only check of that.

const pageScale = (page) => page.evaluate(() => window.visualViewport.scale);

// Every element the browser may still zoom the page on, by its touch-action.
// Safari starts afresh at each element that scrolls, so each has to say it.
const zoomable = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("*")]
      .filter((el) => !/^(none|pan-x pan-y)$/.test(getComputedStyle(el).touchAction))
      .map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute("class") ?? ""}: ${getComputedStyle(el).touchAction}`),
  );

// Whether the page refuses event `type` on element `sel`, with `touches` fingers
// down, as Safari sends them.
const refuses = (page, sel, type, touches = 0) =>
  page.evaluate(
    ([sel, type, touches]) => {
      const e = Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: Array(touches).fill({}) });
      document.querySelector(sel).dispatchEvent(e);
      return e.defaultPrevented;
    },
    [sel, type, touches],
  );

// The campaign at mission 16, past its briefing, with program `editing` open.
async function atMission(page, { editing = false } = {}) {
  await seedCampaign(page, "c2-m016");
  await page.goto("/play?dev");
  await page.waitForFunction(() => window.islandPage && document.querySelector(".tag:not([hidden])"));
  await letsGo(page);
  if (editing) await page.evaluate(() => window.islandPage.open("editor", "c2-m016"));
}

// Two fingers on a touch screen, for Chromium: spread across the middle of `box`.
async function pinchOn(page, box) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const fingers = (apart) => [{ x: x - apart, y, id: 0 }, { x: x + apart, y, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers(30) });
  for (let apart = 40; apart <= 120; apart += 10) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: fingers(apart) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test("nothing on any page lets the browser zoom: not on a menu, nor inside what scrolls", async ({ page }) => {
  await seedCampaign(page, "c2-m016");
  await page.waitForSelector(".home .chapter");
  expect(await zoomable(page), "the title page").toEqual([]);
  await atMission(page);
  await openDrawer(page, "mission");
  await openDrawer(page, "overview");
  await openMenu(page, "settings");
  expect(await zoomable(page), "the island page, with what folds open").toEqual([]);
  await atMission(page, { editing: true });
  expect(await zoomable(page), "the editor").toEqual([]);
});

test("Safari's pinches are refused, wherever they start, and two fingers; one finger still scrolls", async ({ page }) => {
  await seedCampaign(page, "c2-m016");
  await page.waitForSelector(".home .chapter");
  for (const sel of [".home .play", ".missions .chapter li", "body"]) {
    for (const type of ["gesturestart", "gesturechange", "gestureend"]) expect(await refuses(page, sel, type), `${type} on ${sel}`).toBe(true);
    expect(await refuses(page, sel, "touchmove", 2), `two fingers on ${sel}`).toBe(true);
    expect(await refuses(page, sel, "touchmove", 1), `one finger on ${sel}`).toBe(false);
  }
});

test("the viewport asks for no zoom, and none when a field is tapped either", async ({ page }) => {
  await page.goto("/?dev");
  const viewport = await page.locator('meta[name="viewport"]').getAttribute("content");
  expect(viewport).toContain("user-scalable=no");
  expect(viewport).toContain("maximum-scale=1");
});

test("the island and the block editor still pinch: those zooms are their own", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "touch is sent through the Chrome DevTools Protocol");
  await atMission(page);
  const zoom = () => page.evaluate(() => window.islandPage.camera().zoom);
  const before = await zoom();
  await pinchOn(page, await page.locator(".island-stage").boundingBox());
  expect(await zoom()).toBeGreaterThan(before * 1.2);
  expect(await pageScale(page)).toBe(1);

  await page.evaluate(() => window.islandPage.open("editor", "c2-m016"));
  await page.waitForSelector(".code-host .blocklySvg");
  const scale = () => page.evaluate(() => window.islandPage.editor().workspace.scale);
  const small = await scale();
  await pinchOn(page, await page.locator(".code-host").boundingBox());
  expect(await scale()).toBeGreaterThan(small * 1.2);
  expect(await pageScale(page)).toBe(1);
});
