// Emberfall Vale — everything the player sees, drawn on one canvas: the valley
// floor, the pond, pines and boulders, the forager and the wolves, campfire glow,
// the day/night sky, and the HUD with health, hunger, warmth and the pack.
import { DAY_END, DAY_LENGTH, DUSK_END, PLAYER, SCREEN, VIEW, WORLD } from './config.js';

const SKY = {
  day: { top: '#8ec9ee', mid: '#bfe3f2', ground: '#7fae62' },
  dusk: { top: '#e8905a', mid: '#f2b879', ground: '#6d8a52' },
  night: { top: '#0d1830', mid: '#1c2f52', ground: '#40543a' },
};

function lerp(a, b, t) { return a + (b - a) * t; }
function mixColor(c1, c2, t) {
  const p = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const a = p(c1);
  const b = p(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

/** 0 = high noon, 1 = deep night. Drives the light and the sky colours. */
export function darknessOf(game) {
  const t = game.dayTime;
  if (t < DAY_END - 8) return 0;
  if (t < DAY_END) return (t - (DAY_END - 8)) / 8 * 0.45;
  if (t < DUSK_END) return lerp(0.45, 0.92, (t - DAY_END) / (DUSK_END - DAY_END));
  return 0.92;
}

function skyColors(game) {
  const d = darknessOf(game);
  const day = SKY.day;
  const dusk = SKY.dusk;
  const night = SKY.night;
  const pick = (a, b, c) => (d < 0.45 ? mixColor(a, b, d / 0.45) : mixColor(b, c, (d - 0.45) / 0.55));
  return {
    top: pick(day.top, dusk.top, night.top),
    mid: pick(day.mid, dusk.mid, night.mid),
    ground: pick(day.ground, dusk.ground, night.ground),
  };
}

export function drawGame(ctx, game) {
  const { camera } = game;
  const sky = skyColors(game);
  const dark = darknessOf(game);

  // Sky gradient and sun/moon.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.55, sky.mid);
  grad.addColorStop(1, sky.ground);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawSunMoon(ctx, game);

  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  drawGround(ctx, game, sky);
  drawPond(ctx, game, dark);
  drawShelters(ctx, game);
  drawFires(ctx, game, dark);
  drawNodes(ctx, game, dark);
  drawWolves(ctx, game, dark);
  drawPlayer(ctx, game, dark);
  drawFloaters(ctx, game);
  ctx.restore();

  // Night falls over everything except the firelight and the torch.
  if (dark > 0.03) drawNightOverlay(ctx, game, dark);
  drawHud(ctx, game);
  if (game.screen === SCREEN.title) drawTitle(ctx, game);
  else if (game.screen === SCREEN.over) drawGameOver(ctx, game);
  else if (game.screen === SCREEN.win) drawVictory(ctx, game);
  else if (game.screen === SCREEN.paused) drawPaused(ctx, game);
}

function drawSunMoon(ctx, game) {
  const frac = game.dayTime / DAY_LENGTH;
  const x = 90 + frac * (VIEW.width - 180);
  const y = 110 - Math.sin(frac * Math.PI) * 55;
  if (game.phase === 'night') {
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8cfae';
    ctx.beginPath(); ctx.arc(x - 8, y - 5, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 7, y + 8, 4, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const glow = ctx.createRadialGradient(x, y, 4, x, y, 70);
  glow.addColorStop(0, 'rgba(255, 236, 160, 0.9)');
  glow.addColorStop(1, 'rgba(255, 236, 160, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 70, y - 70, 140, 140);
  ctx.fillStyle = game.phase === 'dusk' ? '#ff9a3c' : '#ffd94d';
  ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
}

function drawGround(ctx, game, sky) {
  const { camera } = game;
  ctx.fillStyle = sky.ground;
  ctx.fillRect(camera.x - 20, camera.y - 20, VIEW.width + 40, VIEW.height + 40);
  // Mown grass patches for texture.
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (const tuft of game.world.grassTufts) {
    if (!onScreen(game, tuft.x, tuft.y, 30)) continue;
    ctx.fillRect(tuft.x, tuft.y, 26 * tuft.size, 8 * tuft.size);
  }
  for (const tuft of game.world.grassTufts) {
    if (!onScreen(game, tuft.x, tuft.y, 30)) continue;
    ctx.strokeStyle = tuft.hue > 0.5 ? '#5d8a45' : '#6f9c4e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tuft.x, tuft.y);
    ctx.lineTo(tuft.x - 4, tuft.y - 12 * tuft.size);
    ctx.moveTo(tuft.x + 5, tuft.y);
    ctx.lineTo(tuft.x + 8, tuft.y - 10 * tuft.size);
    ctx.moveTo(tuft.x + 10, tuft.y);
    ctx.lineTo(tuft.x + 13, tuft.y - 11 * tuft.size);
    ctx.stroke();
  }
  for (const f of game.world.flowers) {
    if (!onScreen(game, f.x, f.y, 20)) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath(); ctx.arc(f.x, f.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  // Mountain ring at the valley edge.
  ctx.fillStyle = '#5d6b7a';
  ctx.strokeStyle = '#4a5665';
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * Math.PI * 2;
    const x = WORLD.width / 2 + Math.cos(a) * (WORLD.width / 2 + 70);
    const y = WORLD.height / 2 + Math.sin(a) * (WORLD.height / 2 + 70);
    const s = 60 + ((i * 37) % 40);
    ctx.beginPath();
    ctx.moveTo(x - s, y + 40);
    ctx.lineTo(x, y - s);
    ctx.lineTo(x + s, y + 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Snow cap: a small triangle hugging the peak.
    ctx.fillStyle = '#eef3f7';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.34, y - s * 0.62);
    ctx.lineTo(x, y - s);
    ctx.lineTo(x + s * 0.34, y - s * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d6b7a';
  }
}

function drawPond(ctx, game, dark) {
  const p = WORLD.pond;
  if (!onScreen(game, p.x, p.y, 300)) return;
  ctx.fillStyle = dark > 0.6 ? '#22405e' : '#4d9ec9';
  ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const w = 0.4 + 0.2 * i;
    ctx.beginPath();
    ctx.ellipse(p.x - 40 + i * 40, p.y + (i - 1) * 26, p.rx * w, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8e4c8';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Stillwater Pond', p.x, p.y - p.ry - 12);
}

function drawShelters(ctx, game) {
  for (const s of game.world.shelters) {
    if (!onScreen(game, s.x, s.y, 120)) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + 26, 66, 16, 0, 0, Math.PI * 2); ctx.fill();
    // A-frame of lashed pine poles with a bark roof.
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x - 52, s.y + 26); ctx.lineTo(s.x, s.y - 44);
    ctx.moveTo(s.x + 52, s.y + 26); ctx.lineTo(s.x, s.y - 44);
    ctx.stroke();
    ctx.fillStyle = '#8a6a3f';
    ctx.beginPath();
    ctx.moveTo(s.x - 56, s.y + 26); ctx.lineTo(s.x, s.y - 48); ctx.lineTo(s.x + 56, s.y + 26);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6d4f2c';
    ctx.beginPath();
    ctx.moveTo(s.x - 40, s.y + 26); ctx.lineTo(s.x, s.y - 30); ctx.lineTo(s.x + 40, s.y + 26);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2d06b';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHELTER', s.x, s.y - 58);
  }
}

function drawFires(ctx, game, dark) {
  for (const fire of game.world.fires) {
    if (fire.fuel <= 0 || !onScreen(game, fire.x, fire.y, 260)) continue;
    const fl = Math.sin(fire.flicker) * 4;
    const glowR = 150 + fl * 3;
    const glow = ctx.createRadialGradient(fire.x, fire.y - 8, 8, fire.x, fire.y - 8, glowR);
    glow.addColorStop(0, 'rgba(255, 170, 60, 0.55)');
    glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fire.x - glowR, fire.y - glowR - 10, glowR * 2, glowR * 2);
    // Stone ring.
    ctx.fillStyle = '#8d8d94';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fire.x + Math.cos(a) * 20, fire.y + Math.sin(a) * 8 + 6, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Logs and flame.
    ctx.strokeStyle = '#6d4f2c';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fire.x - 14, fire.y + 8); ctx.lineTo(fire.x + 14, fire.y + 2);
    ctx.moveTo(fire.x + 14, fire.y + 8); ctx.lineTo(fire.x - 14, fire.y + 2);
    ctx.stroke();
    const h = 34 + fl;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(fire.x - 12, fire.y + 4);
    ctx.quadraticCurveTo(fire.x - 14, fire.y - h, fire.x, fire.y - h - 12);
    ctx.quadraticCurveTo(fire.x + 14, fire.y - h, fire.x + 12, fire.y + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(fire.x - 6, fire.y + 4);
    ctx.quadraticCurveTo(fire.x - 7, fire.y - h * 0.55, fire.x, fire.y - h * 0.7);
    ctx.quadraticCurveTo(fire.x + 7, fire.y - h * 0.55, fire.x + 6, fire.y + 4);
    ctx.closePath(); ctx.fill();
    // Fuel bar.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(fire.x - 22, fire.y + 18, 44, 5);
    ctx.fillStyle = '#ffb03a';
    ctx.fillRect(fire.x - 22, fire.y + 18, 44 * (fire.fuel / 100), 5);
  }
}

function drawNodes(ctx, game, dark) {
  for (const tree of game.world.trees) {
    if (tree.hp <= 0 || !onScreen(game, tree.x, tree.y, 90)) continue;
    const shakeX = tree.shake > 0 ? Math.sin(tree.shake * 40) * 3 : 0;
    const s = tree.size;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(tree.x, tree.y + 8, 26 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6d4f2c';
    ctx.fillRect(tree.x - 5 * s + shakeX, tree.y - 16 * s, 10 * s, 24 * s);
    const sway = Math.sin(game.elapsed * 0.8 + tree.sway) * 2;
    const greens = dark > 0.6 ? ['#1e3a24', '#24452a', '#2a5230'] : ['#2e6b34', '#35803c', '#3f9445'];
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = greens[i];
      const w = (44 - i * 11) * s;
      const y = tree.y - (18 + i * 22) * s;
      ctx.beginPath();
      ctx.moveTo(tree.x - w / 2 + shakeX + sway * (i + 1) * 0.4, y + 22 * s);
      ctx.lineTo(tree.x + shakeX + sway * (i + 1) * 0.4, y - 8 * s);
      ctx.lineTo(tree.x + w / 2 + shakeX + sway * (i + 1) * 0.4, y + 22 * s);
      ctx.closePath(); ctx.fill();
    }
    if (tree.hp < tree.maxHp) drawNodeHp(ctx, tree.x, tree.y - 78 * s, tree.hp / tree.maxHp);
  }
  for (const rock of game.world.rocks) {
    if (rock.hp <= 0 || !onScreen(game, rock.x, rock.y, 70)) continue;
    const shakeX = rock.shake > 0 ? Math.sin(rock.shake * 40) * 2 : 0;
    ctx.save();
    ctx.translate(rock.x + shakeX, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(0, 10, 26 * rock.size, 8 * rock.size, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d8d94';
    ctx.beginPath();
    ctx.moveTo(-24 * rock.size, 8); ctx.lineTo(-14 * rock.size, -18 * rock.size);
    ctx.lineTo(10 * rock.size, -22 * rock.size); ctx.lineTo(24 * rock.size, 4);
    ctx.lineTo(14 * rock.size, 12); ctx.lineTo(-12 * rock.size, 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a9a9b0';
    ctx.beginPath();
    ctx.moveTo(-14 * rock.size, -18 * rock.size); ctx.lineTo(10 * rock.size, -22 * rock.size);
    ctx.lineTo(4 * rock.size, -6 * rock.size); ctx.lineTo(-8 * rock.size, -6 * rock.size);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    if (rock.hp < rock.maxHp) drawNodeHp(ctx, rock.x, rock.y - 34, rock.hp / rock.maxHp);
  }
  for (const bush of game.world.bushes) {
    if (bush.hp <= 0 || !onScreen(game, bush.x, bush.y, 60)) continue;
    const shakeX = bush.shake > 0 ? Math.sin(bush.shake * 40) * 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath(); ctx.ellipse(bush.x, bush.y + 8, 24 * bush.size, 7 * bush.size, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark > 0.6 ? '#24452a' : '#3c7a3a';
    ctx.beginPath(); ctx.arc(bush.x - 10 * bush.size + shakeX, bush.y, 14 * bush.size, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bush.x + 10 * bush.size + shakeX, bush.y - 2, 14 * bush.size, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bush.x + shakeX, bush.y - 10 * bush.size, 15 * bush.size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e84a5f';
    for (let i = 0; i < bush.berries; i += 1) {
      const a = (i / bush.berries) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(bush.x + Math.cos(a) * 13 * bush.size + shakeX, bush.y - 4 + Math.sin(a) * 9 * bush.size, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawNodeHp(ctx, x, y, frac) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x - 16, y, 32, 5);
  ctx.fillStyle = '#7fd06b';
  ctx.fillRect(x - 16, y, 32 * frac, 5);
}

function drawWolves(ctx, game, dark) {
  for (const wolf of game.wolves) {
    if (!onScreen(game, wolf.x, wolf.y, 80)) continue;
    const dir = game.player.x > wolf.x ? 1 : -1;
    const flash = wolf.hurtFlash > 0;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.ellipse(wolf.x, wolf.y + 12, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = flash ? '#c9c9c9' : '#4a4a52';
    // Body, head, ears, tail.
    ctx.beginPath(); ctx.ellipse(wolf.x, wolf.y, 26, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(wolf.x - dir * 24, wolf.y - 4); ctx.lineTo(wolf.x - dir * 40, wolf.y - 12); ctx.lineTo(wolf.x - dir * 34, wolf.y + 4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(wolf.x + dir * 22, wolf.y - 4, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wolf.x + dir * 16, wolf.y - 12); ctx.lineTo(wolf.x + dir * 14, wolf.y - 22); ctx.lineTo(wolf.x + dir * 22, wolf.y - 13);
    ctx.moveTo(wolf.x + dir * 26, wolf.y - 13); ctx.lineTo(wolf.x + dir * 28, wolf.y - 23); ctx.lineTo(wolf.x + dir * 32, wolf.y - 12);
    ctx.closePath(); ctx.fill();
    // Legs, animated by a slow trot.
    const trot = Math.sin(game.elapsed * 9 + wolf.x) * 4;
    ctx.strokeStyle = flash ? '#c9c9c9' : '#3d3d44';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wolf.x - 14, wolf.y + 8); ctx.lineTo(wolf.x - 14 + trot, wolf.y + 18);
    ctx.moveTo(wolf.x + 14, wolf.y + 8); ctx.lineTo(wolf.x + 14 - trot, wolf.y + 18);
    ctx.stroke();
    // Glowing eyes — the threat you spot first at night.
    ctx.fillStyle = dark > 0.5 ? '#ffe14d' : '#ff5a3c';
    ctx.beginPath(); ctx.arc(wolf.x + dir * 26, wolf.y - 7, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(wolf.x + dir * 18, wolf.y - 7, 2.6, 0, Math.PI * 2); ctx.fill();
    if (wolf.hp < wolf.maxHp) drawNodeHp(ctx, wolf.x, wolf.y - 34, wolf.hp / wolf.maxHp);
    if (wolf.state === 'bite') {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SNAP!', wolf.x, wolf.y - 40);
    }
  }
}

function drawPlayer(ctx, game, dark) {
  const p = game.player;
  const bob = p.moving ? Math.sin(game.elapsed * 11) * 2 : Math.sin(game.elapsed * 2) * 1;
  const swingA = p.swing > 0 ? Math.sin((1 - p.swing / 0.32) * Math.PI) : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Cloak and hood, lit warm by the lantern at night.
  const cloak = p.hurtFlash > 0 ? '#e86a6a' : (dark > 0.6 ? '#7a5a34' : '#8a6a3f');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(p.x - 13, p.y + 14);
  ctx.quadraticCurveTo(p.x - 15, p.y - 8 + bob, p.x, p.y - 12 + bob);
  ctx.quadraticCurveTo(p.x + 15, p.y - 8 + bob, p.x + 13, p.y + 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d4023';
  ctx.beginPath(); ctx.arc(p.x, p.y - 12 + bob, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(p.x + p.facing * 3, p.y - 11 + bob, 6.5, 0, Math.PI * 2); ctx.fill();
  // Eyes.
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(p.x + p.facing * 5, p.y - 12 + bob, 1.4, 0, Math.PI * 2); ctx.fill();
  // The hatchet, swinging.
  const armA = -0.6 + swingA * 1.9 * p.facing;
  const hx = p.x + Math.cos(armA) * 22 * p.facing;
  const hy = p.y - 2 + bob + Math.sin(armA) * 14;
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(p.x + p.facing * 8, p.y - 2 + bob); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.fillStyle = '#c9c9cf';
  ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill();
  // Lantern glow carried at the belt.
  if (dark > 0.25 || p.torch > 0) {
    const r = p.torch > 0 ? 150 : 90;
    const glow = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, r);
    glow.addColorStop(0, 'rgba(255, 200, 90, 0.4)');
    glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(p.x - p.facing * 10, p.y + 4, 4, 0, Math.PI * 2); ctx.fill();
  if (p.eatAnim > 0) {
    ctx.fillStyle = '#e84a5f';
    ctx.beginPath(); ctx.arc(p.x + p.facing * 8, p.y - 16 + bob, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFloaters(ctx, game) {
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    const a = 1 - f.t / f.life;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 3;
    const y = f.y - f.t * 34;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillText(f.text, f.x, y);
  }
  ctx.globalAlpha = 1;
}

function drawNightOverlay(ctx, game, dark) {
  // Punch the light holes in an offscreen copy of the dark layer: erasing
  // directly on the main canvas would erase the game art underneath too.
  const off = document.createElement('canvas');
  off.width = VIEW.width;
  off.height = VIEW.height;
  const octx = off.getContext('2d');
  octx.fillStyle = `rgba(6, 12, 32, ${dark * 0.42})`;
  octx.fillRect(0, 0, VIEW.width, VIEW.height);
  octx.globalCompositeOperation = 'destination-out';
  const holes = [];
  for (const fire of game.world.fires) {
    if (fire.fuel > 0) holes.push({ x: fire.x - game.camera.x, y: fire.y - game.camera.y, r: 200 });
  }
  holes.push({ x: game.player.x - game.camera.x, y: game.player.y - game.camera.y, r: game.player.torch > 0 ? 210 : 130 });
  for (const h of holes) {
    const g = octx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = g;
    octx.beginPath(); octx.arc(h.x, h.y, h.r, 0, Math.PI * 2); octx.fill();
  }
  ctx.drawImage(off, 0, 0);
}

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, Math.min(1, frac)), h - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h - 5);
}

function drawHud(ctx, game) {
  if (game.screen === SCREEN.title) return;
  const p = game.player;
  ctx.fillStyle = 'rgba(10, 16, 10, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  bar(ctx, 16, 12, 210, 18, p.hp / PLAYER.maxHp, p.hp < 30 ? '#e84a5f' : '#5fce62', '❤ HEALTH', `${Math.ceil(p.hp)}`);
  bar(ctx, 16, 34, 210, 18, p.hunger / PLAYER.maxHunger, '#f2a541', '🍖 HUNGER', `${Math.ceil(p.hunger)}`);
  bar(ctx, 240, 12, 210, 18, p.warmth / PLAYER.maxWarmth, '#e8833a', '🔥 WARMTH', `${Math.ceil(p.warmth)}`);
  bar(ctx, 240, 34, 210, 18, game.dayTime / DAY_LENGTH, '#7fb3e8', game.phase === 'day' ? '☀ DAY' : game.phase === 'dusk' ? '🌇 DUSK' : '🌙 NIGHT', `Day ${game.day} / 5`);
  // Day pips.
  for (let i = 1; i <= 5; i += 1) {
    ctx.fillStyle = i < game.day ? '#ffd94d' : i === game.day ? '#fff' : 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(480 + i * 22, 24, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Wolves tonight: ${game.wolves.length}${game.phase === 'night' ? `  •  driven off: ${p.kills}` : ''}`, 620, 26);
  ctx.fillText(`Survive to the dawn of Day 6`, 620, 46);
  // Inventory bar.
  ctx.fillStyle = 'rgba(10, 16, 10, 0.55)';
  ctx.fillRect(0, VIEW.height - 56, VIEW.width, 56);
  const inv = [
    ['🪵 Wood', p.wood, ''],
    ['🪨 Stone', p.stone, ''],
    ['🫐 Berries', p.berries, 'E = eat'],
    ['🧵 Fiber', p.fiber, ''],
    ['🔥 Fire', game.world.fires.length, 'F = build (5 wood)'],
    ['⛺ Shelter', game.world.shelters.length, 'B = build (8 wood + 4 stone)'],
    ['🔦 Torch', p.torch > 0 ? `${Math.ceil(p.torch)}s` : '—', 'Q = light (2 wood + 1 fiber)'],
  ];
  let x = 20;
  ctx.font = 'bold 14px sans-serif';
  for (const [label, count, hint] of inv) {
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.fillText(`${label}: ${count}`, x, VIEW.height - 32);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '11px sans-serif';
    ctx.fillText(hint, x, VIEW.height - 14);
    ctx.font = 'bold 14px sans-serif';
    x += 178; // fixed slots: seven slots fit the 1280px bar with room to spare
  }
  // Controls hint and toast.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move  •  Click / Space chop & fight  •  E eat  •  F fire  •  B shelter  •  P pause  •  M mute', VIEW.width - 16, VIEW.height - 64);
  if (game.toastT > 0 && game.toast) {
    ctx.fillStyle = 'rgba(10, 16, 10, 0.7)';
    const w = ctx.measureText(game.toast).width + 28;
    ctx.fillRect((VIEW.width - w) / 2, 76, w, 30);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.toast, VIEW.width / 2, 96);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 14, 10, 0.78)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f2c14e';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(6, 12, 8, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 290, 110, 700, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('EMBERFALL VALE', VIEW.width / 2, 180);
  ctx.fillStyle = '#ffb03a';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('A survival game in a pine valley', VIEW.width / 2, 214);
  ctx.fillStyle = '#fff';
  ctx.font = '16px sans-serif';
  const lines = [
    'Winter is coming to the vale. Gather wood, stone and berries by day,',
    'raise a campfire and a shelter, and hold off the grey wolves at night.',
    'Eat to stay strong, stay warm to stay alive — survive five nights',
    'and see the dawn of Day 6.',
    '',
    'WASD / arrows — walk      Click or Space — chop, mine, fight',
    'E — eat a berry      F — build campfire (5 wood)',
    'B — build shelter (8 wood + 4 stone)      Q — light a torch',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 258 + i * 26));
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('— Click or press Enter to begin —', VIEW.width / 2, 540);
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(10, 4, 4, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 170, 600, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e84a5f';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('THE VALE CLAIMS YOU', VIEW.width / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  const cause = game.deathCause === 'wolves' ? 'The grey wolves pulled you down in the dark.'
    : game.deathCause === 'frozen' ? 'Cold and hunger took you in the night.'
    : 'Your strength gave out in the wilds.';
  ctx.fillText(cause, VIEW.width / 2, 282);
  ctx.fillText(`You survived ${game.player.daysLived} night${game.player.daysLived === 1 ? '' : 's'}  •  gathered ${game.player.gathered}  •  built ${game.player.built}  •  wolves driven off ${game.player.kills}`, VIEW.width / 2, 316);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Click or press Enter to try again', VIEW.width / 2, 452);
}

function drawVictory(ctx, game) {
  ctx.fillStyle = 'rgba(20, 16, 4, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 340, 150, 600, 360);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('DAWN OF DAY 6', VIEW.width / 2, 220);
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText('Five nights survived — the vale is yours.', VIEW.width / 2, 258);
  ctx.font = '18px sans-serif';
  ctx.fillText(`Gathered ${game.player.gathered}  •  built ${game.player.built}  •  wolves driven off ${game.player.kills}`, VIEW.width / 2, 300);
  ctx.fillText('Wren hangs the lantern by the door and rests at last.', VIEW.width / 2, 330);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('Click or press Enter to play again', VIEW.width / 2, 460);
}

function drawPaused(ctx, game) {
  ctx.fillStyle = 'rgba(6, 12, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.font = '16px sans-serif';
  ctx.fillText('Press P or Esc to carry on', VIEW.width / 2, VIEW.height / 2 + 26);
}

function onScreen(game, x, y, margin) {
  const { camera } = game;
  return x > camera.x - margin && x < camera.x + VIEW.width + margin
    && y > camera.y - margin && y < camera.y + VIEW.height + margin;
}
