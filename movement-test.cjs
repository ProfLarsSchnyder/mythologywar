const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const html = fs.readFileSync(__dirname + "/index.html", "utf8");
const engine = html.split("<script>")[1].split("const $ = (id)")[0];
vm.runInNewContext(engine + `
for(const [f,t] of [[2,7],[4,9],[5,7],[6,8]])for(const side of [0,1]){
  const x=v=>side?1000-v:v;
  for(const lost of [false,true]){
    const g=match(f,f),u=spawn(g,side,t,2,x(450));
    const lead=spawn(g,side,0,2,x(lost?550:1000));
    if(lost)lead.hp=0;
    updateBattle(g);
    assert(!g.units.includes(lead));
    const before=x(u.x);
    updateBattle(g);
    assert(x(u.x)>before && u.walk && !u.waiting);
    for(let i=0;i<400&&live(u);i++){g.time+=step;updateBattle(g)}
    assert.equal(g.ps[side].matchStats.breaches[t],1);
  }
}
// Simultaneous Pouākai attacks must survive either iteration order.
for (const reversed of [false,true]) for (let rank=0;rank<=4;rank++) {
  const g=match(6,6);
  for (const p of g.ps) {p.stormStart=0;p.levels[7]=rank;p.lane=6;}
  const a=spawn(g,0,7,3,485), b=spawn(g,1,7,3,515);
  if(reversed) g.units.reverse();
  for(let i=0;i<50&&!a.flightUntil;i++) tick(g,false);
  assert(a.flightUntil && a.flightUntil===b.flightUntil);
  assert.equal(a.hp,b.hp);
  assert.equal(a.received,3);
  assert.equal(b.received,3);
  a.hp=b.hp=1;
  for(let i=0;i<39;i++) tick(g,false);
  assert.equal(a.hp,1);assert.equal(b.hp,1);
  tick(g,false);
  assert(!live(a)&&!live(b),'Both lethal dives must land');
}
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
