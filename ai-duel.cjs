// node ai-duel.cjs previous-engine.js [first faction] [exclusive end]
const fs = require("fs");
const load = (f) =>
  new Function(
    fs.readFileSync(f, "utf8") + ";return {ai,match,tick,duel(fn){ai=fn}}",
  )();
const old = load(process.argv[2]).ai,
  engine = load("engine.js"),
  next = engine.ai;
for (let f = +(process.argv[3] || 0); f < +(process.argv[4] || 8); f++) {
  for (let i = 0; i < 12; i++)
    for (let side = 0; side < 2; side++) {
      let seed = 209003 + f * 101 + i;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const g = engine.match(f, f, 2);
      g.ps[1].stormStart = g.ps[0].stormStart;
      // The only difference is which side gets the revised bot.
      engine.duel((g) => {
        (side ? old : next)(g, 0, 2);
        (side ? next : old)(g, 1, 2);
      });
      while (g.winner < 0 && g.ticks < 30000) engine.tick(g, true);
      console.log(
        [
          f,
          i,
          side,
          g.time,
          g.winner < 0 ? 0 : g.winner === side ? 1 : -1,
          ...g.ps[side].matchStats.trained,
          ...g.ps[1 - side].matchStats.trained,
        ].join(","),
      );
    }
}
