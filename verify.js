const assert = require("node:assert/strict");
// Pure scoring and purchase checks, no combat or clock advancement.
assert.deepEqual(
  [5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 18, 19, 20].map(creaturePoints),
  [4, 4, 5, 5, 6, 6, 8, 8, 10, 10, 12, 12, 15, 15],
);
function ordersOf(ids) {
  if (!ids.length) return [[]];
  return ids.flatMap((id) =>
    ordersOf(ids.filter((other) => other !== id)).map((rest) => [id, ...rest]),
  );
}
for (let f = 0; f < factions.length; f++) {
  for (const order of ordersOf([6, 7, 8, 9])) {
    const p = player(f),
      shop = { ps: [p], units: [] };
    let spent = 0;
    for (const [i, t] of order.entries()) {
      const cost = 5 * Math.round((creaturePrices[f][t - 6] * (10 - i)) / 50);
      assert.equal(price(p, t), cost);
      p.g = cost - 1;
      assert(!buy(shop, 0, t));
      p.g = cost;
      assert(buy(shop, 0, t));
      assert.equal(p.g, 0);
      spent += cost;
      assert.equal(p.matchStats.spentUnlocks, spent);
      assert.equal(price(p, t), upgradeCost(p, t, 0));
      p.levels[t] = 2;
    }
  }
}
function fixture(f, b = 1) {
  const g = match(f, b);
  for (let p of g.ps) {
    p.levels.fill(0);
    p.g = 5000;
  }
  return g;
}
for (let f = 0; f < factions.length; f++) {
  for (let t = 0; t < 10; t++) {
    const g = match(f, (f + 1) % factions.length),
      p = g.ps[0];
    p.g = 5000;
    while (p.levels[t] < 4) assert(buy(g, 0, t));
    const j = t < 6 ? (t + 1) % 6 : 6 + ((t - 5) % 4);
    while (p.levels[j] < 3) assert(buy(g, 0, j));
    assert(!buy(g, 0, j));
    assert.equal(info(f, t).length, 5);
    for (let l = 0; l <= 4; l++) {
      const g = fixture(f),
        p = g.ps[0];
      p.levels[t] = l;
      const base = stats(f, t),
        upgraded = stats(f, t, l);
      const factor = 1 + l * 0.05;
      assert.deepEqual(upgraded, {
        ...base,
        h: base.h * factor,
        d: base.d * factor,
        gain: factor,
      });
      let a = spawn(g, 0, t, 3, 400),
        b = spawn(g, 1, 5, 3, 415);
      b.h = b.hp = 10000;
      for (let hit = 0; hit < 4; hit++) {
        a.cd = 0;
        tick(g, false);
      }
      assert(
        [a.hp, a.x, a.cd, b.hp, b.x, b.cd].every(Number.isFinite),
        [f, t, l].join("/"),
      );
    }
  }
  for (let i = 0; i < 3; i++) {
    let g = fixture(f);
    assert(buy(g, 0, 10));
    for (let rank = 1; rank <= 4; rank++) assert(buy(g, 0, i + 11));
    assert(!buy(g, 0, i + 11));
    g.ps[0].div[(i + 1) % 3] = 3;
    assert(!buy(g, 0, 11 + ((i + 1) % 3)));
  }
  for (let k = 0; k <= 1; k++)
    for (let rank = 0; rank <= 4; rank++) {
      let g = fixture(f),
        p = g.ps[0];
      p.div[k + 1] = rank;
      p.ult = true;
      p.fallen.push({ lane: 3, x: 100 });
      spawn(g, 0, 0, 3, 30);
      spawn(g, 0, 1, 3, 60);
      spawn(g, 1, 0, 3, 280).hp = 5;
      assert(cast(g, 0, k));
      assert(!cast(g, 0, k));
      assert.equal(p.g, 5000 - spellCost(f, k) + p.matchStats.killGunst);
    }
  for (let level = 0; level < 3; level++) {
    const g = fixture(0, f);
    g.time = 330;
    g.ps[1].ult = true;
    for (let t = 0; t < 10; t++) {
      spawn(g, 0, t, t % 7, 500);
      spawn(g, 1, t, t % 7, 570);
    }
    ai(g, 1, level);
    assert(Number.isFinite(g.ps[1].g));
    assert(g.ps[1].lane >= 0 && g.ps[1].lane < 7);
  }
}
{
  const g = fixture(0),
    p = g.ps[0];
  p.t = 9;
  p.productionTicks = tickRate * 5;
  p.t = 0;
  p.lane = 2;
  tick(g, false);
  assert.equal(p.productionTicks, 0);
  assert.equal(g.units[0].lane, 2);
  assert.equal(g.units[0].t, 0);
  for (let i = 0; i < 10; i++) assert(buy(g, 0, 14));
  assert(!buy(g, 0, 14));
  assert(!buy(g, 0, 15));
  for (const [s, k] of [
    [599.95, 1],
    [600, 2],
    [899, 2],
    [900, 2],
    [1199.95, 2],
    [1200, 3],
    [1500, 4],
    [1800, 5],
  ])
    assert.equal(breakthroughMultiplier(s), k);
}
{
  let g = fixture(0);
  g.ps[0].levels[9] = 4;
  let a = spawn(g, 0, 9, 3, 300);
  spawn(g, 0, 1, 2, 310);
  spawn(g, 0, 0, 4, 310);
  aura(g, a);
  assert.equal(a.shield, 35);
  a.shield = 0;
  aura(g, a);
  assert.equal(a.shield, 0);
  assert.equal(a.heads, 2);
  for (let i = 1; i <= 3; i++) {
    a.hp = a.h * (0.99 - 0.25 * i);
    grow(g, a);
    assert.equal(a.heads, 2 + i * 2);
  }
}
{
  let g = fixture(1);
  g.ps[0].levels[6] = 4;
  spawn(g, 0, 6, 3, 450);
  for (let i = 0; i < 3; i++) {
    take(g, g.units[0], 9999);
    resolve(g);
    if (i < 2) {
      assert.equal(g.ps[0].fallen.length, 0);
      g.time += 5;
      divineTick(g, g.ps[0], 0);
    }
  }
  assert.equal(g.ps[0].matchStats.revivals, 2);
  g.time += 180;
  assert(cast(g, 0, 0));
  assert.equal(g.units[0].kind, "bone");
  assert.equal(g.ps[0].fallen.length, 0);
}
{
  let g = fixture(5, 2);
  g.ps[1].levels[9] = 4;
  let a = spawn(g, 0, 8, 3, 510),
    b = spawn(g, 1, 9, 3, 520);
  b.hp = 0.16 * b.h;
  strike(g, a, [b]);
  assert(b.executed);
  assert(!live(b));
  let c = spawn(g, 1, 9, 3, 540);
  take(g, c, 9999, a);
  assert.equal(c.doom, 4);
  heal(g, c, 20);
  assert.equal(c.hp, 1);
}
{
  let g = fixture(3);
  g.ps[0].levels[8] = 4;
  let a = spawn(g, 0, 8, 3, 100);
  for (let i = 0; i < 8; i++) strike(g, a, [spawn(g, 1, 5, 3, 130)]);
  assert.equal(a.m, 50);
  assert.equal(a.p, 50);
}
{
  let g = fixture(4);
  g.ps[0].levels[8] = 4;
  let a = spawn(g, 0, 8, 3, 100);
  spawn(g, 1, 0, 4, 180).hp = 1;
  for (let i = 0; i < 8; i++) tick(g, false);
  assert.equal(a.lane, 4);
  assert(a.ready);
}
console.log(
  "OK: eight factions, 400 unit/rank checks, 80 casts, AI decisions and ability regressions",
);
// A half-health kill does not count. Below half it earns exactly two extra.
for (const frac of [0.5, 0.25, 0.05]) {
  let g = fixture(2),
    a = spawn(g, 0, 0, 3, 200),
    b = spawn(g, 1, 0, 3, 216);
  a.hp = a.h * frac;
  a.cd = 1;
  tick(g, false);
  assert(Math.abs(a.cd - (1 - step * (1 + 0.4 * (1 - 2 * frac)))) < 1e-8);
  a.hp = a.h * frac;
  const before = g.ps[0].g;
  take(g, b, 1e4, a);
  resolve(g);
  assert.equal(
    g.ps[0].g - before,
    killReward(g.ps[0], 0) + (frac < 0.5 ? 2 : 0),
  );
}
{
  const g = fixture(5),
    u = spawn(g, 0, 6, 2, 499);
  prepare(g, u);
  assert(u.bear && !u.wolf);
  u.x = 501;
  prepare(g, u);
  assert(u.wolf && !u.bear);
  assert.equal(u.m, 10);
  assert.equal(u.v, 1000 / 15);
  u.cd = 0.4;
  assert(buy(g, 0, 6));
  assert.equal(u.cd, 0.4);
  assert.equal(u.v, 1000 / 15);
  prepare(g, u);
  assert.equal(u.v, 1000 / 15);
  assert.equal(u.rate, 1 / 1.25);
  g.ps[0].mist = 4;
  prepare(g, u);
  assert(u.wolf && u.bear);
  assert.equal(u.m, 40);
  g.time = 5;
  prepare(g, u);
  assert.equal(u.m, 10);
}
assert.equal(pathLevelCost(1, 1), 45);
assert.equal(pathLevelCost(1, 10), 225);
assert.equal(pathBonus(1, 3), 24);
// Verify actual payouts on both sides, including the Japanese flat bonus.
for (let f = 0; f < factions.length; f++)
  for (const side of [0, 1])
    for (let level = 0; level <= 10; level++)
      for (const t of [0, 3, 6]) {
        const g = fixture(f, f),
          p = g.ps[side];
        p.levels[t] = 4;
        p.path = level ? 1 : -1;
        if (f === 7) p.paths[1] = level;
        p.faith = level;
        const extra = (t === 3 ? 4 : 8) * level;
        const gain = (f === 3 ? 5 : 0) + (t === 3 ? 25 : 5) + extra;
        const before = p.g;
        const unit = spawn(g, side, t, 3, side ? 0 : 1000);
        updateBattle(g);
        assert.equal(p.g - before, gain);
        assert.equal(p.bonus, extra);
        assert.equal(p.matchStats.breachGunst, gain);
        assert.equal(p.tributePotential, t === 3 ? 4 : 8);
        assert.equal(Math.abs(g.bar - 50), points(unit, 0));
        for (let rank = 0; rank <= 4; rank++) {
          const base = rank >= 2 ? 25 : 15;
          assert.equal(
            breakthrough(p, 3, rank),
            base + (f === 3 ? 5 : 0) + 4 * level,
          );
        }
      }
