// Everything the player sees: the rooftop at dusk, the two fighters drawn
// as original vector characters whose poses follow their state, the HUD
// (health bars with a trailing damage ghost, round pips, the clock), hit
// sparks, and the title / round / KO / winner cards.

import { GROUND_Y, MATCH, VIEW } from './config.js';

function line(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function text(ctx, value, x, y, size, color, align = 'center', weight = 700, font = 'Arial, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

// ---------- the stage ----------

export function drawStage(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#1b1040');
  sky.addColorStop(0.55, '#5a2050');
  sky.addColorStop(1, '#c94f30');
  rect(ctx, 0, 0, VIEW.width, GROUND_Y, '#000');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);

  // A low sun and its glow, sinking behind the skyline.
  circle(ctx, 700, 300, 90, 'rgba(255,150,60,0.18)');
  circle(ctx, 700, 300, 52, '#ffb03a');

  // Far skyline.
  ctx.fillStyle = '#241a4a';
  const far = [[0, 300, 90], [80, 260, 70], [140, 320, 110], [240, 280, 60], [300, 310, 90], [390, 250, 80], [470, 315, 100], [560, 285, 70], [640, 325, 90], [740, 270, 80], [820, 310, 70], [890, 290, 70]];
  for (const [x, top, w] of far) ctx.fillRect(x, top, w, GROUND_Y - top);
  // Near skyline with lit windows.
  ctx.fillStyle = '#150f30';
  const near = [[30, 350, 120], [200, 330, 90], [420, 360, 130], [610, 340, 100], [790, 355, 140]];
  for (const [x, top, w] of near) ctx.fillRect(x, top, w, GROUND_Y - top);
  ctx.fillStyle = 'rgba(255,210,110,0.75)';
  for (let i = 0; i < near.length; i++) {
    const [x, top, w] = near[i];
    for (let wx = x + 12; wx < x + w - 10; wx += 22) {
      for (let wy = top + 14; wy < GROUND_Y - 16; wy += 26) {
        if ((wx * 7 + wy * 13 + i) % 3 !== 0) ctx.fillRect(wx, wy, 7, 9);
      }
    }
  }

  // Rooftop props: a water tower and an antenna with a blinking light.
  ctx.fillStyle = '#0d0a24';
  ctx.fillRect(52, 356, 64, 112);
  ctx.beginPath();
  ctx.moveTo(46, 356);
  ctx.lineTo(122, 356);
  ctx.lineTo(104, 322);
  ctx.lineTo(64, 322);
  ctx.closePath();
  ctx.fill();
  line(ctx, 880, GROUND_Y, 880, 330, 5, '#0d0a24');
  line(ctx, 880, 348, 852, 330, 3, '#0d0a24');
  line(ctx, 880, 348, 908, 330, 3, '#0d0a24');
  if (Math.floor(t / 30) % 2 === 0) circle(ctx, 880, 326, 4, '#ff4455');

  // The rooftop floor and its neon edge.
  rect(ctx, 0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y, '#17122e');
  rect(ctx, 0, GROUND_Y, VIEW.width, 5, '#ff2e88');
  rect(ctx, 0, GROUND_Y + 5, VIEW.width, 2, 'rgba(255,46,136,0.35)');
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 30; x < VIEW.width; x += 92) ctx.fillRect(x, GROUND_Y + 26, 54, 3);

  // String lights sagging over the roof.
  ctx.strokeStyle = 'rgba(20,12,40,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 66);
  ctx.quadraticCurveTo(480, 128, 840, 66);
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const p = i / 10;
    const x = (1 - p) * (1 - p) * 120 + 2 * (1 - p) * p * 480 + p * p * 840;
    const y = (1 - p) * (1 - p) * 66 + 2 * (1 - p) * p * 128 + p * p * 66;
    circle(ctx, x, y + 5, 3.5, i % 2 === 0 ? '#ffd166' : '#19c2b8');
  }
}

// ---------- the fighters ----------

// How far a swing has travelled: pulled back during startup, fully out for
// the active frames, folding away through recovery.
function swingExtension(fighter) {
  if (fighter.state !== 'attack' || fighter.attack === null) return 0;
  const { move } = fighter.attack;
  const f = fighter.stateFrame;
  if (f < move.startup) return -0.25 * (f / move.startup);
  if (f < move.startup + move.active) return 1;
  return Math.max(0, 1 - (f - move.startup - move.active) / move.recovery);
}

