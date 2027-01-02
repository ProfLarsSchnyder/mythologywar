const fs = require("node:fs");
const code = ["layout", "engine.js", "ai-versions.js", "ui.js", "draw.js", "multiplayer.js","statistics.js","combat-view.js"]
  .map((f) => fs.readFileSync(f, "utf8"))
  .join("\n");
// Original art is distributed inside the playable HTML. A local WebP overrides it.
const previous = fs.existsSync("index.html")
  ? fs.readFileSync("index.html", "utf8")
  : "";
const embedded = previous.includes("const files=")
  ? JSON.parse(previous.split("const files=")[1].split(";\nboot()")[0])
  : {};
const data = {};
for (const f of [
  "india",
  "indiaArmy",
  "indiaMyths",
  "maoriArmy",
  "maoriMyths",
  "hero",
  "ground",
  "army",
  "attack",
  "walk",
  "army2",
  "army3",
  "attack2",
  "attack3",
  "walk2",
  "walk3",
  "gods",
  "legends",
  "puca",
  "powers",
]) {
  const name = f + ".webp";
  data[f] = fs.existsSync(name)
    ? "data:image/webp;base64," + fs.readFileSync(name).toString("base64")
    : embedded[f];
  if (!data[f]) throw Error("Missing " + name);
}
for (const f of ["sumer","sumerArmy","sumerMyths","sumerGod"])
  data[f] = "data:image/png;base64," + fs.readFileSync(f+".png").toString("base64");
data.maori = fs.existsSync("titles/maori.webp")
  ? "data:image/webp;base64," +
    fs.readFileSync("titles/maori.webp").toString("base64")
  : embedded.maori;
fs.writeFileSync(
  "index.html",
  code +
    "\nconst files=" +
    JSON.stringify(data) +
    ";\nboot()\n</script></body></html>\n",
);