assert.equal(spellCost(2, 1), 45);
assert.equal(ultimateUnlockCost, 100);
{
  const g = fixture(0),
    u = spawn(g, 0, 0, 3, 300);
  g.ps[0].div[0] = 4;
  spawn(g, 1, 0, 3, 310);
  for (const [i, resist] of [0, 10, 15, 20, 20].entries()) {
    if (i) spawn(g, 0, 1, i === 1 ? 2 : 3, 300 + 20 * i);
    aura(g, u);
    assert.equal(u.phalanx, resist);
    assert.equal(u.shield, i < 2 ? 0 : 125);
  }
  u.x = 800;
  aura(g, u);
  assert.equal(u.phalanx, 0);
  assert.equal(u.shield, 125);
}
{
  const g = fixture(1);
  let first = spawn(g, 0, 0, 3, 100, "bone");
  g.ps[0].levels[0] = 4;
  let next = spawn(g, 0, 0, 3, 100, "bone");
  assert.equal(next.h, first.h);
  assert.equal(next.d, first.d * 1.15);
  assert.equal(next.l, 0);
}
assert.deepEqual(
  [3, 4, 5, 6, 7, 8, 9].map((t) => unlockCost({ f: 3 }, t)),
  [30, 50, 55, 65, 90, 120, 125],
);
for (const side of [0, 1])
  for (const rank of [0, 1, 2, 3, 4])
    for (const guard of [0, 1]) {
      const g = side ? fixture(1, 4) : fixture(4, 1);
      const x = (n) => (side ? 1000 - n : n);
      g.ps[side].levels[8] = rank;
      const a = spawn(g, side, 8, 3, x(100));
      const first = spawn(g, 1 - side, 0, 3, x(180));
      first.hp = 1;
      g.ps[1 - side].levels[0] = guard;
      const target = spawn(g, 1 - side, 0, rank === 4 ? 4 : 3, x(290));
      target.hp = target.h = 1000;
      for (let i = 1; i <= 28; i++) {
        tick(g, false);
        assert.equal(a.hits, i < 8 ? 0 : i < 28 ? 1 : 2);
        if (i >= 8 && i < 21) assert(a.ready && !a.prey);
        if (i === 21) assert.equal(a.prey, target);
        if (i < 28) assert.equal(target.hp, 1000);
      }
      const multiplier = rank >= 3 ? 2.25 : rank === 2 ? 2 : 1.5;
      const damage = guard ? 0 : a.d * 1.35 * multiplier * (1 - target.m / 100);
      assert(Math.abs(target.hp - (1000 - damage)) < 1e-6);
      assert.equal(a.lane, target.lane);
      assert.equal(a.jumps, 1);
      assert.deepEqual(
        g.fx.filter((e) => e.type === "leapHit").map((e) => e.text),
        guard ? ["Block"] : [],
      );
    }
{
  const g = fixture(4);
  const a = spawn(g, 0, 8, 3, 100),
    victim = spawn(g, 1, 0, 3, 210);
  tick(g, false);
  take(g, victim, 999);
  for (let i = 0; i < 7; i++) tick(g, false);
  assert(a.ready && !a.prey && a.hits === 0);
}
// Mummies return on the same tile. Every rank takes three seconds.
for (let rank = 0; rank <= 4; rank++) {
  const g = fixture(1, 0);
  g.ps[0].levels[6] = rank;
  const mummy = spawn(g, 0, 6, 3, 450);
  const ally = spawn(g, 0, 1, 3, 10);
  const foe = spawn(g, 1, 0, 3, 525);
  take(g, mummy, 9999);
  resolve(g);
  assert.equal(ally.fury || 0, rank >= 3 ? 8 : 0);
  const ticks = 60;
  for (let i = 1; i < ticks; i++) tick(g, false);
  assert.equal(g.ps[0].matchStats.revivals, 0);
  tick(g, false);
  assert.equal(g.ps[0].matchStats.revivals, 1);
  const back = g.units.find((u) => u.s === 0 && u.t === 6);
  assert.equal(back.revives, 1);
  const hp = back.hp;
  strike(g, back, [foe]);
  assert.equal(back.hp, hp);
  if (rank === 4) {
    take(g, back, 9999);
    resolve(g);
    for (let i = 0; i < ticks - 1; i++) tick(g, false);
    assert.equal(g.ps[0].matchStats.revivals, 1);
    tick(g, false);
    assert.equal(g.ps[0].matchStats.revivals, 2);
  }
}
for (const n of [0, 1, 2, 3, 4, 5, 20]) {
  const g = fixture(4, 0);
  g.ps[0].levels[8] = 4;
  const a = spawn(g, 0, 8, 3, 450),
    b = spawn(g, 1, 5, 3, 465);
  a.jump = true;
  a.jumps = n;
  b.m = 0;
  b.hp = 1000;
  strike(g, a, [b]);
  assert.equal(1000 - b.hp, a.d * Math.min(3, 2 + n * 0.25));
}
{
  const g = fixture(1, 0);
  g.ps[0].levels[6] = 4;
  const a = spawn(g, 0, 6, 3, 450),
    b = spawn(g, 1, 0, 3, 465);
  a.hp = 50;
  strike(g, a, [b]);
  assert.equal(a.hp, 50);
  take(g, b, 9999);
  resolve(g);
  assert.equal(g.ps[0].matchStats.unattendedKills, 1);
}
// Each test selects just one legendary branch, as in a live match.
function myth(f, j) {
  const g = fixture(f, 1),
    p = g.ps[0];
  p.lane = 3;
  assert(buy(g, 0, 10));
  for (const price of [50, 80, 120, 200]) {
    assert.equal(divineCost(p, j), price);
    assert(buy(g, 0, 11 + j));
  }
  assert(powerText(p)[j].includes(legends[f][j][1]));
  return g;
}
{
  const g = myth(0, 0),
    a = spawn(g, 0, 0, 3, 300),
    b = spawn(g, 1, 0, 3, 320);
  spawn(g, 0, 0, 3, 200);
  spawn(g, 0, 1, 3, 220);
  aura(g, a);
  take(g, a, 200);
  assert.equal(b.stun, 1);
}
for (const j of [1, 2]) {
  const g = myth(0, j),
    foes = [1, 2, 3, 4].map((i) => spawn(g, 1, 0, 3, 300 + 10 * i));
  for (const u of foes) u.hp = u.h = 500;
  assert(cast(g, 0, j - 1));
  assert.deepEqual(
    foes.map((u) => u.hp),
    j === 1 ? [260, 380, 380, 500] : [340, 420, 420, 500],
  );
  if (j === 2) assert.equal(foes[2].stun, 2);
}
{
  const g = myth(1, 0),
    a = spawn(g, 0, 0, 3, 100, "bone"),
    b = spawn(g, 1, 1, 3, 125);
  assert.equal(weaponHit(g, b, a, 10, false), null);
  assert(weaponHit(g, b, a, 10, false) > 0);
}
{
  const g = myth(1, 1);
  g.ps[0].fallen.push({ x: 200, lane: 2 });
  assert(cast(g, 0, 0));
  assert.equal(g.units[0].shield, 50);
}
{
  const g = myth(1, 2);
  spawn(g, 1, 0, 3, 300).hp = 1;
  assert(cast(g, 0, 1));
  assert.equal(g.ps[0].fallen.length, 0);
  assert.equal(g.units.filter((a) => a.kind === "bone").length, 1);
}
{
  const g = myth(2, 0),
    u = spawn(g, 1, 0, 2, 300);
  u.hp = 400;
  u.h = 1000;
  g.time = 20;
  divineTick(g, g.ps[0], 0);
  assert.equal(g.fx.filter((e) => e.type === "raven").length, 4);
}
{
  const g = myth(2, 1),
    nearby = spawn(g, 0, 0, 2, 100),
    far = spawn(g, 0, 0, 1, 100);
  assert(cast(g, 0, 0));
  assert.equal(nearby.shout, 6);
  assert(!far.shout);
}
{
  const g = myth(2, 2);
  assert(cast(g, 0, 1));
  assert.equal(g.units.length, 7);
  assert(g.units.every((u) => u.x === 500));
}
{
  const g = myth(3, 0),
    a = spawn(g, 0, 0, 3, 100),
    b = spawn(g, 1, 0, 3, 120);
  take(g, b, 999, a);
  resolve(g);
  assert.equal(a.rage, 5);
}
{
  const g = myth(3, 1),
    a = spawn(g, 1, 0, 3, 100),
    b = spawn(g, 1, 0, 4, 100);
  assert(cast(g, 0, 0));
  assert.equal(a.blind, 5);
  assert.equal(b.blind, 2.5);
}
{
  const g = myth(3, 2),
    a = spawn(g, 0, 0, 1, 100);
  assert(cast(g, 0, 1));
  assert.equal(a.shield, 75);
}
{
  const g = myth(4, 0);
  g.ps[0].kills = 4;
  const a = spawn(g, 1, 0, 3, 310),
    b = spawn(g, 1, 0, 3, 320);
  a.hp = b.hp = 500;
  take(g, spawn(g, 1, 0, 3, 300), 999);
  resolve(g);
  assert.equal(a.hp, 300);
  assert.equal(b.hp, 300);
}
{
  const g = myth(4, 1),
    a = spawn(g, 0, 8, 3, 100);
  a.hp = 1;
  assert(cast(g, 0, 0));
  assert(a.hp > 1 && a.offering);
  assert.equal(g.ps[0].matchStats.sacrifices, 0);
}
{
  const g = myth(4, 2);
  assert(cast(g, 0, 1));
  assert(portalLane(g.ps[0], 4, 1));
  assert(!portalLane(g.ps[0], 1, 1));
  assert(!portalLane(g.ps[0], 4, 30));
}
{
  const g = myth(5, 0),
    a = spawn(g, 1, 0, 3, 300);
  prepare(g, a);
  assert.equal(a.root, 2);
  a.root = 0;
  prepare(g, a);
  assert(!a.root);
}
{
  const g = myth(5, 1),
    a = spawn(g, 1, 0, 3, 300);
  assert(cast(g, 0, 0));
  assert.equal(a.blind - a.fear, 3);
}
{
  const g = myth(5, 2),
    a = spawn(g, 1, 0, 3, 700);
  assert(cast(g, 0, 1));
  tick(g, false);
  assert(Math.abs(700 - a.x - a.v * step * 0.7) < 1e-6);
}
console.log("OK: original 18 legendary effects, descriptions and price tiers");
// Exercise each life through the real death and resurrection queues.
for (const side of [0, 1])
  for (let level = 0; level <= 4; level++) {
    const g = side ? fixture(1, 4) : fixture(4, 1);
    const p = g.ps[side],
      enemy = g.ps[1 - side];
    p.levels[8] = 4;
    enemy.levels[6] = level;
    const x = (n) => (side ? 1000 - n : n);
    const tepe = spawn(g, side, 8, 3, x(100));
    let mummy = spawn(g, 1 - side, 6, 3, x(170));
    const lives = level === 4 ? 3 : 2;
    for (let i = 0; i < lives; i++) {
      assert.equal(mummy.revives, i);
      tepe.ready = false;
      tepe.leapWait = 0;
      mummy.hp = 1;
      strike(g, tepe, [mummy]);
      resolve(g);
      assert(tepe.ready);
      assert.equal(tepe.leapWait, 0.65);
      assert.equal(p.kills, i === lives - 1 ? 1 : 0);
      assert.equal(p.matchStats.defeats[8], p.kills);
      assert.equal(p.matchStats.defeats[6], 0);
      if (i + 1 < lives) {
        assert.equal(enemy.wrapped.length, 1);
        g.time = enemy.wrapped[0].at;
        divineTick(g, enemy, 1 - side);
        mummy = g.units.find((u) => u.s !== side);
      }
    }
    assert.equal(enemy.matchStats.revivals, lives - 1);
  }