export function drawFighter(ctx, fighter, t) {
  const c = fighter.flash > 0
    ? { main: '#ffffff', dark: '#e8e8e8', skin: '#ffffff', accent: '#ffffff', hair: '#ffffff' }
    : fighter.spec.colors;
  const f = fighter.facing;
  const x = fighter.x;
  const feet = fighter.y;
  const H = fighter.height;
  const isEmber = fighter.spec.name === 'EMBER';
  const hipY = feet - H * 0.46;
  const shoulderY = feet - H * 0.8;
  const headY = feet - H * 0.93;

  if (fighter.state === 'ko') {
    // Flat on the rooftop: body horizontal, head at the back, stars circling.
    const dir = -fighter.facing;
    rect(ctx, Math.min(x, x + dir * 96) - 4, feet - 20, 104, 16, c.dark);
    rect(ctx, Math.min(x, x + dir * 96) - 4, feet - 24, 104, 8, c.main);
    circle(ctx, x + dir * 108, feet - 14, 13, c.skin);
    for (let i = 0; i < 3; i++) {
      const a = t / 18 + (i * Math.PI * 2) / 3;
      circle(ctx, x + dir * 108 + Math.cos(a) * 20, feet - 34 + Math.sin(a) * 6, 3, '#ffd166');
    }
    return;
  }

  const lean = fighter.state === 'hit' ? -f * 7 : fighter.state === 'attack' ? f * 3 : 0;
  const bob = fighter.state === 'free' && fighter.grounded ? Math.sin(t / 9 + fighter.walkCycle) * 2 : 0;
  const walking = fighter.state === 'free' && fighter.grounded && Math.abs(fighter.walkCycle % 1) > 0.001;
  const step = walking ? Math.sin(fighter.walkCycle * 6) * 12 : 6;

  // Legs.
  line(ctx, x - 4, hipY, x - step, feet, 11, c.dark);
  line(ctx, x + 4, hipY, x + step * 0.8, feet, 11, c.dark);
  // Torso.
  line(ctx, x + lean, hipY, x + lean * 1.6, shoulderY + bob, isEmber ? 20 : 26, c.main);
  // Head and hair.
  const headX = x + lean * 1.8;
  circle(ctx, headX, headY + bob, 13, c.skin);
  if (isEmber) {
    // A ponytail swept behind her.
    line(ctx, headX - f * 8, headY - 6 + bob, headX - f * 26, headY + 12 + bob, 8, c.hair);
    ctx.fillStyle = c.hair;
    ctx.beginPath();
    ctx.arc(headX, headY - 4 + bob, 13, Math.PI, Math.PI * 2);
    ctx.fill();
  } else {
    // A mohawk crest.
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(headX - 3, headY - 10 + bob);
    ctx.lineTo(headX + 2, headY - 26 + bob);
    ctx.lineTo(headX + 7, headY - 10 + bob);
    ctx.closePath();
    ctx.fill();
  }

  const ext = swingExtension(fighter);
  const moveY = fighter.attack ? feet - fighter.attack.move.height : 0;
  const shoulderX = x + lean * 1.6;

  if (fighter.blocking || fighter.state === 'blockstun') {
    // Both gloves up in a guard, with a shield arc in front.
    line(ctx, shoulderX, shoulderY + bob, x + f * 20, shoulderY + 8 + bob, 9, c.main);
    line(ctx, shoulderX, shoulderY + bob, x + f * 18, hipY - 4 + bob, 9, c.main);
    circle(ctx, x + f * 22, shoulderY + 6 + bob, 8, c.accent);
    circle(ctx, x + f * 20, hipY - 6 + bob, 8, c.accent);
    ctx.strokeStyle = 'rgba(120,200,255,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (f === 1) ctx.arc(x + f * 10, feet - H * 0.55, 46, -1.15, 1.15);
    else ctx.arc(x + f * 10, feet - H * 0.55, 46, Math.PI - 1.15, Math.PI + 1.15);
    ctx.stroke();
    return;
  }

  if (fighter.state === 'attack' && fighter.attack !== null) {
    const kind = fighter.attack.kind;
    if (isEmber && kind === 'heavy') {
      // Flare Kick: the leg does the reaching, arms thrown back.
      const footX = x + f * (26 + ext * fighter.attack.move.reach * 0.82);
      line(ctx, x + 2, hipY, footX, moveY, 10, c.dark);
      circle(ctx, footX, moveY, 7, c.accent);
      line(ctx, shoulderX, shoulderY + bob, x - f * 16, shoulderY + 10 + bob, 8, c.main);
      line(ctx, shoulderX, shoulderY + bob, x - f * 10, hipY + bob, 8, c.main);
    } else {
      // A punch: front glove travels the reach, rear glove guards the chin.
      const fistX = x + f * (24 + ext * fighter.attack.move.reach * 0.82);
      line(ctx, shoulderX, shoulderY + bob, fistX, moveY, 10, c.main);
      circle(ctx, fistX, moveY, kind === 'heavy' ? 14 : 10, c.accent);
      line(ctx, shoulderX, shoulderY + bob, x - f * 4, shoulderY + 14 + bob, 9, c.main);
      circle(ctx, x - f * 2, shoulderY + 15 + bob, 8, c.accent);
    }
    // The standing leg still reads under a kick.
    if (isEmber && kind === 'heavy') line(ctx, x - 4, hipY, x - 6, feet, 11, c.dark);
    return;
  }

  if (fighter.state === 'win') {
    line(ctx, shoulderX, shoulderY + bob, x + f * 6, shoulderY - 26, 9, c.main);
    circle(ctx, x + f * 6, shoulderY - 30, 8, c.accent);
    line(ctx, shoulderX, shoulderY + bob, x - f * 14, hipY - 2, 9, c.main);
    return;
  }

  // Idle / walk / hit: a loose guard stance.
  const flail = fighter.state === 'hit' ? -f * 8 : 0;
  line(ctx, shoulderX, shoulderY + bob, x + f * 18, shoulderY + 12 + bob + flail, 9, c.main);
  circle(ctx, x + f * 20, shoulderY + 13 + bob + flail, 8, c.accent);
  line(ctx, shoulderX, shoulderY + bob, x + f * 6, hipY - 2 + bob, 9, c.main);
  circle(ctx, x + f * 7, hipY - 1 + bob, 8, c.accent);
}

