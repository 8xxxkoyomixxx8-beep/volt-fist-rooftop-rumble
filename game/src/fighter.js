// A fighter: position and physics on the rooftop, a small state machine
// (free, attack, hit, blockstun, ko, win), and the boxes the combat module
// tests. A fighter never decides whether it was hit — combat.js does — it
// only knows how to move, swing, reel and fall.

import { GROUND_Y, PHYSICS, STAGE_LEFT, STAGE_RIGHT } from './config.js';

export class Fighter {
  constructor(spec, controls, startX, facing) {
    this.spec = spec;
    this.controls = controls;
    this.startX = startX;
    this.startFacing = facing;
    this.roundsWon = 0;
    this.reset();
  }

  reset() {
    this.x = this.startX;
    this.y = GROUND_Y;
    this.vx = 0;
    this.pushVx = 0; // knockback impulse, decays every frame
    this.vy = 0;
    this.facing = this.startFacing;
    this.health = 100;
    this.state = 'free';
    this.stateFrame = 0;
    this.attack = null; // { kind, move, hasHit } while state === 'attack'
    this.blocking = false;
    this.flash = 0; // frames of white hit-flash left
    this.walkCycle = 0;
  }

  get grounded() {
    return this.y >= GROUND_Y;
  }

  get width() {
    return this.spec.bodyWidth;
  }

  get height() {
    return this.spec.bodyHeight;
  }

  hurtbox() {
    return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
  }

  // The live hitbox of the current swing, or null when no part of the swing
  // can connect this frame. `reach` is measured past the body's front edge.
  attackBox() {
    if (this.state !== 'attack' || this.attack === null) return null;
    const { move } = this.attack;
    const frame = this.stateFrame;
    if (frame < move.startup || frame >= move.startup + move.active) return null;
    const front = this.x + (this.width / 2) * this.facing;
    const x = this.facing === 1 ? front : front - move.reach;
    return { x, y: this.y - move.height - 17, w: move.reach, h: 34 };
  }

  startAttack(kind) {
    this.state = 'attack';
    this.stateFrame = 0;
    this.attack = { kind, move: this.spec.moves[kind], hasHit: false };
  }

  // Called by combat.js when a swing connects with this fighter.
  takeHit(move, attacker, blocked) {
    if (blocked) {
      this.health = Math.max(0, this.health - move.chip);
      this.state = this.health <= 0 ? 'ko' : 'blockstun';
      this.stateFrame = 0;
      this.stunFrames = move.blockstun;
      this.pushVx = attacker.facing * move.pushback * 0.7;
    } else {
      this.health = Math.max(0, this.health - move.damage);
      this.state = this.health <= 0 ? 'ko' : 'hit';
      this.stateFrame = 0;
      this.stunFrames = move.hitstun;
      this.pushVx = attacker.facing * move.pushback;
      this.flash = 4;
    }
    this.attack = null;
    return this.state === 'ko';
  }

  update(input, opponent, controlOpen, sfx) {
    this.stateFrame++;
    if (this.flash > 0) this.flash--;

    // Knockback and gravity always apply, whatever the state.
    if (Math.abs(this.pushVx) > 0.05) {
      this.x += this.pushVx;
      this.pushVx *= 0.82;
    } else {
      this.pushVx = 0;
    }
    if (!this.grounded || this.vy < 0) {
      this.y += this.vy;
      this.vy += PHYSICS.gravity;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
      }
    }
    this.x = Math.max(STAGE_LEFT + this.width / 2, Math.min(STAGE_RIGHT - this.width / 2, this.x));

    if (this.state === 'ko' || this.state === 'win') {
      this.blocking = false;
      return;
    }
    if (this.state === 'hit' || this.state === 'blockstun') {
      this.blocking = this.state === 'blockstun';
      if (this.stateFrame >= this.stunFrames) {
        this.state = 'free';
        this.stateFrame = 0;
      }
      return;
    }
    if (this.state === 'attack') {
      const { move } = this.attack;
      if (this.stateFrame === move.startup) sfx.swing(this.attack.kind === 'heavy');
      if (this.stateFrame >= move.startup + move.active + move.recovery) {
        this.state = 'free';
        this.stateFrame = 0;
        this.attack = null;
      }
      this.blocking = false;
      return;
    }

    // state === 'free'
    if (this.grounded) this.facing = opponent.x >= this.x ? 1 : -1;
    this.blocking = false;
    if (!controlOpen) return;

    const c = this.controls;
    if (input.isDown(c.block) && this.grounded) {
      this.blocking = true;
      return;
    }
    if (input.wasPressed(c.light) && this.grounded) {
      this.startAttack('light');
      return;
    }
    if (input.wasPressed(c.heavy) && this.grounded) {
      this.startAttack('heavy');
      return;
    }
    let move = 0;
    if (input.isDown(c.left)) move -= 1;
    if (input.isDown(c.right)) move += 1;
    if (move !== 0) {
      this.x += move * this.spec.walkSpeed;
      this.walkCycle += 0.16;
      this.x = Math.max(STAGE_LEFT + this.width / 2, Math.min(STAGE_RIGHT - this.width / 2, this.x));
    }
    if (input.wasPressed(c.jump) && this.grounded) {
      this.vy = PHYSICS.jumpVelocity;
      this.y += this.vy;
      sfx.jump();
    }
  }

  // Two bodies may not share the rooftop: push overlapping fighters apart.
  static separate(a, b) {
    const minGap = (a.width + b.width) / 2;
    const gap = b.x - a.x;
    if (Math.abs(gap) >= minGap) return;
    if (!a.grounded || !b.grounded) return;
    const push = (minGap - Math.abs(gap)) / 2 * Math.sign(gap || 1);
    a.x -= push;
    b.x += push;
    a.x = Math.max(STAGE_LEFT + a.width / 2, Math.min(STAGE_RIGHT - a.width / 2, a.x));
    b.x = Math.max(STAGE_LEFT + b.width / 2, Math.min(STAGE_RIGHT - b.width / 2, b.x));
  }
}
