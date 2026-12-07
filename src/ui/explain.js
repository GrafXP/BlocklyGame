import { t } from "../i18n/index.js";
import { ITEMS } from "../sim/entities.js";
import { available, count, room } from "../sim/inventory.js";
import { incoming, needs } from "../sim/supply.js";
import { thing } from "../sim/things.js";
import { amount, amounts } from "./describe.js";
import { esc } from "./dom.js";
import { iconButton } from "./icons.js";

// Explaining a block (decided 7 December 2026): a child who taps a block in the
// editor gets a “?” beside it, and tapping that opens a card: the block as a
// chip, what it does (its tooltip, which a tablet never shows), and, for a
// block that reads the island, what it reads there now, as rows. “Farm needs
// water” shows the farm's order, what it has, what's in use and on its way,
// and so whether it's true; a farm with no order says so, and that it's never
// true. Long-pressing or right-clicking a block, in the toolbox too, has
// Explain in its menu.

// What block `node` (a normalized tree's, src/programming/adapter.js) reads on
// `world` now: { rows: [{ label, value, kind? }], note? }, with `note` what that
// means when it needs saying; or null, for a block that reads nothing there, or
// a place that isn't on the island. A row's `kind` is "true" or "false" for an
// answer, "none" for an order there isn't.
export function blockFacts(world, node) {
  const place = world && typeof node?.fields.PLACE === "string" ? thing(world, node.fields.PLACE) : null;
  if (!place) return null;
  const item = typeof node.fields.ITEM === "string" && ITEMS.includes(node.fields.ITEM) ? node.fields.ITEM : null;
  const store = place.store;
  const order = { label: t("explain.order") };
  switch (node.type) {
    // Needs is the order, less what's there and not in use, less what's coming
    // (src/sim/supply.js): each a row, so the answer can be followed.
    case "sense_needs": {
      if (!item || !store) return null;
      const want = place.order?.[item] ?? 0;
      if (!want) return { rows: [{ ...order, value: t("explain.none"), kind: "none" }], note: t("explain.needs.never") };
      const used = (store.out[item] ?? 0) > 0 ? [{ label: t("explain.used"), value: amount(item, store.out[item]) }] : [];
      const yes = needs(world, place, item) > 0;
      return {
        rows: [
          { ...order, value: amount(item, want) },
          { label: t("explain.has"), value: amount(item, available(store, item)) },
          ...used,
          { label: t("explain.coming"), value: amount(item, incoming(world, place, item)) },
          { label: t("explain.now"), value: t(yes ? "explain.true" : "explain.false"), kind: String(yes) },
        ],
      };
    }
    // Space is the shelf, less what's on it, less the room promised to what's
    // arriving (src/sim/inventory.js).
    case "sense_space": {
      if (!item || !store?.caps) return null;
      return {
        rows: [
          { label: t("explain.holds"), value: amount(item, store.caps[item] ?? 0) },
          { label: t("explain.has"), value: amount(item, count(store, item)) },
          { label: t("explain.arriving"), value: amount(item, store.in[item] ?? 0) },
          { label: t("explain.now"), value: String(Math.max(0, room(store, item))) },
        ],
      };
    }
    case "sense_stock":
      if (!item || !store) return null;
      return { rows: [{ label: t("explain.now"), value: String(count(store, item)) }] };
    // Supply brings what the order still needs: nothing, with no order.
    case "robot_supply": {
      if (place.kind !== "building") return null;
      if (!place.order) return { rows: [{ ...order, value: t("explain.none"), kind: "none" }], note: t("explain.supply.never") };
      const still = Object.fromEntries(ITEMS.map((i) => [i, needs(world, place, i)]));
      return {
        rows: [
          { ...order, value: amounts(place.order) },
          { label: t("explain.still"), value: amounts(still) },
        ],
      };
    }
    default:
      return null;
  }
}

