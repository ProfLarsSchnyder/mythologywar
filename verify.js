const assert = require("node:assert/strict");
for (let f of [0, 1, 2, 3, 4, 5]) {
  let timings = [];
  for (let t = 0; t < 10; t++) {
    let g = match(f, (f + 1) % 6),
      p = g.ps[0];
    p.levels.fill(0);
    p.t = t;
    p.lane = 1;
    g.ps[1].lane = 3;
    let a = stats(f, t);
    while (!p.passed && g.time < 90) tick(g, false);
    const baselineTime = a.time + 1000 / a.v / (f === 3 ? japaneseSpeed(false) : 1);
    if (f === 3 && t === 7) {
      assert(
        g.time >= a.time + 1000 / a.v / japaneseSpeed(false) / 1.03 - 0.11 &&
          g.time <= baselineTime + 0.11,
      );
    } else assert(Math.abs(g.time - baselineTime) < 0.11);
    timings.push([
      t,
      a.time,
      round((g.time - a.time) * 10) / 10,
      g.units.filter((u) => !u.s).length,
    ]);
  }
  console.log(f, timings);
  for (let i = 0; i < 10; i++) {
    let g = match(f, (f + 1) % 6);
    let p = g.ps[0];
    p.g = 10000;
    while (p.levels[i] < 4) assert(buy(g, 0, i));
    let j = i < 6 ? (i + 1) % 6 : 6 + ((i - 5) % 4);
    while (p.levels[j] < 3) assert(buy(g, 0, j));
    assert(!buy(g, 0, j));
  }
  let g = match(f, f);
  for (let p of g.ps) {
    p.g = 2000;
    p.levels.fill(4);
  }
  for (let i = 0; i < 70; i++) {
    for (let s of [0, 1]) spawn(g, s, i % 10, i % 7, s ? 600 + i : 400 - i);
  }
  for (let i = 0; i < 2400; i++) {
    tick(g, false);
    if (!g.units.every((u) => Number.isFinite(u.hp + u.x)))
      throw Error("invalid");
  }
  console.log("stress", g.units.length, g.time, g.bar);
}
// Match time and production must be invariant to frame rate and dropped frames.
for (const hz of [2, 30, 60, 144]) {
  const game = match(0, 1);
  game.ps[1].lane = 6;
  for (let frame = 0; frame < hz * 10; frame++) advance(game, 1 / hz, false);
  assert.equal(game.time, 10);
  assert.equal(game.units.length, 4);
  assert(
    Math.abs(
      game.ps[0].productionTicks / productionDuration(game.ps[0]) - 0.5,
    ) < 1e-8,
  );
  assert(Math.abs(game.units[0].x - game.units[0].v * 6.05) < 1e-6);
  advance(game, 3.4, false);
  advance(game, 0.6, false);
  assert.equal(game.time, 14);
}
// Every unlocked pairing on both sides, including switching to a cheaper unit.
for (const side of [0, 1])
  for (const f of [0, 1, 2, 3, 4, 5]) {
    for (let from = 0; from < 10; from++)
      for (let to = 0; to < 10; to++) {
        const g = match(f, f),
          p = g.ps[side];
        p.levels.fill(0);
        p.lane = 0;
        p.t = from;
        const spent = productionDuration(p) - tickRate;
        for (let i = 0; i < spent; i++) tick(g, false);
        p.t = to;
        p.lane = 6;
        const duration = productionDuration(p),
          wait = max(1, duration - spent);
        for (let i = 0; i < wait - 1; i++) tick(g, false);
        assert(!g.units.some((u) => u.s === side));
        tick(g, false);
        const own = g.units.filter((u) => u.s === side && !u.summoned);
        assert.equal(own.length, 1);
        assert.equal(own[0].t, to);
        assert.equal(own[0].lane, 6);
        assert.equal(p.productionTicks, 0);
        tick(g, false);
        assert.equal(p.productionTicks, 1);
      }
  }
