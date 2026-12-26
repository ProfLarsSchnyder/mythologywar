const fs=require('fs'),{Worker,isMainThread,workerData,parentPort}=require('worker_threads');
if(isMainThread){
 const [src='engine.js',out='ai-v23.json',n='3',offset='0',workers='5',diff='2']=process.argv.slice(2),jobs=[];
 for(let a=0;a<6;a++)for(let b=0;b<6;b++)for(let k=0;k<+n;k++)for(let side=0;side<2;side++)jobs.push({a,b,k:k+ +offset,side,diff:+diff});
 const groups=Array.from({length:+workers},()=>[]);jobs.forEach((x,i)=>groups[i%groups.length].push(x));let started=Date.now(),done=0;
 Promise.all(groups.map(group=>new Promise((res,rej)=>{let w=new Worker(__filename,{workerData:{src,group}});w.on('message',m=>{if(m.progress){done+=m.progress;if(done%72===0||done===jobs.length)console.error(done+'/'+jobs.length,Math.round((Date.now()-started)/1000)+'s')}else res(m.rows)});w.on('error',rej);w.on('exit',c=>{if(c)rej(Error(c))})}))).then(r=>{
 let rows=r.flat();let rate=rs=>+(100*rs.reduce((n,r)=>n+(r.win===null?.5:r.win),0)/rs.length).toFixed(1);
 const avg=(key,s)=>+(rows.reduce((v,r)=>v+r.stats[s][key],0)/rows.length).toFixed(2);
 let summary={games:rows.length,seconds:(Date.now()-started)/1000,win:rate(rows),byCiv:Array.from({length:6},(_,f)=>rate(rows.filter(r=>r.a===f))),draws:rows.filter(r=>r.win===null).length,averageTime:rows.reduce((v,r)=>v+r.time,0)/rows.length,metrics:Object.fromEntries(Object.keys(rows[0].stats[0]).map(k=>[k,[avg(k,0),avg(k,1)]]))};
 fs.writeFileSync(out,JSON.stringify({...summary,rows}));console.log(JSON.stringify(summary,null,2));});
}else{
 const code=fs.readFileSync(workerData.src,'utf8'),old=fs.readFileSync('ai-v23-baseline.js','utf8').split('function ai(G, s = 1, dif = G.level) {')[1].split('\nfunction synergyWeight')[0];
 new Function('input','send',code+'\nfunction legacyAI(G, s = 1, dif = G.level) {'+old+'\n('+run.toString()+')(input,send)')(workerData,m=>parentPort.postMessage(m));
}
function run({group},send){
 const rows=[];
 for(let {a,b,k,side,diff} of group){
 let seed=(789921+a*7237+b*6721+k*87139)>>>0;Math.random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 let g=match(side?b:a,side?a:b,diff),p=g.ps[side],q=g.ps[1-side];
 while(g.time<1500&&g.winner<0){if(side){legacyAI(g,0,diff);ai(g,1,diff)}else{ai(g,0,diff);legacyAI(g,1,diff)}tick(g,false);g.fx.length=0;}
 let statistics=x=>({faith:x.faith,highFaith:+(x.faith>=3),specialUnits:x.matchStats.trained.slice(6).reduce((a,b)=>a+b,0),upgrades:x.levels.reduce((n,l)=>n+Math.max(0,l),0),unlocked:x.levels.filter(l=>l>=0).length,creatures:x.levels.slice(6).filter(l=>l>=0).length,active:x.matchStats.spells[0],ultimate:x.matchStats.spells[1],divine:x.div.filter(Boolean).length,damage:x.matchStats.damage,spent:x.matchStats.spentUnits+x.matchStats.spentUnlocks+x.matchStats.spentFaith+x.matchStats.spentDivine,bank:x.g,passed:x.passed,kills:x.kills,types:x.matchStats.trained.filter(n=>n>0).length,unitCount:x.matchStats.trained.reduce((a,b)=>a+b,0)});
 rows.push({a,b,k,side,time:g.time,win:g.winner<0?null:+(g.winner===side),bar:side?100-g.bar:g.bar,stats:[statistics(p),statistics(q)]});
 if(rows.length%12===0)send({progress:12});
 }
 if(rows.length%12)send({progress:rows.length%12});send({rows});
}