for (const kind of ["bone", "ghost", "shade", "child"]) {
  const g = fixture(4, 1);
  const a = spawn(g, 0, 8, 3, 100);
  const b = spawn(g, 1, 0, 3, 180, kind);
  b.hp = 1;
  const c = spawn(g, 1, 1, 3, 275);
  for (let i = 0; i < 28; i++) tick(g, false);
  assert.equal(a.jumps, 1, kind);
  assert(c.hp < c.h);
}
{
  const g = fixture(4, 1);
  g.ps[0].levels[8] = 4;
  g.ps[1].levels[6] = 4;
  const a = spawn(g, 0, 8, 3, 100);
  spawn(g, 1, 6, 3, 180).hp = 1;
  spawn(g, 1, 6, 4, 300).hp = 1;
  const final = spawn(g, 1, 1, 5, 445);
  final.hp = final.h = 1000;
  const log = [];
  for (let i = 1; i <= 48; i++) {
    let last = a.hits;
    tick(g, false);
    if (last !== a.hits) log.push(i);
  }
  assert.deepEqual(log, [8, 28, 48]);
  assert.equal(a.jumps, 2);
  assert.equal(a.lane, 5);
  assert(!a.ready);
  assert.equal(g.ps[0].kills, 0);
  assert.equal(g.ps[1].wrapped.length, 2);
}
{
  const g = fixture(4, 1);
  const a = spawn(g, 0, 8, 3, 100),
    b = spawn(g, 1, 6, 3, 175);
  a.ready = false;
  take(g, b, 9999, spawn(g, 0, 0, 3, 135));
  resolve(g);
  assert(!a.ready);
}
console.log(
  "OK: Tepeyollotl chains, summons and each mummy life on both sides",
);
// The AI must defend the home side of a breach, even with an ally already past it.
for (const side of [0, 1]) {
  const g = fixture(0, 0),
    p = g.ps[side];
  p.levels.fill(-1);
  p.levels[0] = 0;
  p.levels[1] = 0;
  p.t = 0;
  p.lane = 0;
  p.productionTicks = 76;
  p.cd = [50, 150];
  p.buyAt = 999;
  p.thinkAt = 0;
  const x = (v) => (side ? 1000 - v : v);
  spawn(g, side, 0, 4, x(710));
  spawn(g, 1 - side, 4, 4, x(185));
  ai(g, side, 2);
  assert.equal(p.lane, 4);
  assert.equal(p.t, 1);
}
{
  const g = fixture(4, 0),
    p = g.ps[0];
  p.portal = { lane: 3, radius: 1, until: 20 };
  p.lane = 2;
  p.productionTicks = productionDuration(p) - 1;
  tick(g, false);
  assert(g.units[0].x >= 500);
  p.lane = 5;
  p.productionTicks = productionDuration(p) - 1;
  tick(g, false);
  assert(g.units[1].x < 10);
}
for (let f = 0; f < factions.length; f++) {
  const g = match(f, (f + 1) % factions.length, 2);
  for (let i = 0; i < 900; i++) {
    ai(g, 0, 2);
    tick(g, true);
  }
  for (const p of g.ps) {
    const m = p.matchStats;
    const earned = m.income + m.refunds + m.killGunst + m.breachGunst;
    const spent =
      m.spentUnlocks +
      m.spentUnits +
      m.spentFaith +
      m.spentDivine +
      m.spentSpells;
    assert(Math.abs(p.g - (30 + earned - spent)) < 1e-5);
    assert(p.g >= 0 && p.levels[p.t] >= 0);
    assert(p.lane >= 0 && p.lane <= 6);
    assert(Math.abs(m.damage - m.laneDamage.reduce((x, y) => x + y, 0)) < 1e-6);
  }
}
console.log("OK: interception, portal lanes and favour accounting");
{
  const g = fixture(6),
    p = g.ps[0];
  p.stormStart = 0;
  assert.deepEqual(
    Array.from({ length: 11 }, (_, i) => stormLane(p, 15 * i)),
    [0, 1, 2, 3, 4, 5, 4, 3, 2, 1, 0],
  );
  const a = spawn(g, 0, 0, 0, 300);
  prepare(g, a);
  g.time = 15;
  prepare(g, a);
  assert.equal(windPower(g, a), 0.2);
  g.time = 18;
  assert.equal(windPower(g, a), 0);
  p.div.fill(4);
  p.lane = 0;
  p.ult = true;
  const v = spawn(g, 1, 0, 0, 400);
  assert(cast(g, 0, 0));
  assert.equal(v.x, 600);
  assert.equal(v.stun, 2);
  assert(cast(g, 0, 1));
  assert.equal(windPower(g, a), 0.4);
  g.time += 20;
  assert.equal(windPower(g, a), 0);
}
for (const t of [6, 7]) {
  const g = fixture(6);
  g.ps[0].levels[t] = 4;
  g.ps[0].stormStart = 0;
  const a = spawn(g, 0, t, 1, 400),
    b = spawn(g, 1, 0, 1, 420),
    c = spawn(g, 1, 0, 2, 465);
  b.h = b.hp = 5000;
  strike(g, a, [b]);
  strike(g, a, [b]);
  if (t === 6) {
    assert(c.hp < c.h);
    assert.equal(c.x, 565);
  } else {
    assert.equal(a.flightUntil, 2);
    assert.equal(take(g, a, 100), 0);
    const hp = b.hp;
    g.time = 2;
    updateBattle(g);
    assert(b.hp < hp);
    assert.equal(a.flightUntil, 0);
  }
}
{
  const g = fixture(6);
  g.ps[0].levels[9] = 4;
  const a = spawn(g, 0, 9, 3, 400),
    b = spawn(g, 0, 0, 3, 440),
    c = spawn(g, 0, 0, 3, 450),
    d = spawn(g, 0, 0, 3, 490);
  const target = spawn(g, 1, 0, 3, 410);
  target.h = target.hp = 1000;
  g.ps[0].stormStart = 3;
  strike(g, a, [target]);
  assert.equal(target.soulMarks.length, 2);
  const friend = spawn(g, 0, 9, 3, 418);
  strike(g, friend, [target]);
  assert.equal(target.soulMarks.length, 2);
  let hp = target.hp;
  strike(g, b, [target]);
  assert.equal(target.soulMarks.length, 1);
  assert(Math.abs(hp - target.hp - (b.d * 1.2 * 0.9 + 40)) < 1e-6);
  strike(g, a, [target]);
  take(g, a, 10000);
  assert(a.spirit);
  assert.equal(a.doom, 8);
  hp = target.hp;
  strike(g, a, [target]);
  assert(Math.abs(hp - target.hp - (a.d * 1.2 * 0.9 + 40)) < 1e-6);
  g.ps[1].ult = true;
  assert(!cast(g, 1, 1));
  for (let i = 0; i < 8 * tickRate; i++) prepare(g, a);
  assert(!live(a));
}
console.log(
  "OK: storm reversal, echo, gust, hurricane, tide, flight, soul marks and spirit",
);
for (let i = 0; i < 3; i++) myth(6, i);
for (const side of [0, 1]) {
  const g = fixture(6, 6),
    p = g.ps[side];
  p.stormStart = 0;
  const a = spawn(g, side, 0, 0, 500);
  prepare(g, a);
  for (const time of [0, 15]) {
    g.time = time;
    prepare(g, a);
    const b = spawn(g, 1 - side, 0, 0, 510);
    const before = p.g;
    take(g, b, 500, a);
    resolve(g);
    assert.equal(p.g - before, time === 0 ? 6 : 3);
  }
}
console.log("OK: storm favour on both sides, no bonus during echo");
for (const [f, t] of [
  [2, 7],
  [4, 9],
  [6, 8],
  [5, 7],
])
  for (const side of [0, 1]) {
    const x = (v) => (side ? 1000 - v : v);
    const build = () => fixture(f, f);
    const advance = (g, n = 1) => {
      for (let i = 0; i < n; i++) {
        g.time += step;
        updateBattle(g);
      }
    };
    {
      const g = build(),
        u = spawn(g, side, t, 1, x(350));
      spawn(g, side, t, 1, x(450));
      spawn(g, side, 0, 2, x(500));
      advance(g, 20);
      assert(u.waiting);
      assert.equal(u.x, x(350));
      const lead = spawn(g, side, 0, 1, x(460));
      advance(g, 45);
      assert(x(u.x) > 350 && x(u.x) < x(lead.x));
      lead.gone = true;
      const at = u.x;
      advance(g, 5);
      assert.equal(u.x, at);
      const second = spawn(g, side, 0, 1, x(200));
      advance(g);
      assert(u.retreating && x(u.x) < x(at));
      u.root = 1;
      const pinned = u.x;
      advance(g, 3);
      assert.equal(u.x, pinned);
      advance(g, 210);
      assert(x(u.x) < x(second.x));
    }
    {
      const g = build(),
        u = spawn(g, side, t, 0, x(900));
      advance(g);
      assert(x(u.x) > 900);
      advance(g, 120);
      assert(!g.units.includes(u));
    }
    {
      const g = build(),
        u = spawn(g, side, t, 0, x(400)),
        v = spawn(g, 1 - side, 0, 0, x(425));
      advance(g, 2);
      assert(v.hp < v.h);
      assert.equal(u.x, x(400));
    }
    {
      const g = build(),
        u = spawn(g, side, t, 0, x(500));
      spawn(g, side, 0, 0, x(350));
      const v = spawn(g, 1 - side, 0, 0, x(485));
      advance(g);
      assert(x(u.x) > x(v.x));
    }
  }
