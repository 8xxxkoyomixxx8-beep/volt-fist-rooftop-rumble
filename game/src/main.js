// Volt Fist: Rooftop Rumble — the match itself. Owns the two fighters, the
// round state machine (title → intro → fight → round end → match end), the
// clock, hitstop, and the render loop. Combat and drawing live in their own
// modules; this file only decides what happens next.

import { CONTROLS, FIGHTERS, MATCH, VIEW } from './config.js';
import { Input } from './input.js';
import { SoundFX } from './audio.js';
import { Fighter } from './fighter.js';
import { resolveSwing } from './combat.js';
import { drawStage, drawFighter, drawSpark, drawHUD, drawTitle, drawRoundCard, drawKO, drawMatchEnd } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const status = document.getElementById('status');

const input = new Input(window);
const sfx = new SoundFX();
window.addEventListener('keydown', () => sfx.unlock());
window.addEventListener('pointerdown', () => sfx.unlock());

const game = {
  phase: 'title',
  frame: 0,
  round: 1,
  secondsLeft: MATCH.roundSeconds,
  timerFrames: MATCH.roundSeconds * 60,
  hitstop: 0,
  endKind: null,
  sparks: [],
  p1: new Fighter(FIGHTERS.jolt, CONTROLS.p1, 300, 1),
  p2: new Fighter(FIGHTERS.ember, CONTROLS.p2, 660, -1),
};
game.p1.displayHealth = MATCH.health;
game.p2.displayHealth = MATCH.health;

function announce(message) {
  if (status) status.textContent = message;
}

function resetRound() {
  const p1Wins = game.p1.roundsWon;
  const p2Wins = game.p2.roundsWon;
  game.p1.reset();
  game.p2.reset();
  game.p1.roundsWon = p1Wins;
  game.p2.roundsWon = p2Wins;
  game.p1.displayHealth = MATCH.health;
  game.p2.displayHealth = MATCH.health;
  game.timerFrames = MATCH.roundSeconds * 60;
  game.secondsLeft = MATCH.roundSeconds;
  game.sparks = [];
  game.hitstop = 0;
  game.endKind = null;
  game.frame = 0;
}

function startMatch() {
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  game.round = 1;
  resetRound();
  game.phase = 'intro';
  announce(`Round 1. ${game.p1.spec.name} versus ${game.p2.spec.name}.`);
}

function endRound(winner, kind) {
  game.phase = 'roundEnd';
  game.endKind = kind;
  game.frame = 0;
  if (winner !== null) {
    winner.roundsWon++;
    if (winner.state !== 'ko') {
      winner.state = 'win';
      winner.attack = null;
    }
    announce(kind === 'ko' ? `Knockout. ${winner.spec.name} takes round ${game.round}.` : `Time up. ${winner.spec.name} takes round ${game.round}.`);
  } else {
    announce('Time up. The round is a draw.');
  }
}

function updateFight(controlOpen) {
  const { p1, p2 } = game;
  if (game.hitstop > 0) {
    game.hitstop--;
    return;
  }
  p1.update(input, p2, controlOpen, sfx);
  p2.update(input, p1, controlOpen, sfx);
  if (controlOpen) {
    for (const [attacker, defender] of [[p1, p2], [p2, p1]]) {
      const result = resolveSwing(attacker, defender, sfx);
      if (result !== null) {
        game.hitstop = Math.max(game.hitstop, result.hitstop);
        game.sparks.push({ ...result.spark, frame: 0, life: result.spark.kind === 'ko' ? 18 : 12 });
        if (defender.state === 'ko') {
          endRound(attacker, 'ko');
          break;
        }
      }
    }
  }
  Fighter.separate(p1, p2);
  for (const fighter of [p1, p2]) {
    if (fighter.displayHealth > fighter.health) {
      fighter.displayHealth = Math.max(fighter.health, fighter.displayHealth - 0.35);
    }
  }
}

function update() {
  game.frame++;
  for (const spark of game.sparks) spark.frame++;
  game.sparks = game.sparks.filter((spark) => spark.frame < spark.life);

  if (game.phase === 'title') {
    if (input.wasPressed('Enter')) startMatch();
  } else if (game.phase === 'intro') {
    updateFight(false);
    if (game.frame === MATCH.fightCallFrame) sfx.bell(1);
    if (game.frame >= MATCH.introFrames) {
      game.phase = 'fight';
      game.frame = 0;
    }
  } else if (game.phase === 'fight') {
    updateFight(true);
    if (game.phase === 'fight') {
      game.timerFrames--;
      game.secondsLeft = Math.ceil(game.timerFrames / 60);
      if (game.timerFrames <= 0) {
        const winner = game.p1.health === game.p2.health ? null : game.p1.health > game.p2.health ? game.p1 : game.p2;
        endRound(winner, 'time');
      }
    }
  } else if (game.phase === 'roundEnd') {
    updateFight(false);
    if (game.frame >= MATCH.endFrames) {
      if (game.p1.roundsWon >= MATCH.roundsToWin || game.p2.roundsWon >= MATCH.roundsToWin) {
        game.phase = 'matchEnd';
        const winner = game.p1.roundsWon > game.p2.roundsWon ? game.p1 : game.p2;
        announce(`${winner.spec.name} wins the match. Press Enter for a rematch.`);
      } else {
        game.round++;
        resetRound();
        game.phase = 'intro';
        announce(`Round ${game.round}.`);
      }
    }
  } else if (game.phase === 'matchEnd') {
    updateFight(false);
    if (input.wasPressed('Enter')) startMatch();
  }
  input.endFrame();
}

function render(t) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (game.phase === 'title') {
    drawTitle(ctx, t);
    return;
  }
  drawStage(ctx, t);
  // The loser (or the fighter further back) draws first.
  const order = game.p2.state === 'ko' ? [game.p2, game.p1] : [game.p1, game.p2];
  for (const fighter of order) drawFighter(ctx, fighter, t);
  for (const spark of game.sparks) drawSpark(ctx, spark);
  drawHUD(ctx, game.p1, game.p2, game.secondsLeft);
  if (game.phase === 'intro') drawRoundCard(ctx, game.round, game.frame);
  if (game.phase === 'roundEnd') drawKO(ctx, game.endKind === 'ko');
  if (game.phase === 'matchEnd') {
    const winner = game.p1.roundsWon > game.p2.roundsWon ? game.p1 : game.p2;
    const loser = winner === game.p1 ? game.p2 : game.p1;
    drawMatchEnd(ctx, winner, loser);
  }
  if (game.phase === 'fight' || game.phase === 'intro') {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '500 13px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P1  A/D move · W jump · S block · F light · G heavy        P2  ←/→ move · ↑ jump · ↓ block · , light · . heavy', 480, 524);
  }
}

// ?shot=<name> freezes a staged moment for the maker's screenshots.
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName !== null) applyShot(game, shotName);

let last = 0;
let accumulator = 0;
function loop(timestamp) {
  requestAnimationFrame(loop);
  if (last === 0) last = timestamp;
  accumulator += Math.min(100, timestamp - last);
  last = timestamp;
  const step = 1000 / 60;
  let steps = 0;
  while (accumulator >= step && steps < 4) {
    if (shotName === null) update();
    accumulator -= step;
    steps++;
  }
  render(Math.floor(timestamp / 16));
}
requestAnimationFrame(loop);
