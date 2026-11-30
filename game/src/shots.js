// Screenshot scenes. The maker photographs the game by opening it with
// ?shot=<name>: each name arranges the real game objects into a moment the
// camera should catch — a live exchange, the KO, the winner — and the
// normal renderer draws it. Nothing here draws anything itself, so a
// screenshot can only ever show what the game itself renders.

export function applyShot(game, name) {
  const { p1, p2 } = game;
  if (name === 'fight') {
    game.phase = 'fight';
    game.round = 2;
    game.secondsLeft = 41;
    p1.roundsWon = 1;
    p1.x = 372;
    p2.x = 486;
    p1.health = 78;
    p2.health = 56;
    p1.displayHealth = 78;
    p2.displayHealth = 71; // the ghost of the last hit, still draining
    p1.startAttack('heavy');
    p1.stateFrame = p1.spec.moves.heavy.startup + 1; // fully extended
    p2.state = 'hit';
    p2.stunFrames = 999;
    p2.stateFrame = 2;
    const box = p1.attackBox();
    game.sparks.push({ x: p2.x - p2.width / 2, y: box ? box.y + box.h / 2 : 300, kind: 'heavy', frame: 3, life: 12 });
  } else if (name === 'ko') {
    game.phase = 'roundEnd';
    game.endKind = 'ko';
    game.frame = 60;
    game.round = 2;
    game.secondsLeft = 38;
    p1.roundsWon = 1;
    p1.x = 400;
    p2.x = 520;
    p1.health = 64;
    p1.displayHealth = 64;
    p2.health = 0;
    p2.displayHealth = 12;
    p2.state = 'ko';
    p1.state = 'win';
  } else if (name === 'win') {
    game.phase = 'matchEnd';
    game.round = 3;
    game.secondsLeft = 23;
    p1.roundsWon = 2;
    p1.x = 420;
    p2.x = 560;
    p1.health = 47;
    p1.displayHealth = 47;
    p2.health = 0;
    p2.displayHealth = 0;
    p2.state = 'ko';
    p1.state = 'win';
  }
  // 'title' and anything unknown: the title screen the game boots into.
}
