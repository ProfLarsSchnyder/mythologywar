const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const data = new Map();
const localStorage = {
  get length(){ return data.size; },
  key(index){ return Array.from(data.keys())[index]; },
  getItem(key){ return data.get(key); },
  setItem(key,value){ data.set(key,value); }
};
const code = ["engine.js", "multiplayer.js", "statistics.js"]
  .map(name => fs.readFileSync(name,"utf8")).join("\n");
vm.runInNewContext(code + `
const strengths = ["Leicht","Normal","Schwer"];
const resultSum = a => a.reduce((v,x)=>v+x,0);
const earned = m => m.income+m.refunds+m.killGunst+m.breachGunst;
localStorage.setItem(recordPrefix+"bad","{");
const game = match(4,6,2);
saveResult(game,null);
game.watch=true;
game.winner=0;
saveResult(game,null);
assert.equal(savedResults().length,0);
game.watch=false;
saveResult(game,null);
saveResult(game,null);
assert.equal(savedResults().length,1);
assert.equal(savedResults()[0].opponent,"Schwer");
const host = match(2,3);
host.winner=1;
host.ps[1].kills=17;
saveResult(host,{peer:{name:"Thor"}});
saveResult(guestView(host),{peer:{name:"Loki"}});
const records=savedResults();
assert.equal(records.length,3);
const guest=records.find(r=>r.own===3);
assert.equal(guest.win,true);
assert.equal(guest.kills,17);
assert.equal(guest.opponent,"Loki");
assert.equal(records.find(r=>r.own===2).win,false);
localStorage.setItem=()=>{throw Error("Storage full")};
saveResult({...game},null);
assert.equal(recordError,true);
`, {assert,localStorage});
console.log("Statistics tests passed");
