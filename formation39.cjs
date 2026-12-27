const fs = require("fs");
function formations() {
  const assert = require("node:assert/strict");
  let total = 0;
  for (const [f, t] of [
    [2, 7],
    [4, 9],
    [6, 8],
    [6, 9],
  ])
    for (const s of [0, 1])
      for (let lvl = 0; lvl <= 4; lvl++)
        for (let lane = 0; lane < 7; lane++) {
          const g = match(f, f),
            p = g.ps[s],
            x = (v) => (s ? 1000 - v : v);
          p.levels[t] = lvl;
          const u = spawn(g, s, t, lane),
            v = spawn(g, s, 5, lane, x(5));
          v.hp *= 0.85;
          const stepOnce = () => {
            g.time += step;
            updateBattle(g);
            g.fx.length = 0;
          };
          for (let i = 0; i < 120; i++) {
            stepOnce();
            assert(x(u.x) <= x(v.x));
          }
          if (f === 2) assert(v.shield > 0);
          if (f === 4) assert(v.wind >= 0);
          if (t === 9 && f === 6) assert(v.guardian === u);
          if (t === 8) {
            const e = spawn(g, 1 - s, 0, lane, x(x(v.x) + 40));
            stepOnce();
            assert.equal(e.fogRank, lvl);
            e.gone = true;
          }
          for (let i = 0; i < 70 * tickRate && g.units.length; i++) stepOnce();
          assert.equal(p.matchStats.breaches[t], 1, [f, t, s, lvl, lane]);
          total++;
        }
  console.log(total, "Formationen OK");
}
new Function(
  "require",
  fs.readFileSync("engine.js", "utf8") + "\n(" + formations.toString() + ")()",
)(require);
