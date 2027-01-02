const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const code = ["engine.js", "multiplayer.js", "combat-view.js", "draw.js"]
  .map((f) => fs.readFileSync(__dirname + "/" + f, "utf8"))
  .join("\n");
vm.runInNewContext(
  code +
    `
const G=match(4,1), choices=[4,1], acc=0;
let strokes=0;
const ctx=new Proxy({
  fillText(){assert.fail("No floating combat text");},
  strokeText(){assert.fail("No floating combat text");},
  createLinearGradient(){return {addColorStop(){}};},
  createRadialGradient(){return {addColorStop(){}};},
  stroke(){strokes++}, fill(){strokes++}
},{get:(obj,key)=>obj[key]||(()=>{})});
{
  const g=match(0,1),a=spawn(g,0,0,1,400),b=spawn(g,1,0,1,425);
  b.shield=1000;
  strike(g,a,[b]);
  const hit=g.fx.find(e=>e.type==="hit");
  assert(hit && hit.absorbed);
  const before=strokes;
  renderEffect(hit);
  assert.equal(strokes,before);
  renderEffect({...hit,absorbed:false,life:0.12});
  assert(strokes>before);
  const after=strokes;
  health({...b,barX:100,barY:100,haste:1,slow:1,counter:1});
  assert.equal(strokes,after,"No generic status badges");
}
for(const [type,tone] of [["cue","guard"],["cue","evade"],["cue","power"],["score"],["miss"],["leapHit"]]){
  const before=strokes;
  renderEffect({type,tone,x:500,lane:3,s:1,total:0.5,life:0.37,label:"Test",text:"Test"});
  assert(strokes>before,type);
}
for(let f=0;f<8;f++)for(let t=0;t<10;t++){
  const u=spawn(G,0,t,0,100);
  if(u.r>=120)continue;
  const style=weaponStyle(u,keyOf(u));
  const before=strokes;
  weaponTrail(style,85,70,0.26,1,0);
  if(style!=="bite")assert(strokes>before);
}
const marked=spawn(G,1,0,1,400);
const caster=spawn(G,0,7,1,300);
strike(G,caster,[marked]);
assert.equal(activeMarks(marked)[0][1],"Todesmal");
marked.prophecy=5;
marked.soulMarks=[{until:2},{until:3}];
assert.equal(activeMarks(guestUnit(marked)).length,3);
G.time=4;
assert.equal(activeMarks(marked).length,2);
clean(marked);
assert.equal(activeMarks(marked).length,0);
let shooters=0;
for(let f=0; f<8; f++)for(let t=0;t<10;t++){
  if(stats(f,t).r<120) continue;
  const g=match(f,1),a=spawn(g,0,t,1,300),b=spawn(g,1,5,1,420);
  strike(g,a,[b]);
  const shot=g.fx.find(e=>e.caster===10*f+t);
  if(f===6 && t===8){assert.equal(shot,undefined);continue;}
  shooters++;
  assert(shot);
  assert.equal(shot.type,t===2?"arrow":f===0&&t===8?"rock":"spellShot");
  const guest=JSON.parse(JSON.stringify(guestView(g)));
  const mirrored=guest.fx.find(e=>e.caster===shot.caster);
  assert.equal(mirrored.end,1000-shot.end);
  assert.equal(mirrored.x,700);
  assert.equal(guest.units[0].t,a.t);
}
assert.equal(shooters,17);
{
  const g=match(0,0),a=spawn(g,0,2,0,400),b=spawn(g,1,5,0,550);
  b.shield=3;
  const hp=b.hp;
  strike(g,a,[b]);strike(g,a,[b]);
  const hits=g.fx.filter(e=>e.tone==="power");
  assert.equal(hits.length,1);
  assert.equal(hits[0].label,"Typ +100 %");
  assert(Math.abs(hits[0].loss-(hp-b.hp))<1e-6);
  assert.equal(g.fx.find(e=>e.label==="Schild").loss,3);
}
{
  const g=match(0,3),a=spawn(g,0,0,1,400),b=spawn(g,1,6,1,425);
  Math.random=()=>0;
  weaponHit(g,a,b,50,false);
  assert.equal(b.hp,b.h);
  assert(g.fx.some(e=>e.label==="Ausgewichen"));
  assert(guestView(g).units[1].dodge>0);
  for(let i=0;i<10;i++) prepare(g,b);
  assert.equal(b.dodge,0);
  a.l=1;weaponHit(g,b,a,50,false);
  assert(g.fx.some(e=>e.label==="Block"));
}
`,
  { assert,field:{} },
);
console.log(
  "OK: text-free combat, melee trails, all ranged attacks, mirrored shots, shield, type bonus, dodge and block",
);
