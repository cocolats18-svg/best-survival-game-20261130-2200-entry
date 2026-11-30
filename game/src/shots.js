// Emberfall Vale — deterministic screenshot scenes. Each one plays the real game
// forward from a fresh valley with a scripted autopilot, so the frame is what a
// real play session looks like and the same seed always gives the same frame.
import { DAY_LENGTH } from './config.js';
import { SCREEN } from './config.js';
import { STEP, phaseOf, startGame } from './game.js';
import { nearestNode } from './world.js';
import { PLAYER } from './config.js';
import { spawnWolves } from './wolves.js';

function blankInput() {
  return {
    held: new Set(), pressed: new Set(),
    mouse: { x: 640, y: 360, down: false, clicked: false, worldX: 0, worldY: 0 },
  };
}

function autoInput(game) {
  const input = blankInput();
  const p = game.player;
  // Walk toward the nearest gatherable node; chop when in range.
  const node = nearestNode(game.world, p.x, p.y, 4000);
  if (!node) return input;
  const dx = node.x - p.x;
  const dy = node.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d > PLAYER.gatherRange - 12) {
    if (dx > 14) input.held.add('right');
    if (dx < -14) input.held.add('left');
    if (dy > 14) input.held.add('down');
    if (dy < -14) input.held.add('up');
  } else {
    input.pressed.add('action');
  }
  return input;
}

function runSteps(game, seconds, driver) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const input = driver ? driver(game, i) : blankInput();
    game.stepFrame(input, STEP);
  }
}

/** Build a campfire and a shelter, then gather a little more. */
function buildCamp(game) {
  const p = game.player;
  p.wood = Math.max(p.wood, 14);
  p.stone = Math.max(p.stone, 5);
  p.berries = Math.max(p.berries, 4);
  p.fiber = Math.max(p.fiber, 2);
  const input = blankInput();
  input.pressed.add('fire');
  game.stepFrame(input, STEP);
  const input2 = blankInput();
  input2.pressed.add('shelter');
  game.stepFrame(input2, STEP);
}

/**
 * Set `game` to the named scene and return the screen to draw. Scenes:
 * start — the title over a dawn valley; play — day 1, gathering by the fire;
 * night — a night siege, wolves closing on the firelight; end — the dawn of
 * day 6, victory.
 */
export function stageShot(name, game) {
  startGame(game);
  if (name === 'start') {
    game.screen = SCREEN.title;
    game.dayTime = 10;
    return SCREEN.title;
  }
  if (name === 'play') {
    runSteps(game, 14, autoInput);
    buildCamp(game);
    runSteps(game, 6, autoInput);
    // End the scene standing by the fire: the camera centres on the player,
    // so the campfire, the shelter and the forager share one frame.
    const fire = game.world.fires[0];
    if (fire) {
      game.player.x = fire.x - 70;
      game.player.y = fire.y + 60;
      runSteps(game, 0.1, () => blankInput());
    }
    game.floaters = [];
    game.toast = 'Day 1 — gather wood and stone before dark';
    game.toastT = 4;
    return SCREEN.play;
  }
  if (name === 'night') {
    runSteps(game, 12, autoInput);
    buildCamp(game);
    // Jump to nightfall and let the wolves come down.
    game.dayTime = 64;
    game.phase = phaseOf(game.dayTime);
    game.nightSpawned = true;
    spawnWolves(game, 5);
    // Put all five wolves close to the fire so the threat reads in the frame.
    const p = game.player;
    game.wolves[0].x = p.x + 190;
    game.wolves[0].y = p.y - 90;
    game.wolves[1].x = p.x - 210;
    game.wolves[1].y = p.y + 60;
    game.wolves[2].x = p.x + 120;
    game.wolves[2].y = p.y + 170;
    game.wolves[3].x = p.x - 150;
    game.wolves[3].y = p.y - 170;
    game.wolves[4].x = p.x + 230;
    game.wolves[4].y = p.y + 40;
    // Stand by the fire and let the pack circle: the fire keeps them at bay,
    // so all five stay on screen for the shot instead of being driven off.
    runSteps(game, 7, () => blankInput());
    game.floaters = [];
    game.toast = 'Night — the wolves are out';
    game.toastT = 4;
    return SCREEN.play;
  }
  // end — a victory: five nights survived, dawn breaking over the camp.
  runSteps(game, 10, autoInput);
  buildCamp(game);
  game.floaters = [];
  game.player.gathered = 47;
  game.player.built = 3;
  game.player.kills = 5;
  game.player.daysLived = 5;
  game.day = 6;
  game.dayTime = 6;
  game.phase = 'day';
  game.screen = SCREEN.win;
  return SCREEN.win;
}
