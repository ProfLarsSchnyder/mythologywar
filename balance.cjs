// Runs the same game logic as the browser. Each pairing plays on both sides.
const fs = require("node:fs");
const source = fs
  .readFileSync(__dirname + "/index.html", "utf8")
  .split("<script>")[1]
  .split("const $ = (id)")[0];
const input = process.argv.slice(2).map(Number);
const run = new Function(
  "argv",
  source + "\n(" + simulate.toString() + ")(...argv)",
);
run(input);
function simulate(repeats = 6, offset = 58, difficulty = 1) {
  let results = [],
    random = Math.random;
  for (let a = 0; a < 6; a++)
    for (let n = 0; n < repeats; n++)
      for (let b = 0; b < 6; b++)
        if (a !== b) {
          let seed = 202612 + (offset + n) * 71 + a * 7 + b;
          Math.random = () =>
            (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
          let g = match(a, b, difficulty);
          g.ps[0].strategy = (n + a + b) % 3;
          g.ps[1].strategy = (n + a + b + 1) % 3;
          while (g.time < 1800 && g.winner < 0) {
            ai(g, 0);
            ai(g, 1);
            tick(g, false);
            g.fx.length = 0;
            if (!Number.isFinite(g.bar + g.ps[0].g + g.ps[1].g))
              throw Error("invalid");
          }
          results.push({
            kills: g.ps[0].kills + g.ps[1].kills,
            passes: g.ps[0].passed + g.ps[1].passed,
            winner: g.winner,
            seconds: g.time,
            civ: [a, b],
            path: g.ps.map((p) => p.path),
          });
        }
  Math.random = random;
  console.log(
    results.length,
    "Partien. Nach 30 Minuten noch offen",
    results.filter((r) => r.winner < 0).length,
  );
  const minutes = results.reduce((sum, r) => sum + r.seconds, 0) / 60;
  if (minutes > 0)
    for (let [key, label] of [
      ["kills", "Abschüsse"],
      ["passes", "Durchbrüche"],
    ]) {
      const events = results.reduce((sum, r) => sum + r[key], 0);
      console.log(
        label,
        events,
        "pro Seite und Minute",
        (events / (2 * minutes)).toFixed(2),
      );
    }
  for (let [key, labels] of [
    ["civ", factions],
    ["path", paths],
  ]) {
    console.table(
      labels.map((name, i) => {
        let rows = results.filter((r) => r[key].includes(i));
        return {
          name,
          Spiele: rows.length,
          Siege: rows.filter((r) => r[key][r.winner] === i).length,
          Offen: rows.filter((r) => r.winner < 0).length,
        };
      }),
    );
  }
}
