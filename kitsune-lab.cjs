const fs = require("fs");
const files = process.argv.slice(2);
for (const file of files) {
  const raw = fs.readFileSync(file, "utf8");
  const code = raw.includes("<script>")
    ? raw.split("<script>")[1].split("const $ = (id)")[0]
    : raw;
  console.log(
    file,
    JSON.stringify(
      new Function(code + "\nreturn (" + run.toString() + ")()")(),
      null,
      2,
    ),
  );
}
function run() {
  const rows = [];
  for (const l of [0, 1, 2, 3, 4]) {
    const opponents = [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 4],
      [0, 5],
      [0, 6],
      [0, 7],
      [1, 6],
      [2, 6],
      [3, 6],
      [4, 6],
      [5, 6],
    ];
    const results = [];
    for (const [f, t] of opponents) {
      let wins = 0,
        score = 0,
        delta = 0;
      for (let side = 0; side < 2; side++)
        for (let n = 0; n < 5; n++) {
          let seed = 13847 + 997 * n + f * 499 + t * 203 + l * 37;
          Math.random = () =>
            (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
          const g = match(side ? f : 3, side ? 3 : f, 1);
          for (let i = 0; i < 2; i++) {
            let p = g.ps[i];
            p.levels.fill(l);
            p.productionTicks = -1000000;
          }
          const time = [stats(3, 7).time, stats(f, t).time];
          let next = [0, 0];
          // Sustain equal production time on the same lane, then allow remaining units to fight.
          while (g.time < 125 && g.winner < 0) {
            for (let i = 0; i < 2; i++)
              if (g.time < 90 && g.time + 1e-6 >= next[i]) {
                spawn(g, i ^ side, i ? t : 7, 3);
                next[i] += time[i];
              }
            tick(g, false);
            g.fx.length = 0;
          }
          let x = side ? 100 - g.bar : g.bar;
          wins += x > 50 ? 1 : x === 50 ? 0.5 : 0;
          score += x;
          delta += g.ps[side].kills - g.ps[1 - side].kills;
        }
      results.push({
        f,
        t,
        win: wins * 10,
        bar: +(score / 10).toFixed(1),
        kills: +(delta / 10).toFixed(1),
      });
    }
    rows.push({
      level: l,
      avgBar: +(
        results.reduce((s, r) => s + r.bar, 0) / results.length
      ).toFixed(1),
      wins: +(results.reduce((s, r) => s + r.win, 0) / results.length).toFixed(
        1,
      ),
      results,
    });
  }
  return rows;
}