for (let f = 0; f < 6; f++) {
  for (let path = 0; path < 3; path++) {
    let g = match(f, f),
      p = g.ps[0];
    assert(!buy(g, 0, 14 + path));
    assert.equal(p.path, -1);
    p.g = 100000;
    for (let n = 1; n <= maxFaithLevel; n++) {
      assert(buy(g, 0, 14 + path));
      assert.equal(p.faith, n);
      assert(!buy(g, 0, 14 + ((path + 1) % 3)));
      assert.equal(income(p), income(p, 0) + (path === 0 ? n * 0.25 : 0));
      assert.equal(
        breakthrough(p, 0, 0),
        5 + (f === 2 ? 1 : 0) + (path === 1 ? tributePerLevel * n : 0),
      );
      for (let t of [0, 7]) {
        let v = spawn(g, 1, t, 1),
          old = p.g;
        take(g, v, 10000);
        death(g, v);
        assert(
          Math.abs(
            p.g -
              old -
              ((t ? 7 : 3) + (path === 2 ? 2 * n : 0) + (f === 4 ? 1.2 : 0)),
          ) < 1e-8,
        );
      }
    }
    assert.equal(p.faith,maxFaithLevel);
    assert.equal(pathPrice(p,path),Infinity);
    assert(!buy(g,0,14+path));
    p.g=0; assert(!buy(g,0,14+path));
  }
  for (let improved of [false, true]) {
    let g = match(f, f),
      p = g.ps[0];
    p.g = 5000;
    assert(!buy(g, 0, 13));
    assert(buy(g, 0, 10));
    if (improved)
      for (let i = 11; i <= 13; i++) {
        assert(buy(g, 0, i));
        assert(!buy(g, 0, i));
      }
    p.fallen = [{ t: 0, lane: 3, at: 0 }];
    spawn(g, 0, 0, 3).hp = 40;
    spawn(g, 0, 1, 3);
    spawn(g, 1, 5, 3);
    for (let k of [0, 1]) {
      const before=p.g;
      assert(cast(g, 0, k));
      assert.equal(p.g,before-spellCost(f,k));
      assert.equal(p.cd[k],spellCooldown(f,k));
      assert(!cast(g, 0, k));
    }
    for (let i = 0; i < 200; i++) tick(g, false);
    assert(g.units.every((u) => Number.isFinite(u.hp + u.x)));
  }
}
console.log("Gunstwege, Belohnungen und Götter geprüft");
// Every level improves five combat values while production, defence and score stay fixed.
for (let f = 0; f < 6; f++)
  for (let t = 0; t < 10; t++)
    for (let l = 1; l <= 4; l++) {
      const a = stats(f, t, l - 1),
        b = stats(f, t, l);
      assert.equal(a.time, b.time);
      for (const key of ["m", "p", "score"]) assert.equal(b[key], a[key]);
      const basic = stats(f, t),
        factor = [1, 1.04, 1.1, 1.18, 1.28][l];
      for (const key of ["h", "d", "v", "r"])
        assert(Math.abs(b[key] - basic[key] * factor) < 1e-8);
      assert(Math.abs(b.rate * factor - basic.rate) < 1e-8);
      assert(b.rate < a.rate);
      if (l >= 2) assert(b.h - a.h > a.h - stats(f, t, l - 2).h);
      assert(info(f, t)[l].length > 6);
      const g = match(f, (f + 1) % 6);
      g.ps[0].levels[t] = l;
      const u = spawn(g, 0, t, 3, 410);
      for (let i = 0; i < 3; i++) spawn(g, 1, i, 3, 430 + 20 * i);
      for (let i = 0; i < 120; i++) tick(g, false);
      assert(g.units.every((a) => Number.isFinite(a.hp + a.x + a.cd)));
    }
// Horse passes a friendly heavy, attacks the front and cannot run through a live opponent.
for (let s of [0, 1]) {
  let g = match(0, 0),
    x = (a) => (s ? 1000 - a : a);
  let heavy = spawn(g, s, 5, 2, x(300)),
    horse = spawn(g, s, 4, 2, x(254)),
    enemy = spawn(g, 1 - s, 0, 2, x(480));
  enemy.stun = 40;
  enemy.hp = enemy.h = 9000;
  for (let i = 0; i < 160; i++) {
    tick(g, false);
    assert((enemy.x - horse.x) * dir(s) > 0);
    assert((enemy.x - heavy.x) * dir(s) > 0);
  }
  assert(horse.hits > 0 && heavy.hits > 0);
  assert((horse.x - heavy.x) * dir(s) > 0);
  assert.equal(enemy.x, x(480));
}
// Level two spears pierce a second target, but never a different lane.
for (let l = 0; l <= 4; l++) {
  let g = match(0, 1);
  g.ps[0].levels[1] = l;
  let u = spawn(g, 0, 1, 3, 400),
    front = spawn(g, 1, 4, 3, 439),
    rear = spawn(g, 1, 0, 3, 466),
    far = spawn(g, 1, 2, 2, 447);
  tick(g, false);
  assert.equal(front.slow > 0, l >= 1);
  assert.equal(rear.hp < rear.h, l >= 2);
  assert.equal(!!front.root, l >= 3);
  assert.equal(far.hp, far.h);
}
for (let seconds of [0, overtime-1, overtime, 1199, 1200, 1499, 1500, 1800]) {
  let g = match(0, 1);
  g.ticks = seconds * tickRate;
  g.ps[0].levels[0] = 2;
  spawn(g, 0, 0, 0, 999.99);
  tick(g, false);
  assert.equal(g.bar, 50 + 3*breakthroughMultiplier(seconds));
}
console.log("Upgrades, Überholen, Nahkampf, Durchstich und Durchbruch geprüft");