console.log(
  "OK: four supports on both sides, hold, follow, regroup, root, defence, final stretch",
);
for (const side of [0, 1])
  for (let rank = 0; rank <= 4; rank++) {
    const g = fixture(6, 6),
      p = g.ps[side];
    p.levels[8] = rank;
    p.stormStart = 0;
    const h = spawn(g, side, 8, 4, 300);
    h.hp -= 50;
    aura(g, h);
    assert.equal(h.skill, 0);
    const wounded = (lane, x, loss) => {
      const v = spawn(g, side, 6, lane, x);
      v.hp -= loss;
      return v;
    };
    const nearA = wounded(4, 325, 110),
      nearB = wounded(5, 380, 190),
      nearC = wounded(3, 340, 85),
      far = wounded(6, 900, 220),
      storm = wounded(1, 950, 200);
    const foe = spawn(g, 1 - side, 0, 4, 360);
    foe.hp = 2;
    aura(g, h);
    assert.equal(h.skill, 5);
    assert.equal(h.hp, h.h - 50);
    assert.equal(foe.hp, 2);
    assert.equal(nearB.h - nearB.hp, 190 - (rank ? 60 : 40));
    assert.equal(nearA.h - nearA.hp, 110 - (rank >= 2 ? 60 : 0));
    assert.equal(nearC.h - nearC.hp, 85);
    assert.equal(far.h - far.hp, 220);
    assert.equal(storm.h - storm.hp, 200 - (rank === 4 ? 80 : 0));
    assert.equal(nearB.melody || 0, rank >= 3 ? 5 : 0);
    for (let i = 0; i < 99; i++) {
      prepare(g, h);
      aura(g, h);
    }
    assert.equal(nearB.h - nearB.hp, 190 - (rank ? 60 : 40));
    prepare(g, h);
    aura(g, h);
    assert.equal(h.skill, 5);
  }
{
  const g = fixture(6);
  const p = g.ps[0];
  p.levels[8] = 4;
  p.skyUntil = 10;
  const a = spawn(g, 0, 8, 0, 50),
    b = spawn(g, 0, 8, 0, 50);
  const targets = Array.from({ length: 7 }, (_, i) =>
    spawn(g, 0, 6, i, i === 0 ? 60 : 880),
  );
  for (const t of targets) {
    t.hp = 5;
    t.cd = 1;
  }
  updateBattle(g);
  for (const t of targets) {
    assert.equal(t.hp, 165);
    assert.equal(t.melody, 5);
    assert(Math.abs(t.cd - 0.94) < 1e-8);
  }
  assert.equal(p.matchStats.healed, 7 * 160);
}
assert.equal(stats(2, 7).v, 1000 / 15);
assert.equal(stats(6, 8).v, 1000 / 15);
assert.equal(stats(6, 6).h, 350);
assert.equal(stats(6, 6).v, 40);
assert.equal(stats(7, 6).h, 200);
assert.equal(stats(7, 6).d, 25);
assert.equal(stats(7, 7).h, 225);
assert.deepEqual(
  [6, 7, 8, 9].map((t) => unlockCost({ f: 7 }, t)),
  [60, 100, 100, 150],
);
console.log(
  "OK: healing priorities, 5 second cadence, storm reach, stacking, stats and prices",
);
// Shiva. Exercise real ticks, including the exact expiry of time stop.
{
  const g = fixture(7),
    p = g.ps[0];
  for (let l = 1; l <= 10; l++)
    for (let i = 0; i < 3; i++) {
      assert(buy(g, 0, 14 + i));
      assert.equal(pathRank(p, i), l);
    }
  assert.equal(income(p), 3.5);
  assert(!buy(g, 0, 15));
  assert(buy(g, 1, 14));
  assert(!buy(g, 1, 15));
  const old = spawn(g, 0, 7, 0, 300);
  for (let i = 0; i < 20; i++) spawn(g, 0, i % 2 ? 6 : 0, 2, 400).hp = 0;
  spawn(g, 0, 0, 2, 400, "bone").hp = 0;
  resolve(g);
  const next = spawn(g, 0, 7, 0, 300);
  assert.equal(p.lost, 20);
  assert.equal(p.mythLost, 10);
  assert.equal(next.h, old.h * 1.05);
  assert.equal(next.d, old.d);
  assert.equal(next.rate, old.rate);
  assert.equal(productionTime(p, 7), 9.5);
  for (let n = 0; n <= 110; n++) {
    p.mythLost = n;
    for (let t = 0; t < 10; t++) {
      const expected = round(
        (stats(7, t).time *
          tickRate *
          (t < 6 ? 100 : 100 - min(floor(n / 2), 50))) /
          100,
      );
      assert.equal(productionDuration(p, t), expected);
      assert.equal(recruitStats(p, t).time, expected / tickRate);
    }
  }
  p.t = 9;
  p.productionTicks = 100;
  p.t = 6;
  tick(g, false);
  assert.equal(p.productionTicks, 0);
  assert.equal(p.matchStats.trained[6], 11);
  p.mythLost = 0;
  spawn(g, 0, 6, 6, 1000);
  tick(g, false);
  assert.equal(p.mythLost, 0);
  assert(buy(g, 0, 7));
  assert(next.h > old.h);
}
for (let l = 0; l <= 4; l++) {
  const g = fixture(7),
    p = g.ps[0],
    e = g.ps[1];
  p.div[2] = l;
  p.ult = true;
  const a = spawn(g, 1, 6, 2, 700),
    b = spawn(g, 1, 0, 0, 800);
  assert(cast(g, 0, 1));
  take(g, a, 9999, null);
  resolve(g);
  assert.equal(e.wrapped.length, l === 4 ? 0 : 1);
  for (let j = 0; j < freezeTime[l] * tickRate; j++) tick(g, false);
  assert.equal(b.x, 800);
  if (l === 4) assert.equal(e.productionTicks, 0);
  else assert(e.productionTicks || e.matchStats.trained[0]);
  tick(g, false);
  assert(b.x < 800);
}
{
  const g = fixture(7);
  g.ps[0].div[1] = 4;
  g.ps[0].lane = 3;
  const a = spawn(g, 1, 0, 3, 640);
  assert(cast(g, 0, 0));
  const walls = g.units.filter(isWall);
  assert.equal(walls.length, 3);
  let hp = a.hp;
  take(g, walls[1], 100, a);
  assert.equal(a.hp, hp - 40);
  for (let i = 0; i < 15 * tickRate; i++) tick(g, false);
  assert(!g.units.some(isWall));
}
for (const side of [0, 1])
  for (let rank = 0; rank <= 4; rank++) {
    const g = fixture(7, 7);
    g.ps[side].div[0] = rank;
    const u = spawn(g, side, 6, 0, 500),
      killer = spawn(g, 1 - side, 7, 0, 518);
    killer.h = 400;
    killer.hp = 300;
    killer.phalanx = 50;
    killer.shield = 80;
    take(g, u, 9999, killer);
    resolve(g);
    assert.equal(killer.hp, 300 - [40, 60, 80, 100, 100][rank]);
    assert.equal(killer.shield, 80);
    assert.equal(killer.lane, 0);
    assert.equal(!!killer.judgmentUntil, rank === 4);
    assert.equal(g.ps[side].matchStats.damageOther, 300 - killer.hp);
  }
