const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const sources = ["engine.js", "multiplayer.js"].map((file) =>
  readFileSync(file, "utf8"),
);
vm.runInNewContext(
  sources.join("\n") +
    `
let panel = "", G;
{
  // Static purchase and snapshot checks. No match clock or bot decisions.
  G = match(7, 0);
  const p = G.ps[1], client = { ack:0 };
  p.g = 1350;
  p.productionTicks = 31;
  for(let i=1;i<=10;i++) {
    assert.equal(barracksPrice(p),45+20*(i-1));
    applyInputs(client,[[i,"buy",17]]);
    assert.equal(p.barracks,i);
    assert.equal(p.path,-1);
    assert.equal(p.productionTicks,31);
    assert.equal(guestView(G).ps[0].barracks,i);
  }
  assert.equal(p.matchStats.spentBarracks,1350);
  assert.equal(p.matchStats.spentFaith,0);
  assert.equal(p.g,0);
  assert.equal(productionTime(p,0),2.8);
  assert.equal(productionTime(p,9),11.2);
  p.g=500;
  assert(!buy(G,1,17));
  assert(buy(G,1,14));
  assert.equal(p.barracks,10);
  const india=G.ps[0];
  india.mythLost=100;
  india.barracks=10;
  assert.equal(productionTime(india,9),7.2);
  const hydra=guestUnit({x:300,s:1,bite:4,biteTargets:[{x:220,id:42,lane:2}]});
  assert.deepEqual(hydra.biteTargets,[{x:780,id:42,lane:2}]);
}
assert.equal(cleanName("<b>Lärs</b>"),"bLärsb");
assert.equal(cleanName("  Zoë   7 "),"Zoë 7");
assert.equal(cleanName({}),"");
for(let a=0;a<8;a++)for(let b=0;b<8;b++){
  const rolls=[a/8,b/8];
  assert.deepEqual(drawFactions([-1,-1],()=>rolls.shift()),[a,b]);
  assert.deepEqual(drawFactions([a,-1],()=>b/8),[a,b]);
  assert.deepEqual(drawFactions([-1,b],()=>a/8),[a,b]);
  assert.deepEqual(drawFactions([a,b],()=>assert.fail()),[a,b]);
}
for(let f=0; f<8; f++){
  G=match(f,7-f);
  G.bar=37;
  for(let t=0;t<10;t++) spawn(G,t%2,t,t%7,200);
  const g=JSON.parse(JSON.stringify(guestView(G)));
  assert.equal(g.ps[0].f,7-f);
  assert.equal(g.ps[1].g,undefined);
  assert.equal(g.ps[0].g,G.ps[1].g);
  assert.equal(g.bar,63);
  assert.equal(g.units.length,10);
  g.units.forEach((u,i)=>{
    assert.equal(u.s,1-G.units[i].s);
    assert.equal(u.x,800);
    assert.equal(u.lane,G.units[i].lane);
  });
  const m={ack:0};
  applyInputs(m,[[1,"lane",5],[1,"lane",0],[2,"lane",7],[4,"lane",2]]);
  assert.equal(G.ps[1].lane,5);
  assert.equal(m.ack,2);
  changePause(m,1);
  applyInputs(m,[[3,"pause",0],[3,"pause",0]]);
  assert.equal(m.paused,true);
  G.winner=0;
  assert.equal(guestView(G).winner,1);
  assert.ok(guestView(G).ps[1].matchStats);
}
`,
  { assert },
);
console.log("Multiplayer tests passed");
