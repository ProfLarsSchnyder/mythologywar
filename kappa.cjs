// Test only. Use a separate seeded generator so dodging never consumes the bot's random numbers.
const engine = require("node:fs").readFileSync(
  __dirname + "/engine.js",
  "utf8",
);
// Restore the old burn tick to isolate dodge from the subsequent Ryū change.
const base = engine.replace(
  "if (burning) take(G, u, step * 10, u.dragon);",
  "if (u.fire) take(G, u, step * 5, u.dragon);",
);
const before = "kappaEvades(l)";
if (engine.split(before).length !== 2)
  throw Error("Dodge rule no longer matches");
const mode = +process.argv[2];
if (![0, 25, 30].includes(mode)) throw Error("Use 0, 25 or 30");
const src =
  mode === 0
    ? base.replace(before, "q.received % (l === 4 ? 3 : l ? 4 : 5) === 0")
    : base.replace(before, "dodgeRoll() < (mode + (l===4?20:l?10:0))/100");
new Function(
  "mode",
  "shard",
  "total",
  "let dodgeRoll;\n" + src + "\n(" + run.toString() + ")(mode,shard,total)",
)(mode, Number(process.argv[3] || 0), Number(process.argv[4] || 1));
function run(mode, shard, total) {
  const bot = ai;
  ai = (g) => {
    bot(g, 0, 2);
    bot(g, 1, 2);
  };
  let no = 0;
  const random = (seed) => () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let round = 0; round < 16; round++)
    for (let f = 0; f < 8; f++)
      for (let e = f + 1; e < 8; e++)
        for (let swap = 0; swap < 2; swap++) {
          const id = no++;
          if ((f !== 3 && e !== 3) || round % total !== shard) continue;
          const seed = 1037101 + Math.floor(id / 2) * 157;
          Math.random = random(seed);
          dodgeRoll = random(seed ^ 0xa98e96d1);
          const g = match(swap ? e : f, swap ? f : e, 2),
            side = +(g.ps[0].f !== 3),
            p = g.ps[side];
          p.aiOpening = 6;
          p.aiPlan = 5;
          while (g.winner < 0 && g.ticks < 30000) tick(g, true);
          console.log(
            [
              id,
              mode,
              g.ps[1 - side].f,
              side,
              g.winner,
              g.time,
              p.levels[6],
              p.matchStats.trained[6],
              p.matchStats.defeats[6],
              p.matchStats.breaches[6],
            ].join(","),
          );
        }
}