for (const delay of [0, 5, 5.1]) {
  const g = fixture(7, 7);
  g.ps[0].div[0] = 4;
  const u = spawn(g, 0, 9, 0, 500),
    killer = spawn(g, 1, 7, 0, 518),
    next = spawn(g, 1, 6, 1, 518),
    far = spawn(g, 1, 7, 0, 800);
  killer.hp = delay ? killer.h : 1;
  next.hp = 1;
  take(g, u, 9999, killer);
  resolve(g);
  if (delay) {
    g.time += delay;
    take(g, killer, 9999, null);
    resolve(g);
  }
  assert.equal(live(next), delay > 5);
  assert.equal(far.hp, far.h);
  assert.equal(g.ps[0].kills, delay > 5 ? 1 : 2);
}
for (const kind of ["bone", "shade", "basic", "spell", "summon"]) {
  const g = fixture(7);
  const u = spawn(
    g,
    0,
    kind === "basic" ? 0 : 6,
    3,
    500,
    kind === "summon" ? "shade" : undefined,
  );
  const v = spawn(
    g,
    1,
    0,
    3,
    505,
    ["bone", "shade"].includes(kind) ? kind : undefined,
  );
  take(g, u, 9999, kind === "spell" ? null : v);
  resolve(g);
  assert.equal(v.hp, v.h);
}
{
  const g = fixture(7);
  g.ps[0].levels[6] = 4;
  const a = spawn(g, 0, 6, 3, 500);
  a.hits = 1;
  for (let i = 0; i < 4; i++) spawn(g, 1, 0, 3, 510 + i).hp = 2000;
  tick(g, false);
  assert.equal(a.wrap.targets.length, 3);
  const b = a.wrap.targets[0],
    prior = b.hp;
  tick(g, false);
  assert.equal(prior - b.hp, 30 * step);
}
{
  const g = fixture(7);
  g.ps[0].levels[7] = 4;
  const a = spawn(g, 0, 7, 3, 500),
    q = spawn(g, 1, 0, 3, 690),
    b = spawn(g, 1, 0, 2, 680);
  q.hp = 5;
  b.hp = 300;
  tick(g, false);
  assert(a.stoneShot);
  for (let i = 0; i < 9; i++) tick(g, false);
  assert(!live(q));
  assert.equal(a.skill, 0);
  assert.equal(b.hp, 200);
}
for (let s = 0; s < 2; s++) {
  const g = fixture(7, 7);
  g.ps[s].levels[8] = 4;
  const a = spawn(g, s, 8, 3, s ? 140 : 860),
    q = spawn(g, 1 - s, 0, 3, s ? 120 : 880);
  q.hp = 1000;
  tick(g, false);
  assert(a.lift);
  for (let i = 0; i < 16; i++) tick(g, false);
  assert(!a.lift && !q.carrier);
  assert.equal(q.hp, 850);
  assert(a.grabbed.has(q.id));
  a.skill = 0;
  q.x = a.x + 5 * dir(s);
  tick(g, false);
  assert(!a.lift);
  const h = fixture(7, 7);
  h.ps[s].levels[9] = 4;
  const e = spawn(h, s, 9, 3, s ? 8 : 992),
    v = spawn(h, 1 - s, 0, 3, s ? 4 : 996);
  v.hp = 2000;
  for (let i = 0; i < 20; i++) tick(h, false);
  assert(!live(e) && live(v));
  assert.equal(h.bar, 50 + 15 * dir(s));
}
console.log(
  "OK: Shiva, all three paths, future units, four Indian creatures and mirrored breakthroughs",
);
// Equal duels must be symmetric on approach and at point blank range.
for (const f of [4, 7])
  for (const reverse of [false, true])
    for (let rank = 0; rank < 5; rank++)
      for (const t of [0, 1, 2, 4, 5])
        for (const x of [0, 490]) {
          const g = fixture(f, 11 - f);
          for (const p of g.ps) p.levels[t] = rank;
          const pair = [];
          for (const s of reverse ? [1, 0] : [0, 1])
            pair[s] = spawn(g, s, t, 3, s ? 1000 - x : x);
          for (let i = 0; i < 1200 && pair.every(live); i++) {
            g.time = ++g.ticks / tickRate;
            updateBattle(g);
            assert.equal(
              pair[0].hp,
              pair[1].hp,
              JSON.stringify({ t, rank, x, f, reverse, i }),
            );
          }
          assert(pair.every((u) => !live(u)));
          for (const p of g.ps) {
            assert.equal(p.kills, 1);
            assert.equal(p.matchStats.defeats[t], 1);
            assert.equal(p.matchStats.losses[t], 1);
          }
        }
