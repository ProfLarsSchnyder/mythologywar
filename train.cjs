const fs = require("fs");
function load(file) {
  return new Function(
    fs.readFileSync(file, "utf8") +
      ';return {ai,match,tick,w:typeof tacticalWeights==="undefined"?null:tacticalWeights}',
  )();
}
const cur = load("engine.js"),
  old = load(process.argv[2]),
  f = +process.argv[3],
  mode = process.argv[4];
if (mode === "train" && !cur.w)
  throw Error(
    "Legacy parameter grid requires engine from 2c92e6b. Use ai-duel.cjs or tournament.cjs for the current version.",
  );
const variants =
  mode === "train"
    ? [
        [1, 8, 60, 1],
        [1, 0, 0, 0],
        [0, 14, 100, 0],
        [1, 3, 40, 0],
      ]
    : [cur.w.slice()];
for (const [i, w] of variants.entries()) {
  Object.assign(cur.w, w);
  for (let j = 0; j < (mode === "train" ? 2 : 7); j++)
    for (let side = 0; side < 2; side++) {
      const e =
        mode === "league" || (j === 1 && mode === "train")
          ? (f + j + 1) % 8
          : f;
      let seed =
        (mode === "train" ? 812 : +(process.argv[5] || 5326)) +
        f * 43 +
        j +
        (mode === "train" ? 0 : side * 1000);
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      let g = cur.match(side ? e : f, side ? f : e, 2);
      if (f === e) g.ps[1].stormStart = g.ps[0].stormStart;
      const opp = mode === "league" ? cur : old;
      for (let k = 0; k < 24000 && g.winner < 0; k++) {
        if (mode !== "train" && side) {
          opp.ai(g, 0, 2);
          cur.ai(g, 1, 2);
        } else {
          cur.ai(g, side, 2);
          opp.ai(g, 1 - side, 2);
        }
        cur.tick(g, false);
      }
      console.log(
        f,
        e,
        i,
        j,
        side,
        (g.bar - 50) * (side ? -1 : 1),
        g.time,
        g.ps[side].matchStats.trained.join(","),
      );
    }
}