for (let level = 1; level <= 3; level++) {
  const g = match(0, 1),
    p = g.ps[0];
  p.g = 1000;
  for (let i = 0; i < level; i++) assert(buy(g, 0, 15));
  const before = p.g;
  spawn(g, 0, 0, 3, 999.99);
  tick(g, false);
  assert.equal(p.bonus, tributePerLevel * level);
  assert.equal(p.g, before + step + 5 + tributePerLevel * level);
  assert.equal(g.bar, 53);
}
// Every signature is conditional on a real upgrade. Shared units use the same
// training time, protection and breakthrough weight in all civilisations.
for (let f = 0; f < 6; f++) {
  const key = signatureType[f];
  assert(info(f, key)[1].includes(signatureText[f]));
  for (let t = 0; t < 6; t++) {
    const a = stats(f, t);
    for (let [i, k] of [
      "time",
      "h",
      "d",
      "rate",
      "v",
      "r",
      "m",
      "p",
      "score",
    ].entries()) {
      if (t !== key)
        assert.equal(
          a[k],
          i === 4
            ? base[t][4] * [0.72, 0.75, 0.77, 0.8, 0.8, 0.84][t]
            : base[t][i] * (i === 8 ? 2 : 1),
        );
      if ([0, 6, 7].includes(i)) assert.equal(a[k], base[t][i]);
    }
  }
  for (let t = 6; t < 10; t++)
    assert(info(f, t).every(Boolean) && new Set(info(f, t)).size === 5);
}
function fixture(f, t, l = 1) {
  const g = match(f, 0);
  g.ps[0].levels[t] = l;
  g.ps[0].g = 1000;
  return [g, spawn(g, 0, t, 3, 440), spawn(g, 1, 0, 3, 470)];
}
{
  const damage = (near) => {
    const [g, u, b] = fixture(0, 1);
    spawn(g, 0, 2, near ? 3 : 4, 390);
    strike(g, b, [u]);
    return u.h - u.hp;
  };
  assert(damage(true) < damage(false));
}
{
  const [g, u, b] = fixture(1, 2);
  u.hits = 2;
  spawn(g, 0, 6, 3, 465);
  strike(g, u, [b]);
  assert.equal(g.fx.filter((v) => v.type === "arrow").length, 2);
}
{
  const [g, u, b] = fixture(2, 0);
  u.hp = 30;
  u.cd = 5;
  tick(g, false);
  assert(u.lastStand && u.hits === 0 && u.cd <= 0.4);
  for (let i = 0; i < 8; i++) tick(g, false);
  assert.equal(u.hits, 1);
  tick(g, false);
  assert.equal(u.hits, 1);
}
{
  const [g, u, b] = fixture(3, 4);
  u.poison = u.slow = 3;
  strike(g, u, [b]);
  assert(!u.poison && !u.slow);
}
{
  const [g, u, b] = fixture(4, 5);
  u.hp = 70;
  assert(!cast(g, 0, 0));
  let v = spawn(g, 0, 0, 3, 410);
  v.hp = 15;
  assert(cast(g, 0, 0));
  assert(!g.units.includes(v) && u.hp > 70 && u.blood);
  g.ps[0].ult = true;
  assert(cast(g, 0, 1));
  assert(spawn(g, 0, 2, 0).sun > 0);
}
{
  const damage = (root) => {
    const [g, u, b] = fixture(5, 2);
    b.root = root;
    strike(g, u, [b]);
    return b.h - b.hp;
  };
  assert(damage(3) > damage(0));
}
{
  const [g, u, b] = fixture(3, 7, 4);
  creatureAura(g, u);
  const copies = g.units.filter((v) => v.parent === u.id);
  assert.equal(copies.length, 2);
  assert(copies.every((v) => v.x > u.x && v.x < b.x));
  const before = g.ps[1].g;
  take(g, copies[0], 10000, b);
  death(g, copies[0]);
  assert(b.blind);
  assert.equal(g.ps[1].g, before);
}
{
  const [g, u, b] = fixture(3, 9, 4);
  strike(g, u, [b]);
  assert(b.slow && b.x > 470 && g.zones.length === 1 && g.zones[0].life===3);
}
{
  const [g, u, b] = fixture(2, 7, 2);
  b.x = 850;
  const ally = spawn(g, 0, 0, 3, 420);
  ally.hp = 50;
  ally.poison = 3;
  tick(g, false);
  assert(!ally.poison && ally.hp > 50 && ally.shield > 0);
}
console.log("Volksstärken, Illusionen, Gezeiten, Opfer und Heilung geprüft");
// Multiple Medusas must not bypass the five-second petrification limit.
{
  const [g, u, b] = fixture(0, 7, 2);
  b.h = b.hp = 1000;
  strike(g, u, [b]);
  assert(b.stun > 0);
  b.stun = 0;
  strike(g, spawn(g, 0, 7, 3, 425), [b]);
  assert.equal(b.stun, 0);
}
{
  const [g, u, b] = fixture(0, 9, 1);
  b.stun = 2;
  u.hp = u.h * 0.72;
  tick(g, false);
  assert.equal(u.heads, 2);
  assert(u.hp > u.h * 0.75);
}
{
  const [g, u, b] = fixture(1, 6, 2);
  u.slow = u.root = 3;
  take(g, u, 1e4);
  death(g, u);
  assert(!u.slow && !u.root && u.hp > 0 && b.slow > 0);
  assert.equal(g.ps[1].kills, 0);
}
{
  const [g, u, b] = fixture(5, 9, 3);
  const ally = spawn(g, 0, 1, 3, 428);
  ally.hp = 20;
  ally.slow = 4;
  tick(g, false);
  assert(b.root && b.hp < b.h && ally.hp > 20 && !ally.slow);
}
{
  const [g, u, b] = fixture(3, 0);
  u.hp = 40;
  u.slow = u.poison = 3;
  assert(cast(g, 0, 0));
  assert(!u.poison && !u.slow && u.shield && u.hp > 40);
}
console.log("Kontrolleffekte, Heilung, Wiederkehr und Hydraköpfe geprüft");