// Production order must not decide a simultaneous opening. A genuine
// one-tick advantage, however, should still prevent a later retaliation.
for (const f of [4, 7]) {
  const g = match(f, 11 - f);
  for (const p of g.ps) p.levels[0] = 1;
  while (!g.units.length && g.time < 6) tick(g, false);
  assert.equal(g.units.length, 2);
  const pair = g.units.slice();
  for (const p of g.ps) p.lane = 0;
  while (g.time < 30 && pair.every(live)) tick(g, false);
  for (const u of pair) {
    assert(!live(u));
    assert.equal(u.hits, 7);
    assert.equal(g.ps[u.s].matchStats.killGunst, killReward(g.ps[u.s], 0));
  }
}
for (const slower of [0, 1]) {
  const g = fixture(7, 4);
  const pair = [spawn(g, 0, 0, 3, 490), spawn(g, 1, 0, 3, 510)];
  for (const u of pair) u.hp = 5;
  pair[slower].cd = 2 * step;
  tick(g, false);
  assert.equal(pair[slower].hits, 0);
  assert(live(pair[1 - slower]) && !live(pair[slower]));
}
console.log(
  "OK: 200 mirrored duels, simultaneous production, kill rewards and real timing leads",
);
// Kitsune illusions retain their defensive role and gain damage at rank I.
for (let rank = 0; rank <= 4; rank++) {
  const g = fixture(3, 4);
  g.ps[0].levels[7] = rank;
  const fox = spawn(g, 0, 7, 3, 500);
  const foe = spawn(g, 1, 5, 3, 520);
  foe.cd = 10;
  const images = () => g.units.filter((u) => u.owner === fox);
  tick(g, false);
  assert.equal(images().length, rank >= 2 ? 2 : 1);
  for (const image of images()) {
    assert.equal(image.h, fox.h * 0.3);
    assert.equal(image.d, rank ? fox.d * 0.2 : 0);
  }
  fox.skill = 0;
  tick(g, false);
  assert.equal(images().length, rank === 4 ? 4 : rank >= 2 ? 2 : 1);
}
assert.match(info(3, 7)[1], /20 % Schaden/);
for (const f of [2, 6])
  for (const side of [0, 1]) {
    const g = fixture(f, f),
      p = g.ps[side],
      support = f === 2 ? 7 : 8;
    p.levels.fill(-1);
    for (const t of [0, 1, 4, support]) p.levels[t] = 0;
    const lanes = Array.from({ length: 7 }, (_, i) => ({
      i,
      q: null,
      a: 0,
      b: 0,
      army: [],
      foes: [],
      formation: 0,
    }));
    const order = () =>
      smartOrder(
        g,
        side,
        lanes,
        (u) => (side ? 1000 - u.x : u.x) / u.v,
        support - 1,
        2,
      );
    order();
    assert.equal(p.t, support);
    const lane = lanes[p.lane];
    lane.army.push(spawn(g, side, support, lane.i));
    lane.a = 8;
    order();
    assert.equal(p.lane, lane.i);
    assert.equal(p.t, f === 2 ? 4 : 0);
    const danger = lanes[(lane.i + 1) % 7];
    danger.q = spawn(g, 1 - side, 4, danger.i, side ? 600 : 400);
    danger.foes.push(danger.q);
    danger.b = 22;
    order();
    assert.equal(p.lane, danger.i);
    assert.notEqual(p.t, support);
  }
console.log("OK: support openings, escorts and emergency interception");

for (const side of [0, 1])
  for (const replace of [true, false]) {
    const g = fixture(6, 6),
      d = dir(side);
    const bird = spawn(g, side, 7, 3, 500),
      foe = spawn(g, 1 - side, 4, 3, 500 + 40 * d);
    bird.rhythm = 2;
    foe.h = foe.hp = 1500;
    strike(g, bird, [foe]);
    const target = replace ? spawn(g, 1 - side, 4, 3, 500 + 110 * d) : foe;
    if (replace) foe.hp = 0;
    const before = target.hp;
    for (let n = 0; n < 39; n++) {
      tick(g, false);
      assert((target.x - bird.x) * d >= 29.99);
      assert.equal(target.hp, before);
    }
    tick(g, false);
    assert(target.hp < before);
    assert.equal(bird.flightUntil, 0);
    assert((target.x - bird.x) * d > 0);
  }
