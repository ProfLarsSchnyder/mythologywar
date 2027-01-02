// Exercise the real combat routines on both sides without depending on bot choices.
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const code = ["engine.js","multiplayer.js"].map(n => fs.readFileSync(__dirname+"/"+n,"utf8")).join("\n");
vm.runInNewContext(code+`
const eq = (a,b) => assert(Math.abs(a-b)<1e-6, a+" != "+b);
for (const s of [0,1]) {
  const x = n => s ? 1000-n : n;
  function duel(f,t,l=4) {
    const g=match(s?0:f,s?f:0);
    g.time=10;
    g.ps[s].levels[t]=l;
    const a=spawn(g,s,t,3,x(400)), b=spawn(g,1-s,5,3,x(440));
    b.h=b.hp=5000;
    b.m=b.p=0;
    return {g,a,b};
  }
  {
    const {g,a,b}=duel(7,6,3);
    b.l=1;
    push(g,a,b);
    assert(!b.guardCD);
    a.hits=1;strike(g,a,[b]);
    assert(!a.wrap && !b.coil);
    eq(b.guardCD,8);eq(guestUnit(b).guardFlash,0.4);
    control(b,"stone",1.7);eq(b.stone,1.7);
    for(let i=0;i<160;i++)prepare(g,b);
    control(b,"ice",2);assert(!b.ice);eq(b.guardCD,8);
    control(b,"root",3);eq(b.root,3);
  }
  {
    const {g,a,b}=duel(0,8,0);
    b.l=3;b.hits=2;a.m=0;a.x=x(415);
    strike(g,b,[a]);eq(a.h-a.hp,b.d*1.3+a.h*.08);
  }
  {
    const {g,a,b}=duel(6,9,2);
    const healer=spawn(g,s,8,3,x(330));
    strike(g,a,[b]);const hp=b.hp;
    strike(g,healer,[b]);eq(b.hp,hp);eq(b.soulMarks.length,1);
    a.hp-=50;melody(g,healer);eq(a.h-a.hp,10);
  }
  {
    const g=match(6,6);
    const a=spawn(g,s,9,3,x(180)), archer=spawn(g,s,2,3,x(200));
    updateBattle(g);assert(x(a.x)>180+a.v*step);
    a.x=x(400);updateBattle(g);assert(x(a.x)<400+a.v*step);
  }
  for(const l of [0,1,2,3,4]) {
    const {g,a,b}=duel(1,9,l);
    const c=spawn(g,1-s,0,4,x(440));
    for(let i=1;i<=8;i++) {
      strike(g,a,[b]);
      eq(b.stacks,Math.min(i,l?5:4));
      if(i===3)eq(b.stun,l>=3?1:0);
      if(i>=3)b.stun=0;
    }
    eq(b.stun,0);
    eq(c.stacks||0,l===4?5:0);
    a.m=0;
    const hp=b.hp;
    strike(g,b,[a]);
    eq(a.h-a.hp,b.d*1.3*(1-b.stacks*.07));
    eq(hp-b.hp,l>=2?(a.h-a.hp)*.35:0);
  }
  {
    const {g,a,b}=duel(2,8);
    b.cd=20;
    a.cd=20;
    for(let i=0;i<100;i++){g.time+=step;updateBattle(g)}
    eq(b.ice,2);eq(b.h-b.hp,50);eq(take(g,b,10,a),15);
    const v=a.hp;
    weaponHit(g,b,a,5,false);
    eq(v-a.hp,4);
  }
  for (const lane of [0,3,6]) {
    const g=match(3,3);
    g.ps[s].levels[7]=4;
    const oni=spawn(g,s,8,lane,x(520));
    spawn(g,s,0,lane,x(430),"shade");
    const fox=spawn(g,s,7,lane,x(400));
    const hp=oni.h,d=oni.d;
    oni.h*=2;oni.d*=2;oni.gone=true;
    const victim=spawn(g,1-s,5,lane,x(530));
    assert.equal(g.units.filter(v=>v.owner===fox).length,0);
    assert(!guestUnit(fox).pattern);
    updateBattle(g);
    const images=g.units.filter(v=>v.owner===fox);
    eq(images.length,lane===3?4:3);
    eq(images.filter(v=>v.lane===lane).length,2);
    for(const v of images) {
      eq(v.t,8);eq(v.h,hp/5);eq(v.d,d*.25);
      eq(v.m+v.p,0);eq(keyOf(v),-1);
    }
    const before=g.ps[1-s].g;
    take(g,images[0],999,victim);resolve(g);
    eq(victim.stun,1.5);eq(g.ps[1-s].g,before);
    take(g,fox,999,victim);resolve(g);
    assert(!g.units.some(v=>v.owner===fox));
  }
  {
    const {g,a,b}=duel(4,7,0);
    const c=spawn(g,1-s,5,3,x(510));
    for(let i=0;i<3;i++)strike(g,a,[b]);
    eq(b.h-b.hp,3*a.d+27.5);
    eq(c.h-c.hp,27.5);eq(b.mark,7);
    a.l=4;
    const other=spawn(g,1-s,5,4,x(470));
    take(g,b,9999,a);resolve(g);
    assert(other.mark && other.hp<other.h);
    assert(g.fx.some(e=>e.type==="sunLink"));
  }
  {
    const {g,a,b}=duel(4,9);
    const ally=spawn(g,s,0,3,x(423));
    aura(g,a);eq(ally.wind,4);eq(a.wind,-1);
    strike(g,ally,[b]);eq(b.h-b.hp,ally.d+b.h*.115);
    assert(g.fx.some(e=>e.type==="featherHit"));
    take(g,b,9999,ally);resolve(g);
    eq(ally.sunBlessing,5);
  }
  for(const l of [0,1,2,3,4]) {
    const {g,a,b}=duel(5,9,l);
    const c=spawn(g,1-s,5,3,x(490)),d=spawn(g,1-s,5,4,x(490));
    aura(g,a);
    eq(b.root,3);eq(b.gripLock,5);
    eq(c.root||0,l>=2?3:0);eq(d.root||0,l>=3?3:0);
    eq(b.silence||0,l===4?3:0);
    b.cd=2;updateBattle(g);eq(b.cd,l?1.975:1.95);
    for(let i=1;i<60;i++)prepare(g,b);
    eq(b.root,0);eq(b.gripLock,2);
    a.skill=0;aura(g,a);eq(b.root,0);
    for(let i=0;i<40;i++)prepare(g,b);
    a.skill=0;aura(g,a);eq(b.root,3);
  }
  {
    const {g,a,b}=duel(5,7,3);
    const c=spawn(g,1-s,0,4,x(465)),d=spawn(g,1-s,0,3,x(610));
    b.hp=2500;
    strike(g,a,[b]);eq(prophecyPower(b),20);
    b.prophecy=3.25;take(g,b,9999,a);resolve(g);
    eq(c.prophecy,3.25);
    assert(!d.prophecy);
    d.x=x(800);
    take(g,c,999,a);resolve(g);assert(!d.prophecy);
    assert(!g.fx.some(e=>e.type==="scream"));
  }
  {
    const {g,a,b}=duel(7,6);
    a.hits=1;strike(g,a,[b]);assert(a.wrap && b.coil===a);
    const remote=JSON.parse(JSON.stringify(guestView(g)));
    assert.deepEqual(remote.units[0].wrap.ids,[b.id]);
    eq(take(g,a,300,b),0);
    for(let i=0;i<60;i++)constrict(g,a);
    assert(!b.coil && !a.wrap);
  }
}
console.log("OK: mirrored Sphinx, frost, Kitsune, Aztecs, roots, prophecy and Vasuki");
`,{assert,console});