// Free active powers do not delay research, even when favour is zero.
for (let f = 0; f < 6; f++) {
  const g = match(f, f, 1);
  const p = g.ps[1];
  p.g = 35;
  g.time = 10;
  spawn(g, 0, 5, 3, 850);
  ai(g, 1);
  assert(p.levels.some(l=>l>=1), "Research before expensive abilities");
  assert(p.g >= 0 && p.g < 35);
  assert.deepEqual(g.ps[0].levels, player(f).levels, "No opponent upgrades");
  assert.equal(spellCost(f,0),0);
  assert(spellCost(f,1)>0 && spellCost(f,1)<=65);
  assert(points({score:5})===4 && points({score:5},overtime)===8);
}
{
  const g = match(0, 0, 1);
  const p = g.ps[1];
  g.time = 75;
  p.g = 0;
  p.saveFor = 0;
  p.levels[0] = 2;
  spawn(g, 0, 5, 3, 900);
  spawn(g,1,0,3,950);
  ai(g, 1);
  assert.equal(p.g,0);
  assert(p.cd[0]>0,"Free active used in a meaningful fight without favour");
  assert.equal(p.matchStats.spentSpells,0);
  assert(!cast(g,1,0),"Cooldown still blocks repeat casting");
  g.time = 80;
  p.g = 100;
  ai(g, 1);
  assert.equal(p.levels[0], 3);
}
console.log("Free active spells, cooldown, reduced breakthrough and AI research OK");

// Kitsune: her copies screen from deployment, upgrades grant the matching shields,
// and repeated summons can never create more than four per parent.
for (let side of [0, 1])
  for (let level of [0, 1, 2, 3, 4]) {
    const g = match(3, 3),
      p = g.ps[side];
    p.levels[7] = level;
    const u = spawn(g, side, 7, 3, side ? 600 : 400);
    const b = spawn(g, 1 - side, 0, 3, side ? 500 : 500);
    creatureAura(g, u);
    let copies = g.units.filter((v) => v.parent === u.id);
    assert.equal(copies.length, 2);
    for (const v of copies) {
      assert((v.x - u.x) * dir(side) > 0 && (b.x - v.x) * dir(side) > 0);
      assert(v.r < u.r);
      assert.equal(v.shield, level >= 1 ? 12 : 0);
      assert(Math.abs(v.h / u.h - (level >= 2 ? 0.40 : 0.30)) < 1e-8);
      assert(Math.abs(v.d / u.d - (level >= 3 ? 0.45 : 0.3)) < 1e-8);
    }
    const before = g.ps[1 - side].g;
    for (let i = 0; i < 5; i++) {
      u.skill = 0;
      creatureAura(g, u);
    }
    copies = g.units.filter((v) => v.parent === u.id);
    assert.equal(copies.length, level === 4 ? 4 : 2);
    take(g, copies[0], 10000, b);
    death(g, copies[0]);
    assert.equal(g.ps[1 - side].g, before);
    assert.equal(points(u), 4);
    // Living shades do not earn objective points or favour when passing.
    for (const v of copies.slice(1)) v.x = side ? -1 : 1001;
    const initialBar = g.bar,
      passed = p.passed;
    tick(g, false);
    assert.equal(g.bar, initialBar);
    assert.equal(p.passed, passed);
  }