console.log(
  "OK: mirrored two-second dive, blocking cavalry and replacing dead prey",
);
// Opposition is inferred exclusively from live regular units.
for (const [type, counter] of [
  [4, 1],
  [5, 2],
  [2, 4],
  [3, 0],
  [8, 5],
]) {
  const g = fixture(5, 1),
    p = g.ps[0],
    en = [0, 1, 2].map((l) => spawn(g, 1, type, l, 500));
  assert.equal(readBattle(p, en, 5).counter, counter);
  en[2].summoned = true;
  assert(!readBattle(p, en, 5).mass);
  en[2].summoned = false;
  en[2].hp = 0;
  assert(!readBattle(p, en, 5).mass);
}
{
  const g = fixture(5, 1),
    p = g.ps[0],
    v = { army: [spawn(g, 0, 6, 1, 300)], foes: [] };
  const b = readBattle(p, [], 5);
  assert.equal(b.primary, 6);
  assert.equal(b.partner, 7);
  assert(pairScore(p, v, 7, b, 12) > 0);
  p.levels[6] = 3;
  const injured = [1, 2].map((l) => spawn(g, 1, 0, l, 400));
  for (const enemy of injured) enemy.hp = 20;
  assert.equal(readBattle(p, injured, 5).partner, 8);
  const crowd = [0, 1, 2].map((i) => spawn(g, 1, 0, 0, 440 + i * 40));
  assert.equal(readBattle(p, crowd, 5).partner, 9);
  p.aiOpening = 8;
  assert.equal(readBattle(p, [], 7).primary, 8);
  v.army.push(spawn(g, 0, 7, 1, 255));
  assert(pairScore(p, v, 8, b, 12) > 0);
  assert(pairScore(p, v, 9, b, 20) > 0);
}
for (const side of [0, 1]) {
  const g = fixture(5, 5),
    p = g.ps[side];
  p.t = 0;
  p.lane = 2;
  p.productionTicks = productionDuration(p) - 1;
  p.thinkAt = 2;
  spawn(g, 1 - side, 4, 5, side ? 950 : 50);
  ai(g, side, 2);
  assert.equal(p.lane, 5);
  p.lane = 2;
  ai(g, side, 1);
  assert.equal(p.lane, 2);
}
console.log("OK: mass counters, Celtic formations and late lane interception");
// Combat regressions for the eight-faction rework.
for (const side of [0, 1]) {
  const x = (n) => (side ? 1000 - n : n);
  {
    const g = fixture(0, 0);
    g.ps[side].levels[6] = 4;
    const bull = spawn(g, side, 6, 2, x(300));
    const line = [340, 425, 505].map((z) => spawn(g, 1 - side, 5, 2, x(z)));
    bull.hits = 1;
    strike(g, bull, line);
    assert.deepEqual(
      line.map((v) => x(v.x)),
      [440, 525, 605],
    );
    assert.deepEqual(
      line.map((v) => v.h - v.hp),
      [99, 60, 60],
    );
    assert(!line.some((v) => v.stun));
  }
  {
    const g = fixture(0, 0);
    g.ps[side].levels[9] = 4;
    const h = spawn(g, side, 9, 3, x(350));
    h.heads = 8;
    const a = spawn(g, 1 - side, 5, 3, x(410)),
      b = spawn(g, 1 - side, 5, 4, x(430));
    strike(g, h, [a]);
    assert.equal(a.received, 3);
    assert.equal(b.received, 3);
    assert.equal(a.toxins.length, 3);
  }
  {
    const g = fixture(5, 5);
    g.ps[side].levels[6] = 4;
    const wolf = spawn(g, side, 6, 3, x(501));
    prepare(g, wolf);
    prepare(g, wolf);
    assert(wolf.wolf && !wolf.bear);
    const bears = g.units.filter((v) => v.kind === "bearSpirit");
    assert.equal(bears.length, 1);
    const bear = bears[0];
    assert.equal(bear.h, wolf.h / 2);
    assert.equal(bear.x, 500);
    windPush(bear, side, 100);
    updateBattle(g);
    assert.equal(bear.x, 500);
    assert.equal(g.ps[side].matchStats.trained[6], 1);
  }
  {
    const g = fixture(5, 5);
    g.ps[side].levels[7] = 3;
    const b = spawn(g, side, 7, 3, x(350));
    const a = spawn(g, 1 - side, 0, 3, x(510)),
      c = spawn(g, 1 - side, 0, 4, x(520)),
      d = spawn(g, 1 - side, 0, 2, x(550));
    c.hp = 40;
    d.hp = 50;
    updateBattle(g);
    assert(c.prophecy && !a.prophecy && !d.prophecy);
    b.cd = 0;
    updateBattle(g);
    assert(d.prophecy && !a.prophecy);
    b.cd = 0;
    updateBattle(g);
    assert(a.prophecy);
    b.cd = 0;
    updateBattle(g);
    assert.equal(c.prophecy, 8);
  }
  {
    const g = fixture(4, 4);
    g.ps[side].levels[9] = 4;
    const wind = spawn(g, side, 9, 3, x(300)),
      a = spawn(g, side, 0, 3, x(400)),
      b = spawn(g, side, 2, 4, x(350));
    aura(g, wind);
    take(g, spawn(g, 1 - side, 0, 3, x(420)), 999, a);
    resolve(g);
    assert.equal(a.blood, 10);
    assert.equal(b.blood, 5);
    assert(!wind.blood);
  }
  {
    const g = fixture(7, 7);
    g.ps[side].levels[6] = 4;
    const snake = spawn(g, side, 6, 3, x(400)),
      target = spawn(g, 1 - side, 5, 3, x(434)),
      walker = spawn(g, 1 - side, 0, 3, x(454));
    snake.hits = 1;
    strike(g, snake, [target]);
    assert(snake.wrap);
    const hp = snake.hp;
    snake.fire = 1;
    snake.dragon = walker;
    take(g, snake, 9999, walker);
    take(g, snake, 1, walker, true);
    shivaStrike(g, snake, 4);
    for (let i = 0; i < 40; i++) updateBattle(g);
    assert.equal(snake.hp, hp);
    assert(x(walker.x) < 400);
    for (let i = 0; i < 20; i++) updateBattle(g);
    assert(!snake.wrap);
    assert(take(g, snake, 1, walker) > 0);
  }
  {
    const g = fixture(4, 4);
    g.ps[side].levels[6] = 4;
    const hunter = spawn(g, side, 6, 1, x(400));
    const front = spawn(g, 1 - side, 5, 1, x(425));
    const archer = spawn(g, 1 - side, 2, 1, x(480));
    updateBattle(g);
    assert(x(hunter.x) > x(front.x) && hunter.dive);
    for (let i = 0; i < 16; i++) updateBattle(g);
    assert(archer.silence && !hunter.dive);
  }
  {
    const g = fixture(2, 2);
    g.ps[side].levels[6] = 4;
    const a = spawn(g, side, 6, 1, x(400));
    take(g, a, 999);
    assert.equal(a.hp, 1);
    prepare(g, a);
    assert(a.hp > 1);
    take(g, a, 999);
    assert(!live(a));
    const b = spawn(g, side, 6, 1, x(400));
    take(g, b, 999, null, true);
    assert(!live(b));
  }
  {
    const g = fixture(1, 1);
    g.ps[side].levels[7] = 4;
    const a = spawn(g, side, 7, 2, x(200)),
      b = spawn(g, 1 - side, 0, 2, x(220));
    b.h = b.hp = 1000;
    for (let i = 0; i < 3; i++) infect(b, a);
    for (let i = 0; i < 100; i++) prepare(g, b);
    assert.equal(b.hp, 700);
  }
  {
    const g = fixture(4, 4),
      front = spawn(g, side, 5, 2, x(300)),
      b = spawn(g, side, 2, 2, x(205));
    updateBattle(g);
    assert.equal(x(b.x), 205);
    front.gone = true;
    updateBattle(g);
    assert(x(b.x) > 205);
  }
}
console.log(
  "OK: mirrored collisions, Hydra, bear spirit, Banshee priorities, aura, constriction, ambush, Troll, venom and formation",
);
for (const s of [0, 1]) {
  const save = Math.random;
  try {
    for (const [rank, chance] of [0.25, 0.35, 0.35, 0.35, 0.45].entries()) {
      const g = fixture(3, 3);
      g.ps[s].levels[6] = rank;
      const a = spawn(g, s, 6, 3, 500),
        b = spawn(g, 1 - s, 5, 3, 500);
      Math.random = () => chance - 0.0001;
      assert.equal(weaponHit(g, b, a, 10, false), null);
      assert.equal(a.hp, a.h);
      assert.equal(a.counter, rank >= 2);
      assert.equal(a.haste || 0, rank >= 3 ? 3 : 0);
      assert.equal(b.hp, b.h - (rank === 4 ? a.d : 0));
      Math.random = () => chance;
      assert(weaponHit(g, b, a, 10, true) > 0);
      assert(take(g, a, 10, b) > 0);
    }
  } finally {
    Math.random = save;
  }
  for (const rank of [0, 1, 4]) {
    const g = fixture(3, 3);
    g.ps[s].levels[9] = rank;
    const dragon = spawn(g, s, 9, 3, 500),
      target = spawn(g, 1 - s, 5, 3, 500);
    strike(g, dragon, [target]);
    const initial = target.hp;
    for (let i = 0; i <= 3 * tickRate; i++) prepare(g, target);
    assert.equal(initial - target.hp, rank ? 30 : 0);
  }
}
console.log(
  "OK: Kappa dodge thresholds and counters, full three-second Ryū burn",
);

