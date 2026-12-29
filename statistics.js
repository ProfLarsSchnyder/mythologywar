// One record per match so two browser tabs cannot overwrite each other's results.
const recordPrefix = "mythologywar.game.v1.";
const recordedGames = new WeakSet();
let recordError = false;

function saveResult(game, online) {
  if (game.watch || ![0,1].includes(game.winner) || recordedGames.has(game)) return;
  const [p,q] = game.ps;
  const stats = p.matchStats;
  const record = {
    date: Date.now(), mode: online ? 2 : 1,
    opponent: online ? cleanName(online.peer?.name) : strengths[game.level],
    own: p.f, enemy: q.f, win: game.winner === 0, time: floor(game.time),
    kills: p.kills, breaches: p.passed, damage: round(stats.damage),
    trained: resultSum(stats.trained), favor: round(earned(stats))
  };
  try {
    localStorage.setItem(recordPrefix + record.date + "." + Math.random().toString(36).slice(2), JSON.stringify(record));
    recordedGames.add(game);
    recordError = false;
  } catch {
    recordError = true;
  }
}

function savedResults() {
  const rows = [];
  try {
    for (let i=0; i<localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(recordPrefix)) continue;
      try {
        const r = JSON.parse(localStorage.getItem(key));
        if (![1,2].includes(r.mode) || typeof r.win !== "boolean" ||
          ![r.own,r.enemy].every(f=>Number.isInteger(f) && factions[f]) ||
          ![r.date,r.time,r.kills,r.breaches,r.damage,r.trained,r.favor].every(n=>Number.isSafeInteger(n)&&n>=0)) continue;
        r.opponent = cleanName(r.opponent);
        rows.push(r);
      } catch { /* Ignore individual damaged entries. */ }
    }
  } catch { recordError = true; }
  return rows.sort((a,b)=>b.date-a.date);
}

const recordOpponent = r => r.mode === 1 ? "KI · "+r.opponent : r.opponent || "Online";
function statistics(mode=0, page=0) {
  panel = "statistics";
  const rows = savedResults().filter(r=>!mode || r.mode===mode);
  const wins = rows.filter(r=>r.win).length;
  const rate = (w,n) => n ? fmt(round(1000*w/n)/10)+" %" : "–";
  const total = key => rows.reduce((sum,r)=>sum+r[key],0);
  const pages = max(1,ceil(rows.length/7));
  page = clamp(page,0,pages-1);
  const summaries = [
    ["Partien",rows.length],["Siege",wins],["Niederlagen",rows.length-wins],
    ["Siegquote",rate(wins,rows.length)],["Ø Dauer",rows.length?clock(total("time")/rows.length):"–"]
  ];
  const byCiv = factions.map((name,f)=>{
    const games=rows.filter(r=>r.own===f);
    const won=games.filter(r=>r.win).length;
    return '<tr><td><div class="row">'+badge(f)+name+'</div></td><td>'+games.length+'</td><td>'+won+'</td><td>'+rate(won,games.length)+'</td></tr>';
  }).join("");
  const history = rows.slice(page*7,page*7+7).map(r=>
    '<tr><td>'+new Date(r.date).toLocaleString("de-CH",{day:"2-digit",month:"2-digit",year:"2-digit",hour:"2-digit",minute:"2-digit"})+
    '</td><td class="'+(r.win?"result-blue":"result-red")+'">'+(r.win?"Sieg":"Niederlage")+
    '</td><td>'+factions[r.own]+'</td><td>'+recordOpponent(r)+'<small>'+factions[r.enemy]+
    '</small></td><td>'+clock(r.time)+'</td><td>'+r.kills+'</td><td>'+r.breaches+'</td></tr>'
  ).join("");
  show('<div class="chronicle"><div class="row between"><div><div class="label">Mythology War</div><h2>Statistik</h2></div>'+
    ["Alle","Gegen KI","Online"].map((label,i)=>btn("records:"+i+":0",label,mode===i?"selected":"")).join("")+
    btn("close","Zurück ×")+'</div><div class="totals">'+summaries.map(([label,n])=>'<div>'+label+'<b>'+n+'</b></div>').join("")+
    '</div><div class="chronicle-body"><div><h3>Deine Völker</h3><table><thead><tr><th>Volk</th><th>Spiele</th><th>Siege</th><th>Quote</th></tr></thead><tbody>'+byCiv+
    '</tbody></table></div><div><h3>Spielverlauf</h3>'+(rows.length?
    '<table><thead><tr><th>Datum</th><th>Ergebnis</th><th>Dein Volk</th><th>Gegner</th><th>Dauer</th><th>Besiegt</th><th>Durchbrüche</th></tr></thead><tbody>'+history+
    '</tbody></table>':'<p>Hier erscheinen deine abgeschlossenen Partien '+(["gegen die KI und online.","gegen die KI.","im Multiplayer."][mode])+'</p>')+
    (pages>1?'<div class="row center">'+btn("records:"+mode+":"+(page-1),"‹ Neuer","",!page)+
    (page+1)+" / "+pages+btn("records:"+mode+":"+(page+1),"Älter ›","",page+1>=pages)+'</div>':"")+
    '</div></div><div class="row between"><small>'+(recordError?"Speichern fehlgeschlagen. Prüfe den Browserspeicher.":"Nur in diesem Browser gespeichert. Abbrüche und KI gegen KI zählen nicht.")+
    '</small>'+btn("exportRecords:"+mode,"CSV herunterladen","",!rows.length)+'</div></div>');
}

function exportRecords(mode) {
  const lines = [["Datum","Modus","Gegner","Dein Volk","Gegnervolk","Ergebnis","Dauer in Sekunden","Ausgebildet","Besiegte Gegner","Durchbrüche","Schaden","Gunst"]];
  for (const r of savedResults()) {
    if (mode && r.mode!==mode) continue;
    lines.push([new Date(r.date).toISOString(),r.mode===1?"KI":"Online",r.opponent.replace(/^-/,"'-"),factions[r.own],factions[r.enemy],r.win?"Sieg":"Niederlage",r.time,r.trained,r.kills,r.breaches,r.damage,r.favor]);
  }
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob(["\uFEFF"+lines.map(row=>row.join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"}));
  a.download="Mythology-War-"+["Alle","KI","Online"][mode]+".csv";
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
