// Remove one effect at a time in a private in-memory copy. Compare by match ID.
const fs = require("fs");
const source = fs.readFileSync(__dirname + "/engine.js", "utf8");
const options = [
  [
    7,
    "Felswurf",
    "k === 77 && !u.stoneShot",
    "false && k === 77 && !u.stoneShot",
  ],
  [
    7,
    "Vergeltung",
    "function shivaStrike(G, target, rank) {",
    "function shivaStrike(G, target, rank) {return;",
  ],
  [2, "Walkürenschild", "shield(G, a, l ? 100 : 50, 8);", ""],
  [
    6,
    "Heilgesang",
    "function melody(G, u) {",
    "function melody(G, u) {return;",
  ],
  [3, "Abbilder", "engaged && k === 37 &&", "false && engaged && k === 37 &&"],
  [6, "Sturzflug", "if (id === 66 || id === 67)", "if (id === 66)"],
  [
    0,
    "Minotaurus priorisieren",
    "p.aiOpening ?? openingUnit[p.f]",
    "p.f===0 ? 6 : openingUnit[p.f]",
  ],
  [
    4,
    "Tepeyollotl priorisieren",
    "p.aiOpening ?? openingUnit[p.f]",
    "p.f===4 ? 8 : openingUnit[p.f]",
  ],
  [
    7,
    "Felswurf mit 40 / 50 / 150 Schaden",
    "take(G, v, u.l === 4 ? 100 : u.l ? 50 : 40, u);",
    "take(G,v,u.l===4?150:u.l?50:40,u);",
  ],
  [
    7,
    "Hanuman III und IV reduzieren die Abklingzeit um 5 s",
    "if (v && keyOf(v) === 77 && v.l >= 3) v.skill = 0;",
    "if(v && keyOf(v)===77 && v.l>=3)v.skill=max(0,v.skill-5);",
  ],
  [2, "Walküre mit 20 Schaden", "[8, 15, 150, 10, 0.8", "[8, 15, 150, 20, 0.8"],
  [
    2,
    "Walküre mit 75 Schild ab I",
    "shield(G, a, l ? 100 : 50, 8);",
    "shield(G, a, l ? 75 : 50, 8);",
  ],
  [2, "Walküre mit 15 Schaden", "[8, 15, 150, 10, 0.8", "[8, 15, 150, 15, 0.8"],
  [
    2,
    "Nordmänner mit bis zu 35 % Angriffstempo",
    "u.doom ? 1 : 0.4 * max",
    "u.doom ? 1 : 0.35 * max",
  ],
];
const [team, label, from, to] = options[+process.argv[2]];
if (source.split(from).length !== 2) throw Error(from);
new Function(
  "team",
  "label",
  source.replace(from, to) + "\n(" + run.toString() + ")(team,label)",
)(team, label);
function run(team, label) {
  const bot = ai;
  ai = (g) => {
    bot(g, 0, 2);
    bot(g, 1, 2);
  };
  let id = 0;
  for (let n = 0; n < 16; n++)
    for (let f = 0; f < 8; f++)
      for (let e = f + 1; e < 8; e++)
        for (let side = 0; side < 2; side++) {
          const no = id++;
          if (n % 4 || (f !== team && e !== team)) continue;
          let seed = 1037101 + Math.floor(no / 2) * 157;
          Math.random = () =>
            (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
          const g = match(side ? e : f, side ? f : e, 2);
          while (g.winner < 0 && g.ticks < 30000) tick(g, true);
          console.log([no, label, team, g.winner, g.time, g.bar].join(","));
        }
}