console.log(
  "Kitsune-Schutz, Schaeden, Beschwoerungslimit und Durchbruch geprueft",
);

// Exactly three visible faction bonuses. New effects apply even at level zero.
for(let f=0;f<6;f++){assert.equal(gifts[f].length,3);assert.equal(gifts[f][2],thirdGift[f]);}
function giftDamage(f,trigger,level){
  const [g,u,b]=fixture(f,0,level);
  if(f===0&&trigger)spawn(g,0,1,3,405);
  if(f===1&&trigger)spawn(g,0,6,3,455);
  if(f===2&&trigger)u.hp=u.h*.3;
  if(f===3){u.first=false;if(trigger)b.blind=1;}
  strike(g,u,[b]);return b.h-b.hp;
}
for(const [f,mult] of [[0,1.03],[1,1.10],[2,1.09],[3,1.08]])
  for(const level of [0,1,2,4])
    assert(Math.abs(giftDamage(f,true,level)/giftDamage(f,false,level)-mult)<1e-8);
{
  const [g,u,b]=fixture(5,0,0);strike(g,u,[b]);
  assert(Math.abs(b.slow-.6*1.15)<1e-8);
  b.slow=0;strike(g,u,[b]);assert.equal(b.slow,0);
}
{
  const [g,u,b]=fixture(4,0,0);u.hp=u.h*.5;
  take(g,b,10000,u);death(g,b);assert(Math.abs(u.hp-u.h*.60)<1e-8);
}
{
  const [g,u,b]=fixture(1,8,0);
  const ally=spawn(g,0,0,3,460);
  take(g,b,10000,ally);death(g,b);
  assert.equal(g.units.filter(v=>v.parent===u.id).length,1);
  const next=spawn(g,1,0,3,465);
  take(g,next,10000,ally);death(g,next);
  assert.equal(g.units.filter(v=>v.parent===u.id).length,1);
}
for (let f of [0, 1]) {
  const protect = (trigger, enhanced) => {
    const [g, u, b] = fixture(f, 0, 0);
    g.ps[0].div[0] = enhanced;
    if (trigger) spawn(g, 0, f === 0 ? 1 : 6, 3, 455);
    strike(g, b, [u]);
    return u.h - u.hp;
  };
  assert(protect(true, true) < protect(true, false));
  assert(protect(true, false) < protect(false, false));
}
{
  const [g, u, b] = fixture(0, 9, 2);
  u.hp = u.h * 0.45;
  b.x = 900;
  const ally = spawn(g, 0, 0, 3, 430);
  tick(g, false);
  assert(ally.shield >= 18);
}
{
  const [g, u, b] = fixture(4, 9, 3);
  strike(g, u, [b]);
  assert(b.curse > 0 && b.mark === 1.15);
}
console.log(
  "Drei Volksboni, Formationsschutz, Totenbund und strategische Synergien geprüft",
);

// Targeted fine-tuning regressions, including real synergy weights and spell prices.
assert.equal(stats(0,6).time,9);assert.equal(stats(3,7).time,7);
assert(Math.abs(stats(5,2).d-base[2][2]*1.05)<1e-9);
assert.equal(unlockCost(player(4),6),80);
for(const l of [0,3,4]){const [g,u,b]=fixture(4,7,l);strike(g,u,[b]);assert.equal(b.mark,l>=3?1.30:1.20);}
{
 const [g,u,b]=fixture(1,8,0),p=g.ps[0];
 const ally=spawn(g,0,2,3,425);take(g,b,10000,ally);death(g,b);
 assert.equal(u.raiseAt,4);
 g.time=3.9;let next=spawn(g,1,0,3,465);take(g,next,10000,ally);death(g,next);assert.equal(g.units.filter(v=>v.parent===u.id).length,1);
 g.time=4;next=spawn(g,1,0,3,465);take(g,next,10000,ally);death(g,next);assert.equal(g.units.filter(v=>v.parent===u.id).length,2);
}
for(const [f,a,b] of [[1,2,6],[2,6,7],[4,0,7],[5,9,2]]){
 const g=match(f,0),p=g.ps[0];p.levels.fill(0);
 const army=[spawn(g,0,a,3),spawn(g,0,a,3)],foes=[spawn(g,1,0,3)];
 assert(synergyWeight(f,b,{army,foes})>0);
}
console.log("Individuelle Götterpreise, Abklingzeiten und Einheitenkombinationen geprüft");

