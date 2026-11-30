// Emberfall Vale — Wren, the forager. Movement, the hatchet swing, eating and
// building. The player never leaves the valley and never walks through the pond.
import { COST, DRAIN, PLAYER, WORLD } from './config.js';
import { harvestNode, insideShelter, nearestFire, nearestNode } from './world.js';

export function makePlayer() {
  return {
    x: WORLD.width / 2, y: WORLD.height / 2 + 40,
    vx: 0, vy: 0, facing: 1, moving: false,
    hp: PLAYER.maxHp, hunger: 82, warmth: PLAYER.maxWarmth,
    wood: 0, stone: 0, berries: 2, fiber: 0,
    swing: 0, swingCooldown: 0, swingKind: 'chop',
    torch: 0, // seconds of torch light left
    gathered: 0, built: 0, kills: 0, daysLived: 0,
    hurtFlash: 0, eatAnim: 0,
  };
}

function clampToWorld(p) {
  const m = 46;
  p.x = Math.max(m, Math.min(WORLD.width - m, p.x));
  p.y = Math.max(m, Math.min(WORLD.height - m, p.y));
  // The pond is water: push the player back out of it.
  const dx = (p.x - WORLD.pond.x) / WORLD.pond.rx;
  const dy = (p.y - WORLD.pond.y) / WORLD.pond.ry;
  const d2 = dx * dx + dy * dy;
  if (d2 < 1) {
    const d = Math.sqrt(d2) || 1;
    const push = 1.02 - d;
    p.x += (dx / d) * push * WORLD.pond.rx;
    p.y += (dy / d) * push * WORLD.pond.ry;
    clampToWorld(p);
  }
}

/** Try to eat one berry: +26 hunger, +6 health. Returns a message or null. */
export function eatBerry(player) {
  if (player.berries <= 0) return 'No berries — pick a bush first';
  player.berries -= 1;
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + 26);
  player.hp = Math.min(PLAYER.maxHp, player.hp + 6);
  player.eatAnim = 0.5;
  return 'Ate a berry  +26 hunger';
}

export function tryBuildFire(world, player) {
  if (player.wood < COST.campfire.wood) return `Need ${COST.campfire.wood} wood for a campfire (have ${player.wood})`;
  if (nearestFire(world, player.x, player.y, 90)) return 'Too close to another fire';
  player.wood -= COST.campfire.wood;
  world.fires.push({ x: player.x + player.facing * 34, y: player.y + 26, fuel: 100, flicker: Math.random() * 10 });
  player.built += 1;
  return 'Campfire built — warmth and light through the night';
}

export function tryBuildShelter(world, player) {
  if (player.wood < COST.shelter.wood || player.stone < COST.shelter.stone) {
    return `Shelter needs ${COST.shelter.wood} wood + ${COST.shelter.stone} stone`;
  }
  for (const s of world.shelters) {
    if (Math.hypot(s.x - player.x, s.y - player.y) < 150) return 'Too close to another shelter';
  }
  player.wood -= COST.shelter.wood;
  player.stone -= COST.shelter.stone;
  world.shelters.push({ x: player.x, y: player.y - 10 });
  player.built += 1;
  return 'Shelter raised — wolves keep their distance here';
}

export function tryLightTorch(player) {
  if (player.wood < COST.torch.wood || player.fiber < COST.torch.fiber) {
    return `Torch needs ${COST.torch.wood} wood + ${COST.torch.fiber} fiber`;
  }
  player.wood -= COST.torch.wood;
  player.fiber -= COST.torch.fiber;
  player.torch = 45;
  return 'Torch lit — 45 seconds of light';
}

/**
 * One fixed step of the player: walk, swing the hatchet, drain hunger and
 * warmth, heal by the fire. `game` carries world, wolves, input and the clock.
 */
