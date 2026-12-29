// node tournament.cjs [worker index] [worker count] > results.jsonl
const fs = require("fs");
const engine = fs.readFileSync(__dirname + "/engine.js", "utf8");
new Function("process", engine + "\n(" + league.toString() + ")(process)")(
  process,
);
function league(process) {
  const worker = +(process.argv[2] || 0),
    workers = +(process.argv[3] || 1);
  // Pass an optional fifth argument for another full league with fresh seeds.
  const series = Number(process.argv[5] || 0);
  if (!Number.isSafeInteger(series) || series < 0)
    throw Error("Invalid series");
  const bot = ai;
  ai = function (g) {
    bot(g, 0, g.level);
    bot(g, 1, g.level);
  };
  const realThrow = boulder;
  boulder = function (g, u, q) {
    const m = rows[u.s].rocks;
    m.casts[u.l]++;
    u.rockChain =
      g.time - (u.lastStone ?? -100) < 9.99 ? (u.rockChain || 0) + 1 : 1;
    u.lastStone = g.time;
    m.longest = max(m.longest, u.rockChain);
    if (u.rockChain > 1) m.early++;
    return realThrow(g, u, q);
  };
  const realTake = take;
  take = function (g, u, n, src, ...extra) {
    const loss = realTake(g, u, n, src, ...extra);
    if (loss > 0 && src && src.s !== u.s && !src.summoned && !u.summoned) {
      const r = rows[src.s],
        k = 10 * src.t + u.t;
      r.damage[k] = (r.damage[k] || 0) + loss;
      r.ranks[src.t * 5 + src.l] += loss;
    }
    return loss;
  };
  const realBuy = buy,
    realSpawn = spawn,
    realCast = cast,
    realStrike = strike;
  let rows;
  buy = function (g, s, t) {
    if (!realBuy(g, s, t)) return false;
    rows[s].buys.push([g.ticks, t]);
    return true;
  };
  cast = function (g, s, t) {
    if (!realCast(g, s, t)) return false;
    rows[s].casts.push([g.ticks, t]);
    return true;
  };
  spawn = function (g, s, t, l, ...a) {
    const u = realSpawn(g, s, t, l, ...a);
    if (!u.summoned && g.ps[s].productionTicks >= productionDuration(g.ps[s]))
      rows[s].order.push([g.ticks, t, l, u.l]);
    return u;
  };
  strike = function (g, u, ...a) {
    if (u.landing) rows[u.s].dives++;
    return realStrike(g, u, ...a);
  };
  // Use tick snapshots for real front line combinations, independent of research.
  function sample(g) {
    for (let s = 0; s < 2; s++) {
      let p = g.ps[s],
        r = rows[s];
      const own = g.units.filter((v) => v.s === s && !v.summoned);
      for (const a of own) {
        r.time[a.t]++;
        for (const b of own)
          if (
            (a.t < b.t || (a.t === b.t && a.id < b.id)) &&
            a.lane === b.lane &&
            abs(a.x - b.x) <= 200
          ) {
            const k = a.t * 10 + b.t;
            r.pairs[k] = (r.pairs[k] || 0) + 1;
          }
      }
      if (g.ticks % 1200 === 0)
        r.snap.push([
          g.bar,
          p.kills,
          p.passed,
          round(p.matchStats.damage),
          p.faith,
          round(p.g),
          round(p.matchStats.healed),
          round(p.matchStats.shieldAbsorbed),
        ]);
    }
  }
  let id = 0;
  for (let roundNo = 0; roundNo < 36; roundNo++)
    for (let f = 0; f < 8; f++)
      for (let e = f + 1; e < 8; e++)
        for (let swap = 0; swap < 2; swap++) {
          const no = id++;
          if (no < +(process.argv[4] || 0)) continue;
          if (
            (Math.floor(no / 2) * 17 + swap + roundNo * 3) % workers !==
            worker
          )
            continue;
          const mode =
              roundNo < 16 ? "hard" : roundNo < 20 ? "normal" : "focus",
            level = mode === "normal" ? 1 : 2;
          const seed0 = 1037101 + series * 1000003 + Math.floor(no / 2) * 157;
          let seed = seed0;
          Math.random = () =>
            (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
          const g = match(swap ? e : f, swap ? f : e, level);
          rows = g.ps.map((p, s) => {
            const second = swap ^ s;
            if (mode === "focus") {
              const a = roundNo - 20;
              p.aiOpening = 6 + (second ? a % 4 : floor(a / 4));
              p.aiPlan = p.aiOpening - 1;
              if (p.f !== 7) p.pathPlan = (a + f + e + second) % 3;
            }
            return {
              f: p.f,
              focus: p.aiOpening,
              pathPlan: p.pathPlan,
              buys: [],
              casts: [],
              order: [],
              pairs: {},
              damage: {},
              ranks: Array(50).fill(0),
              time: Array(10).fill(0),
              snap: [],
              dives: 0,
              rocks: { casts: [0, 0, 0, 0, 0], early: 0, longest: 0 },
            };
          });
          for (let i = 0; i < 30000 && g.winner < 0; i++) {
            // The game calls the bot at the beginning of a tick, after advancing time.
            tick(g, true);
            if (g.ticks % 20 === 0) sample(g);
          }
          const sides = g.ps.map((p, s) => ({
            ...rows[s],
            plan: p.aiPlan,
            levels: p.levels,
            paths: p.paths,
            div: p.div,
            kills: p.kills,
            bonus: p.bonus,
            stats: p.matchStats,
          }));
          if (
            !Number.isFinite(g.bar) ||
            sides.some(
              (r) =>
                r.order.length !== r.stats.trained.reduce((a, b) => a + b, 0),
            )
          )
            throw Error("accounting " + id);
          console.log(
            JSON.stringify(
              {
                no,
                series,
                seed0,
                mode,
                bar: g.bar,
                t: g.time,
                w: g.winner,
                sides,
              },
              (k, v) =>
                typeof v === "number" && !Number.isInteger(v)
                  ? round(v * 100) / 100
                  : v,
            ),
          );
        }
}
