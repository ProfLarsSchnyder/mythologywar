const fs = require("fs"),
  { Worker, isMainThread, parentPort, workerData } = require("worker_threads");
if (isMainThread) {
  const [source = "engine.js", choice = "7", rounds = "6", offset = "1"] =
    process.argv.slice(2);
  Promise.all(
    Array.from(
      { length: 6 },
      (_, f) =>
        new Promise((res, rej) => {
          let w = new Worker(__filename, {
            workerData: {
              source,
              choice: +choice,
              rounds: +rounds,
              offset: +offset,
              f,
            },
          });
          w.on("message", res);
          w.on("error", rej);
        }),
    ),
  ).then((arr) => {
    const rows = arr.flat();
    const avg = (k) =>
      +(rows.reduce((a, r) => a + r[k], 0) / rows.length).toFixed(2);
    console.log(
      JSON.stringify(
        {
          source,
          choice,
          parties: rows.length,
          wins: rows.filter((x) => x.win).length,
          draws: rows.filter((x) => x.draw).length,
          seconds: avg("time"),
          spawned: avg("spawned"),
          unlocked: avg("unlocked"),
          level: avg("level"),
          civs: arr.map((a, f) => ({
            f,
            wins: a.filter((x) => x.win).length,
            n: a.length,
            spawned: +(a.reduce((s, r) => s + r.spawned, 0) / a.length).toFixed(
              2,
            ),
          })),
        },
        null,
        2,
      ),
    );
  });
} else {
  const raw = fs.readFileSync(workerData.source, "utf8");
  const code = raw.includes("<script>")
    ? raw.split("<script>")[1].split("const $ = (id)")[0]
    : raw;
  parentPort.postMessage(
    new Function("input", code + "\nreturn (" + run.toString() + ")(input)")(
      workerData,
    ),
  );
}
function run({ f, choice, rounds, offset }) {
  let controlledSide,
    count = 0;
  const actualBuy = buy,
    actualSpawn = spawn;
  buy = function (g, s, t) {
    if (
      s === controlledSide &&
      g.ps[s].f === 3 &&
      choice === 7 &&
      t === 6 &&
      g.ps[s].levels[7] < 0
    ) {
      t = 7;
    }
    return actualBuy(g, s, t);
  };
  spawn = function (g, s, t, ...args) {
    let u = actualSpawn(g, s, t, ...args);
    if (s === controlledSide && t === choice && !u.summoned) count++;
    return u;
  };
  const rows = [];
  for (let n = 0; n < rounds; n++)
    for (let side = 0; side < 2; side++) {
      controlledSide = side;
      count = 0;
      let seed = 4159 + f * 13771 + (n + offset) * 15581;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      let g = match(side ? f : 3, side ? 3 : f, 1);
      while (g.time < 900 && g.winner < 0) {
        ai(g, 0);
        ai(g, 1);
        tick(g, false);
        g.fx.length = 0;
      }
      rows.push({
        win: g.winner === side,
        draw: g.winner < 0,
        time: g.time,
        spawned: count,
        unlocked: +(g.ps[side].levels[choice] >= 0),
        level: Math.max(0, g.ps[side].levels[choice]),
      });
    }
  return rows;
}
