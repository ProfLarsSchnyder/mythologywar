// Change only one side's creature priority. Keep the opponent and random seeds from the standard hard league.
const source = require("node:fs").readFileSync(
  __dirname + "/engine.js",
  "utf8",
);
new Function("worker", source + "\n(" + trials.toString() + ")(worker)")(
  Number(process.argv[2]),
);
function trials(worker) {
  const bot = ai;
  ai = (g) => {
    bot(g, 0, 2);
    bot(g, 1, 2);
  };
  let no = 0;
  for (let round = 0; round < 16; round++)
    for (let f = 0; f < 8; f++)
      for (let e = f + 1; e < 8; e++)
        for (let swap = 0; swap < 2; swap++) {
          const id = no++;
          if (round % 8 || (worker !== f && worker !== e)) continue;
          for (let unit = 6; unit < 10; unit++) {
            let seed = 1037101 + Math.floor(id / 2) * 157;
            Math.random = () =>
              (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) /
              4294967296;
            const g = match(swap ? e : f, swap ? f : e, 2);
            const side = +(g.ps[0].f !== worker);
            const p = g.ps[side];
            p.aiOpening = unit;
            p.aiPlan = unit - 1;
            while (g.winner < 0 && g.ticks < 30000) tick(g, true);
            console.log(
              [
                id,
                worker,
                unit,
                side,
                g.winner,
                g.time,
                p.matchStats.trained[unit],
                p.levels[unit],
              ].join(","),
            );
          }
        }
}
