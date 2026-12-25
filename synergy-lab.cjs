const fs=require('fs'),{Worker,isMainThread,workerData,parentPort}=require('worker_threads');
const benchmarks=[[0,2],[1,5],[4,7]];
if(isMainThread){
 const [src='engine.js',out='synergy-results.json',workers='4']=process.argv.slice(2),jobs=[];
 for(let a=0;a<6;a++)for(let b=0;b<6;b++)if(a!==b)for(let t=0;t<10;t++)for(let u=t+1;u<10;u++)for(let v=0;v<benchmarks.length;v++)for(let side=0;side<2;side++)jobs.push({a,b,t,u,v,side});
 const groups=Array.from({length:+workers},()=>[]);jobs.forEach((j,i)=>groups[i%groups.length].push(j));let start=Date.now(),finished=0;
 Promise.all(groups.map(group=>new Promise((res,rej)=>{let w=new Worker(__filename,{workerData:{src,group,benchmarks}});w.on('message',m=>{if(m.progress){finished+=m.progress;if(finished%900===0||finished===jobs.length)console.error(out,finished+'/'+jobs.length,Math.round((Date.now()-start)/1000)+'s')}else res(m.rows)});w.on('error',rej);w.on('exit',c=>{if(c)rej(Error(c))})}))).then(arr=>{fs.writeFileSync(out,JSON.stringify({games:jobs.length,seconds:(Date.now()-start)/1000,rows:arr.flat()}));console.error('DONE',out,jobs.length)});
}else{
 const code=fs.readFileSync(workerData.src,'utf8');
 new Function('input','send',code+'\n('+run.toString()+')(input,send)')(workerData,x=>parentPort.postMessage(x));
}
function run({group,benchmarks},send){
 let rows=[],done=0;
 for(let {a,b,t,u,v,side} of group){
  let seed=(945913+a*19391+b*17621+t*811+u*7193+v*29021)>>>0;Math.random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const g=match(side?b:a,side?a:b,2),pair=side?[benchmarks[v],[t,u]]:[[t,u],benchmarks[v]];
  const order=[0,0],count=[0,0],next=[0,0];
  for(let s=0;s<2;s++){
    const p=g.ps[s];p.levels.fill(2);p.productionTicks=-10000000;
    // Faster front element begins first; both units alternate through a fixed production clock.
    if(stats(p.f,pair[s][0],2).r>=120&&stats(p.f,pair[s][1],2).r<120)pair[s]=pair[s].slice().reverse();
    next[s]=round(stats(p.f,pair[s][0],2).time*tickRate);
  }
  while(g.time<95&&g.winner<0){
    if(g.time<=48)for(let s=0;s<2;s++)if(g.ticks>=next[s]){spawn(g,s,pair[s][order[s]],3);count[s]++;order[s]^=1;next[s]+=round(stats(g.ps[s].f,pair[s][order[s]],2).time*tickRate);}
    tick(g,false);g.fx.length=0;if(g.time>48&&!g.units.length)break;
  }
  const strength=[0,0];for(let u of g.units)if(u.hp>0)strength[u.s]+=u.hp*(u.summoned?.3:1)+u.shield*.5;
  let won=g.winner>=0?g.winner:g.bar>50?0:g.bar<50?1:abs(strength[0]-strength[1])>1?+(strength[1]>strength[0]):g.ps[0].kills!==g.ps[1].kills?+(g.ps[1].kills>g.ps[0].kills):-1;
  rows.push([a,b,t,u,v,side,won<0?.5:+(won===side),g.time,side?100-g.bar:g.bar,count[side],g.ps[side].passed,g.ps[side].kills]);
  if(++done%100===0)send({progress:100});
 }
 if(done%100)send({progress:done%100});send({rows});
}