export function stepPlayer(game, dt) {
  const { player, world, input } = game;
  const night = game.phase === 'night';
  let mx = 0;
  let my = 0;
  if (input.held.has('left')) mx -= 1;
  if (input.held.has('right')) mx += 1;
  if (input.held.has('up')) my -= 1;
  if (input.held.has('down')) my += 1;
  const len = Math.hypot(mx, my) || 1;
  player.moving = mx !== 0 || my !== 0;
  if (player.moving) {
    player.x += (mx / len) * PLAYER.speed * dt;
    player.y += (my / len) * PLAYER.speed * dt;
    if (mx !== 0) player.facing = mx > 0 ? 1 : -1;
    clampToWorld(player);
  }

  // Face the mouse while it moves; the hatchet swings toward the cursor.
  if (input.mouse.x !== 0 || input.mouse.y !== 0) {
    const wx = game.camera.x + input.mouse.x;
    if (Math.abs(wx - player.x) > 24) player.facing = wx > player.x ? 1 : -1;
  }

  if (player.swingCooldown > 0) player.swingCooldown -= dt;
  if (player.swing > 0) player.swing -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.eatAnim > 0) player.eatAnim -= dt;
  if (player.torch > 0) player.torch -= dt;

  // Swing: Space, or a mouse click. A wolf in range is hit first; otherwise the
  // nearest tree, rock or bush in range takes the chop.
  const wantSwing = input.pressed.has('action') || input.mouse.clicked;
  if (wantSwing && player.swingCooldown <= 0) {
    player.swing = PLAYER.swingTime;
    player.swingCooldown = PLAYER.swingCooldown;
    player.swingKind = 'chop';
    const wolf = nearestWolfInRange(game);
    if (wolf) {
      player.swingKind = 'attack';
      damageWolf(game, wolf, PLAYER.attackDamage);
    } else {
      const node = nearestNode(world, player.x, player.y, PLAYER.gatherRange);
      if (node) chopNode(game, node);
    }
    game.audioSwing = true;
  }

  if (input.pressed.has('eat')) game.toast = eatBerry(player);
  if (input.pressed.has('fire')) game.toast = tryBuildFire(world, player);
  if (input.pressed.has('shelter')) game.toast = tryBuildShelter(world, player);
  if (input.pressed.has('torch')) game.toast = tryLightTorch(player);

  // Hunger always drains; warmth drains at night unless a fire or shelter is near.
  player.hunger = Math.max(0, player.hunger - DRAIN.hungerPerSecond * dt);
  const nearFire = nearestFire(world, player.x, player.y, DRAIN.fireWarmRadius);
  const sheltered = insideShelter(world, player.x, player.y, DRAIN.shelterWarmRadius);
  if (night && !nearFire && !sheltered) {
    player.warmth = Math.max(0, player.warmth - DRAIN.warmthNightPerSecond * dt);
  } else if (!night || nearFire || sheltered) {
    player.warmth = Math.min(PLAYER.maxWarmth, player.warmth - DRAIN.warmthDayPerSecond * dt);
  }

  // Starving or freezing hurts; well fed and warm by a fire heals.
  if (player.hunger <= 0) player.hp -= DRAIN.starveHpPerSecond * dt;
  if (player.warmth <= 0) player.hp -= DRAIN.freezeHpPerSecond * dt;
  if (player.hunger > 55 && player.warmth > 55 && player.hp > 0 && (nearFire || !night)) {
    player.hp = Math.min(PLAYER.maxHp, player.hp + DRAIN.regenHpPerSecond * dt);
  }
  if (player.hp <= 0) {
    player.hp = 0;
    game.over('frozen');
  }
}

function nearestWolfInRange(game) {
  let best = null;
  let bestD = PLAYER.attackRange;
  for (const wolf of game.wolves) {
    if (wolf.hp <= 0) continue;
    const d = Math.hypot(wolf.x - game.player.x, wolf.y - game.player.y);
    if (d < bestD) { bestD = d; best = wolf; }
  }
  return best;
}

function chopNode(game, node) {
  const { player } = game;
  node.hp -= PLAYER.chopDamage;
  node.shake = 0.25;
  game.addFloater(node.x, node.y - 34, node.kind === 'bush' ? 'rustle' : 'thunk');
  if (node.hp > 0) return;
  const msg = harvestNode(game.world, node, player);
  game.addFloater(node.x, node.y - 44, msg);
  game.toast = msg;
  game.audioTreeFall = true;
}

function damageWolf(game, wolf, dmg) {
  wolf.hp -= dmg;
  wolf.hurtFlash = 0.3;
  wolf.x += (wolf.x - game.player.x) / (Math.hypot(wolf.x - game.player.x, wolf.y - game.player.y) || 1) * 26;
  game.addFloater(wolf.x, wolf.y - 30, `-${dmg}`);
  if (wolf.hp <= 0) {
    game.player.kills += 1;
    game.addFloater(wolf.x, wolf.y - 46, 'Wolf driven off!');
    game.audioWolfDie = true;
  } else {
    game.audioHitWolf = true;
  }
}
