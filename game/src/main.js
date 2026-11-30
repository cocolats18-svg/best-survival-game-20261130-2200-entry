// Emberfall Vale — bootstrap: canvas, fixed-step loop, global keys, sounds, and
// the ?shot= scenes the screenshots are taken from. The game runs entirely from
// static files: no network request is ever made.
import { STEP, attachHelpers, handleGlobalKeys, newGame, stepGame } from './game.js';
import { drawGame } from './render.js';
import { attachInput, createInput, endFrameInput } from './input.js';
import { createAudio, setMuted, sfx, startPad, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = 1280 * dpr;
  canvas.height = 720 * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 20261130);

const game = newGame(seed);
attachHelpers(game);
game.stepFrame = (input, dt) => {
  handleGlobalKeys(game, input, audio);
  stepGame(game, input, dt);
  playAudioFlags(game, audio);
};
const input = createInput();
attachInput(input, canvas);
const audio = createAudio();
fitCanvas();
window.addEventListener('resize', fitCanvas);

function playAudioFlags(g, a) {
  if (g.audioSwing) sfx.swing(a);
  if (g.audioTreeFall) sfx.treeFall(a);
  if (g.audioHitWolf) sfx.hitWolf(a);
  if (g.audioWolfDie) sfx.wolfDie(a);
  if (g.audioHurt) sfx.hurt(a);
  if (g.audioHowl) sfx.wolfHowl(a);
  if (g.audioDawn) sfx.dawn(a);
  g.audioSwing = false;
  g.audioTreeFall = false;
  g.audioHitWolf = false;
  g.audioWolfDie = false;
  g.audioHurt = false;
  g.audioHowl = false;
  g.audioDawn = false;
}

if (shot) {
  // A staged scene: play the real game forward deterministically, then keep
  // redrawing the held frame (a resize clears a canvas, so a single draw is
  // not enough) so a screenshot is a render of the game's own code.
  stageShot(shot, game);
  announceStatus();
  const drawShot = () => { drawGame(ctx, game); requestAnimationFrame(drawShot); };
  requestAnimationFrame(drawShot);
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      handleGlobalKeys(game, input, audio);
      setMuted(audio, audio.muted); // the mute key flips the flag; apply it here
      stepGame(game, input, STEP);
      playAudioFlags(game, audio);
      endFrameInput(input);
    }
    drawGame(ctx, game);
    requestAnimationFrame(frame);
  }
  canvas.addEventListener('pointerdown', () => {
    unlockAudio(audio);
    startPad(audio);
  });
  window.addEventListener('keydown', () => {
    unlockAudio(audio);
    startPad(audio);
  }, { once: true });
  requestAnimationFrame(frame);
}

function announceStatus() {
  if (!statusEl) return;
  const p = game.player;
  statusEl.textContent = `Emberfall Vale, day ${game.day}, ${game.phase}. `
    + `Health ${Math.ceil(p.hp)}, hunger ${Math.ceil(p.hunger)}, warmth ${Math.ceil(p.warmth)}. `
    + `Wood ${p.wood}, stone ${p.stone}, berries ${p.berries}, fiber ${p.fiber}.`;
}
