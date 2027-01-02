
const fs=require("node:fs"),assert=require("node:assert/strict");
const source=["engine.js","ai-versions.js","multiplayer.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n");
const math=Object.create(Math);
let seed=4309;
math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
new Function("assert","Math",source+"\n("+checks.toString()+")()")(assert,math);
function checks(){
  const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+" vs "+b);
  const now=(g,seconds)=>{for(let i=0;i<seconds*20;i++){g.time=++g.ticks/20;updateBattle(g);}};
  const give=(g,a,n=1)=>{for(let i=0;i<n;i++)urReceive(g,a,{code:80});};
  assert.deepEqual(upCost[0],[30,50,90,180]);
  assert.deepEqual(divinePrices,[40,60,90,150]);
  for(const s of [0,1]){
    const x=n=>s?1000-n:n;
    {
      const g=match(8,8),p=g.ps[s],v=spawn(g,s,1,3,x(40));v.hp/=2;
      assert(!urTrain(p,10));p.ult=true;p.g=500;
      assert(!cast(g,s,1));
      for(const lane of [0,0,3,4,6,5,1,2]){
        spawn(g,s,0,lane,x(1000));updateBattle(g);
      }
      assert.equal(p.gateCount,7);assert.equal(p.gates,127);assert.equal(p.g,575);
      close(v.hp,66);close(v.d,33);
      assert(urTrain(p,10));p.productionTicks=399;tick(g,false);
      assert(!urTrain(p,10));assert.notEqual(p.t,10);
      const a=g.units.find(v=>v.t===10);
      close(a.h,495);close(a.d,60.5);
      give(g,a,3);take(g,a,999);resolve(g);
      assert(!urTrain(p,10));now(g,3.05);
      const b=g.units.find(v=>v.t===10);close(b.hp,495*.35);
      assert.equal(p.matchStats.trained[10],1);
      take(g,b,999);resolve(g);assert(urTrain(p,10));
      assert(cast(g,s,1));assert.equal(g.units.filter(v=>v.kind==="urWatch").length,7);
      const view=JSON.parse(JSON.stringify(guestView(g)));
      assert.equal(view.ps[1-s].gates,127);assert.equal(view.embers.length,1);
    }
    {
      const g=match(8,8),p=g.ps[s];p.gates=4;p.gateCount=1;p.ult=true;p.g=50;p.div[2]=4;
      const target=spawn(g,1-s,5,2,x(800));assert(cast(g,s,1));const a=g.units[1];
      assert.equal(g.units.length,2);now(g,2);
      assert(a.hits>0&&target.hp<target.h&&target.stun>0);
      const gold=g.ps[1-s].g;take(g,a,999,target);resolve(g);
      assert.equal(g.embers.length,0);assert.equal(g.ps[1-s].g,gold);
    }
    {
      const g=match(8,8);g.ps[s].levels[6]=3;
      const c=spawn(g,s,6,2,x(400)),h=spawn(g,s,8,3,x(470));
      const victim=spawn(g,1-s,0,1,x(450));take(g,victim,999);resolve(g);
      now(g,1);assert.equal(h.urn.length,1);assert.equal(c.urn.length,0);assert.equal(g.embers.length,0);
      give(g,h,2);const dummy=spawn(g,1-s,5,3,h.x),second=spawn(g,1-s,5,3,h.x);
      strike(g,h,[dummy]);assert(second.hp<second.h);
      g.time=26;urTick(g);assert.equal(h.urn.length,0);
      h.l=4;give(g,h,3);g.time=60;urTick(g);assert.equal(h.urn.length,3);
    }
    {
      const g=match(8,8);g.ps[s].levels[7]=4;
      const l=spawn(g,s,7,3,500),t=spawn(g,1-s,5,3,500);
      give(g,l);urTick(g);assert.equal(l.shield,120);take(g,l,121,t);urBreak(g);
      assert.equal(t.hp,t.h-25);assert(t.slow>0);
      const b=spawn(g,s,9,3,500);b.l=4;give(g,b,2);urTick(g);
      const e=g.units.find(v=>v.kind==="enkidu");assert.equal(e.hp,170);
      assert.equal(g.units.filter(v=>v.kind==="urGhost").length,1);
      take(g,b,100,t);close(e.hp,150);close(b.hp,b.h-80);
      take(g,e,500,t);resolve(g);assert(b.grief>0);assert(!g.embers.length);
    }
    {
      const g=match(8,8);const v=spawn(g,s,8,3,500),w=spawn(g,1-s,8,3,500);
      urDrop(g,{x:500,lane:3,f:8,t:0});urCollect(g,[v,w]);g.time=1;urCollect(g,[w,v]);
      assert.equal(v.urn.length+w.urn.length,1);
      const a=spawn(g,s,10,2,500);g.ps[s].lane=2;cast(g,s,0);now(g,1);assert.equal(a.urn.length,0);
    }
  }
  for(const [i,profile] of aiVersions.entries()){
    const g=match(i%8,8,2);g.watch=true;g.leftLevel=2;g.aiVersions=[i,i];
    const p=g.ps[1];p.gates=127;p.gateCount=7;spawn(g,1,10,3,630);
    for(let j=6;j<=9;j++)spawn(g,1,j,j-6,640);
    for(let n=0;n<1200&&g.winner<0;n++)tick(g);
    assert([g.bar,...g.ps.map(p=>p.g),...g.units.flatMap(a=>[a.x,a.hp,a.d])].every(Number.isFinite),profile.name);
    assert(p.matchStats.trained.reduce((x,y)=>x+y)>5);
  }
  console.log("OK: mirrored gates, returning Inanna, guardians, souls, summons, AI profiles");
}
