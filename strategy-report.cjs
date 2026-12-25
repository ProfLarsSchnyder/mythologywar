const fs=require('fs'),civs=['Griechen','Ägypter','Nordmänner','Japaner','Azteken','Kelten'];
const data=Object.fromEntries(process.argv.slice(2).map(f=>{const d=JSON.parse(fs.readFileSync(f));return [d.mode,d]}));
const round=(x,d=1)=>Number(x.toFixed(d)),avg=(xs,fn)=>xs.length?xs.reduce((s,x)=>s+fn(x),0)/xs.length:0;
const sum=(xs,fn)=>xs.reduce((s,x)=>s+fn(x),0);
const pct=(a,b)=>b?round(a/b*100):null;
const group=(xs,fn)=>{let m=new Map;for(let x of xs){let k=fn(x);if(!m.has(k))m.set(k,[]);m.get(k).push(x)}return m};
const flat=rows=>rows.flatMap(r=>r.players.map((p,s)=>({...p,opp:r.players[1-s],s,time:r.time,win:r.winner>=0?+(r.winner===s):.5,finished:r.winner>=0,margin:s?100-r.bar:r.bar,early:s?100-r.bar5:r.bar5})));
const stat=g=>({n:g.length,wr:pct(sum(g,p=>p.win),g.length),bar5:round(avg(g,p=>p.early)),duration:round(avg(g,p=>p.time)),kills:round(avg(g,p=>p.kills)),passes:round(avg(g,p=>p.passed)),upgrades:round(avg(g,p=>p.levels.reduce((s,l)=>s+Math.max(l,0),0))),unlocks:round(avg(g,p=>p.levels.slice(6).filter(l=>l>=0).length)),path:round(avg(g,p=>p.faith)),pathPurchased:pct(sum(g,p=>+(p.path>=0)),g.length),active:round(avg(g,p=>p.spells[0]),2),ultimate:round(avg(g,p=>p.spells[1]),2),ultimateUnlocked:pct(sum(g,p=>+p.ult),g.length),passiveUp:pct(sum(g,p=>+p.div[0]),g.length)});
function unit(g,t){const spawned=sum(g,p=>p.spawnN[t]),spent=sum(g,p=>p.spawnTime[t]);return {use:pct(g.filter(p=>p.spawnN[t]>0).length,g.length),unlocked:pct(g.filter(p=>p.levels[t]>=0).length,g.length),avg:round(spawned/g.length),productionShare:pct(spent,sum(g,p=>p.spawnTime.reduce((a,b)=>a+b,0))),killsPer:spawned?round(sum(g,p=>p.killsBy[t])/spawned,2):null,passesPer:pct(sum(g,p=>p.passN[t]),spawned),avgLevel:spawned?round(sum(g,p=>p.spawnLvl[t])/spawned):null,unlockMin:round(avg(g.filter(p=>p.unlockAt[t]!=null),p=>p.unlockAt[t]/60),2)}}
let result={};
for(let [mode,d] of Object.entries(data)){
  const rows=d.rows,ps=flat(rows),sorted=rows.map(r=>r.time).sort((a,b)=>a-b);
  const byCiv=civs.map((name,f)=>{const g=ps.filter(p=>p.f===f);return {name,...stat(g),matchups:civs.map((_,b)=>b===f?null:stat(g.filter(p=>p.opp.f===b)).wr),policies:d.profiles.map((policy,i)=>{const pp=g.filter(p=>p.policy===i);return pp.length?{policy,...stat(pp),focus:i>=5&&i<=8?unit(pp,i+1):null,units:Array.from({length:10},(_,t)=>unit(pp,t))}:null}),paths:[0,1,2].map(i=>{const pp=g.filter(p=>p.pathPlan===i);return pp.length?stat(pp):null}),units:Array.from({length:10},(_,t)=>unit(g,t))}});
  result[mode]={games:rows.length,elapsedCPUWall:d.seconds,simHours:round(sum(rows,r=>r.time)/3600),finished:rows.filter(r=>r.winner>=0).length,median:sorted[Math.floor(sorted.length/2)],p90:sorted[Math.floor(sorted.length*.9)],min:sorted[0],max:sorted.at(-1),fiveMin:rows.filter(r=>r.time<=300).length,side0:pct(sum(rows,r=>r.winner<0?.5:+(r.winner===0)),rows.length),byCiv,policies:d.profiles.map((policy,i)=>{let pp=ps.filter(p=>p.policy===i);return pp.length?{policy,...stat(pp),units:Array.from({length:10},(_,t)=>unit(pp,t)),vs:d.profiles.map((_,j)=>{let q=pp.filter(p=>p.opp.policy===j);return q.length?stat(q).wr:null})}:null}),paths:[0,1,2].map(i=>{let pp=ps.filter(p=>p.pathPlan===i);return pp.length?stat(pp):null})};
}
if(data.gods){
  const rows=data.gods.rows, control=new Map(rows.filter(x=>x.i===0).map(x=>[[x.a,x.b,x.k,x.side].join('/'),x]));
  result.gods.paired=civs.map((name,f)=>{
    const trials=rows.filter(x=>x.i>0&&x.players.some(p=>p.f===f&&p.godTest));
    const outcome=(r,s)=>r.winner<0?.5:+(r.winner===s);
    let treated=0,base=0,casts=0,used=0;
    for(const x of trials){const s=x.players.findIndex(p=>p.f===f),c=control.get([x.a,x.b,x.k,x.side].join('/'));treated+=outcome(x,s);base+=outcome(c,s);casts+=x.players[s].spells[1];used+=+(x.players[s].spells[1]>0);}
    return {name,trials:trials.length,treatedWins:treated,controlWins:base,casts,used};
  });
}
fs.writeFileSync('strategy-report.json',JSON.stringify(result,null,2));
for(let [mode,r] of Object.entries(result)){
 console.log('\n'+mode,JSON.stringify(Object.fromEntries(Object.entries(r).slice(0,10))));
 for(let c of r.byCiv) console.log(c.name,c.wr,'matchups',c.matchups,'policies',c.policies.map(p=>p?.wr??null),'paths',c.paths.map(p=>p?.wr??null),'spells',c.active,c.ultimate,'ult unlock',c.ultimateUnlocked,'focus',c.policies.slice(5,9).map(p=>p&&p.focus?{wr:p.wr,use:p.focus.use,n:p.focus.avg,l:p.focus.avgLevel,k:p.focus.killsPer,pass:p.focus.passesPer}:null));
 console.log('strategies', r.policies.map(p=>p?{name:p.policy,wr:p.wr,n:p.n,units:p.units.map(u=>u.avg),prod:p.units.map(u=>u.productionShare)}:null));
 console.log('paths',r.paths.map(p=>p?{wr:p.wr,purchased:p.pathPurchased,n:p.n,faith:p.path}:null));
}
