const fs=require('fs'),{Worker,isMainThread,workerData,parentPort}=require('worker_threads');
if(isMainThread){
 const [src='engine.js',out='unit-results.json',workers='8',kind='both']=process.argv.slice(2),jobs=[];
 for(let a=0;a<60;a++)for(let b=a+1;b<60;b++)for(let l of [0,2,4])for(let side=0;side<2;side++)for(let mode of kind==='both'?['duel','wave']:[kind])jobs.push({a,b,l,side,mode});
 const groups=Array.from({length:+workers},()=>[]);jobs.forEach((v,i)=>groups[i%groups.length].push(v));let finished=0,start=Date.now();
 Promise.all(groups.map(group=>new Promise((res,rej)=>{const w=new Worker(__filename,{workerData:{src,group}});w.on('message',m=>{if(m.progress){finished+=m.progress;if(finished%1000===0||finished===jobs.length)console.error(out,finished+'/'+jobs.length,Math.round((Date.now()-start)/1000)+'s')}else res(m.rows)});w.on('error',rej);w.on('exit',c=>{if(c)rej(Error('worker '+c))})}))).then(a=>{fs.writeFileSync(out,JSON.stringify({src,seconds:(Date.now()-start)/1000,rows:a.flat()}));console.error('DONE',out,jobs.length)});
}else{
 const code=fs.readFileSync(workerData.src,'utf8');
 new Function('input','emit',code+'\n('+run.toString()+')(input,emit)')(workerData,m=>parentPort.postMessage(m));
}
function run({group},emit){
 let rows=[],done=0;
 for(let {a,b,l,side,mode} of group){
   let seed=(912931+a*6571+b*10427+l*36917+(mode==='wave'?7193:0))>>>0;
   Math.random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
   const units=side?[b,a]:[a,b], f=units.map(x=>floor(x/10)),t=units.map(x=>x%10),g=match(...f,2);
   const trained=[0,0], next=[0,0],dur=t.map((x,i)=>round(stats(f[i],x,l).time*tickRate));
   for(let i=0;i<2;i++){g.ps[i].levels[t[i]]=l;g.ps[i].productionTicks=-10000000;g.ps[i].div[0]=l>=4;}
   if(mode==='duel')for(let i=0;i<2;i++){spawn(g,i,t[i],3,i?650:350);trained[i]++;}
   const limit=mode==='duel'?70:115, budget=60;
   while(g.time<limit&&g.winner<0){
     if(mode==='wave'&&g.time<=budget)for(let i=0;i<2;i++){
       if(g.ticks>=next[i]+dur[i]){spawn(g,i,t[i],3);trained[i]++;next[i]+=dur[i];}
     }
     tick(g,false);g.fx.length=0;
     if((mode==='duel'||g.time>budget)&&g.units.length===0)break;
   }
   const strength=[0,0];
   for(let u of g.units)if(u.hp>0)strength[u.s]+=u.hp*(u.summoned?.3:1)+u.shield*.5;
   const pass=g.ps.map(p=>p.passed),kill=g.ps.map(p=>p.kills);
   // Equal-time waves prioritize actual breakthrough score; when tied, surviving force, then kills.
   let result=g.winner>=0?g.winner:g.bar>50?0:g.bar<50?1:abs(strength[0]-strength[1])>1?+(strength[1]>strength[0]):kill[0]!==kill[1]?+(kill[1]>kill[0]):-1;
   const flip=x=>side?x.slice().reverse():x;
   rows.push([a,b,l,mode==='wave'?1:0,side,result===-1?.5:+(result===side),round(g.time*10)/10,...flip(pass),...flip(kill),...flip(trained),...flip(strength.map(x=>round(x))),side?100-g.bar:g.bar]);
   if(++done%100===0)emit({progress:100});
 }
 if(done%100)emit({progress:done%100});emit({rows});
}
