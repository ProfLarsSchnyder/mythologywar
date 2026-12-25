const fs=require('fs');
const names=[["Myrmidone","Hoplit","Kretischer Bogenschütze","Olympischer Läufer","Hetairoi","Spartaner","Minotaurus","Medusa","Zyklop","Hydra"],["Chepeschkrieger","Nilwache","Nubischer Bogenschütze","Grabräuber","Streitwagen","Pharaonenwache","Mumie","Selkets Wächter","Anubiskrieger","Sphinx"],["Wikinger","Speerwache","Nordischer Jäger","Räuber","Nordischer Reiter","Berserker","Troll","Walküre","Frostriese","Fenrir"],["Samurai","Yari-Ashigaru","Yumi-Schütze","Shinobi","Samurai-Reiter","Kanabō-Krieger","Kappa","Kitsune","Oni","Ryū"],["Macuahuitl-Krieger","Tempelwache","Dschungelschütze","Goldjäger","Jaguarläufer","Adlerkrieger","Ahuizotl","Tzitzimitl","Tzinacantli","Quetzalcoatl"],["Clan-Krieger","Stammeswache","Waldläufer","Kundschafter","Clan-Reiter","Clanwächter","Púca","Banshee","Dullahan","Baumgeist"]].flat();
const round=x=>Math.round(x*1000)/10;
function summarize(path){
 const d=JSON.parse(fs.readFileSync(path)),t=Array.from({length:60},()=>Array.from({length:2},()=>Array.from({length:3},()=>({w:0,n:0,k:0,p:0,trained:0,matchups:Array.from({length:60},()=>[0,0])}))));
 for(const [a,b,l,m,side,w,time,pa,pb,ka,kb,ta,tb,sa,sb,bar] of d.rows){
  for(const [x,y,win,p,k,tr] of [[a,b,w,pa,ka,ta],[b,a,1-w,pb,kb,tb]]){
   let z=t[x][m][l/2];z.w+=win;z.n++;z.k+=k;z.p+=p;z.trained+=tr;z.matchups[y][0]+=win;z.matchups[y][1]++;
  }
 }
 return {tests:d.rows.length,seconds:d.seconds,simHours:d.rows.reduce((n,r)=>n+r[6],0)/3600,units:t.map((m,i)=>({id:i,name:names[i],duel:m[0].map(x=>({n:x.n,win:round(x.w/x.n),killsPer:x.k/x.trained,passRate:round(x.p/x.trained)})),wave:m[1].map(x=>({n:x.n,win:round(x.w/x.n),killsPer:x.k/x.trained,passRate:round(x.p/x.trained),matchups:x.matchups.map(([w,n])=>n?round(w/n):null)}))}))};
}
const paths=process.argv.slice(2),data=paths.map(summarize);fs.writeFileSync('unit-summary.json',JSON.stringify({method:'All 60 trained unit variants against all other variants, 2 mirrored positions per pairing, levels 0/II/IV, 1v1 and equal 60s production waves. Duel starts at 350 and 650; wave starts at each gate; no manual commands, no additional production, no divine casts. At IV passive upgraded. Outcome based on breakthrough first, surviving force second. Not a full match.',data}));
for(let i=0;i<60;i++){if(i%10<6&&i>=10)continue;console.log(names[i],data.map(d=>d.units[i].duel.map(u=>u.win).join('/')+' | '+d.units[i].wave.map(u=>u.win).join('/')).join(' -> '));}
