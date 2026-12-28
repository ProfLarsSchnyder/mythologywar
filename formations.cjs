// node formations.cjs 0 > f0.csv (repeat for factions 1..7)
// Pre-researched battle drills to separate lane synergy from spending and AI choices.
const src = require("node:fs").readFileSync(__dirname + "/engine.js", "utf8");
new Function("f", src + "\n(" + drill.toString() + ")(f)")(
  Number(process.argv[2]),
);
function drill(f) {
  if (!Number.isInteger(f) || f < 0 || f > 7)
    throw Error("Faction 0..7 required");
  for (let foe = 0; foe < 8; foe++)
    if (foe !== f)
      for (const side of [0, 1])
        for (const profile of [0, 1])
          for (const rank of [2, 4])
            for (const first of [6, 7, 8, 9])
              for (const other of [0, 6, 7, 8, 9]) {
                let seed = 22309 + f * 79 + foe * 101 + profile * 103;
                Math.random = () =>
                  (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) /
                  4294967296;
                const g = match(side ? foe : f, side ? f : foe);
                for (const p of g.ps) p.levels.fill(2);
                const team = g.ps[side];
                team.levels[first] = rank;
                const waves = [[first, other], profile ? [5, 2] : [0, 2]];
                const count = [0, 0];
                while (g.winner < 0 && g.ticks < 150 * tickRate) {
                  for (let k = 0; k < 2; k++) {
                    const p = g.ps[k ^ side],
                      i = count[k];
                    p.t = waves[k][i % 2];
                    p.lane = profile ? [3, 2, 4][floor(i / 2) % 3] : 3;
                  }
                  tick(g, false);
                  for (let k = 0; k < 2; k++)
                    if (g.ps[k ^ side].productionTicks === 0) count[k]++;
                }
                const bar = side ? 100 - g.bar : g.bar;
                if (!Number.isFinite(bar)) throw Error("bar");
                console.log(
                  [
                    f,
                    foe,
                    side,
                    profile,
                    rank,
                    first,
                    other,
                    bar,
                    g.time,
                    ...count,
                  ].join(","),
                );
              }
}
