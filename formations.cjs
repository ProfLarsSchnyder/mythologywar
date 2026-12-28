const fs = require("fs");
new Function(
  "process",
  fs.readFileSync(__dirname + "/engine.js", "utf8") +
    "\n(" +
    run.toString() +
    ")(process)",
)(process);
function run(process) {
  const f = +process.argv[2],
    extra = process.argv[3],
    pool = ["00", "02", "52", "44", "12", "66", "78", "90"];
  const list = new Set();
  for (const a of "012456789") for (const b of "012456789") list.add(a + b);
  for (const a of "6789")
    for (const b of ["02", "52", "00", "44", "67", "87", "69", "55"])
      list.add(a + b);
  for (const seq of extra
    ? [
        "80",
        "08",
        "00",
        "88",
        "85",
        "58",
        "55",
        "86",
        "68",
        "66",
        "87",
        "78",
        "77",
        "880",
        "800",
        "080",
        "850",
        "580",
        "980",
        "890",
        "870",
        "70",
        "07",
        "75",
        "57",
        "76",
        "67",
        "79",
        "97",
        "90",
        "09",
        "95",
        "59",
      ]
    : list) {
    let result = [];
    for (const l of extra ? [0, 2, 4] : [1])
      for (let j = 0; j < (extra ? 32 : 8); j++) {
        let seed = j + 234;
        Math.random = () =>
          (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
        let s = j % 2,
          e = (j + Math.floor(j / 8) * 3) % 8,
          g = match(s ? e : f, s ? f : e),
          orders = [seq, pool[(j + Math.floor(j / 8)) % 8]];
        if (s) orders.reverse();
        g.ps.forEach((p, i) => {
          p.lane = 3;
          p.levels.fill(Math.min(l, 3));
          if (l === 4) p.levels[i === s ? (f === 6 ? 8 : 7) : 6] = 4;
          p.t = +orders[i][0];
        });
        let n = [0, 0];
        for (let i = 0; i < 1500 && g.winner < 0; i++) {
          tick(g, false);
          for (let k = 0; k < 2; k++)
            if (!g.ps[k].productionTicks)
              g.ps[k].t = +orders[k][++n[k] % orders[k].length];
        }
        result.push((g.bar - 50) * dir(s));
      }
    console.log(seq, result.join(","));
  }
}
