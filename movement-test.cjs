const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const engine = html.split("<script>")[1].split("const $ = (id)")[0];
vm.runInNewContext(engine + `
for (const side of [0, 1]) {
  const x = n => side ? 1000 - n : n;
  for (const escorted of [true, false]) {
    const g = match(0, 0);
    const archers = Array.from({length:5}, () => spawn(g,side,2,3,x(905)));
    if (escorted) spawn(g,side,5,3,x(920));
    const sword = spawn(g,1-side,5,3,x(1000));
    sword.hp = 1;
    for (const p of g.ps) p.lane = 0;
    tick(g,false);
    assert(!live(sword));
    tick(g,false);
    for (const u of archers) {
      assert(u.cd > 0);
      assert(x(u.x)>905, "Archers must advance after the last kill");
    }
    for(let i=0;i<150;i++) tick(g,false);
    assert.equal(g.ps[side].matchStats.breaches[2],5);
  }
  const g = match(0,0);
  const archer = spawn(g,side,2,3,x(805));
  const escort = spawn(g,side,5,3,x(890));
  updateBattle(g);
  assert.equal(x(archer.x),805);
  escort.x=x(905);
  updateBattle(g);
  assert(x(archer.x)>805);
  const enemy=spawn(g,1-side,5,3,x(1000));
  const before=archer.x;
  updateBattle(g);
  assert.equal(archer.x,before);
  assert(enemy.hp<enemy.h);
}
`, {assert});
console.log("OK: five archers, escort spacing, cooldown, new targets and mirrored breakthroughs");
