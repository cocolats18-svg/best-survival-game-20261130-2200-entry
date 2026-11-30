// Emberfall Vale — the valley itself: seeded placement of pines, boulders, berry
// bushes and a pond, plus the campfires and shelters the player builds. The world
// is a fixed-size clearing ringed by mountains; nothing leaves it.
import { WORLD, YIELD } from './config.js';
import { floatBetween, intBetween } from './random.js';

export function makeWorld(seed) {
  const rng = (function mulberry(seedValue) {
    let state = seedValue >>> 0;
    return function next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })(seed);

  const trees = [];
  const rocks = [];
  const bushes = [];
  const grassTufts = [];
  const flowers = [];
  const inPond = (x, y) => {
    const dx = (x - WORLD.pond.x) / WORLD.pond.rx;
    const dy = (y - WORLD.pond.y) / WORLD.pond.ry;
    return dx * dx + dy * dy < 1.15;
  };
  const clearOfSpawn = (x, y) => Math.hypot(x - WORLD.width / 2, y - WORLD.height / 2) > 170;
  const scatter = (count, minGap, list, make) => {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 40) {
      tries += 1;
      const x = floatBetween(rng, 90, WORLD.width - 90);
      const y = floatBetween(rng, 90, WORLD.height - 90);
      if (inPond(x, y) || !clearOfSpawn(x, y)) continue;
      let ok = true;
      for (const other of list) {
        if (Math.hypot(other.x - x, other.y - y) < minGap) { ok = false; break; }
      }
      if (!ok) continue;
      list.push(make(x, y));
      placed += 1;
    }
  };

  scatter(WORLD.trees, 95, trees, (x, y) => ({
    kind: 'tree', x, y, hp: YIELD.treeHits, maxHp: YIELD.treeHits,
    size: floatBetween(rng, 0.85, 1.25), shake: 0, sway: rng() * Math.PI * 2,
  }));
  scatter(WORLD.rocks, 120, rocks, (x, y) => ({
    kind: 'rock', x, y, hp: YIELD.rockHits, maxHp: YIELD.rockHits,
    size: floatBetween(rng, 0.8, 1.3), shake: 0, rot: rng() * Math.PI,
  }));
  scatter(WORLD.bushes, 110, bushes, (x, y) => ({
    kind: 'bush', x, y, hp: 1, maxHp: 1,
    size: floatBetween(rng, 0.85, 1.2), berries: intBetween(rng, 5, 9), shake: 0,
  }));
  for (let i = 0; i < 420; i += 1) {
    const x = floatBetween(rng, 60, WORLD.width - 60);
    const y = floatBetween(rng, 60, WORLD.height - 60);
    if (inPond(x, y)) continue;
    grassTufts.push({ x, y, size: floatBetween(rng, 0.7, 1.4), hue: rng() });
  }
  for (let i = 0; i < 60; i += 1) {
    const x = floatBetween(rng, 60, WORLD.width - 60);
    const y = floatBetween(rng, 60, WORLD.height - 60);
    if (inPond(x, y)) continue;
    flowers.push({ x, y, color: ['#e8a0b4', '#f2d06b', '#c9a7e8', '#f5f5f5'][intBetween(rng, 0, 3)] });
  }
  return {
    seed, trees, rocks, bushes, grassTufts, flowers,
    fires: [], shelters: [], torches: [],
  };
}

/** Nearest gatherable node within `range` of (x, y), or null. */
export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range;
  for (const list of [world.trees, world.rocks, world.bushes]) {
    for (const node of list) {
      if (node.hp <= 0) continue;
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestD) { bestD = d; best = node; }
    }
  }
  return best;
}

/** Nearest lit campfire within `range` of (x, y), or null. */
export function nearestFire(world, x, y, range) {
  let best = null;
  let bestD = range;
  for (const fire of world.fires) {
    if (fire.fuel <= 0) continue;
    const d = Math.hypot(fire.x - x, fire.y - y);
    if (d < bestD) { bestD = d; best = fire; }
  }
  return best;
}

/** Is (x, y) inside any shelter's warm circle? */
export function insideShelter(world, x, y, radius) {
  for (const s of world.shelters) {
    if (Math.hypot(s.x - x, s.y - y) < radius) return true;
  }
  return false;
}

/** Drop a node's yield into the player's pack and remove the node. */
export function harvestNode(world, node, player) {
  if (node.kind === 'tree') {
    player.wood += YIELD.treeWood;
    player.gathered += YIELD.treeWood;
    return `+${YIELD.treeWood} wood`;
  }
  if (node.kind === 'rock') {
    player.stone += YIELD.rockStone;
    player.gathered += YIELD.rockStone;
    return `+${YIELD.rockStone} stone`;
  }
  player.berries += YIELD.bushBerries;
  player.fiber += YIELD.bushFiber;
  player.gathered += YIELD.bushBerries + YIELD.bushFiber;
  return `+${YIELD.bushBerries} berries  +${YIELD.bushFiber} fiber`;
}
