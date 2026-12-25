const fs = require("fs"),
  { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
const path = require("path");
if (isMainThread) {
  const [
    src = "index.html",
    rounds = "12",
    offset = "0",
    mode = "1",
    policy = "mixed",
  ] = process.argv.slice(2);
  const N = +rounds,
    jobs = [];
  for (let a = 0; a < 6; a++)
    for (let b = a + 1; b < 6; b++)
      for (let n = 0; n < N; n++)
        for (let side = 0; side < 2; side++)
          jobs.push({ a, b, n: +offset + n, side });
  const started = Date.now(),
    workers = Math.min(8, jobs.length),
    groups = Array.from({ length: workers }, () => []);
  for (let i = 0; i < jobs.length; i++) groups[i % workers].push(jobs[i]);
  Promise.all(
    groups.map(
      (group) =>
        new Promise((res, rej) => {
          const w = new Worker(__filename, {
            workerData: { src: path.resolve(src), group, mode: +mode, policy },
          });
          w.on("message", res);
          w.on("error", rej);
          w.on("exit", (x) => {
            if (x) rej(new Error("worker failed " + x));
          });
        }),
    ),
  ).then((arr) => {
    const all = arr.flat(),
      wins = Array(6).fill(0),
      count = Array(6).fill(0),
      matrix = Array.from({ length: 6 }, () => Array(6).fill(null)),
      early = Array(6).fill(0),
      lead = Array(6).fill(0),
      totals = Array.from({ length: 6 }, () => ({
        g: 0,
        kills: 0,
        passes: 0,
        up: 0,
        unlocks: 0,
        casts: 0,
        faith: 0,
        types: Array(10).fill(0),
      }));
    for (const x of all) {
      for (let i = 0; i < 2; i++) {
        const a = x.civ[i],
          b = x.civ[1 - i],
          result = x.winner < 0 ? 0.5 : +(x.winner === i);
        count[a]++;
        wins[a] += result;
        const m = (matrix[a][b] ??= { wins: 0, n: 0 });
        m.wins += result;
        m.n++;
        matrix[a][b] = m;
        early[a] += x.early[i] > 50 ? 1 : x.early[i] === 50 ? 0.5 : 0;
        lead[a] += x.early[i];
        const t = totals[a],
          p = x.p[i];
        for (const k of [
          "g",
          "kills",
          "passes",
          "up",
          "unlocks",
          "casts",
          "faith",
        ])
          t[k] += p[k];
        for (let j = 0; j < 10; j++) t.types[j] += p.types[j];
      }
    }
    const round = (x) => Math.round(x * 10) / 10;
    const byCiv = count.map((n, i) => ({
      civ: [
        "Griechen",
        "Ägypter",
        "Nordmänner",
        "Japaner",
        "Azteken",
        "Kelten",
      ][i],
      games: n,
      win: round((100 * wins[i]) / n),
      lead5: round((100 * early[i]) / n),
      bar5: round(lead[i] / n),
      matchups: matrix[i].map((m) => (m ? round((100 * m.wins) / m.n) : null)),
      ...Object.fromEntries(
        Object.entries(totals[i]).map(([k, v]) => [
          k,
          Array.isArray(v) ? v.map((x) => round(x / n)) : round(v / n),
        ]),
      ),
    }));
    console.log(
      JSON.stringify(
        {
          games: all.length,
          seconds: round((Date.now() - started) / 1000),
          medianGame: all.map((x) => x.time).sort((a, b) => a - b)[
            Math.floor(all.length / 2)
          ],
          finished: all.filter((x) => x.winner >= 0).length,
          finished5: all.filter((x) => x.time <= 300).length,
          byCiv,
        },
        null,
        2,
      ),
    );
  });
} else {
  const raw = fs.readFileSync(workerData.src, "utf8");
  const code = raw.includes("<script>")
    ? raw.split("<script>")[1].split("const $ = (id)")[0]
    : raw;
  parentPort.postMessage(
    new Function(
      "input",
      code + "\nreturn (" + simulate.toString() + ")(input)",
    )(workerData),
  );
}
function simulate({ group, mode, policy }) {
  const rows = [],
    originalSpawn = spawn;
  spawn = function (g, s, t, ...args) {
    const u = originalSpawn(g, s, t, ...args);
    if (!u.summoned) g.ps[s].types[t]++;
    return u;
  };
  for (const { a, b, n, side } of group) {
    let seed = (915357 + Math.imul(n + 1, 17839) + a * 21577 + b * 3169) >>> 0;
    Math.random = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const g = match(side ? b : a, side ? a : b, mode);
    for (let i = 0; i < 2; i++) {
      const p = g.ps[i ^ side];
      p.types = Array(10).fill(0);
      if (policy === "forced" || (policy === "mixed" && n % 2 === 0))
        p.strategy = i ? Math.floor(n / 3) % 3 : n % 3;
      if (policy === "late") {
        p.levels.fill(2);
        p.levels[(n + i * 3) % 6] = 4;
        p.levels[6 + ((n + i) % 4)] = 4;
        p.div.fill(true);
        p.ult = true;
        p.g = 150;
        p.buyAt = Infinity;
        p.path = (n + i) % 3;
        p.faith = 2;
      }
    }
    let early;
    while (g.time < 900 && g.winner < 0) {
      ai(g, 0);
      ai(g, 1);
      tick(g, false);
      g.fx.length = 0;
      if (!early && g.time >= 300) early = [g.bar, 100 - g.bar];
      if (!Number.isFinite(g.bar + g.ps[0].g + g.ps[1].g))
        throw Error("invalid game");
    }
    if (!early) early = [g.bar, 100 - g.bar];
    rows.push({
      civ: g.ps.map((p) => p.f),
      winner: g.winner,
      time: g.time,
      early,
      p: g.ps.map((p) => ({
        g: p.g,
        kills: p.kills,
        passes: p.passed,
        up: p.levels.reduce((n, l) => n + max(0, l), 0),
        unlocks: p.levels.slice(6).filter((l) => l >= 0).length,
        casts: p.aiCasts || 0,
        faith: p.faith,
        types: p.types,
      })),
    });
  }
  return rows;
}
