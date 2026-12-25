const fs = require('fs');
const {Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const profiles=['Adaptiv','Tempo und Durchbrüche','Infanterieformation','Fernkampf mit Front','Schwere Truppen','Kreatur I','Kreatur II','Kreatur III','Kreatur IV','Plündererwellen','Kavallerieangriff','Götterfokus'];
if(isMainThread){
  const [mode='full', output='strategy-results.raw.json', count='8',source='index.html',seedOffset='0', repetitions='1']=process.argv.slice(2);
  const jobs=[];
  const add=(a,b,i,j,k,side,variant)=>jobs.push({a,b,i,j,k:k+(['mixed','late','control','elite'].includes(variant)?+seedOffset:0),side,variant});
  for(let a=0;a<6;a++) for(let b=a+1;b<6;b++){
    if(mode==='unit'){
      for(let k=0;k<+repetitions;k++)for(let t=0;t<10;t++)for(let side=0;side<2;side++){
        add(a,b,12+t,0,k,side,'mixed');
        add(a,b,0,12+t,k,side,'mixed');
      }
    } else if(mode==='screen'){
      for(let i=0;i<profiles.length;i++)for(let side=0;side<2;side++){
        add(a,b,i,0,2,side,'mixed');
        if(i) add(a,b,0,i,2,side,'mixed');
      }
    } else if(mode==='pilot') {
      for(let i=0;i<9;i++) for(let side=0;side<2;side++) add(a,b,i,(i+3)%9,0,side,'mixed');
    } else if(mode==='gods'){
      for(let k=0;k<3;k++)for(let side=0;side<2;side++)for(let i=0;i<3;i++)add(a,b,i,0,k,side,'gods');
    } else if(mode==='late'||mode==='elite'){
      for(let k=0;k<+repetitions;k++)for(let i=5;i<9;i++)for(let j=5;j<9;j++)for(let side=0;side<2;side++)add(a,b,i,j,k,side,mode);
    } else if(mode==='release'){
      for(let i=0;i<profiles.length;i++)for(let j=0;j<profiles.length;j++)if(i===0||j===0)for(let side=0;side<2;side++)add(a,b,i,j,5,side,'mixed');
    } else if(mode==='control'){
      for(let k=0;k<20*+repetitions;k++)for(let side=0;side<2;side++)add(a,b,0,0,k,side,'control');
    } else if(mode==='paths'){
      for(let k=0;k<+repetitions;k++)for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let side=0;side<2;side++)add(a,b,0,0,k*9+i*3+j,side,'paths');
    } else {
      for(let k=0;k<+repetitions;k++)for(let i=0;i<profiles.length;i++)for(let j=0;j<profiles.length;j++)for(let side=0;side<2;side++)add(a,b,i,j,k+1,side,'mixed');
    }
  }
  if(mode==='mirror'){jobs.length=0;for(let f=0;f<6;f++)for(let k=0;k<40*+repetitions;k++)add(f,f,0,0,k,0,'control');}
  const groups=Array.from({length:+count},()=>[]);
  jobs.forEach((v,i)=>groups[i%groups.length].push(v));
  let finished=0; const started=Date.now();
  Promise.all(groups.map(group=>new Promise((res,rej)=>{
    let w=new Worker(__filename,{workerData:{group,source}});
    w.on('message',m=>{if(m.progress){finished+=m.progress;if(finished%90===0 || finished>=jobs.length)console.error(mode,finished+'/'+jobs.length,Math.round((Date.now()-started)/1000)+'s');}else res(m.rows)});
    w.on('error',rej);w.on('exit',code=>{if(code)rej(Error('worker exit '+code))});
  }))).then(data=>{const rows=data.flat();fs.writeFileSync(output,JSON.stringify({profiles,mode,seconds:(Date.now()-started)/1000,rows}));console.error('DONE', mode, rows.length);});
}else{
  let code=fs.readFileSync(workerData.source,'utf8');if(code.includes('<script>'))code=code.split('<script>')[1].split('const $ = (id)')[0];
  function patch(a,b){if(!code.includes(a))throw Error('patch not found: '+a);code=code.replace(a,b)}
  // Test policies change only the AI's decisions, never simulation physics or rewards.
  patch('choices.push({ t, score, cost: research(t) });','choices.push({ t, score: score + policyResearch(p,t), cost: research(t) });');
  patch('const p = G.ps[s];\n  if (G.time < (p.thinkAt', 'const p = G.ps[s], previousType = p.t, previousLane = p.lane;\n  if (G.time < (p.thinkAt');
  patch('if (elapsed < 3.8 || (q && eta(q) < 5) || (p.t === 3 && q)) p.t = t;',`
    if (elapsed < 3.8 || (q && eta(q) < 5) || (p.t === 3 && q)) p.t = t;
    if (p.policy && elapsed < 1.65) policyOrder(G,s,lanes,def,eta,t);
    else if (p.policy && !(def.q && eta(def.q) < 5 && def.b > def.a + 7)) { p.t=previousType; p.lane=previousLane; }
  `);
  if(code.includes('G.time>=130||margin>=75'))patch('(G.time>=130||margin>=75)) {','(G.time>=130||margin>=75) && p.godTest == null) {');
  else patch('if (p.ult && p.cd[1] <= 0 && ultValue && p.g >= 100 + max(50, reserve)) {', 'if (p.ult && p.cd[1] <= 0 && ultValue && p.g >= 100 + max(50, reserve) && p.godTest == null) {');
  new Function('input','send',code+'\n'+policyResearch.toString()+'\n'+policyOrder.toString()+'\n'+testUltimate.toString()+'\n('+simulate.toString()+')(input,send)')(workerData,x=>parentPort.postMessage(x));
}
function policyResearch(p,t){
  let i=p.policy||0;if(!i)return 0;
  if(i>=12){let target=i-12;
    if(t===target)return p.levels[t]<0?70:p.levels[t]<2?50:p.levels[t]===2?40:24;
    if(t===0||t===1||t===2)return p.levels[t]<1?12:0;
    if(t>=6&&t<=9)return -35;
    return t>=14&&p.faith===0?10:0;
  }
  if(i===11)return t===10||t===11||t===12||t===13?55:t>=14?12:t>=6?-24:0;
  const primary=[-1,3,1,2,5,6,7,8,9,3,4][i];
  const second=[-1,4,0,1,4,0,0,0,0,4,0][i];
  if(t===primary) {
    if(p.levels[t]<0)return 65;
    return p.levels[t]<2?48:p.levels[t]===2?37:20;
  }
  if(t===second)return p.levels[t]<0?24:p.levels[t]<2?20:4;
  if(t>=6&&t<=9)return i<5||i>=9?-32:-42;
  if(t>=14)return p.faith===0?9:3;
  if(t<6&&p.levels[t]<0)return -18;
  return 0;
}
function policyOrder(G,s,lanes,def,eta,fallback){
  const p=G.ps[s],i=p.policy;
  const avail=t=>p.levels[t]>=0;
  const pressure=def.q&&def.b>def.a+7&&eta(def.q)<11;
  let pool=lanes;
  let lane=lanes[p.lane];
  if(!pressure){
    const score=v=>{
      if(i===1||i===9)return (v.q?-12:10)-v.a*1.7 + (v.q?Math.min(10,eta(v.q))*0.2:0);
      if(i===2||i===3)return (v.q?5:1)+Math.min(16,v.a)*0.6-Math.max(0,v.a-v.b-6)*1.15;
      if(i===4||i===10||i===11)return (v.q?4:1)+Math.min(14,v.b)*0.45-Math.max(0,v.a-v.b-4)*0.9;
      const target=i>=12?i-12:i+1;
      if(i===15)return (v.q?-12:10)-v.a*1.7;
      if(stats(p.f,target).r>=120)return (v.q?4:1)+Math.min(16,v.a)*0.65-Math.max(0,v.a-v.b-8)*1.0;
      return (v.q?3:1)+Math.min(15,v.b)*0.35-Math.max(0,v.a-v.b-6)*1.1;
    };
    pool=lanes.map(v=>({v,score:score(v)+Math.random()*5})).sort((a,b)=>b.score-a.score);
    lane=pool[0].v;
  } else lane=def;
  const q=lane.q,front=lane.army.filter(u=>u.r<120&&!u.summoned).length,arch=lane.army.filter(u=>u.t===2).length;
  let weighted;
  if(i===1)weighted=q?[[4,4],[0,3],[1,2],[3,.4]]:[[3,6],[4,4],[0,1]];
  if(i===2)weighted=[[1,4],[0,4],[2,front>arch?3:1]];
  if(i===3)weighted=[[2,front>arch?8:1],[1,3],[0,3],[5,2]];
  if(i===4)weighted=[[5,6],[4,5],[0,2],[1,2],[2,1]];
  if(i===9)weighted=q?[[4,4],[0,3],[1,1],[3,.1]]:[[3,12],[4,2],[0,1]];
  if(i===10)weighted=[[4,11],[0,3],[1,2],[2,1]];
  if(i===11)weighted=[[0,4],[1,3],[2,3],[4,2],[5,2]];
  if(i>=12){
    const t=i-12, target=stats(p.f,t), weight=t===3?(q?.2:13):target.r>=120?(front>arch?12:3):12;
    weighted=[[t,weight],[0,t===0?0:3],[1,t===1?0:2],[2,t===2?0:2],[4,t===4?0:1],[5,t===5?0:1]];
  }
  if(i>=5&&i<=8){let target=i+1; weighted=[[target,avail(target)?(front||stats(p.f,target).r<120?9:3):0],[0,3],[1,2],[2,stats(p.f,target).r<120?3:1],[4,1],[5,1]];}
  let candidates=weighted.filter(([t,w])=>avail(t)&&w>0);
  if(!candidates.length)return;
  if(q&&pressure){
    const choices=candidates.filter(([t])=>stats(p.f,t).time<=eta(q)-.1);
    if(choices.length)candidates=choices;
    else return;
  }
  const sum=candidates.reduce((n,[t,w])=>n+w,0);let draw=Math.random()*sum;
  let picked=candidates.find(([t,w])=>(draw-=w)<=0)?.[0]??candidates[0][0];
  // Retain tactical counters on urgent lanes instead of blindly spawning a preferred unit.
  if(q&&Math.random()<(pressure?0.65:0.22)){
    let possible=(q.t>=6?(q.r>=120?[4,0,5]:[5,2]):counters[q.t]).filter(t=>avail(t)&&(!pressure||stats(p.f,t).time<eta(q)));
    if(possible.length)picked=possible.sort((a,b)=>p.levels[b]-p.levels[a])[0];
  }
  p.lane=lane.i;p.t=picked;
}
function simulate({group},send){
  const rows=[],spawn0=spawn,buy0=buy,death0=death,break0=breakthrough,cast0=cast;
  spawn=function(g,s,t,...args){let u=spawn0(g,s,t,...args),p=g.ps[s];if(!u.summoned){p.spawnN[t]++;p.spawnTime[t]+=u.time;p.spawnLvl[t]+=u.l;}else p.summons++;return u};
  buy=function(g,s,t){let p=g.ps[s],old=p.g,res=buy0(g,s,t);if(res){p.spend[t]+=old-p.g;p.purchase[t]++;if(t<10&&p.levels[t]===0)p.unlockAt[t]=g.time;}return res};
  death=function(g,u){death0(g,u);if(u.gone&&!u.summoned){let p=g.ps[u.s];p.deadN[u.t]++;if(u.killer&&!u.killer.summoned)g.ps[1-u.s].killsBy[u.killer.t]++;}};
  breakthrough=function(p,t,l){if(p.passN)p.passN[t]++;return break0(p,t,l)};
  cast=function(g,s,k){let p=g.ps[s],r=cast0(g,s,k);if(r){p.spells[k]++;p.spend[k?18:17]+=typeof spellCost==='function'?spellCost(p.f,k):(k?(typeof ultimateCost==='undefined'?100:ultimateCost):35);}return r};
  let done=0;
  for(let {a,b,i,j,k,side,variant} of group){
    let seed=(739191+Math.imul(k+1,18229)+a*21391+b*3617+(variant==='gods'?0:i*16823)+j*27961+({mixed:0,control:911,paths:1777,late:2257,elite:9929,gods:5151}[variant]))>>>0;
    Math.random=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
    const g=match(side?b:a,side?a:b,(variant==='control'?1+k%2:2));
    for(let h=0;h<2;h++){
      const p=g.ps[h^side];
      p.policy=variant==='gods'?0:h?j:i; if(p.policy) p.aiPlan=0;
      p.pathPlan=variant==='control'?-1:variant==='gods'?k:variant==='paths'?(h?k%3:Math.floor(k/3)%3):(a+b+i+j*2+k+h*2)%3;
      if(p.pathPlan>=0)p.strategy=p.pathPlan;
      for(const prop of ['spawnN','spawnTime','spawnLvl','deadN','killsBy','passN'])p[prop]=Array(10).fill(0);
      p.spend=Array(19).fill(0);p.purchase=Array(17).fill(0);p.unlockAt=Array(10).fill(null);p.spells=[0,0];p.summons=0;
      if(variant==='gods'){
        p.levels=[1,1,1,0,0,0,1,-1,-1,-1]; p.g=180;p.path=p.pathPlan;p.faith=1;p.div=[true,false,false];p.ult=true;p.godTest=i===h+1;
      }
      if(variant==='late'||variant==='elite'){
        p.levels.fill(variant==='elite'?3:2);p.levels[p.policy+1]=variant==='elite'?4:3;p.levels[p.f===0?1:p.f===5?2:p.f===4?5:p.f===3?4:0]=variant==='elite'?4:3;
        p.g=100;p.path=p.pathPlan;p.faith=variant==='elite'?3:2;p.div=variant==='elite'?[true,true,true]:[true,false,false];p.ult=variant==='elite';
      }
    }
    let bar5=null,phase3=null;
    while(g.time<900&&g.winner<0){
      if(variant==='gods'&&g.ticks%20===0){testUltimate(g,0);testUltimate(g,1);}
      ai(g,0);ai(g,1);tick(g,false);g.fx.length=0;
      if(bar5===null&&g.time>=300)bar5=g.bar;
      if(phase3===null&&g.time>=180)phase3=g.bar;
      if(!Number.isFinite(g.bar+g.ps[0].g+g.ps[1].g))throw Error('invalid simulation');
    }
    let players=g.ps.map(p=>({f:p.f,policy:p.policy,pathPlan:p.pathPlan,path:p.path,faith:p.faith,g:p.g,bonus:p.bonus,kills:p.kills,passed:p.passed,levels:p.levels,div:p.div,ult:p.ult,spawnN:p.spawnN,spawnTime:p.spawnTime,spawnLvl:p.spawnLvl,deadN:p.deadN,killsBy:p.killsBy,passN:p.passN,spend:p.spend,purchase:p.purchase,unlockAt:p.unlockAt,spells:p.spells,summons:p.summons,godTest:p.godTest}));
    rows.push({a,b,i,j,k,side,variant,time:g.time,winner:g.winner,bar:g.bar,bar5:bar5??g.bar,bar3:phase3??g.bar,players});
    if(++done%15===0)send({progress:15});
  }
  if(done%15)send({progress:done%15});
  send({rows});
}

function testUltimate(g,s){
  let p=g.ps[s];if(!p.godTest||g.time<45||p.g<(typeof spellCost==='function'?spellCost(p.f,1):(typeof ultimateCost==='undefined'?100:ultimateCost))||p.cd[1]>0)return;
  let own=g.units.filter(u=>u.s===s&&u.hp>0),en=g.units.filter(u=>u.s!==s&&u.hp>0);
  let threatened=new Set(en.map(u=>u.lane)),ownLanes=new Set(own.map(u=>u.lane));
  let should=[threatened.size>=4,p.fallen.filter(v=>g.time-v.at<90).length>=5,threatened.size>=3,own.filter(u=>en.some(v=>v.lane===u.lane)).length>=5,own.filter(u=>!u.summoned).length>=6,en.length>=7][p.f];
  if(should)cast(g,s,1);
}
