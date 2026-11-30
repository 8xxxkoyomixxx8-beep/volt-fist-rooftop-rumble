// Hit resolution: the one place a swing becomes damage. Tests the
// attacker's live hitbox against the defender's hurtbox once per swing,
// tells a clean hit from a blocked one (the defender must be holding block
// and facing the attacker), and reports the hitstop the caller should
// freeze the world for — the pause that makes a hit land.

export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Returns { hitstop, spark } when the swing connects, else null. `spark`
// says where and how the effect should render: 'hit', 'block' or 'ko'.
export function resolveSwing(attacker, defender, sfx) {
  if (attacker.state !== 'attack' || attacker.attack === null || attacker.attack.hasHit) return null;
  const box = attacker.attackBox();
  if (box === null) return null;
  if (!overlaps(box, defender.hurtbox())) return null;

  attacker.attack.hasHit = true;
  const move = attacker.attack.move;
  const facingAttacker = defender.facing === -attacker.facing;
  const blocked = defender.grounded && facingAttacker &&
    (defender.state === 'blockstun' || (defender.state === 'free' && defender.blocking));
  const ko = defender.takeHit(move, attacker, blocked);

  const sparkX = defender.x - defender.facing * (defender.width / 2);
  const sparkY = box.y + box.h / 2;
  if (ko) {
    sfx.ko();
    return { hitstop: 10, spark: { x: sparkX, y: sparkY, kind: 'ko' } };
  }
  if (blocked) {
    sfx.block();
    return { hitstop: 2, spark: { x: sparkX, y: sparkY, kind: 'block' } };
  }
  sfx.hit(attacker.attack.kind === 'heavy');
  return { hitstop: move.hitstop, spark: { x: sparkX, y: sparkY, kind: attacker.attack.kind } };
}