// New faction balance tests, including control synergy and the agreed Kitsune price.
assert.equal(unlockCost(player(3),7),80);
assert.equal(unlockCost(player(3),6),75);
assert.equal(upgradeCost(player(0),0,2),91);
assert.equal(pathPrice(player(5),0),54);
assert.equal(income(player(1)),1.2);
assert.equal(killReward(player(4),0),4.2);
for(const status of ['root','slow','blind','stun']){
 const damage=trigger=>{const [g,u,b]=fixture(3,0,0);u.first=false;if(trigger)b[status]=1;strike(g,u,[b]);return b.h-b.hp};
 assert(Math.abs(damage(true)/damage(false)-1.08)<1e-8);
}
console.log("Neue Volksboni und Kitsune-Preis geprüft");

// Japanese surprise attack: only the first strike of the three basic combat units, no stacking.
for(const t of [0,1,2]){
 const d=(first,slow)=>{const [g,u,b]=fixture(3,t,0);u.first=first;if(slow)b.slow=1;strike(g,u,[b]);return b.h-b.hp};
 assert(Math.abs(d(true,false)/d(false,false)-1.2)<1e-8);
 assert.equal(d(true,false),d(true,true));
}

// Dullahan executes on the SAME attack that crosses the health threshold.
// Test both sides and every upgrade level with normal and mythic targets.
for (const side of [0,1]) for (const l of [0,1,2,3,4]) for (const t of [0,6]) {
  const threshold=l===4&&t<6?.4:l>=2?.28:.22;
  const trial=(start,damage,shield=0)=>{
    const g=match(side?0:5,side?5:0);
    const p=g.ps[side];p.levels[8]=l;
    const u=spawn(g,side,8,3,side?530:470);
    const b=spawn(g,1-side,t,3,side?500:500);
    u.hp=u.h*.5;u.d=damage/(l>=1&&start<500?1.2:1);b.h=1000;b.hp=start;b.m=0;b.shield=shield;
    strike(g,u,[b]);
    return {g,u,b,p};
  };
  const line=1000*threshold;
  for(const [start,dmg,shield] of [[line+10,20,0],[line-1,0,0],[line+10,25,10]]) {
    const {g,u,b,p}=trial(start,dmg,shield);
    assert(b.hp<=0,'Execution on this very attack');
    assert.equal(b.killer,u);
    assert.equal(u.hits,1);
    assert(Math.abs(u.hp-u.h*(l>=3?.65:.5))<1e-8);
    const before=p.g,kills=p.kills;
    death(g,b);
    assert.equal(p.kills,kills+1);
    assert.equal(p.g,before+killReward(p,t));
  }
  for(const [start,dmg,shield] of [[line+30,20,0],[line+10,20,30],[line+10,10,0]]) {
    const {u,b}=trial(start,dmg,shield);
    assert(b.hp>0,'At/above threshold or shield absorbed must survive');
    assert.equal(u.hp,u.h*.5);
  }
  const direct=trial(line+10,line+20);
  assert(direct.b.hp<=0);
  assert.equal(direct.u.hp,direct.u.h*.5,'Direct lethal hit does not double-trigger execution healing');
}
console.log("Dullahan: sofortige Hinrichtung, Schwellen, Schild, Heilung und Gunst geprüft");

// Post-game analytics: real seven-lane games, all factions, production, rewards and purchases.
const sumStats = a=>a.reduce((a,b)=>a+b,0);
for(let f=0;f<6;f++){
  const g=match(f,(f+3)%6,2);
  while(g.winner<0 && g.time<900){
    if(g.ticks%20===0){ai(g,0,2);ai(g,1,2);}
    tick(g,false);
    g.fx.length=0;
  }
  for(let s=0;s<2;s++){
    const p=g.ps[s],m=p.matchStats,opp=g.ps[1-s];
    assert.equal(sumStats(m.defeats)+m.unattendedKills,p.kills);
    assert.equal(sumStats(m.losses),opp.kills);
    assert.equal(sumStats(m.breaches),p.passed);
    assert.equal(sumStats(m.laneBreaches),p.passed);
    assert(sumStats(m.trained)>=p.passed+sumStats(m.losses)+m.sacrifices);
    const net=30+m.income+m.killGunst+m.breachGunst-m.spentUnlocks-m.spentUnits-m.spentFaith-m.spentDivine-m.spentSpells;
    assert(Math.abs(net-p.g)<0.001);
  }
  assert(g.history.length>1 && g.history[0].bar===50);
  assert(g.history.every((v,i)=>v.bar>=0&&v.bar<=100&&(!i||v.time>=g.history[i-1].time)));
  if(g.winner>=0)assert.equal(g.history.at(-1).bar,g.bar);
}
console.log("Schlachtstatistik: Ressourcenbilanz, Verluste, Durchbrüche, Zeitverlauf und Zuordnung für alle Völker geprüft");

