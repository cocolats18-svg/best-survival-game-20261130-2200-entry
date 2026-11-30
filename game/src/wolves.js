// Emberfall Vale — the grey wolves. They den beyond the treeline and come down
// at night, drawn to the player's firelight and scent. They will not cross a
// campfire's glow or a shelter's fence, and a hatchet swing drives them off.
import { WOLF, WORLD } from './config.js';
import { floatBetween } from './random.js';

export function makeWolf(x, y, rng) {
  return {
    x, y, hp: WOLF.hp, maxHp: WOLF.hp,
    speed: WOLF.speed * floatBetween(rng, 0.9, 1.15),
    state: 'stalk', // stalk | chase | bite | flee
    biteCooldown: 0, hurtFlash: 0, howl: 0,
    wanderA: floatBetween(rng, 0, Math.PI * 2),
    wanderT: 0,
  };
}

/** Spawn `count` wolves at the valley edge, away from the player. */
export function spawnWolves(game, count) {
  const { rng } = game;
  for (let i = 0; i < count; i += 1) {
    const angle = floatBetween(rng, 0, Math.PI * 2);
    const edge = 0.5 + rng() * 0.5;
    const x = WORLD.width / 2 + Math.cos(angle) * WORLD.width * edge;
    const y = WORLD.height / 2 + Math.sin(angle) * WORLD.height * edge;
    const wx = Math.max(50, Math.min(WORLD.width - 50, x));
    const wy = Math.max(50, Math.min(WORLD.height - 50, y));
    const wolf = makeWolf(wx, wy, rng);
    wolf.howl = 0.4 + rng() * 0.8;
    game.wolves.push(wolf);
  }
  game.audioHowl = true;
}

export function stepWolves(game, dt) {
  const { player, world } = game;
  for (const wolf of game.wolves) {
    if (wolf.hp <= 0) continue;
    if (wolf.hurtFlash > 0) wolf.hurtFlash -= dt;
    if (wolf.biteCooldown > 0) wolf.biteCooldown -= dt;
    if (wolf.howl > 0) wolf.howl -= dt;

    const dx = player.x - wolf.x;
    const dy = player.y - wolf.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nearFire = world.fires.some((f) => f.fuel > 0 && Math.hypot(f.x - wolf.x, f.y - wolf.y) < WOLF.avoidFireRadius);
    const nearShelter = world.shelters.some((s) => Math.hypot(s.x - wolf.x, s.y - wolf.y) < WOLF.avoidShelterRadius);

    // A hurt wolf, or one kept out by fire and fence, circles at a distance.
    if (wolf.hp < WOLF.hp * 0.35 || nearFire || nearShelter) {
      wolf.state = 'stalk';
      wolf.wanderT -= dt;
      if (wolf.wanderT <= 0) {
        wolf.wanderT = 1.4 + Math.random() * 1.2;
        wolf.wanderA = Math.atan2(dy, dx) + (Math.random() - 0.5) * 2.2;
      }
      const keep = 220;
      const tx = player.x + Math.cos(wolf.wanderA) * keep;
      const ty = player.y + Math.sin(wolf.wanderA) * keep;
      moveToward(wolf, tx, ty, wolf.speed * 0.55, dt);
      continue;
    }

    if (dist < 34 && wolf.biteCooldown <= 0) {
      wolf.state = 'bite';
      wolf.biteCooldown = WOLF.biteCooldown;
      player.hp = Math.max(0, player.hp - WOLF.biteDamage);
      player.hurtFlash = 0.5;
      game.addFloater(player.x, player.y - 40, `-${WOLF.biteDamage} HP`);
      game.audioHurt = true;
      if (player.hp <= 0) game.over('wolves');
      continue;
    }

    wolf.state = dist < WOLF.senseRadius ? 'chase' : 'stalk';
    const speed = wolf.state === 'chase' ? wolf.speed : wolf.speed * 0.45;
    moveToward(wolf, player.x, player.y, speed, dt);
  }
  // The dead are carried off by the dark; keep the array short.
  game.wolves = game.wolves.filter((w) => w.hp > 0);
}

function moveToward(wolf, tx, ty, speed, dt) {
  const dx = tx - wolf.x;
  const dy = ty - wolf.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return;
  wolf.x += (dx / d) * speed * dt;
  wolf.y += (dy / d) * speed * dt;
  wolf.x = Math.max(40, Math.min(WORLD.width - 40, wolf.x));
  wolf.y = Math.max(40, Math.min(WORLD.height - 40, wolf.y));
}
