import * as THREE from "three";
import { ITEMS, TYPES } from "../sim/entities.js";
import { thingsKey } from "../sim/things.js";
import { BUILDINGS, rivalPennant } from "./buildings.js";
import { TOP, areaCentre, facing, headingOf, pointAt, sharedSpots, topOf } from "./grid.js";
import { identityOf } from "./identity.js";
import { createMaterials, createRobot, named } from "./models.js";
import { robotPose } from "./pose.js";
import { createBerries, createCrossing, createFlag, createGrove, createLanding, createMine, createQuarry, createSpring, itemGeometry, itemMaterial } from "./resources.js";
import { createMarks } from "./selection.js";
import { createStage } from "./stage.js";
import { createTerrain } from "./terrain.js";
import { light } from "./view.js";

// The island in 3D (PLAN.md §4, §6, §11 Phase 3), drawn from a world: its ground
// and water, buildings, deposits and robots, every store's items, and marks for
// what's selected. It reads the world and never changes it. Robots are drawn
// where their committed actions put them, `alpha` of the way to the next tick
// (render/pose.js), so play is smooth and a paused world shows exactly what it
// holds; everything that moves is worked out from ticks, not from the page clock,
// except the camera turning and a robot turning to face its way.
//
// It draws only when something has changed: the world, the camera, the
// selection, or the pointer over something. A building placed, or a site that
// has become its building, gets its model at once. While the player places a
// building, its plan is drawn where it would go (showPlan): its footprint, in
// green where it fits and red where it doesn't, and its front.

const NODES = { grove: createGrove, quarry: createQuarry, spring: createSpring, berries: createBerries, mine: createMine, flag: createFlag, crossing: createCrossing, landing: createLanding };
const ROBOT_SCALE = 0.5; // the robot model is two cells high at scale 1
const TURN_RATE = 12; // how quickly a robot turns to face its way, a second

// The island's camera: the whole island in view, from the south-east, a little
// to the left of the middle, clear of the inspector on the right.
const HOME = { x: 3, z: -1, zoom: 1, turn: 0 };
const FIRST_FRAME = { view: 28, bounds: 18, home: HOME, shadow: 22 };

// The camera's frame for an island of `terrain`'s size: the first island's as
// it always was; a larger one, the wide island (src/content/missions/wide.js),
// seen from a little further, looking at the west, the player's, with the
// middle beside it, and room to pan to its edges.
export function frameFor({ width, height }) {
  if (width <= 32 && height <= 32) return FIRST_FRAME;
  const half = Math.ceil(Math.max(width, height) / 2);
  return { view: Math.round(Math.max(28, height * 0.75)), bounds: half + 2, home: { x: -Math.round(width / 4), z: -1, zoom: 1, turn: 0 }, shadow: half + 4 };
}

// A robot, with a box round it to tap, larger than it is, and two places in its
// basket for what it carries; its shield's segments over its head, lit while
// it has them (src/sim/combat.js); and the pulse it sends, which flies from it
// to its target while it fires, in the island's frame, not the robot's.
function robotModel(m, robot, colour, layer) {
  const group = named(createRobot(m, { colour, kind: robot.type, rival: robot.side === "opponent" }), robot.id, robot.name);
  group.scale.setScalar(ROBOT_SCALE);
  const target = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 1.8), m.blueprint);
  target.position.y = 1.3;
  target.visible = false; // never drawn, but rays still find it
  group.add(target);
  const slots = [-0.2, 0.2].map((x) => {
    const slot = new THREE.Mesh(itemGeometry("wood"), m.log);
    slot.position.set(x, 1.28, -0.7);
    slot.scale.setScalar(1 / ROBOT_SCALE);
    slot.castShadow = true;
    slot.visible = false;
    group.add(slot);
    return slot;
  });
  const whole = TYPES[robot.type].shield;
  const segments = Array.from({ length: whole }, (_, i) => {
    const seg = new THREE.Mesh(SEGMENT, m.shieldOn);
    seg.position.set((i - (whole - 1) / 2) * 0.3, 2.7, 0);
    seg.visible = false;
    group.add(seg);
    return seg;
  });
  const pulse = new THREE.Mesh(PULSE, m.pulse);
  pulse.visible = false;
  layer.add(pulse);
  return { group, top: 1.35, slots, segments, pulse, heading: 0 };
}
const SEGMENT = new THREE.BoxGeometry(0.22, 0.16, 0.22);
const PULSE = new THREE.IcosahedronGeometry(0.12, 0);

