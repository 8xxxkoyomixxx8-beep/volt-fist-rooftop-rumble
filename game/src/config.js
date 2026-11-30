// Volt Fist: Rooftop Rumble — every number that shapes a fight lives here:
// the stage, the clock, and each fighter's body and moves. A move's `reach`
// is how far its hitbox extends past the fighter's front, so a heavy attack
// genuinely out-ranges a light one, and its `recovery` is how long the
// attacker is open after whiffing it.

export const VIEW = { width: 960, height: 540 };
export const GROUND_Y = 468; // top of the rooftop floor the fighters stand on
export const STAGE_LEFT = 36;
export const STAGE_RIGHT = VIEW.width - 36;

export const MATCH = {
  health: 100,
  roundSeconds: 60,
  roundsToWin: 2, // best of three
  introFrames: 100, // "ROUND n" card before control opens
  fightCallFrame: 62, // frame of the intro where "FIGHT!" lands
  endFrames: 170, // how long the KO / time-up card stays up
};

export const PHYSICS = {
  gravity: 0.85,
  jumpVelocity: -15.2,
};

// One keyboard, two players. Keys are KeyboardEvent.code values, so the
// layout of the physical keyboard does not matter.
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', light: 'KeyF', heavy: 'KeyG' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', light: 'Comma', heavy: 'Period' },
};

export const FIGHTERS = {
  jolt: {
    name: 'JOLT',
    title: 'The Living Dynamo',
    walkSpeed: 3.1,
    bodyWidth: 52,
    bodyHeight: 128,
    colors: { main: '#19c2b8', dark: '#0d7a74', skin: '#f2b98a', accent: '#ffe14d', hair: '#10304a' },
    moves: {
      light: { label: 'Volt Jab', startup: 6, active: 4, recovery: 11, reach: 60, height: 96, damage: 5, pushback: 3.2, hitstun: 13, blockstun: 8, hitstop: 3, chip: 1 },
      heavy: { label: 'Thunder Hook', startup: 14, active: 5, recovery: 23, reach: 88, height: 100, damage: 11, pushback: 7.5, hitstun: 21, blockstun: 13, hitstop: 6, chip: 2 },
    },
  },
  ember: {
    name: 'EMBER',
    title: 'The Rooftop Comet',
    walkSpeed: 3.7,
    bodyWidth: 44,
    bodyHeight: 124,
    colors: { main: '#e8452c', dark: '#96231a', skin: '#c97e56', accent: '#ffb03a', hair: '#2a1410' },
    moves: {
      light: { label: 'Ember Flick', startup: 5, active: 3, recovery: 10, reach: 56, height: 92, damage: 4, pushback: 2.8, hitstun: 12, blockstun: 7, hitstop: 3, chip: 1 },
      heavy: { label: 'Flare Kick', startup: 12, active: 5, recovery: 21, reach: 96, height: 62, damage: 10, pushback: 6.5, hitstun: 20, blockstun: 12, hitstop: 6, chip: 2 },
    },
  },
};