// ---------- effects ----------

export function drawSpark(ctx, spark) {
  const p = spark.frame / spark.life; // 0 fresh, 1 spent
  const rays = spark.kind === 'ko' ? 12 : 8;
  const reach = (spark.kind === 'ko' ? 64 : spark.kind === 'light' ? 30 : 44) * (0.4 + p * 0.9);
  const color = spark.kind === 'block' ? '#7cc4ff' : spark.kind === 'ko' ? '#ffd166' : '#fff3b0';
  ctx.globalAlpha = 1 - p;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + spark.frame * 0.12;
    line(ctx, spark.x, spark.y, spark.x + Math.cos(a) * reach, spark.y + Math.sin(a) * reach, 3.5, color);
  }
  circle(ctx, spark.x, spark.y, (1 - p) * 10 + 3, color);
  ctx.globalAlpha = 1;
}

// ---------- HUD ----------

function healthBar(ctx, fighter, x, y, w, flip) {
  const pct = Math.max(0, fighter.health) / 100;
  const ghost = Math.max(0, (fighter.displayHealth ?? fighter.health)) / 100;
  ctx.save();
  ctx.beginPath();
  const slant = 10;
  ctx.moveTo(x + (flip ? 0 : slant), y);
  ctx.lineTo(x + w - (flip ? slant : 0), y);
  ctx.lineTo(x + w - (flip ? 0 : slant), y + 20);
  ctx.lineTo(x + (flip ? slant : 0), y + 20);
  ctx.closePath();
  ctx.clip();
  rect(ctx, x, y, w, 20, '#2a1030');
  const fillW = w * ghost;
  rect(ctx, flip ? x + w - fillW : x, y, fillW, 20, '#e8e4da');
  const hpW = w * pct;
  const grad = ctx.createLinearGradient(x, y, x, y + 20);
  grad.addColorStop(0, '#8dff57');
  grad.addColorStop(1, '#2fae4e');
  if (pct <= 0.3) {
    grad.addColorStop(0, '#ff7a5c');
    grad.addColorStop(1, '#d92b2b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(flip ? x + w - hpW : x, y, hpW, 20);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 20);
}

export function drawHUD(ctx, p1, p2, secondsLeft) {
  healthBar(ctx, p1, 36, 22, 392, false);
  healthBar(ctx, p2, 532, 22, 392, true);
  text(ctx, p1.spec.name, 44, 58, 19, '#19c2b8', 'left', 800);
  text(ctx, p2.spec.name, 916, 58, 19, '#ff6a4d', 'right', 800);
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    circle(ctx, 52 + i * 22, 78, 7, i < p1.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)');
    circle(ctx, 908 - i * 22, 78, 7, i < p2.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)');
  }
  rect(ctx, 452, 16, 56, 44, 'rgba(10,8,26,0.85)');
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.strokeRect(452, 16, 56, 44);
  text(ctx, String(Math.max(0, secondsLeft)), 480, 39, 30, secondsLeft <= 10 ? '#ff5c5c' : '#ffffff', 'center', 800);
}

// ---------- cards and screens ----------

function banner(ctx, big, small, bigColor = '#ffffff') {
  rect(ctx, 0, 190, VIEW.width, 150, 'rgba(8,6,20,0.72)');
  rect(ctx, 0, 190, VIEW.width, 4, '#ff2e88');
  rect(ctx, 0, 336, VIEW.width, 4, '#ff2e88');
  text(ctx, big, 480, 248, 64, bigColor, 'center', 900);
  if (small) text(ctx, small, 480, 306, 21, '#cfc8e8', 'center', 600);
}

export function drawTitle(ctx, t) {
  drawStage(ctx, t);
  rect(ctx, 0, 0, VIEW.width, VIEW.height, 'rgba(8,6,20,0.45)');
  text(ctx, 'VOLT FIST', 480, 128, 92, '#ffe14d', 'center', 900);
  text(ctx, 'ROOFTOP RUMBLE', 480, 186, 34, '#ff2e88', 'center', 800);
  text(ctx, 'JOLT, the Living Dynamo   vs   EMBER, the Rooftop Comet', 480, 238, 20, '#ffffff', 'center', 700);
  if (Math.floor(t / 28) % 2 === 0) text(ctx, 'PRESS ENTER TO FIGHT', 480, 300, 26, '#8dff57', 'center', 800);
  text(ctx, 'PLAYER 1 — A/D move · W jump · S block · F light · G heavy', 480, 392, 19, '#19c2b8', 'center', 700);
  text(ctx, 'PLAYER 2 — ←/→ move · ↑ jump · ↓ block · , light · . heavy', 480, 424, 19, '#ff6a4d', 'center', 700);
  text(ctx, 'Block to blunt a hit. Heavy attacks reach further and hit harder — but whiff one and you are open.', 480, 472, 16, '#cfc8e8', 'center', 500);
}

export function drawRoundCard(ctx, round, frame) {
  if (frame < MATCH.fightCallFrame) banner(ctx, `ROUND ${round}`, 'First to take two rounds takes the roof');
  else banner(ctx, 'FIGHT!', '', '#8dff57');
}

export function drawKO(ctx, byKO) {
  banner(ctx, byKO ? 'K.O.!' : 'TIME UP', '', '#ffd166');
}

export function drawMatchEnd(ctx, winner, loser) {
  rect(ctx, 0, 0, VIEW.width, VIEW.height, 'rgba(8,6,20,0.55)');
  text(ctx, `${winner.spec.name} WINS`, 480, 150, 66, '#ffe14d', 'center', 900);
  text(ctx, `${winner.spec.title} takes the rooftop, ${winner.roundsWon} rounds to ${loser.roundsWon}`, 480, 208, 21, '#ffffff', 'center', 600);
  if (Math.floor(Date.now() / 450) % 2 === 0) text(ctx, 'PRESS ENTER FOR A REMATCH', 480, 300, 24, '#8dff57', 'center', 800);
}
