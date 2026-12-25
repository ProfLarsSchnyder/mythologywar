const fs=require('fs'),{Worker,isMainThread,workerData,parentPort}=require('worker_threads');
if(isMainThread){
 const [src='engine.js',out='ai-comparison.json',workers='4',n='8']=process.argv.slice(2),jobs=[];
 for(let a=0;a<6;a++)for(let b=0;b<6;b++)for(let k=0;k<+n;k++)for(let side=0;side<2;side++)jobs.push({a,b,k,side});
 const groups=Array.from({length:+workers},()=>[]);jobs.forEach((v,i)=>groups[i%groups.length].push(v));let started=Date.now();
 Promise.all(groups.map(group=>new Promise((res,rej)=>{let w=new Worker(__filename,{workerData:{src,group}});w.on('message',res);w.on('error',rej);w.on('exit',c=>{if(c)rej(Error(c))})}))).then(r=>{let rows=r.flat();const rate=rs=>Math.round(rs.reduce((n,r)=>n+(r.win===null?.5:r.win),0)/rs.length*1000)/10;fs.writeFileSync(out,JSON.stringify({games:rows.length,seconds:(Date.now()-started)/1000,win:rate(rows),byCiv:[0,1,2,3,4,5].map(f=>rate(rows.filter(r=>r.a===f))),rows}));console.error('DONE',out,rows.length,rate(rows))});
}else{
 let newCode=fs.readFileSync(workerData.src,'utf8'),old=fs.readFileSync('before-rebalance.js','utf8').split('function ai(G, s = 1, dif = G.level) {')[1].split('\nconst tickRate')[0];
 old='function legacyAI(G, s = 1, dif = G.level) {'+old;
 old=old.replace(': 150\n          : p.div',': ultimateUnlockCost\n          : p.div').replace('(5 * p.passed)','(tributePerLevel * p.passed)').replace('100 + max(50, reserve)','(typeof spellCost==="function"?spellCost(p.f,1):ultimateCost) + max(50, reserve)');
 parentPort.postMessage(new Function('input',newCode+'\n'+old+'\nreturn ('+run.toString()+')(input)')(workerData));
}
function run({group}){
 const rows=[];
 for(let {a,b,k,side} of group){
  let seed=(789921+a*7237+b*6721+k*87139)>>>0;Math.random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const g=match(side?b:a,side?a:b,1+k%2);
  while(g.time<900&&g.winner<0){if(side){legacyAI(g,0);ai(g,1)}else{ai(g,0);legacyAI(g,1)}tick(g,false);g.fx.length=0;}
  rows.push({a,b,side,time:g.time,win:g.winner<0?null:+(g.winner===side),bar:side?100-g.bar:g.bar});
 }
 return rows;
}