// Ten economic levels: cost curve, faction reduction, exclusive paths, and stable high-level rewards.
assert.deepEqual(Array.from({length:8},(_,i)=>pathLevelCost(0,i+1)),[60,90,120,160,210,270,340,420]);
for(let l=1;l<=100;l++){
  assert(pathLevelCost(0,l+1)>pathLevelCost(0,l));
  assert.equal(pathLevelCost(5,l),round(pathLevelCost(0,l)*.9));
  assert.equal(pathBonus(0,l),l*.25);
  assert.equal(pathBonus(1,l),l*6);
  assert.equal(pathBonus(2,l),l*2);
}
{
  const g=match(0,0,2),p=g.ps[1];
  p.path=p.strategy=2;p.faith=3;p.g=1000;p.kills=100;p.levels=[3,3,3,3,3,3,3,3,3,3];
  g.time=200;ai(g,1,2);
  assert(p.faith===4||p.saveFor===16,"AI considers a profitable fourth economy level");
}
console.log("Zehn Gunststufen, korrekte Kosten und KI-Ausbau geprüft");

// Analytics: actual life damage, shields, overkill, source attribution and healing.
{
  const g=match(3,1),a=spawn(g,0,7,3),b=spawn(g,1,0,3);
  b.hp=40;b.shield=20;
  take(g,b,100,a);
  const m=g.ps[0].matchStats,r=g.ps[1].matchStats;
  assert.equal(m.damage,40);assert.equal(m.shieldDamage,20);assert.equal(m.damageBy[7],40);
  assert.equal(r.damageTaken,40);assert.equal(r.shieldAbsorbed,20);assert.equal(r.damageTakenBy[0],40);
  take(g,b,100,a);assert.equal(m.damage,40);
  const c=spawn(g,1,0,2),shade=spawn(g,0,7,2,400,"shade");shade.originType=7;
  take(g,c,10,shade);take(g,c,15);
  assert.equal(m.damageBy[7],50);assert.equal(m.damageOther,15);assert.equal(m.damageSummoned,10);
  assert.equal(m.laneDamage[2],25);
  restore(g,c,1000);assert.equal(r.healed,25);
}
for(let f=0;f<6;f++){
  const g=match(f,(f+1)%6,2);
  while(g.winner<0&&g.time<700){ai(g,0,2);ai(g,1,2);tick(g,false);g.fx.length=0;}
  for(let s=0;s<2;s++){
    const m=g.ps[s].matchStats,e=g.ps[1-s].matchStats;
    assert(Math.abs(m.damage-sumStats(m.damageBy)-m.damageOther)<1e-6);
    assert(Math.abs(m.damage-e.damageTaken)<1e-6);
    assert(Math.abs(m.shieldDamage-e.shieldAbsorbed)<1e-6);
    assert(Math.abs(m.damage-sumStats(m.laneDamage))<1e-6);
    assert(m.healed>=0&&m.damageSummoned<=m.damage+1e-6);
  }
}
console.log("Erweiterte Schadensstatistik, Schild, Heilung und Beschwörungen geprüft");

for(let f=0;f<6;f++)for(let t=0;t<10;t++)for(let l=0;l<=4;l++){
 const unit=stats(f,t,l);
 assert(Number.isInteger(points(unit)));
 assert.equal(points(unit,overtime),2*points(unit));
}
console.log("Ganze Durchbruchspunkte und exakte Verdoppelung in der Verlängerung geprüft");