// The card's markup: the block's chip, what it does, and what it reads now.
export function explainMarkup({ chip, text, facts }) {
  const rows = facts?.rows.length
    ? `<dl class="explain-facts">${facts.rows.map((r) => `<div${r.kind ? ` class="${r.kind}"` : ""}><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join("")}</dl>`
    : "";
  return (
    `<div class="explain-head">${chip}${iconButton("close", t("explain.close"), { attrs: `data-explain="close"` })}</div>` +
    (text ? `<p class="explain-text">${esc(text)}</p>` : "") +
    rows +
    (facts?.note ? `<p class="explain-note">${esc(facts.note)}</p>` : "")
  );
}

const BUTTON = 32; // the “?”'s size, in px: big enough for a finger
const GAP = 6;

const explainers = new WeakMap(); // workspace → its explainer, for the block menu

// The “?” and the card over editor `editor` (src/blockly/workspace.js) inside
// `host`, the element the workspace fills. `explain(block)` gives a block's
// { chip, text, facts } (explainMarkup); `refresh()` draws an open card again,
// as the world moves on.
//
// The card stays open on its block until it's closed, another block is
// chosen, or the workspace's ground is tapped: not when the block stops being
// Blockly's selected one, as it does when the focus leaves the workspace for
// the card. The “?” stays by the block the card explains.
export function createExplainer(host, editor, Blockly, { explain }) {
  const { workspace } = editor;
  registerMenu(Blockly);
  const layer = document.createElement("div");
  layer.className = "block-explain";
  layer.innerHTML =
    `<button type="button" class="button icon explain-button" data-explain="open" aria-label="${esc(t("explain.button"))}" title="${esc(t("explain.button"))}" hidden>?</button>` +
    `<section class="explain-card" aria-live="polite" hidden></section>`;
  host.appendChild(layer);
  const button = layer.querySelector(".explain-button");
  const card = layer.querySelector(".explain-card");

  let selected = null; // the block chosen in the workspace
  let open = null; // the block the card explains
  let shownFor = null; // the markup the card holds
  let dragging = false;
  let frame = 0;
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(draw);
  };

  const area = () => workspace.getMetricsManager().getAbsoluteMetrics();
  function boxOf(block, origin) {
    const path = block?.pathObject?.svgPath;
    if (!path || !block.rendered || block.isDisposed?.()) return null;
    const r = path.getBoundingClientRect();
    if (!r.width) return null;
    const statement = block.inputList.find((input) => input.type === Blockly.inputs.inputTypes.STATEMENT);
    const row = statement ? statement.connection.getOffsetInBlock().y * block.workspace.scale : r.height;
    return { x: r.left - origin.left, y: r.top - origin.top, width: r.width, row: Math.min(row, r.height) };
  }

  function draw() {
    cancelAnimationFrame(frame);
    frame = 0;
    const origin = layer.getBoundingClientRect();
    const { left, top } = area();
    if (open?.isDisposed?.()) open = null;
    // The “?” is by the block chosen, or else the one explained.
    const anchor = selected ?? (open?.workspace === workspace ? open : null);
    const box = anchor && !dragging ? boxOf(anchor, origin) : null;
    const seen = box && box.y + box.row > top && box.y < origin.height && box.x + box.width > left && box.x < origin.width;
    button.hidden = !seen;
    if (seen) {
      button.style.left = `${Math.max(left + 2, box.x - BUTTON - GAP)}px`;
      button.style.top = `${Math.max(top + 2, box.y + (box.row - BUTTON) / 2)}px`;
    }
    card.hidden = !open;
    if (!open) return;
    const markup = explainMarkup(explain(open));
    if (markup !== shownFor) {
      card.innerHTML = markup;
      shownFor = markup;
    }
    // Below the block, or above it where there's no room; a toolbox block's
    // card waits at the bottom of the workspace, the toolbox's flyout over its
    // left.
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    const at = open.workspace === workspace ? boxOf(open, origin) : null;
    let x = origin.width - width - GAP;
    let y = origin.height - height - GAP;
    if (at) {
      x = at.x;
      y = at.y + at.row + GAP;
      if (y + height > origin.height - GAP && at.y - height - GAP > top) y = at.y - height - GAP;
    }
    card.style.left = `${Math.max(left + GAP, Math.min(x, origin.width - width - GAP))}px`;
    card.style.top = `${Math.max(top + GAP, Math.min(y, origin.height - height - GAP))}px`;
    if (dragging) schedule();
  }

  const onChange = (e) => {
    if (e.type === Blockly.Events.SELECTED) {
      selected = e.newElementId ? workspace.getBlockById(e.newElementId) : null;
      if (selected && open && open !== selected) open = null;
    }
    if (e.type === Blockly.Events.BLOCK_DRAG) dragging = e.isStart;
    if (e.type === Blockly.Events.CLICK && e.targetType === "workspace") open = null;
    schedule();
  };
  workspace.addChangeListener(onChange);
  const ro = new ResizeObserver(schedule);
  ro.observe(host);
  // Clicking the “?” or the card keeps the block chosen: a mouse down there
  // takes no focus from the workspace. Not a pointer down: Safari has no click
  // after a touch whose pointer down was cancelled.
  const onDown = (e) => {
    if (e.target.closest("button")) e.preventDefault();
  };
  layer.addEventListener("mousedown", onDown);
  const onClick = (e) => {
    const act = e.target.closest("[data-explain]")?.dataset.explain;
    const anchor = selected ?? (open?.workspace === workspace ? open : null);
    if (act === "open") open = open && open === anchor ? null : anchor;
    else if (act === "close") open = null;
    else return;
    draw();
  };
  layer.addEventListener("click", onClick);

  const explainer = {
    // Opens the card on `block`, of the workspace or its toolbox.
    open(block) {
      if (block.workspace === workspace) selected = block;
      open = block;
      draw();
    },
    refresh: schedule,
    // What the card shows, for tests: the block it explains and its words.
    shown: () => (open && !card.hidden ? { block: open.id, text: card.textContent } : null),
    dispose() {
      cancelAnimationFrame(frame);
      ro.disconnect();
      workspace.removeChangeListener(onChange);
      layer.removeEventListener("click", onClick);
      layer.removeEventListener("mousedown", onDown);
      layer.remove();
      explainers.delete(workspace);
    },
  };
  explainers.set(workspace, explainer);
  return explainer;
}

// Explain, in every block's menu: of the workspace's blocks, and the toolbox's,
// which are on a workspace of their own that names the editor's.
let registered = false;
function registerMenu(Blockly) {
  if (registered) return;
  registered = true;
  const explainerOf = (block) => explainers.get(block.workspace) ?? (block.workspace.targetWorkspace && explainers.get(block.workspace.targetWorkspace)) ?? null;
  Blockly.ContextMenuRegistry.registry.register({
    id: "game_explain",
    scopeType: Blockly.ContextMenuRegistry.ScopeType.BLOCK,
    displayText: () => t("explain.menu"),
    preconditionFn: (scope) => (scope.block && explainerOf(scope.block) ? "enabled" : "hidden"),
    callback: (scope) => explainerOf(scope.block)?.open(scope.block),
    weight: -10,
  });
}