// Five-army balance changes, including each direction of travel.
for (const [f, t, time, h, d, score] of [
  [2, 7, 8, 150, 10, 5],
  [7, 7, 10, 225, 35, 6],
  [5, 8, 10, 250, 45, 8],
  [4, 8, 10, 250, 30, 6],
  [4, 9, 11, 250, 25, 10],
  [1, 6, 5, 125, 25, 4],
  [1, 8, 9, 275, 45, 6],
  [1, 9, 13, 350, 50, 10],
]) {
  const a = stats(f, t);
  assert.deepEqual([a.time, a.h, a.d, a.score], [time, h, d, score]);
}
for (const s of [0, 1]) {
  for (const l of [0, 1, 2, 3, 4]) {
    const g = fixture(2, 2);
    g.ps[s].levels[7] = l;
    const valk = spawn(g, s, 7, 2, 500),
      ally = spawn(g, s, 6, 2, 490);
    ally.hp = 90;
    aura(g, valk);
    assert.equal(ally.shield, l ? 100 : 50);
    const h = fixture(7, 7);
    h.ps[s].levels[7] = l;
    const monkey = spawn(h, s, 7, 2, 500),
      target = spawn(h, 1 - s, 5, 2, 490);
    boulder(h, monkey, target);
    impact(h, monkey);
    assert.equal(target.h - target.hp, l === 4 ? 100 : l ? 50 : 40);
  }
  {
    const g = fixture(1, 1);
    const ally = spawn(g, s, 0, 3, 500);
    const other = spawn(g, s, 0, 2, 500);
    take(g, spawn(g, s, 1, 3, 501), 1000);
    resolve(g);
    assert.equal(ally.fury, 8);
    assert(!other.fury);
    ally.cd = 1;
    tick(g, false);
    assert(Math.abs(ally.cd - (1 - step * 1.35)) < 1e-7);
  }
  {
    const g = fixture(4, 4);
    const killer = spawn(g, s, 8, 3, 500),
      p = g.ps[s];
    killer.hp = 100;
    take(g, spawn(g, 1 - s, 0, 3, 505), 1000, killer);
    resolve(g);
    assert.equal(killer.hp, 162.5);
    const foe = spawn(g, 1 - s, 0, 3, 510);
    const view = { army: [killer], foes: [foe], q: foe };
    p.levels[9]=-1;
    const plan = readBattle(p, [foe], 6);
    assert.equal(plan.primary, 7);
    assert.equal(plan.partner, 8);
    p.levels[9]=0; assert.equal(readBattle(p,[foe],6).partner,9);
    assert(pairScore(p, view, 7, plan, 15) > 0);
    p.aiOpening = 8;
    assert.equal(readBattle(p, [foe], 7).primary, 8);
  }
  for (const l of [0, 1]) {
    const g = fixture(5, 5);
    g.ps[s].levels[7] = l;
    const banshee = spawn(g, s, 7, 3, 500),
      foe = spawn(g, 1 - s, 0, 3, 500);
    const victim = spawn(g, s, 1, 3, s ? 450 : 550);
    victim.m = 0;
    strike(g, banshee, [foe]);
    assert(foe.prophecy);
    strike(g, foe, [victim]);
    assert(
      Math.abs(victim.h - victim.hp - foe.d * (l ? 0.7 : 0.8) * 1.8) < 1e-6,
    );
    foe.x = s ? 600 : 400;
    foe.hp = foe.h / 2;
    assert.equal(take(g, foe, 10, banshee), 10);
    assert.equal(take(g, foe, 10, banshee), 13);
  }
}
console.log("OK: five armies, mirrored ability checks and Aztec opening");

// Regular losses are counted once per army, never per lane or per summon.
assert.equal(stats(6, 8).d, 10);
assert.equal(stats(1, 6).d, 25);
assert.equal(stats(1, 7).h, 250);
assert.equal(stats(1, 9).rate, 1 / 0.6);

for (const side of [0, 1]) {
  const g = fixture(1, 1),
    p = g.ps[side];
  const loss = (t, lane, kind) => {
    const u = spawn(g, side, t, lane, 500, kind);
    take(g, u, 10000);
    resolve(g);
  };
  loss(0, 2);
  loss(2, 5);
  loss(0, 2, "bone");
  assert.equal(p.basicLosses, 2);
  assert.equal(p.fallen.length, 0);
  loss(7, 1);
  assert.equal(p.basicLosses, 2);
  loss(2, 0);
  loss(1, 4);
  assert.deepEqual(
    p.fallen.map((x) => x.lane),
    [1, 4],
  );
  assert.equal(g.ps[1 - side].fallen.length, 0);
  g.time = 200;
  assert(cast(g, side, 0));
  const skeletons = g.units.filter((x) => x.kind === "bone");
  assert.equal(skeletons.length, 2);
  for (const u of skeletons) take(g, u, 10000);
  resolve(g);
  assert.equal(p.fallen.length, 0);
  assert.equal(p.basicLosses, 4);
  p.ash = true;
  p.freezeUntil = 210;
  loss(0, 0);
  loss(8, 1);
  assert.equal(p.fallen.length, 0);
  assert.equal(p.basicLosses, 4);
  p.ash = false;
  loss(4, 1);
  loss(3, 6);
  loss(1, 5);
  loss(5, 2);
  assert.equal(p.fallen.length, 1);
  for (let l = 0; l <= 4; l++) {
    const h = fixture(1, 1),
      army = h.ps[side];
    army.div[1] = l;
    army.fallen.push({ lane: 5, x: 420 });
    assert(cast(h, side, 0));
    const bone = h.units[0];
    assert.equal(bone.h, [80, 90, 105, 125, 150][l]);
    assert.equal(bone.d, [10, 15, 20, 30, 40][l]);
    assert.equal(bone.shield || 0, l === 4 ? 50 : 0);
    const gold = army.g;
    bone.x = side ? 0 : 1000;
    updateBattle(h);
    assert.equal(army.g - gold, 3);
    assert.equal(Math.abs(h.bar - 50), 1);
  }
}
console.log(
  "OK: mirrored Egyptian losses, skeleton ranks, ashes, recursion and payouts",
);
for(let l=0;l<=4;l++){
 const g=fixture(7);
 const a=spawn(g,1,0,3,600);
 trishula(g,0,3,l);
 const wall=g.units.find(x=>isWall(x)&&x.lane===3);
 assert.equal(wall.hp,[200,300,400,500,500][l]);
 const old=a.hp;take(g,wall,100,a);
 assert.equal(old-a.hp,[10,20,30,40,40][l]);
}
assert.equal(stats(7,9).time,18);
assert.equal(stats(0,9).time,14);
assert.equal(stats(2,8).h,350);
console.log('OK: Trishula, Airavata, Hydra, Frostriese');
assert.deepEqual([6,7,8,9].map(t=>unlockCost({f:5},t)),[80,80,120,140]);

assert.deepEqual([6,7,8,9].map(t=>unlockCost({f:4},t)),[75,85,100,100]);
