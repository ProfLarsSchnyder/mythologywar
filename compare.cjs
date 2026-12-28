// Run with node compare.cjs baseline.js where baseline is the previous engine.
const fs = require("fs");
const load = (file) =>
  new Function(
    fs.readFileSync(file, "utf8") + ";return {ai,match,tick,names}",
  )();
const prev = load(process.argv[2]),
  cur = load("engine.js");
for (let f = 0; f < 8; f++)
  if (!process.argv[3] || +process.argv[3] === f)
    for (let j = 0; j < 4; j++)
      for (let side = 0; side < 2; side++) {
        let seed = 197 + f * 9 + j;
        Math.random = () =>
          (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
        let g = cur.match(f, f);
        g.ps[1].stormStart = g.ps[0].stormStart;
        for (let p of g.ps) p.aiPlan = 5 + j;
        for (let i = 0; i < 6000 && g.winner < 0; i++) {
          for (let s = 0; s < 2; s++) (s === side ? cur : prev).ai(g, s, 2);
          cur.tick(g, false);
        }
        console.log(
          f,
          j,
          side,
          (g.bar - 50) * (side ? -1 : 1),
          g.ps[side].matchStats.trained.join(","),
          g.ps[1 - side].matchStats.trained.join(","),
        );
      }
