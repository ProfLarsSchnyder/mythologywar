const assert = require("node:assert/strict");
function fixture(f, b = 1) {
  const g = match(f, b);
  for (let p of g.ps) {
    p.levels.fill(0);
    p.g = 5000;
  }
  return g;
}
for (let f = 0; f < 6; f++) {
  for (let t = 0; t < 10; t++) {
    const g = match(f, (f + 1) % 6),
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
      assert.equal(stats(f, t, l).time, stats(f, t).time);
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
    [899, 1],
    [900, 2],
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
  "OK: six factions, 300 unit/rank checks, 60 casts, AI decisions and ability regressions",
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
  assert.equal(u.v, 50);
  g.ps[0].mist = 4;
  prepare(g, u);
  assert(u.wolf && u.bear);
  assert.equal(u.m, 30);
  g.time = 5;
  prepare(g, u);
  assert.equal(u.m, 10);
}
assert.equal(pathLevelCost(1, 1), 45);
assert.equal(pathLevelCost(1, 10), 225);
assert.equal(pathBonus(1, 3), 24);
assert.equal(spellCost(2, 1), 45);
assert.equal(ultimateUnlockCost, 100);
{
  const g = fixture(0),
    u = spawn(g, 0, 0, 3, 300);
  g.ps[0].div[0] = 4;
  spawn(g, 1, 0, 3, 310);
  for (const [i, resist] of [0, 15, 20, 25, 25].entries()) {
    if (i) spawn(g, 0, 1, i === 1 ? 2 : 3, 300 + 20 * i);
    aura(g, u);
    assert.equal(u.phalanx, resist);
    assert.equal(u.shield, i < 2 ? 0 : 85);
  }
  u.x = 800;
  aura(g, u);
  assert.equal(u.phalanx, 0);
  assert.equal(u.shield, 85);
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
      for (let i = 1; i <= 16; i++) {
        tick(g, false);
        assert.equal(a.hits, Math.floor(i / 8));
        if (i < 16) assert.equal(target.hp, 1000);
      }
      const multiplier = rank >= 3 ? 2.5 : rank === 2 ? 2 : 1.5;
      const damage = guard ? 0 : a.d * 1.35 * multiplier * (1 - target.m / 100);
      assert(Math.abs(target.hp - (1000 - damage)) < 1e-6);
      assert.equal(a.lane, target.lane);
      assert.equal(a.jumps, 1);
      assert(
        g.fx.some(
          (e) =>
            e.type === "leapHit" &&
            e.text === (guard ? "Block" : "−" + round(damage)),
        ),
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
// Mummies return on the same tile. Late resurrection lets the enemy pass.
for (let rank = 0; rank <= 4; rank++) {
  const g = fixture(1, 0);
  g.ps[0].levels[6] = rank;
  const mummy = spawn(g, 0, 6, 3, 450);
  const foe = spawn(g, 1, 0, 3, 525);
  take(g, mummy, 9999);
  resolve(g);
  const ticks = rank >= 3 ? 100 : 20;
  for (let i = 1; i < ticks; i++) tick(g, false);
  assert.equal(g.ps[0].matchStats.revivals, 0);
  tick(g, false);
  assert.equal(g.ps[0].matchStats.revivals, 1);
  const back = g.units.find((u) => u.s === 0 && u.t === 6);
  assert.equal(back.revives, 1);
  assert.equal(foe.x < back.x, rank >= 3);
  if (rank === 4) {
    take(g, back, 9999);
    resolve(g);
    for (let i = 0; i < 99; i++) tick(g, false);
    assert.equal(g.ps[0].matchStats.revivals, 1);
    tick(g, false);
    assert.equal(g.ps[0].matchStats.revivals, 2);
  }
}
