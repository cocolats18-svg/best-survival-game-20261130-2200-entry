// Emberfall Vale — the game itself: the clock, the day/night phases, the screens
// (title, play, pause, game over, victory) and the fixed-step update that ties
// the player, the wolves and the valley together.
import { DAY_END, DAY_LENGTH, DRAIN, DUSK_END, SCREEN, WIN_DAY } from './config.js';
import { makeRng } from './random.js';
import { makeWorld } from './world.js';
import { makePlayer, stepPlayer } from './player.js';
import { spawnWolves, stepWolves } from './wolves.js';

export const STEP = 1 / 60;

export function newGame(seed = 20261130) {
  const game = {
    seed,
    rng: makeRng(seed),
    screen: SCREEN.title,
    phase: 'day', // day | dusk | night
    day: 1,
    dayTime: 8, // morning: the sun is already up when the game starts
    elapsed: 0,
    world: makeWorld(seed),
    player: makePlayer(),
    wolves: [],
    floaters: [],
    camera: { x: 0, y: 0 },
    toast: '',
    toastT: 0,
    nightSpawned: false,
    wolvesTonight: 0,
    best: 0,
    deathCause: '',
    // One-frame audio flags, read by main.js after the step.
    audioSwing: false, audioTreeFall: false, audioHitWolf: false,
    audioWolfDie: false, audioHurt: false, audioHowl: false,
  };
  game.over = (cause) => endGame(game, cause);
  game.win = () => winGame(game);
  return game;
}

export function startGame(game) {
  game.screen = SCREEN.play;
  game.phase = 'day';
  game.toast = 'Day 1 — gather wood and stone before dark';
  game.toastT = 4;
}

function endGame(game, cause) {
  if (game.screen !== SCREEN.play) return;
  game.screen = SCREEN.over;
  game.deathCause = cause;
  game.best = Math.max(game.best, game.day);
}

function winGame(game) {
  if (game.screen !== SCREEN.play) return;
  game.screen = SCREEN.win;
  game.player.daysLived = WIN_DAY - 1;
}

export function phaseOf(dayTime) {
  if (dayTime < DAY_END) return 'day';
  if (dayTime < DUSK_END) return 'dusk';
  return 'night';
}

export function addFloater(game, x, y, text) {
  game.floaters.push({ x, y, text, t: 0, life: 1.6 });
  if (game.floaters.length > 24) game.floaters.shift();
}

// The floater helper is attached to each game object so player.js and wolves.js
// can call game.addFloater without importing this module back.
export function attachHelpers(game) {
  game.addFloater = (x, y, text) => addFloater(game, x, y, text);
}

/** One fixed step: advance the clock, the player, the wolves and the fires. */
export function stepGame(game, input, dt) {
  if (game.screen !== SCREEN.play) return;
  game.input = input;

  game.elapsed += dt;
  game.dayTime += dt;
  if (game.dayTime >= DAY_LENGTH) {
    game.dayTime -= DAY_LENGTH;
    game.day += 1;
    game.nightSpawned = false;
    game.player.daysLived = game.day - 1;
    if (game.day >= WIN_DAY) {
      game.win();
      return;
    }
    game.toast = `Day ${game.day} — the vale wakes again`;
    game.toastT = 4;
    game.audioDawn = true;
  }

  const phase = phaseOf(game.dayTime);
  if (phase !== game.phase) {
    game.phase = phase;
    if (phase === 'dusk') {
      game.toast = 'Dusk — get to your fire before the wolves come down';
      game.toastT = 4;
    }
    if (phase === 'night') {
      game.toast = 'Night — the wolves are out';
      game.toastT = 4;
      if (!game.nightSpawned) {
        game.nightSpawned = true;
        game.wolvesTonight = Math.min(2 + game.day, 6);
        spawnWolves(game, game.wolvesTonight);
      }
    }
  }

  if (game.toastT > 0) game.toastT -= dt;
  for (const floater of game.floaters) floater.t += dt;
  game.floaters = game.floaters.filter((f) => f.t < f.life);

  for (const fire of game.world.fires) {
    fire.fuel = Math.max(0, fire.fuel - DRAIN.fireFuelPerSecond * dt);
    fire.flicker += dt * 9;
  }
  for (const node of [...game.world.trees, ...game.world.rocks, ...game.world.bushes]) {
    if (node.shake > 0) node.shake -= dt;
  }

  stepPlayer(game, dt);
  if (game.screen !== SCREEN.play) return;
  stepWolves(game, dt);

  // The camera follows the player, clamped to the valley.
  const { camera, player } = game;
  camera.x = Math.max(0, Math.min(2600 - 1280, player.x - 640));
  camera.y = Math.max(0, Math.min(1700 - 720, player.y - 360));
}

/** Keyboard shortcuts that work on any screen: pause, mute, start, restart. */
export function handleGlobalKeys(game, input, audio) {
  if (input.pressed.has('mute')) {
    audio.muted = !audio.muted;
  }
  if (input.pressed.has('pause') && (game.screen === SCREEN.play || game.screen === SCREEN.paused)) {
    game.screen = game.screen === SCREEN.play ? SCREEN.paused : SCREEN.play;
  }
  if (input.pressed.has('confirm') || (input.mouse.clicked && game.screen !== SCREEN.play)) {
    if (game.screen === SCREEN.title) startGame(game);
    else if (game.screen === SCREEN.over || game.screen === SCREEN.win) restartGame(game);
  }
}

export function restartGame(game) {
  const fresh = newGame(game.seed + 1);
  fresh.best = game.best;
  for (const key of Object.keys(fresh)) {
    if (key !== 'over' && key !== 'win') game[key] = fresh[key];
  }
  attachHelpers(game);
  game.over = (cause) => endGame(game, cause);
  game.win = () => winGame(game);
  startGame(game);
}