// Tactical AI: real matchup bonuses, legal production, and no hidden opponent resources.
{
 const p=player(0),cavalry={...stats(1,4,0),t:4},spear={...stats(0,1,0),t:1},sword={...stats(0,0,0),t:0};
 assert(aiDps(spear,cavalry,1)>aiDps(sword,cavalry,0)*2);
 const g=match(0,1,2),bot=g.ps[1];
 bot.productionTicks=2*tickRate;bot.g=0;
 const foe=spawn(g,0,4,5,680);
 const lanes=Array.from({length:7},(_,i)=>({i,q:i===5?foe:null,army:[],foes:i===5?[foe]:[],a:0,b:i===5?8:0}));
 smartOrder(g,1,lanes,u=>(1000-u.x)/u.v,2,2);
 assert.equal(bot.lane,5);
 assert.equal(bot.t,1);
 assert(bot.levels[bot.t]>=0);
}
{
 const originalRandom=Math.random;
 const decision=bank=>{
   let seed=45678;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   const g=match(0,4,2);g.ps[0].g=bank;g.ps[1].g=150;g.time=90;
   spawn(g,0,4,2,600);spawn(g,0,2,3,450);spawn(g,1,0,3,550);
   ai(g,1,2);
   const p=g.ps[1];return [p.t,p.lane,p.path,p.faith,...p.levels,...p.div];
 };
 try{assert.deepEqual(decision(0),decision(99999));}finally{Math.random=originalRandom;}
}
console.log("KI: echte Konter, fristgerechte Linienverteidigung, legale Käufe und keine versteckten Gegnerressourcen geprüft");

// V24: progressive overtime and targeted balance mechanics.
for (const [sec,m] of [[0,1],[899.95,1],[900,2],[1199.95,2],[1200,3],[1499.95,3],[1500,4],[1800,5],[2100,6]]) {
 assert.equal(breakthroughMultiplier(sec),m);
 assert.equal(points({score:5},sec),4*m);
}

for(let f=0;f<6;f++){
 const g=match(f,(f+1)%6),p=g.ps[0];p.levels[5]=4;const u=spawn(g,0,5,3);
 take(g,u,u.h*.65);assert(Math.abs(u.shield-u.h*.4)<1e-8);assert(u.saved);
 take(g,u,u.h*.4);assert.equal(u.shield,0);take(g,u,1);assert.equal(u.shield,0);
}
{
 const g=match(1,0);g.ps[0].levels[6]=4;const u=spawn(g,0,6,3);u.hp=0;death(g,u);assert.equal(u.hp,u.h*.65);u.hp=0;death(g,u);assert.equal(u.hp,u.h*.4);
 u.hp=0;death(g,u);assert(u.gone);
}
assert.deepEqual(upCost[1],[50,90,150,300]);
assert.equal(unlockCost(player(3),7),80);
console.log("V24: Schild, Mumie, Kosten und steigende Durchbruchmultiplikatoren geprüft");

// V25: Spears exclusively counter cavalry, bows explicitly counter heavy infantry.
{
 const g=match(3,3),p=g.ps[0],q=g.ps[1];
 function damage(t,foe){
   const a=spawn(g,0,t,3,400),b=spawn(g,1,foe,3,420);
   a.first=false;a.l=0;b.l=0;
   const before=b.hp; strike(g,a,[b]); g.units.length=0;return before-b.hp;
 }
 const st=stats(3,1),bow=stats(3,2),heavy=stats(3,5),cav=stats(3,4);
 assert(Math.abs(damage(1,5)-st.d*(1-heavy.m/100))<1e-8);
 assert(Math.abs(damage(1,4)-st.d*2.5*(1-cav.m/100))<1e-8);
 assert(Math.abs(damage(2,5)-bow.d*heavyArrowMultiplier*(1-heavy.p/100))<1e-8);
 assert(Math.abs(aiDps({...st,t:1},{...heavy,t:5},1)-st.d/st.rate*(1-heavy.m/100))<1e-8);
 assert(Math.abs(aiDps({...bow,t:2},{...heavy,t:5},2)-bow.d/bow.rate*heavyArrowMultiplier*(1-heavy.p/100))<1e-8);
 assert.deepEqual(counters[5],[2]);
}
console.log("V25: exklusive Speer- und Bogenkonter, tatsächlicher Schaden und KI geprüft");

// Legendary archers retain their salvos and improve only their heavy counter.
{
 const g=match(3,3);g.ps[0].levels[2]=4;
 const a=spawn(g,0,2,3,400),b=spawn(g,1,5,3,420);a.first=false;
 let before=b.hp;strike(g,a,[b]);
 assert(Math.abs(before-b.hp-a.d*(heavyArrowMultiplier+.5)*(1-b.p/100))<1e-8);
 assert(Math.abs(aiDps(a,b,2)-a.d/a.rate*(heavyArrowMultiplier+.5)*(1-b.p/100))<1e-8);
 const enemy=spawn(g,1,4,3,430);a.hits=0;before=enemy.hp;strike(g,a,[enemy]);
 assert(Math.abs(before-enemy.hp-a.d*(1-enemy.p/100))<1e-8);
}
console.log("V25: legendärer Bogenbonus nur gegen schwere Infanterie geprüft");
