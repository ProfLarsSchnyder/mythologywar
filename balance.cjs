// node balance.cjs 18 58 1   (0 easy, 1 normal, 2 hard, 3 late-game stress)
const { Worker, isMainThread, workerData, parentPort } = require("node:worker_threads");
const fs = require("node:fs");
const code = fs
  .readFileSync(__dirname + "/index.html", "utf8")
  .split("<script>")[1]
  .split("const $ = (id)")[0];
const [rounds = 18, offset = 58, mode = 1] = process.argv.slice(2).map(Number);
if (![rounds, offset, mode].every(Number.isInteger) || rounds < 1 || mode < 0 || mode > 3)
  throw Error("Erwartet Wiederholungen, Startwert und Modus 0 bis 3");
if (isMainThread) {
  const labels = new Function(code + "\nreturn {factions,paths}")();
  Promise.all(
    Array.from(
      { length: 5 },
      (_, a) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(__filename, { workerData: { a, rounds, offset, mode } });
          worker.on("message", resolve);
          worker.on("error", reject);
          worker.on("exit", (n) => {
            if (n) reject(Error("Simulation abgebrochen"));
          });
        }),
    ),
  ).then((groups) => report(groups.flat(), labels));
} else {
  parentPort.postMessage(
    new Function("input", code + "\nreturn (" + simulate.toString() + ")(input)")(workerData),
  );
}
function simulate({ a, rounds, offset, mode }) {
  const rows = [];
  for (let b = a + 1; b < 6; b++)
    for (let n = 0; n < rounds; n++)
      for (let flip = 0; flip < 2; flip++) {
        let seed = 915357 + (n + offset) * 17839 + a * 21577 + b * 3169;
        Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
        let g = match(flip ? b : a, flip ? a : b, mode === 3 ? 1 : mode);
        const paths2 = [n % 3, Math.floor(n / 3) % 3];
        for (let i = 0; i < 2; i++) {
          let p = g.ps[i ^ flip];
          p.strategy = paths2[i];
          if (mode === 3) {
            p.levels.fill(2);
            p.levels[6 + (n % 4)] = 4;
            p.levels[n % 6] = 4;
            p.buyAt = Infinity;
            p.div.fill(true);
            p.ult = true;
          }
        }
        while (g.time < 1800 && g.winner < 0) {
          ai(g, 0);
          ai(g, 1);
          tick(g, false);
          g.fx.length = 0;
          if (!Number.isFinite(g.bar + g.ps[0].g + g.ps[1].g)) throw Error("Ungültiger Spielstand");
        }
        rows.push({
          civ: g.ps.map((p) => p.f),
          path: g.ps.map((p) => p.path),
          winner: g.winner,
          time: g.time,
          kills: g.ps[0].kills + g.ps[1].kills,
          passes: g.ps[0].passed + g.ps[1].passed,
          unlocks: g.ps.reduce((sum, p) => sum + p.levels.slice(6).filter((l) => l >= 0).length, 0),
        });
      }
  return rows;
}
function report(rows, { factions, paths }) {
  const times = rows.map((r) => r.time).sort((a, b) => a - b);
  const minutes = times.reduce((a, b) => a + b, 0) / 60;
  const sum = (k) => rows.reduce((n, r) => n + r[k], 0);
  console.log(
    "Partien",
    rows.length,
    "Median in Sekunden",
    (times[rows.length / 2] + times[rows.length / 2 - 1]) / 2,
    "offen",
    rows.filter((r) => r.winner < 0).length,
  );
  console.log(
    "Pro Seite und Minute",
    sum("kills") / 2 / minutes,
    "Abschüsse",
    sum("passes") / 2 / minutes,
    "Durchbrüche",
  );
  console.log("Kreaturen pro Seite", sum("unlocks") / 2 / rows.length);
  for (const [k, labels] of [
    ["civ", factions],
    ["path", paths],
  ]) {
    if (mode === 3 && k === "path") continue;
    console.table(
      labels.map((name, i) => {
        const all = rows.filter((r) => r[k].includes(i));
        const count = (list) => list.filter((r) => r.winner >= 0 && r[k][r.winner] === i).length;
        const rate = (list) => (list.length ? ((100 * count(list)) / list.length).toFixed(1) + " %" : "");
        let line = { name, Spiele: all.length, Siege: count(all), Quote: rate(all) };
        if (k === "civ")
          for (let j = 0; j < 6; j++)
            line[factions[j]] = i === j ? "" : rate(all.filter((r) => r.civ.includes(j)));
        return line;
      }),
    );
  }
}
