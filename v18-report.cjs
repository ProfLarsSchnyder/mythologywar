const fs=require('fs'),vm=require('vm'),names=['Griechen','Ägypter','Nordmänner','Japaner','Azteken','Kelten'];
const units=vm.runInNewContext(fs.readFileSync('engine.js','utf8')+'\n;names');
const args=process.argv.slice(2),out=args.shift();
const r1=x=>Math.round(x*10)/10,r2=x=>Math.round(x*100)/100,avg=(arr,fn)=>arr.length?arr.reduce((n,p)=>n+fn(p),0)/arr.length:0,sum=(arr,fn)=>arr.reduce((n,p)=>n+fn(p),0),win=(r,s)=>r.winner<0?.5:+(r.winner===s);
function stat(p){return {n:p.length,wr:r1(avg(p,x=>x.win)*100),bar3:r1(avg(p,x=>x.bar3)),bar5:r1(avg(p,x=>x.bar5)),survivingBar3:r1(avg(p.filter(x=>x.time>=180),x=>x.bar3)),survivingBar5:r1(avg(p.filter(x=>x.time>=300),x=>x.bar5)),surviving3:p.filter(x=>x.time>=180).length,surviving5:p.filter(x=>x.time>=300).length,avgMinutes:r2(avg(p,x=>x.time)/60),kills:r1(avg(p,x=>x.kills)),passes:r1(avg(p,x=>x.passed)),upgradeLevels:r1(avg(p,x=>x.levels.reduce((a,b)=>a+Math.max(0,b),0))),spells:r2(avg(p,x=>x.spells[0])),ultimates:r2(avg(p,x=>x.spells[1])),completed:p.filter(x=>x.finished).length}}
function report(files){
 const datasets=files.map(file=>JSON.parse(fs.readFileSync(file)));
 const rows=datasets.flatMap(d=>d.rows),ps=rows.flatMap(r=>r.players.map((p,s)=>({...p,opp:r.players[1-s].f,oppPolicy:r.players[1-s].policy,side:s,win:win(r,s),time:r.time,bar3:s?100-r.bar3:r.bar3,bar5:s?100-r.bar5:r.bar5,finished:r.winner>=0})));
 const ds=rows.map(r=>r.time).sort((a,b)=>a-b);
 const civs=names.map((name,f)=>{
   const p=ps.filter(p=>p.f===f);
   const main=p.filter(p=>p.opp!==f);
   return {name,...stat(main.length?main:p),matchups:names.map((_,b)=>b===f?null:stat(p.filter(x=>x.opp===b))),paths:[0,1,2].map(t=>stat(p.filter(x=>x.pathPlan===t))),strategies:Array.from(new Set(p.map(x=>x.policy))).sort((a,b)=>a-b).map(i=>({policy:i,...stat(p.filter(x=>x.policy===i))})),units:units[f].map((u,t)=>{
     const spawn=sum(p,x=>x.spawnN[t]), kills=sum(p,x=>x.killsBy[t]),passes=sum(p,x=>x.passN[t]),seconds=sum(p,x=>x.spawnTime[t]),focus=p.filter(x=>x.policy===12+t);
     return {name:u,spawned:spawn,usagePct:r1(p.filter(x=>x.spawnN[t]>0).length/p.length*100),killsPerUnit:spawn?r2(kills/spawn):null,passesPer100:spawn?r1(passes/spawn*100):null,killsPerMinuteOfProduction:seconds?r2(kills/seconds*60):null,productionShare:r1(seconds/sum(p,x=>x.spawnTime.reduce((a,b)=>a+b,0))*100),focus:focus.length?{...stat(focus),avgSpawned:r1(avg(focus,x=>x.spawnN[t]))}:null};
   })};
 });
 return {games:rows.length,completed:rows.filter(r=>r.winner>=0).length,simulationHours:r1(sum(rows,r=>r.time)/3600),medianMinutes:r2(ds[Math.floor(ds.length/2)]/60),p90Minutes:r2(ds[Math.floor(ds.length*.9)]/60),maxMinutes:r2(ds.at(-1)/60),side0WR:r1(avg(rows,r=>win(r,0))*100),rmse:r2(Math.sqrt(avg(civs,c=>(c.wr-50)**2))),civs};
}
let result={notes:['Draws count as half a win; 15-minute cap.','Unit focus tests are full seven-lane matches with support units and counter decisions, not isolated duels.','Unit focus winrates reflect a strategy, not causal estimates for individual unit power. Phase bars fill in final score for earlier-ended games.','Mirror matches only measure side bias, not faction balance.','Calibration data is reported separately from held-out validation.']};
for(let arg of args){let [key,...files]=arg.split('=');result[key]=report(files[0].split(','));}
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
for(let [k,v] of Object.entries(result)){if(k==='notes')continue;console.log(k,v.games,'completed',v.completed,'hours',v.simulationHours,'median',v.medianMinutes,'side0',v.side0WR,'RMSE',v.rmse,'WR',v.civs.map(c=>c.wr));}