export function createIslandView(container, { quality = "high" } = {}) {
  const stage = createStage(container, { view: FIRST_FRAME.view, bounds: FIRST_FRAME.bounds, home: HOME, quality });
  const { scene } = stage;
  const m = createMaterials();
  light(stage, "day", m.eye);
  stage.sun.position.set(-14, 26, 16);
  const shadowOver = (size) => {
    Object.assign(stage.sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 90 + size });
    stage.sun.shadow.camera.updateProjectionMatrix();
  };
  shadowOver(FIRST_FRAME.shadow);
  // The frame the camera has, for an island of this size ("32x32"); null until
  // the first world, whose frame keeps the camera the page handed on, if it
  // handed one on (restoreCamera); else the camera goes to the frame's home.
  let framed = null;
  let restored = false;
  function frameWorld(w) {
    const size = `${w.terrain.width}x${w.terrain.height}`;
    if (size === framed) return;
    const frame = frameFor(w.terrain);
    if (framed !== null || frame !== FIRST_FRAME) stage.setFrame(frame, { keep: framed === null && restored });
    shadowOver(frame.shadow);
    framed = size;
  }

  const terrain = createTerrain(m);
  scene.add(terrain.group);
  const marks = createMarks();
  scene.add(marks.group);
  const things = new Map(); // id → { group, top, update?, slots?, heading }
  const layer = new THREE.Group();
  scene.add(layer);

  let world = null;
  let built = ""; // thingsKey of the world the models are for
  let selected = null;
  let hover = null;
  let drawn = { tick: -1, alpha: -1 };
  let last = 0;

  // The models for every thing in world `w`, once per world. A building with a
  // shield has its segments over it; a rival's, a pennant.
  function build(w) {
    frameWorld(w);
    // Geometry shared between models is uploaded again when it's next drawn.
    layer.traverse((o) => {
      o.geometry?.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    layer.clear();
    things.clear();
    const { terrain: ground } = w;
    for (const t of [...w.entities, ...w.nodes]) {
      let model;
      if (t.kind === "robot") model = robotModel(m, t, identityOf(w, t.id).colour, layer);
      else {
        const make = BUILDINGS[t.type] ?? NODES[t.type];
        if (!make) continue;
        const { angle, across, deep } = facing(ground, t);
        model = make(m, { across, deep, caps: t.store.caps ?? {} });
        named(model.group, t.id, t.name);
        const { x, z } = areaCentre(ground, t.area);
        model.group.position.set(x, topOf(ground, t.access[0]) ?? TOP.grass, z);
        model.group.rotation.y = angle;
        if (t.side === "opponent") model.group.add(rivalPennant(m, { across, deep }));
        if (t.kind === "building" && t.shieldMax) {
          model.segments = Array.from({ length: t.shieldMax }, (_, i) => {
            const seg = new THREE.Mesh(SEGMENT, m.shieldOn);
            seg.scale.setScalar(1.3);
            seg.position.set((i - (t.shieldMax - 1) / 2) * 0.34, model.top + 0.35, 0);
            model.group.add(seg);
            return seg;
          });
          model.top += 0.5;
        }
      }
      things.set(t.id, model);
      layer.add(model.group);
    }
    world = w;
    built = thingsKey(w);
    drawn = { tick: -1, alpha: -1 };
  }

  // The floor rays find to say which cell is under the pointer: never drawn.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), m.blueprint);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = TOP.grass;
  floor.visible = false;
  scene.add(floor);

  // A building's plan, while it's being placed.
  const plan = new THREE.Group();
  scene.add(plan);
  const planLook = {
    ok: new THREE.MeshBasicMaterial({ color: 0x2f9e5b, transparent: true, opacity: 0.55, depthWrite: false }),
    bad: new THREE.MeshBasicMaterial({ color: 0xd64545, transparent: true, opacity: 0.55, depthWrite: false }),
    front: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }),
    plot: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4, depthWrite: false }),
  };
  const planBlock = new THREE.BoxGeometry(0.94, 0.5, 0.94);
  const planTile = new THREE.BoxGeometry(0.7, 0.04, 0.7);

  // Where robot `r` is drawn, at `alpha` of the way to the next tick.
  function placeRobot(w, r, alpha, spots, dt, running) {
    const model = things.get(r.id);
    const pose = robotPose(w, r, alpha);
    const { x, z } = pointAt(w.terrain, pose.x, pose.z);
    const spot = spots.get(r.id) ?? { x: 0, z: 0 };
    const cell = Math.round(pose.z) * w.terrain.width + Math.round(pose.x);
    let y = topOf(w.terrain, cell) ?? TOP.grass;
    const a = r.action;
    const t = w.tick + alpha;
    if (a && !["move", "wait", "watch", "reboot"].includes(a.type)) y += 0.05 * Math.abs(Math.sin(((t - a.start) / (a.end - a.start)) * Math.PI * 3));
    model.group.position.set(x + spot.x, y, z + spot.z);
    // Rebooting: slumped to one side, coming upright as it starts up again.
    model.group.rotation.z = a?.type === "reboot" ? 0.45 * (1 - Math.min(1, (t - a.start) / (a.end - a.start))) : 0;
    // Its shield: shown on a guard, and on any robot that has lost some.
    const whole = model.segments.length;
    const shown = r.type !== "helper" || r.shield < whole;
    model.segments.forEach((seg, i) => {
      seg.visible = shown;
      seg.material = i < r.shield ? m.shieldOn : m.shieldOff;
    });
    // Facing its way: turning there smoothly while playing, at once when paused.
    const heading = headingOf(w, r);
    if (heading !== null) {
      const turn = Math.atan2(Math.sin(heading - model.heading), Math.cos(heading - model.heading));
      model.heading += running ? turn * Math.min(1, dt * TURN_RATE) : turn;
    }
    model.group.rotation.y = model.heading;
    if (a?.type === "move") for (const wheel of model.group.userData.wheels) wheel.rotation.x = (t - a.start) * 1.4;
    // What's in its basket.
    const carried = ITEMS.flatMap((item) => Array(r.store.items[item] ?? 0).fill(item));
    model.slots.forEach((slot, i) => {
      const item = carried[i];
      slot.visible = !!item;
      if (item) {
        slot.geometry = itemGeometry(item);
        slot.material = itemMaterial(m, item);
      }
    });
    return model.group.position;
  }

  const ground = (id) => {
    const model = things.get(id);
    return model ? { x: model.group.position.x, y: model.group.position.y, z: model.group.position.z } : null;
  };

  return {
    canvas: stage.canvas,
    info: stage.info,
    panBy: stage.panBy,
    zoomBy: stage.zoomBy,
    turnBy: stage.turnBy,
    reset: stage.reset,
    get camera() {
      return stage.state;
    },
    restoreCamera(state) {
      restored = true;
      stage.restore(state);
    },
    get quality() {
      return stage.quality;
    },
    setQuality: stage.setQuality,

    // Shows world `w` at `alpha` of the way to its next tick, at page time
    // `now` ms; `running` whether the clock is.
    sync(w, { alpha = 0, now = 0, running = false } = {}) {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (w !== world || (w.tick !== drawn.tick && thingsKey(w) !== built)) build(w);
      if (terrain.update(w.terrain)) stage.invalidate();
      if (w.tick !== drawn.tick || alpha !== drawn.alpha) {
        drawn = { tick: w.tick, alpha };
        const t = w.tick + alpha;
        const spots = sharedSpots(w);
        for (const e of w.entities) {
          const model = things.get(e.id);
          if (!model) continue;
          if (e.kind === "robot") placeRobot(w, e, alpha, spots, dt, running);
          else {
            model.update?.(w, e, t);
            model.segments?.forEach((seg, i) => (seg.material = i < e.shield ? m.shieldOn : m.shieldOff));
          }
        }
        // Pulses on their way, once every robot is where it's drawn: from the
        // emitter to the robot, or the building, it's for, landing as the
        // action ends.
        for (const e of w.entities) {
          const model = things.get(e.id);
          if (e.kind !== "robot" || !model) continue;
          const a = e.action;
          const to = a?.type === "fire" ? things.get(a.at)?.group.position : null;
          model.pulse.visible = !!to;
          if (!to) continue;
          const f = Math.min(1, Math.max(0, (t - a.start) / (a.end - a.start)));
          const from = model.group.position;
          model.pulse.position.set(from.x + (to.x - from.x) * f, from.y + 0.62 + (to.y - from.y) * f, from.z + (to.z - from.z) * f);
        }
        for (const n of w.nodes) things.get(n.id)?.update?.(w, n, t);
        stage.invalidate();
      }
      if (marks.update(w, selected, hover, ground)) stage.invalidate();
    },
    // Draws, if anything has changed. Returns whether it did.
    frame(now) {
      if (stage.update(now)) stage.invalidate();
      if (!stage.dirty) return false;
      stage.render();
      return true;
    },
    // The cell under the screen point, { x, z } in cells, or null off the map.
    cellAt(clientX, clientY) {
      const [hit] = stage.raycast(clientX, clientY, [floor]);
      if (!hit || !world) return null;
      const { width, height } = world.terrain;
      const x = Math.floor(hit.point.x + width / 2);
      const z = Math.floor(hit.point.z + height / 2);
      return x >= 0 && z >= 0 && x < width && z < height ? { x, z } : null;
    },
    // Draws the plan of a building being placed: { area, front, ok, plots? }
    // (area { x, z, w, d } in cells, front [[x, z], …]), with the other plots
    // it could go on outlined (areas too), or nothing for null.
    showPlan(p) {
      plan.clear();
      if (p && world) {
        const { terrain } = world;
        const at = (x, z, geometry, material, y) => {
          const piece = new THREE.Mesh(geometry, material);
          const c = pointAt(terrain, x, z);
          piece.position.set(c.x, y, c.z);
          plan.add(piece);
        };
        for (let dz = 0; dz < p.area.d; dz++) for (let dx = 0; dx < p.area.w; dx++) at(p.area.x + dx, p.area.z + dz, planBlock, p.ok ? planLook.ok : planLook.bad, TOP.grass + 0.25);
        for (const [x, z] of p.front) at(x, z, planTile, planLook.front, TOP.grass + 0.03);
        for (const a of p.plots ?? []) for (let dz = 0; dz < a.d; dz++) for (let dx = 0; dx < a.w; dx++) at(a.x + dx, a.z + dz, planTile, planLook.plot, TOP.grass + 0.03);
      }
      stage.invalidate();
    },
    // The id of the thing under the screen point, or null.
    pick(clientX, clientY) {
      for (const hit of stage.raycast(clientX, clientY, [layer])) {
        for (let o = hit.object; o; o = o.parent) if (o.userData.id) return o.userData.id;
      }
      return null;
    },
    get selected() {
      return selected;
    },
    select(id) {
      selected = things.has(id) ? id : null;
      stage.invalidate();
    },
    hover(id) {
      hover = things.has(id) ? id : null;
    },
    // Where thing `id` is drawn, in world units: its base.
    positionOf: ground,
    // Where the label of thing `id` goes on screen, in client pixels: above it.
    anchorOf(id) {
      const model = things.get(id);
      if (!model) return null;
      const p = model.group.position;
      return stage.project(new THREE.Vector3(p.x, p.y + model.top, p.z));
    },
    // Where thing `id`'s middle is on screen, in client pixels: to tap it.
    screenOf(id) {
      const model = things.get(id);
      if (!model) return null;
      const p = model.group.position;
      return stage.project(new THREE.Vector3(p.x, p.y + model.top * 0.45, p.z));
    },
    dispose() {
      plan.clear();
      for (const g of [planBlock, planTile]) g.dispose();
      for (const mat of Object.values(planLook)) mat.dispose();
      for (const t of things.values()) t.group.traverse((o) => o.isInstancedMesh && o.dispose());
      terrain.dispose();
      marks.dispose();
      stage.dispose();
    },
  };
}
