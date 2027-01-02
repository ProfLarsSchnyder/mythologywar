const $ = (id) => document.getElementById(id),
  app = $("app"),
  overlay = $("overlay"),
  field = $("field"),
  ctx = field.getContext("2d");
let G = null,
  picks = [0, 1],
  choices = picks.slice(),
  difficulty = 1,
  art = {},
  sprites = [],
  thumbs = [],
  panel = "",
  index = 0,
  who = 0,
  scale = 1,
  toastTimer,
  lastHud = "",
  audio,
  sound = true,
  acc = 0,
  previous = 0;
const roman = ["", "I", "II", "III", "IV"],
  clock = (n) =>
    String(floor(n / 60)).padStart(2, "0") +
    ":" +
    String(floor(n % 60)).padStart(2, "0");
function size() {
  scale = min(innerWidth / 1600, innerHeight / 900);
  app.style.transform = "scale(" + scale + ")";
  app.style.left = (innerWidth - 1600 * scale) / 2 + "px";
  app.style.top = (innerHeight - 900 * scale) / 2 + "px";
}
onresize = size;
size();
function beep(freq = 455, len = 0.08, vol = 0.027, type = "sine") {
  if (!sound || !audio) return;
  let o = audio.createOscillator(),
    v = audio.createGain(),
    t = audio.currentTime;
  o.type = type;
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(max(20, freq * 0.55), t + len);
  v.gain.value = vol;
  v.gain.exponentialRampToValueAtTime(0.00001, t + len);
  o.connect(v);
  v.connect(audio.destination);
  o.start();
  o.stop(t + len);
}
const btn = (action, html, cl = "", disabled = false, attr = "") =>
  '<button class="' +
  cl +
  '" data-act="' +
  action +
  '" ' +
  (disabled ? "disabled" : "") +
  " " +
  attr +
  ">" +
  html +
  "</button>";
let portraits = [];
// Shared silhouettes keep small pennants and full crests independent of emoji fonts.
const crestPaths = [
  "M10 55 Q6 5 54 7 Q79 9 92 31 L79 38 Q61 10 32 32 Q20 42 20 60Z M24 63 V50 Q38 15 68 33 Q80 40 80 55 L61 49 69 71 60 68 52 52 40 51 60 64 52 92 31 76 31 54Z",
  "M45 41C7 -6 93 -6 55 41L83 38V51L55 48L58 91H42L45 48L17 51V38ZM50 34C74 4 26 4 50 34Z",
  // Six branches of ice
  "M45 6H55V19L65 10L71 17L55 31V44H45V31L29 17L35 10L45 19Z",
  // Rising sun
  "M50 4L57 21L50 24L43 21Z",
  // Stepped sun stone
  "M42 6H58V17H70V29H81V41H94V59H81V71H70V83H58V94H42V83H30V71H19V59H6V41H19V29H30V17H42ZM50 23L23 50L50 77L77 50ZM50 36L64 50L50 64L36 50Z",
  "M45 52C43 40 21 31 30 16Q38 4 50 15Q62 4 70 16C79 31 57 40 55 52C69 41 91 31 92 54Q92 64 81 67Q82 83 65 78Q55 74 54 61Q55 80 65 90H42Q49 77 46 61Q45 74 35 78Q18 83 19 67Q8 64 8 54C9 31 31 41 45 52Z",
  "M17 85Q45 77 45 60C16 58 14 17 48 13C95 6 102 74 56 86Q78 69 77 46C76 17 35 15 34 40C34 52 49 54 53 45C43 46 40 32 53 31C78 30 69 82 17 85Z",
  "M50 6L60 33L54 29V46Q78 45 73 26L66 30L76 11Q99 49 54 54V65L62 69L54 73V92H46V73L38 69L46 65V54Q1 49 24 11L34 30L27 26Q22 45 46 46V29L40 33Z",
];
crestPaths.push("M50 1 L59 30 85 15 70 41 99 50 70 59 85 85 59 70 50 99 41 70 15 85 30 59 1 50 30 41 15 15 41 30Z");
const crestColors = ["#2862a7","#aa4824","#397497","#b72e46","#148079","#448633","#106c72","#763ba1","#153f87"];
function crestParts(f, drawPart) {
  const count = f === 2 ? 6 : f === 3 ? 12 : 1;
  for (let i = 0; i < count; i++) drawPart(crestPaths[f], i * 360 / count);
  if (count > 1) {
    const r = f === 2 ? 11 : 21;
    drawPart(`M${50-r} 50a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`, 0);
  }
}
function badge(f) {
  let paths = "";
  crestParts(f, (d, angle) => {
    paths += `<path transform="rotate(${angle} 50 50)" d="${d}"/>`;
  });
  return `<div class="emblem" style="background:radial-gradient(${crestColors[f]},#081124 88%)"><svg aria-hidden="true" viewBox="0 0 100 100" fill="#ffe091" fill-rule="evenodd">${paths}</svg></div>`;
}
function toast(msg) {
  clearTimeout(toastTimer);
  $("toast").textContent = msg;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => ($("toast").hidden = true), 2250);
}
const titleScenes = [
  "azteken",
  "griechen",
  "aegypter",
  "nordmaenner",
  "japaner",
  "kelten",
  "maori",
  "india",
  "sumer",
];
const titleHour = 3600000;
const firstTitleHour = Date.UTC(2026, 11, 26, 16);
let titleTimer,
  titleRequest = 0;
function refreshTitleScene() {
  clearTimeout(titleTimer);
  const menu = $("menu");
  const request = ++titleRequest;
  if (menu.hidden || document.hidden) return;
  const now = Date.now();
  const hour = Math.floor((now - firstTitleHour) / titleHour);
  const scene = picks.includes(8)&&screenMode==="setup" ? "sumer" : titleScenes[Math.max(0, hour) % titleScenes.length];
  titleTimer = setTimeout(refreshTitleScene, titleHour - (now % titleHour));
  if (menu.dataset.scene === scene) return;
  const picture = new Image();
  picture.onload = () => {
    if (request !== titleRequest) return;
    menu.style.backgroundImage = 'url("' + picture.src + '")';
    menu.dataset.scene = scene;
  };
  picture.onerror = () => {
    if (request === titleRequest && !menu.dataset.scene)
      menu.style.backgroundImage = "url(" + files.hero + ")";
  };
  picture.src =
    scene === "maori" || scene === "india" || scene==="sumer"
      ? files[scene]
      : "titles/" + scene + ".webp";
}
document.addEventListener("visibilitychange", refreshTitleScene);
window.addEventListener("pageshow", refreshTitleScene);

let countdown = null;
function beginCountdown() {
  if (countdown) return;
  G = null;
  closePanel();
  $("battle").hidden = true;
  $("toast").hidden = true;
  const menu = $("menu");
  menu.hidden = false;
  menu.classList.add("counting");
  menu.innerHTML =
    '<div id="countdown" role="timer" aria-label="Schlacht beginnt"><svg viewBox="0 0 144 144" aria-hidden="true"><circle cx="72" cy="72" r="68"/><circle cx="72" cy="72" r="62" pathLength="100" stroke-dasharray="100"/></svg><strong>5</strong></div>';
  refreshTitleScene();
  countdown = { left: 5000, last: performance.now(), digit: 5 };
}
function countFrame(now) {
  const c = countdown;
  if (!c || document.hidden) return;
  if(mp?.stalled){c.last=now;return}
  c.left -= max(0, now - c.last);
  c.last = max(now, c.last);
  if (c.left <= 0) {
    if(mp&&!mp.host){c.left=1;return}
    countdown = null;
    $("menu").classList.remove("counting");
    start();
    return;
  }
  const digit = ceil(c.left / 1000);
  if (c.digit !== digit) {
    c.digit = digit;
    $("countdown").querySelector("strong").textContent = digit;
    beep(330, 0.06, 0.016);
  }
  $("countdown").querySelector("circle:last-child").style.strokeDashoffset =
    100 - c.left / 50;
}
let watch=false, leftLevel=1, viewSide=1, pace=1;
const strengths=["Leicht","Normal","Schwer"];
const selectedVersions = [0, 0];
function aiSetup(side) {
  const ur=picks[side]===8, version = selectedVersions[side], hard = !ur&&aiVersions[version].hard;
  const level = side ? difficulty : leftLevel;
  const label = watch ? (side ? "KI rechts" : "KI links") : "KI-Version";
  return '<section class="botSetup"><label class="label" for="bot'+side+'">'+label+'</label>'+
    (ur?'<select disabled id="bot'+side+'"><option>Uruk · Sumerer</option></select>':'<select id="bot'+side+'" data-bot="'+side+'">'+aiVersions.map((v,j)=>
      '<option value="'+j+'"'+(j===version?' selected':'')+'>'+v.name+(v.hard?' · Schwer':'')+'</option>'
    ).join('')+'</select>')+
    '<div class="choice" role="group" aria-label="Stärke · '+label+'">'+strengths.map((v,j)=>
      btn((side?"dif:":"left:")+j,v,j===level?"selected":"",!!hard && j!==2,'aria-pressed="'+(j===level)+'"')
    ).join("")+"</div></section>";
}
document.addEventListener("change",e=>{
  const select=e.target;
  if(!select.matches("select[data-bot]"))return;
  const side=+select.dataset.bot, version=+select.value;
  selectedVersions[side]=version;
  if(aiVersions[version].hard){
    if(side)difficulty=2;
    else leftLevel=2;
  }
  home();
  $(select.id).focus({preventScroll:true});
});
function botLabel(side) {
  const profile=G.ps[side].f===8?{name:"Uruk"}:aiVersions[G.aiVersions?.[side]];
  return (profile ? profile.name+" · " : "")+strengths[side?G.level:G.leftLevel];
}
function watchPanel(side){
  viewSide=side;
  opponentPage();
}
function watchHud(){
  for(const [s,p] of G.ps.entries()){
    const duration=productionTime(p,p.t);
    setLabel("train"+s,names[p.f][p.t]+" · "+fmt(duration)+" s");
    setLabel("info"+s, floor(p.g)+" ☀   ·   "+p.kills+" Abschüsse   ·   "+G.units.filter(u=>u.s===s&&live(u)&&!isWall(u)).length+" im Feld");
    $("fill"+s).style.width=min(100,100*(p.productionTicks/tickRate+acc)/duration)+"%";
  }
}
let screenMode = "main";
function mainMenu() {
  screenMode = "main";
  watch = false;
  home();
}
function menuTools() {
  return '<div id="utility" class="row">' +
    btn("help", "Anleitung") + btn("sound", sound ? "Ton an" : "Ton aus") +
    btn("full", "⛶", "", false, 'aria-label="Vollbild"') + '</div>';
}
function titleMark() {
  return '<div id="logo"><h1>Mythology<br><span>War</span></h1><div class="label rule">Duell der Götter</div></div>';
}
function modeMenu() {
  const soon = '<small>In Planung</small>';
  return menuTools() + titleMark() +
    '<nav id="modes" aria-label="Spielmodus">' +
    btn("solo", "Einzelspieler", "gold") +
    btn("online", "Multiplayer") +
    btn("campaign", "Kampagne" + soon, "", true) +
    btn("spectator", "KI gegen KI") +
    btn("records:0:0","Statistik") +
    '</nav>';
}
function home() {
  countdown = null;
  $("menu").classList.remove("counting");
  G = null;
  panel = "";
  overlay.hidden = true;
  $("battle").hidden = true;
  $("menu").hidden = false;
  $("toast").hidden = true;
  refreshTitleScene();
  $("menu").classList.toggle("landing", screenMode === "main");
  if (screenMode === "main") {
    $("menu").innerHTML = modeMenu();
    return;
  }
  $("menu").innerHTML =
    '<div id="returnMenu">' + btn("main", "‹ Hauptmenü") + '</div>' +
    menuTools() + titleMark() +
    picks
      .map(
        (f, i) =>
          '<section class="pick steel ' +
          (i ? "ai" : "mine") +
          '"><div class="row">' +
          (f < 0 ? '<span class="emblem">?</span>' : badge(f)) +
          '<div><div class="label">' +
          (watch ? (i?"KI · Rechts":"KI · Links") : i ? "Gegner · KI" : "Dein Volk") +
          "</div><h2>" +
          (f < 0
            ? 'Zufall</h2></div></div><p class="desc">Bei jedem Spielstart wird eines der neun Völker ausgelost.'
            : factions[f] + '</h2></div><img class="portrait" alt="" src="' +
              portraits[f] + '"></div><p class="desc"><b>' +
              gods[f] + "</b> · " + civDescriptions[f]) +
          '</p><div class="choice">' +
          factions
            .map((v, j) =>
              btn("pick:" + i + ":" + j, v, j === f ? "selected" : ""),
            )
            .join("") +
          "</div>" +
          '<div class="pickActions">' +
          btn("pick:" + i + ":-1", "⚄ Zufall", f < 0 ? "selected" : "", false, 'aria-pressed="' + (f < 0) + '"') +
          btn("inspect:" + i, "Einheiten, Gott und Boni   ›", "details", f < 0) +
          "</div>" +
          "</section>",
      )
      .join("") +
    '<div id="play" class="'+(watch?'duel':'solo')+'">'+
    (watch ? aiSetup(0) : '<div class="rule vs">VS</div>')+aiSetup(1)+
    btn("start",watch?"Duell ansehen":"Schlacht starten","gold")+
    '</div><div id="hint">'+(watch?"Beide KIs spielen selbständig. Wähle im Duell ein Volk für seine Upgrades.":"Sieben Linien · Bringe deine Truppen auf die andere Seite und erobere 100 % des Balkens.")+"</div>";
}
function card(p, t, l, current = false, preview = false, action = "unit") {
  const f = p.f,
    lock = l < 0 && !preview;
  return btn(
    action + ":" + t,
    '<img alt="" draggable="false" src="' +
      thumbs[f * 10 + t] +
      '"><span class="hot">' +
      (t===10?"I":(t+1)%10) +
      '</span><span class="rank">' +
      (t===10?(p.goddess?"Im Feld":"✦"):lock
        ? '<i class="lockmark"></i> ' + unlockCost(p, t) + " ☀"
        : "◆".repeat(max(l, 0)) + "◇".repeat(4 - max(0, l))) +
      "</span>",
    "card " + (f===8?"urCard ":"") + (current ? "current " : "") + (lock ? "lock" : ""),
    t===10&&p.goddess,
    'aria-label="' + names[f][t] + '" data-unit="' + t + '"',
  );
}
function start() {
  G = null;
  closePanel();
  if(mp)mp.playing=true;
  choices = mp ? mp.chosen : picks.map(f => f < 0 ? floor(Math.random() * factions.length) : f);
  G = match(...choices, difficulty);
  if(!mp) G.aiVersions = watch ? selectedVersions.slice() : [null,selectedVersions[1]];
  G.watch=watch; G.leftLevel=leftLevel; pace=1; viewSide=1;
  $("spectate")?.remove();
  $("hud").classList.toggle("watching",watch);
  if(watch){
    const box=document.createElement("div"); box.id="spectate";
    const team=s=>'<button class="team" data-act="view:'+s+'"><strong>'+factions[G.ps[s].f]+' · '+botLabel(s)+'  ›</strong><span id="info'+s+'"></span><div class="track"><i id="fill'+s+'"></i><span id="train'+s+'"></span></div></button>';
    box.innerHTML=team(0)+'<div class="watchControls"><div class="label">KI gegen KI</div><div class="row">'+[1,2,4,8].map(n=>btn("pace:"+n,n+"×",n===1?"selected":"")).join("")+'</div>'+btn("pause","Pause · Menü")+'</div>'+team(1);
    $("hud").append(box);
  }
  landscape();
  lastHud = "";
  acc = 0;
  previous = performance.now();
  $("menu").hidden = true;
  $("battle").hidden = false;
  let f = choices[0],
    b = choices[1];
  $("battle").classList.toggle("reverse", f === 1 && b === 0);
  $("top").innerHTML =
    '<div class="row">' +
    badge(f) +
    factions[f] +
    '</div><div id="time"></div><div id="meter"><i id="blue"></i><strong id="mine"></strong><strong id="foe"></strong></div><div class="row">' +
    btn(
      "opponent",
      '<span class="enemy-name"><span>' +
        factions[b] +
        '</span><small id="enemyFaith"></small></span>' +
        badge(b),
      "enemy-info",
      false,
      'title="Gegnerübersicht (B)" aria-label="Gegnerübersicht öffnen"',
    ) +
    btn("pause", mp?"Menü":"II", "", false, 'aria-label="Menü"') +
    "</div>";
  $("bank").innerHTML =
    '<div class="row center"><span class="sun">☀</span><div><b id="favor"></b><div class="label">Gunst</div></div></div><button id="income" data-act="faith" title="Gunst ausbauen (G)"></button><button id="training" data-act="training" title="Kaserne öffnen (K)"></button><div class="row center" style="margin-top:4px">' +
    btn("help", "?", "", false, 'aria-label="Anleitung" title="Anleitung"') +
    btn("pause", "Menü") +
    "</div>";
  $("spells").innerHTML = [0, 1]
    .map((k) =>
      btn(
        "power:" + k,
        '<i id="orb' +
          k +
          '" data-key="' +
          (k ? "E" : "Q") +
          '"></i>' +
          "<span>" +
          powers[f][k + 1] +
          "</span>" +
          '<b id="status' +
          k +
          '"></b>',
        "spell",
        false,
        'data-power="' + k + '"',
      ),
    )
    .join("");
  for (let k of [0, 1]) {
    let e = $("orb" + k);
    e.style.backgroundImage = "url(" + spellIcons[2 * f + k] + ")";
    e.style.backgroundSize = "cover";
  }
  hud();
  draw();
  if(!watch) toast("W / S oder Klick für die Linie  ·  1 bis 0 für die Einheit");
  beep(330, 0.5);
}
function setLabel(id, value) {
  const el = $(id),
    s = String(value);
  if (el.textContent !== s) el.textContent = s;
}
function hud() {
  let p = G.ps[0],
    t = p.t,
    ft = productionTime(p, t);
  setLabel("favor", floor(p.g + 1e-6));
  setLabel("training", "Kaserne " + p.barracks + "/10 · K");
  $("training").classList.toggle("affordable", p.g >= barracksPrice(p));
  setLabel(
    "income",
    (p.f === 7
      ? "Gunstwege"
      : p.path < 0
        ? "Ausbau"
        : paths[p.path] + " " + p.faith) +
      " · +" +
      fmt(income(p)) +
      "/s",
  );
  const enemy = G.ps[1];
  setLabel(
    "enemyFaith",
    (enemy.f === 7
      ? "Gunstwege"
      : enemy.path < 0
        ? "Kein Gunstweg"
        : paths[enemy.path] + " " + enemy.faith) + " · Infos ▸",
  );
  setLabel(
    "time",
    clock(G.time) +
      " · Durchbruch " + (G.time<300?60:100*breakthroughMultiplier(G.time))+" %",
  );
  $("blue").style.width = G.bar + "%";
  $("mine").classList.toggle("edge", G.bar < 10);
  $("foe").classList.toggle("edge", G.bar > 90);
  setLabel("mine", fmt(G.bar) + " %");
  setLabel("foe", fmt(100 - G.bar) + " %");
  if(G.watch) return watchHud();
  let produced = min(ft, p.productionTicks / tickRate + acc);
  $("progress").style.transform = "scaleX(" + produced / ft + ")";
  setLabel(
    "production",
    names[p.f][t] +
      "   ·   " +
      (floor(produced * 10 + 1e-7) / 10).toFixed(1).replace(".", ",") +
      " / " +
      fmt(ft) +
      " s" +
      (p.f === 7 ? "   ·   Samsara −" + samsara(p) + " %" : ""),
  );
  let key = [t, p.gateCount, p.goddess, ...p.levels].join(":");
  if (key !== lastHud) {
    lastHud = key;
    $("tooltip").hidden = true;
    $("roster").innerHTML = (p.gateCount===7?[...p.levels,0]:p.levels)
      .map((l, i) => card(p, i, l, t === i))
      .join("");
  }
  for (let i = 0; i < 2; i++) {
    let txt =
      i && !p.ult
        ? "Freischalten"
        : p.cd[i] > 0
          ? ceil(p.cd[i]) + " s"
          : i === 0
            ? "Bereit · gratis"
            : spellCost(p.f, i) + " ☀";
    setLabel(
      "status" + i,
      p.f===8&&i&&p.ult&&!p.gates?"Kein Tor":p.f === 1 && !i
        ? !p.fallen.length && !p.cd[i]
          ? "Keine Gerippe"
          : p.fallen.length +
            " ☠ · " +
            (p.cd[i] ? ceil(p.cd[i]) + " s" : "Bereit")
        : txt,
    );
    $("orb" + i).parentElement.classList.toggle(
      "cool",
      !!p.cd[i] || (p.f===8&&i&&!p.gates) ||
        (i && !p.ult) ||
        p.g < spellCost(p.f, i) ||
        (p.f === 1 && !i && !p.fallen.length),
    );
  }
}
function show(body, small = false) {
  document.activeElement.blur();
  $("tooltip").hidden = true;
  $("toast").hidden = true;
  if(sessionLive())body=body.replaceAll("Partie pausiert",mp.paused?"Partie pausiert":"Online · Schlacht läuft")
    .replace("Während du ein Menü liest, ruht die Schlacht.","Online läuft die Schlacht bei offenen Menüs weiter.")
    .replace("Esc oder die Leertaste pausiert die Schlacht.","Mit Esc kannst du eine gemeinsame Pause anfragen.");
  overlay.innerHTML =
    '<section class="steel ' +
    (small ? "small" : "") +
    '">' +
    body +
    "</section>";
  overlay.hidden = false;
}
function closePanel() {
  panel = "";
  previous = performance.now();
  overlay.hidden = true;
  $("tooltip").hidden = true;
  overlay.innerHTML = "";
  if (G) hud();
}
const handbook = [
  ["Spielstart", "So gewinnst du die Schlacht", [
    ["Wähle dein Volk", "Öffne Einzelspieler und wähle für beide Seiten ein Volk oder Zufall. Unter «Einheiten, Gott und Boni» kannst du die Fähigkeiten vor dem Start vergleichen."],
    ["Besetze eine Linie", "Du startest links. Wähle mit W oder S eine der sieben Linien und mit den Zahlen 1 bis 0 eine Einheit. Deine Truppen marschieren und kämpfen selbständig."],
    ["Verschiebe die Front", "Jede Seite beginnt bei 50 %. Erreicht eine Einheit den gegnerischen Rand, verschiebt sie den Balken zu deinen Gunsten. Bei 100 % gewinnst du."],
    ["Nutze die Spielzeit", "Bis Minute 5 zählen reguläre Durchbrüche 60 %, dann 100 %. Ab Minute 10 zählen reguläre Durchbrüche doppelt, ab Minute 20 dreifach. Danach steigt der Faktor alle fünf Minuten um eins. Der Multiplikator erhöht die Gunst pro Durchbruch nicht."],
  ]],
  ["Produktion", "Wann und wo erscheint die nächste Einheit?", [
    ["Eine gemeinsame Produktion", "Du bildest immer einen Einheitentyp aus. Sobald der Balken voll ist, erscheint die Einheit auf der gerade gewählten Linie. Die nächste Ausbildung startet automatisch."],
    ["Wechsle im richtigen Moment", "Die verstrichene Zeit bleibt beim Wechsel erhalten. Hast du schon 5 Sekunden gesammelt und wählst eine Einheit mit 4 Sekunden Produktionszeit, erscheint sofort eine Einheit. Die Produktion beginnt wieder bei null."],
    ["Verteidige offene Linien", "Ein Gegner läuft an deiner Front vorbei? Wechsle auf seine Linie und wähle eine Einheit, die rechtzeitig fertig wird. Bereits entsandte Truppen bleiben auf ihrer Linie."],
    ["Schütze deine Fernkämpfer", "Schicke zuerst einen Nahkämpfer los. Fernkämpfer halten hinter ihm Abstand. Unterstützer laufen ohne Begleitung weiter und folgen wieder, sobald ein Kämpfer sie überholt."],
  ]],
  ["Kampfwerte", "So liest du eine Einheitenkarte", [
    ["Lebenspunkte und Schaden", "LP sind Lebenspunkte. Bei 0 LP fällt die Einheit. Der angezeigte Schaden gilt pro normalem Treffer vor Schutz und Boni. Ein Schild fängt Schaden ab, bevor Lebenspunkte verloren gehen."],
    ["Nahschutz und Fernschutz", "Nahschutz verringert Nahkampftreffer, Fernschutz verringert Fernkampftreffer. Bei 30 % Fernschutz verursacht ein Pfeil mit 100 Schaden noch 70 Schaden, sofern keine weiteren Effekte wirken."],
    ["Angriffstempo", "Die Karte zeigt Angriffe pro Sekunde. 0,5 bedeutet einen Angriff alle 2 Sekunden. 1,25 bedeutet einen Angriff alle 0,8 Sekunden."],
    ["Kampfeffekte", "Ein blauer Schild zeigt einen abgewehrten Treffer. Beim Ausweichen bleibt ein türkisfarbenes Nachbild zurück. Goldene Funken zeigen Bonustreffer. Der Ring um ein Mal zeigt seine Restzeit."],
    ["Laufzeit und Reichweite", "Die Laufzeit gilt für das ganze Feld ohne Kampf oder Tempoeffekte. Eine Linie ist 1’000 Schritte lang. Reichweite und Radius verwenden dieselbe Skala. Benachbarte Linien liegen 100 Schritte auseinander."],
  ]],
  ["Konter", "Welche Einheit hilft gegen wen?", [
    ["Schwert gegen Speer", "Schwertkämpfer verursachen gegen Speerkämpfer 80 % mehr Schaden. Ihr Fernschutz halbiert zudem den Grundschaden gewöhnlicher Pfeile."],
    ["Speer gegen Kavallerie", "Speerkämpfer stoppen den Ansturmbonus und verursachen gegen Reiter 150 % mehr Schaden. Stelle sie auf die Linie der angreifenden Reiter."],
    ["Bogen gegen schwere Infanterie", "Bogenschützen verursachen gegen schwere Infanterie doppelten Schaden. Eine eigene Front verschafft ihnen Zeit für weitere Schüsse."],
    ["Schwere Infanterie gegen Kreaturen", "Schwere Infanterie verursacht gegen Kreaturen 30 % mehr Schaden. Auf freien Linien kann ein schneller Plünderer stattdessen früh durchbrechen und Gunst verdienen."],
  ]],
  ["Gunst", "Wie finanzierst du deine Armee?", [
    ["Deine Einnahmen", "Du startest mit 30 Gunst und erhältst jede Sekunde 1 Gunst. Ein Abschuss bringt normalerweise 3 Gunst für eine Basiseinheit oder 7 für eine Kreatur. Ein regulärer Durchbruch bringt mindestens 5 Gunst."],
    ["Wähle mit G einen Weg", "Der erste Kauf eines Wegs legt deinen Gunstweg für die Partie fest. Jeder Weg hat zehn Stufen. Nur die Inder können alle drei Wege gleichzeitig ausbauen."],
    ["Kaserne", "K öffnet die Kaserne. Jede der zehn Stufen verkürzt die Ausbildung um 3 % für Basiseinheiten und 2 % für Kreaturen. Dein Gunstweg bleibt frei wählbar."],
    ["Tempel oder Tribut", "Der Tempel liefert je Stufe 0,25 Gunst pro Sekunde. Tribut bringt je Stufe 7 zusätzliche Gunst pro regulärem Durchbruch, bei Plünderern 3,5."],
    ["Opfergabe", "Jede Stufe bringt 2 zusätzliche Gunst pro besiegter regulärer Einheit. Beschworene Einheiten lösen diesen Bonus nicht aus."],
  ]],
  ["Upgrades", "Einheiten und Götterkräfte ausbauen", [
    ["Freischalten", "Öffne mit U die Einheitenkarten. Ein Schloss zeigt den Preis für die Freischaltung. Jede freigeschaltete Kreatur verbilligt die nächste um 10 Prozentpunkte, bis zu 30 %."],
    ["Verbessern", "Jede Stufe erweitert eine Fähigkeit und erhöht Leben und Schaden um je 5 % des Grundwerts. Auf Stufe IV beträgt der Gesamtbonus 20 %. Bereits ausgebildete reguläre Einheiten profitieren ebenfalls."],
    ["Legendäre Stufe IV", "Du kannst pro Partie eine Basiseinheit, eine Kreatur und eine Götterkraft auf Stufe IV bringen. Die Wahl gilt bis zum Ende der Partie."],
    ["Gott und Boni", "Die passive Kraft wirkt automatisch. Q aktiviert die kostenlose Kraft. Die ultimative Kraft kostet einmalig 90 Gunst zum Freischalten und bei jedem Einsatz weitere Gunst. Wähle für gezielte Kräfte zuerst die Linie."],
  ]],
  ["Steuerung", "Tasten und Bedienung", [
    ["W / S oder ↑ / ↓", "Wähle die Linie für die nächste Einheit und für gezielte Götterkräfte. Du kannst die Linie auch direkt anklicken oder antippen."],
    ["1 bis 9 und 0", "Wähle eine der zehn Einheitenkarten. Die Taste 0 gehört zur letzten Karte. Bei gesperrten Einheiten öffnet sich die Freischaltung."],
    ["U · G · K · B", "U öffnet die Upgrades, G die Gunstwege, K die Kaserne und B die Gegnerübersicht. Während du ein Menü liest, ruht die Schlacht. Esc schliesst es."],
    ["Q · E · Pause", "Q aktiviert die kostenlose Kraft, E die ultimative Kraft. Esc oder die Leertaste pausiert die Schlacht. Bei KI gegen KI kannst du das Tempo ändern und über die Volksnamen beide Armeen ansehen."],
  ]],
];
function help(page = 0) {
  panel = "help";
  const [, title, entries] = handbook[page];
  show(`<div class="row between"><div><div class="label">Spielanleitung</div><h2>${title}</h2></div>
    ${btn("close", G ? "Weiterspielen ×" : "Schliessen ×")}</div>
    <div class="manual"><nav aria-label="Kapitel">${handbook.map(([name], i) =>
      btn("chapter:" + i, name, i === page ? "selected" : "", false, i === page ? 'aria-current="page"' : "")).join("")}</nav>
    <div>${entries.map(([heading, copy]) => `<article><h3>${heading}</h3><p>${copy}</p></article>`).join("")}</div></div>
    <div class="foot row between">${btn("chapter:" + (page - 1), "‹ Zurück", "", !page)}
    <small>Kapitel ${page + 1} von ${handbook.length}</small>
    ${page + 1 < handbook.length ? btn("chapter:" + (page + 1), handbook[page + 1][0] + " ›", "gold") : btn("close", "Fertig", "gold")}</div>`);
  overlay.querySelector("section").scrollTop = 0;
}
function pause() {
  if (!G || G.winner >= 0) return;
  panel = "pause";
  show(
    '<div class="label rule">' + (mp?(mp.paused?"Spiel pausiert":"Online · Schlacht läuft"):"Spiel pausiert") + '</div><h2 style="margin:22px 0">' +
      clock(G.time) +
      "</h2>" +
      btn("close", mp?"Zur Schlacht":"Weiterspielen", "gold") + (mp?btn("netPause",pauseLabel()):"") + btn("help", "Anleitung") +
      (G.watch?btn("view:0","KI links")+btn("view:1","KI rechts"):btn("upgrade", "Upgrades")) +
      "<p>" +
      btn("sound", sound ? "Ton an" : "Ton aus") +
      btn("full", "Vollbild") +
      btn("exit", "Partie beenden") +
      "</p>",
    true,
  );
}
const resultSum = (a) => a.reduce((n, v) => n + v, 0);
const earned = (m) => m.income + m.refunds + m.killGunst + m.breachGunst;
const spent = (m) =>
  m.spentUnlocks + m.spentUnits + m.spentBarracks + m.spentFaith + m.spentDivine + m.spentSpells;
const resultNumber = (v) => Math.round(v).toLocaleString("de-CH");
const resultColors = ["#67c6ff", "#ff8879"];
function resultComparison(label, a, b) {
  const total = a + b;
  return (
    '<div class="result-metric"><b class="result-blue">' +
    resultNumber(a) +
    "</b><div><span>" +
    label +
    '</span><div class="result-meter"><i style="width:' +
    (total ? (100 * a) / total : 50) +
    "%;background:" +
    resultColors[0] +
    '"></i><i style="width:' +
    (total ? (100 * b) / total : 50) +
    "%;background:" +
    resultColors[1] +
    '"></i></div></div><b class="result-red">' +
    resultNumber(b) +
    "</b></div>"
  );
}
function resultPage(tab = 0) {
  panel = "end";
  const [p, q] = G.ps,
    [a, b] = G.ps.map((x) => x.matchStats);
  const compare = (label, fn) => resultComparison(label, fn(p, a), fn(q, b));
  const faction = (x, s) =>
    '<div class="result-faction ' +
    (s ? "result-right" : "") +
    '">' +
    badge(x.f) +
    '<div><small class="' +
    (s ? "result-red" : "result-blue") +
    '">' +
    (G.watch?(s?"KI rechts":"KI links"):mp ? playerName(s) : s ? "KI" : "Du") +
    "</small><h3>" +
    factions[x.f] +
    "</h3></div></div>";
  const tabs = ["Übersicht", "Einheiten", "Kampf", "Gunst"]
    .map((x, i) => btn("results:" + i, x, tab === i ? "selected" : ""))
    .join("");
  let body =
    '<div class="result-header">' +
    faction(p, 0) +
    '<div class="result-title"><div class="label">' + (recordError && !G.watch ? "Statistik nicht gespeichert" : "Schlacht beendet") + '</div><h2 class="' +
    (G.winner ? "result-red" : "result-gold") +
    '">' +
    (G.watch?(G.winner?"Rot gewinnt":"Blau gewinnt"):G.winner ? "Niederlage" : "Sieg") +
    "</h2><small>" +
    clock(G.time) +
    (mp?" · Online":(G.watch?" · "+botLabel(0)+" / ":" · KI ")+botLabel(1)) +
    " · " +
    fmt(G.bar) +
    " % : " +
    fmt(100 - G.bar) +
    " %</small></div>" +
    faction(q, 1) +
    '</div><div class="result-tabs" role="navigation" aria-label="Schlachtstatistik">' +
    tabs +
    "</div>";
  if (tab === 0) {
    body +=
      '<div class="result-grid"><div class="result-box"><h3>Schlacht im Vergleich</h3>' +
      compare("Ausgebildete Einheiten", (_, m) => resultSum(m.trained)) +
      compare("Beschworene Einheiten", (_, m) => m.summoned) +
      compare("Besiegte Gegner", (x) => x.kills) +
      compare("Verursachter Schaden", (_, m) => m.damage) +
      compare("Durchbrüche", (x) => x.passed) +
      compare("Gunst verdient", (_, m) => earned(m)) +
      '</div><div class="result-box"><h3>Verlauf der Schlacht</h3><div class="result-legend"><span class="result-blue">● Dein Anteil</span><span class="result-red">● ' + (mp?"Gegner":"KI-Anteil") + '</span></div><canvas id="resultTimeline" width="540" height="216" role="img" aria-label="Verlauf des Eroberungsbalkens"></canvas></div></div>' +
      '<div class="result-box result-lanes"><h3>Durchbrüche je Linie</h3><div class="result-lane-grid">' +
      a.laneBreaches
        .map(
          (n, i) =>
            "<div><small>Linie " +
            (i + 1) +
            '</small><div class="result-lane-pair"><b class="result-blue">' +
            n +
            '</b><span>:</span><b class="result-red">' +
            b.laneBreaches[i] +
            '</b></div><div class="result-meter"><i style="width:' +
            (n + b.laneBreaches[i] ? (100 * n) / (n + b.laneBreaches[i]) : 50) +
            "%;background:" +
            resultColors[0] +
            '"></i><i style="flex:1;background:' +
            resultColors[1] +
            '"></i></div></div>',
        )
        .join("") +
      "</div></div>";
  } else if (tab === 1) {
    const table = (x, s) => {
      const m = x.matchStats;
      return (
        '<div class="result-box"><h3 class="' +
        (s ? "result-red" : "result-blue") +
        '">' +
        factions[x.f] +
        '</h3><table class="result-unit"><thead><tr><th scope="col">Einheit / Stufe</th><th scope="col" title="Ausgebildete Einheiten">Ausgebildet</th><th scope="col" title="Besiegte reguläre Gegner">Kills</th><th scope="col">Verluste</th><th scope="col" title="Durchbrüche">Durch</th><th scope="col" title="Verursachter effektiver Lebensschaden inkl. zugehöriger Beschwörungen">Schaden</th><th scope="col" title="Schaden pro ausgebildeter Einheit">Ø Schaden</th></tr></thead><tbody>' +
        names[x.f]
          .map(
            (name, t) =>
              '<tr class="' +
              (x.levels[t] < 0 ? "result-locked" : "") +
              '"><th scope="row"><img alt="" src="' +
              thumbs[x.f * 10 + t] +
              '"><span>' +
              name +
              "<small>" +
              ((t===10?x.gateCount!==7:x.levels[t]<0)
                ? "Gesperrt"
                : x.levels[t]
                  ? "Stufe " + roman[x.levels[t]]
                  : "Basis") +
              "</small></span></th><td>" +
              m.trained[t] +
              "</td><td>" +
              m.defeats[t] +
              "</td><td>" +
              m.losses[t] +
              "</td><td>" +
              m.breaches[t] +
              "</td><td>" +
              resultNumber(m.damageBy[t]) +
              "</td><td>" +
              (m.trained[t]
                ? resultNumber(m.damageBy[t] / m.trained[t])
                : "·") +
              "</td></tr>",
          )
          .join("") +
        "</tbody></table><small>Andere Abschüsse: " +
        m.unattendedKills +
        " · Beschworen: " +
        m.summoned +
        " · Geopfert: " +
        m.sacrifices +
        "<br>Weitere Schadensquellen: " +
        resultNumber(m.damageOther) +
        "</small></div>"
      );
    };
    body +=
      '<div class="result-grid result-tables">' +
      table(p, 0) +
      table(q, 1) +
      "</div><small>Schaden = tatsächlich verlorene gegnerische Lebenspunkte. Der Schaden zugehöriger Beschwörungen zählt zur Ursprungseinheit. Götter und übrige Quellen werden separat ausgewiesen.</small>";
  } else if (tab === 2) {
    const best = (x, kind) => {
      const m = x.matchStats,
        values =
          kind === "damage"
            ? m.damageBy
            : kind === "kills"
              ? m.defeats
              : m.breaches;
      const t = values.indexOf(max(...values));
      return values[t] > 0
        ? '<div class="combat-best"><img alt="" src="' +
            thumbs[x.f * 10 + t] +
            '"><div><b>' +
            names[x.f][t] +
            "</b><small>" +
            resultNumber(values[t]) +
            " " +
            (kind === "damage"
              ? "Schaden"
              : kind === "kills"
                ? "Kills"
                : "Durchbrüche") +
            "</small></div></div>"
        : '<div class="combat-best"><small>Keine</small></div>';
    };
    body +=
      '<div class="result-grid"><div class="result-box"><h3>Kampfleistung</h3>' +
      compare("Verursachter Lebensschaden", (_, m) => m.damage) +
      compare("Davon durch Beschworene", (_, m) => m.damageSummoned) +
      compare("Zusätzlich zerstörte Schilde", (_, m) => m.shieldDamage) +
      compare("Wiederhergestelltes Leben", (_, m) => m.healed) +
      compare("Wiederbelebungen", (_, m) => m.revivals) +
      compare(
        "Reguläre Einheiten verloren",
        (_, m) => resultSum(m.losses) + m.sacrifices,
      ) +
      compare(
        "Schaden pro ausgebildeter Einheit",
        (_, m) => resultSum(m.damageBy) / max(1, resultSum(m.trained)),
      ) +
      '</div><div class="result-box combat-highlights"><h3>Einheiten der Schlacht</h3>' +
      [
        ["Höchster Gesamtschaden", "damage"],
        ["Meiste Abschüsse", "kills"],
        ["Meiste Durchbrüche", "breaches"],
      ]
        .map(
          ([label, k]) =>
            '<div class="combat-award"><small>' +
            label +
            '</small><div class="combat-pairs"><div class="result-blue">' +
            best(p, k) +
            '</div><div class="result-red">' +
            best(q, k) +
            "</div></div></div>",
        )
        .join("") +
      "</div></div>" +
      '<div class="result-box result-lanes"><h3>Lebensschaden je Linie</h3><div class="result-lane-grid">' +
      a.laneDamage
        .map(
          (n, i) =>
            "<div><small>Linie " +
            (i + 1) +
            '</small><div class="result-lane-pair"><b class="result-blue">' +
            resultNumber(n) +
            '</b><span>:</span><b class="result-red">' +
            resultNumber(b.laneDamage[i]) +
            '</b></div><div class="result-meter"><i style="width:' +
            (n + b.laneDamage[i] ? (100 * n) / (n + b.laneDamage[i]) : 50) +
            "%;background:" +
            resultColors[0] +
            '"></i><i style="flex:1;background:' +
            resultColors[1] +
            '"></i></div><small>' +
            fmt(a.lanePoints[i]) +
            " % : " +
            fmt(b.lanePoints[i]) +
            " % Siegpunkte</small></div>",
        )
        .join("") +
      "</div></div><small>Schaden zählt nur bis zum Verlust des letzten Lebenspunkts. Heilung umfasst Regeneration, aber keine Upgrades. Siegpunkte zählen alle eigenen Durchbrüche, ohne die Punkte des Gegners abzuziehen.</small>";
  } else {
    body +=
      '<div class="result-grid"><div class="result-box"><h3>Gunst eingenommen</h3>' +
      compare("Passives Einkommen", (_, m) => m.income) +
      compare("Durch Abschüsse", (_, m) => m.killGunst) +
      compare("Durch Durchbrüche", (_, m) => m.breachGunst) +
      compare("Eigene Verluste", (_, m) => m.refunds) +
      compare("Gesamt verdient", (_, m) => earned(m)) +
      '<div class="result-paths">' +
      [p, q]
        .map(
          (x, s) =>
            '<div class="' +
            (s ? "result-red" : "result-blue") +
            '"><small>Gunstweg · ' +
            (mp ? playerName(s) : s ? "KI" : "Du") +
            "</small><b>" +
            (x.f === 7
              ? x.paths.map((v,i) => paths[i] + " " + v).join(" · ")
              : x.path < 0
                ? "Keiner"
                : paths[x.path] + " " + x.faith) +
            "</b><small>Bonus: " +
            resultNumber(x.bonus) +
            " Gunst · Kaserne " + x.barracks + "/10</small></div>",
        )
        .join("") +
      "</div></div>" +
      '<div class="result-box"><h3>Gunst ausgegeben</h3>' +
      compare("Einheiten freigeschaltet", (_, m) => m.spentUnlocks) +
      compare("Einheiten verbessert", (_, m) => m.spentUnits) +
      compare("Gunstweg", (_, m) => m.spentFaith) +
      compare("Kaserne", (_, m) => m.spentBarracks) +
      compare("Götter ausgebaut", (_, m) => m.spentDivine) +
      compare("Götterkräfte eingesetzt", (_, m) => m.spentSpells) +
      compare("Gesamt ausgegeben", (_, m) => spent(m)) +
      compare("Verbleibende Gunst", (x) => x.g) +
      "</div></div>" +
      '<div class="result-box result-spells"><h3>Götterkräfte</h3>' +
      compare("Aktive Fähigkeit eingesetzt", (_, m) => m.spells[0]) +
      compare("Ultimative Kraft eingesetzt", (_, m) => m.spells[1]) +
      "<small>Beide Seiten starteten mit 30 Gunst. Alle Werte sind gerundet.</small></div>";
  }
  body +=
    '<div class="result-footer"><small>Mythology War · Schlachtstatistik</small><div class="row">' +
    (mp?btn("rooms","Zur Lobby","gold"):btn("home", "Völkerwahl") + btn("start", "Revanche", "gold")) +
    "</div></div>";
  show(body);
  if (tab === 0) resultChart();
}
function resultChart() {
  const c = $("resultTimeline"),
    ctx = c.getContext("2d"),
    w = c.width,
    h = c.height;
  const x0 = 40,
    y0 = 12,
    x1 = w - 10,
    y1 = h - 28,
    duration = max(1, G.time);
  const x = (t) => x0 + ((x1 - x0) * t) / duration,
    y = (v) => y1 - ((y1 - y0) * v) / 100;
  ctx.font = "13px Arial";
  ctx.textBaseline = "middle";
  for (const v of [0, 25, 50, 75, 100]) {
    ctx.strokeStyle = v === 50 ? "#b7c6d060" : "#b7c6d020";
    ctx.beginPath();
    ctx.moveTo(x0, y(v));
    ctx.lineTo(x1, y(v));
    ctx.stroke();
    ctx.fillStyle = "#b6c6d9";
    ctx.textAlign = "right";
    ctx.fillText(v + "%", x0 - 7, y(v));
  }
  ctx.textAlign = "center";
  for (let i = 0; i <= 4; i++) {
    const t = (duration * i) / 4;
    ctx.fillText(clock(t), x(t), h - 10);
  }
  for (let s of [1, 0]) {
    ctx.strokeStyle = resultColors[s];
    ctx.lineWidth = 2.6;
    ctx.lineJoin = "round";
    ctx.beginPath();
    G.history.forEach((v, i) => {
      const a = x(v.time),
        b = y(s ? 100 - v.bar : v.bar);
      if (i) ctx.lineTo(a, b);
      else ctx.moveTo(a, b);
    });
    ctx.stroke();
  }
}
function end() {
  saveResult(G,mp);
  resultPage(0);
  beep(G.winner ? 160 : 690, 0.7);
}
const fmt = (x) => Number(x.toFixed(2)).toString().replace(".", ",");
function trainingPanel() {
  panel = "training";
  const p = G.ps[0], level = p.barracks, cost = barracksPrice(p);
  const next = Number.isFinite(cost) ? {...p, barracks:level+1} : null;
  const group = (title, types) => {
    const t = types[0];
    const bonus = a => (a.barracks ? "−" : "") + trainingDiscount(a,t) + " %";
    return `<div class="profile"><div class="row between"><h3>${title}</h3>
      <b>${bonus(p)}${next ? " → " + bonus(next) : ""}</b></div>
      <div class="train-time label"><span>Einheit</span><span>Jetzt</span><span>${next ? "Stufe " + next.barracks : "Max."}</span></div>
      ${types.map(i => `<div class="train-time"><span><img src="${thumbs[10*p.f+i]}" alt="">${names[p.f][i]}</span>
        <span>${fmt(productionTime(p,i))} s</span><b>${next ? fmt(productionTime(next,i))+" s" : "✓"}</b></div>`).join("")}</div>`;
  };
  show(`<div class="row between"><div><div class="label">Partie pausiert</div><h2>Kaserne</h2></div>
    <div class="row"><h3>☀ ${floor(p.g)} Gunst</h3>${btn("close","Weiterspielen · K")}</div></div>
    <div class="profile barracks"><div class="row between"><h3>Stufe ${level} / ${maxBarracks}</h3>
    <p>Unabhängig vom Gunstweg · Pro Stufe 3 % kürzere Ausbildung für Basiseinheiten und 2 % für Kreaturen.</p></div>
    <div class="training-levels">${Array.from({length:maxBarracks},(_,i)=>`<i class="${i<level?"paid":""}"></i>`).join("")}</div></div>
    <div class="training-grid">${group("Basiseinheiten",[0,1,2,3,4,5])}${group("Kreaturen",p.gateCount===7?[6,7,8,9,10]:[6,7,8,9])}</div>
    <div class="foot row between"><p>Die Zeiten enthalten alle Volksboni. Die laufende Ausbildung profitiert sofort.</p>
    ${btn("barracks", !next ? "Voll ausgebaut" : "Stufe "+next.barracks+" ausbauen · "+cost+" ☀","gold",p.g<cost)}</div>`);
}
function faith() {
  panel = "faith";
  const p = G.ps[0],
    chosen = p.path;
  const explain = [
    "Beständiges Einkommen, auch ohne Kämpfe.",
    "Zusätzliche Gunst pro Durchbruch. Plünderer erhalten die Hälfte des Bonus.",
    "Zusätzliche Gunst pro Abschuss. Beschworene Gegner zählen nicht.",
  ];
  const suffix = [" / Sekunde", " / Durchbruch", " / Abschuss"];
  const symbol = ["🏛︎", "➤", "⚔︎"];
  const bonusLabel = (i, l) =>
    i === 1
      ? "+" + tributeBonus(0, l) + " · Plünderer +" + tributeBonus(3, l)
      : "+" + fmt(pathBonus(i, l)) + suffix[i];
  show(`<div class="row between"><div><div class="label">Partie pausiert</div><h2>Göttliche Gunst</h2></div><div class="row"><h3><b>☀ ${floor(p.g)} Gunst</b></h3>${btn("close", "Weiterspielen · G")}</div></div>
  <p style="margin:14px 0">${p.f === 7 ? "Alle drei Wege bis Stufe 10 verfügbar. Zusätzliche Gunst bisher: " + floor(p.bonus) + " ☀" : chosen < 0 ? "Wähle einen Weg für die gesamte Partie. Jeder Weg lässt sich bis Stufe 10 ausbauen." : "Dein Weg ist festgelegt. Bisheriger Bonus: " + fmt(floor(p.bonus + 1e-6)) + " Gunst. Maximal Stufe 10, jede weitere Stufe wird teurer."}</p>
  <div class="paths">${paths
    .map((label, i) => {
      const active = p.f === 7 ? !!p.paths[i] : chosen === i,
        disabled = p.f !== 7 && chosen >= 0 && !active,
        level = pathRank(p, i),
        cost = pathPrice(p, i);
      return `<div class="profile ${active ? "activePath" : disabled ? "offPath" : ""}"><div class="label">${disabled ? "Gesperrt" : active ? "Dein Weg · Stufe " + level : "Zur Wahl"}</div><h2 style="margin:14px 0">${symbol[i]} ${label}</h2><p style="min-height:64px">${explain[i]}</p>
    <div class="row between level paid"><span>Aktueller Bonus</span><b>${bonusLabel(i, level)}</b></div>
    <small>${level === maxFaithLevel ? "Maximalstufe erreicht" : "Die nächsten Stufen"}</small>
    ${[1, 2, 3]
      .filter((j) => level + j <= maxFaithLevel)
      .map(
        (j) =>
          `<div class="row between level"><b>${level + j}</b><span>${bonusLabel(i, level + j)}</span><b>${pathLevelCost(p.f, level + j)} ☀</b></div>`,
      )
      .join("")}
    ${btn("path:" + i, disabled ? "Gesperrt" : level === maxFaithLevel ? "Voll ausgebaut" : p.g < cost ? "Noch " + ceil(cost - p.g) + " Gunst" : (active ? "Stufe " + (level + 1) + " ausbauen" : "Wählen") + " · " + cost + " ☀", "gold", disabled || level === maxFaithLevel || p.g < cost)}
    </div>`;
    })
    .join("")}</div>
  <div class="foot row between"><p>Gunst pro Sekunde <b>+${fmt(income(p))}</b> · Durchbruch <b>+${breakthrough(p, 0, 0)}</b> · Abschuss: Basiseinheit <b>+${killReward(p, 0)}</b>, Kreatur <b>+${killReward(p, 6)}</b></p>${btn("upgrade", "Einheiten und Gott")}</div>`);
}
function opponentCards(p, t = 10) {
  return (
    '<div class="cards">' +
    p.levels
      .map((l, i) => card(p, i, l, t === i, false, "enemyUnit"))
      .join("") +
    btn(
      "opponent",
      '<div style="height:76px;background-size:cover;background-image:url(' +
        portraits[p.f] +
        ');background-position:center"></div><div class="rank godName">' +
        (p.f === 6
          ? "<span style='font-size:11px'>" + gods[p.f] + "</span>"
          : gods[p.f]) +
        "</div>",
      "card " + (t === 10 ? "current" : ""),
    ) +
    "</div>"
  );
}
const boonTypes = ["Wirtschaft", "Krieg", "Mythologie"];
function divinePanel(p, preview) {
  const f = p.f;
  return (
    '<div class="boons">' +
    (f === 7
      ? [
          gifts[f][0],
          "Neue Truppen: +" +
            legacy(p).life +
            " % LP · " +
            (legacy(p).life === 25 ? "Maximum erreicht." : (p.lost % 25) +
            " von 25 Verlusten für weitere +5 % Leben."),
          "Samsara · −" +
            samsara(p) +
            " % Produktionszeit für Kreaturen. " +
            (samsara(p) === 30
              ? "Maximum erreicht."
              : "Je drei gefallene Kreaturen −1 %, bis −30 %."),
        ]
      : f === 1 && !preview
        ? [gifts[f][0], gifts[f][1], gifts[f][2] + " (" + (p.basicLosses % 4) + "/4)"]
        : gifts[f]
    )
      .map(
        (b, i) =>
          '<div><div class="label">' + (f===8?["Sieben Tore","Seelen","Inanna"][i]:boonTypes[i]) + "</div>" + b + "</div>",
      )
      .join("") +
    '</div><div class="powers">' +
    powers[f]
      .map((name, j) => {
        const level = p.div[j],
          locked = j === 2 && !p.ult,
          cost = locked ? ultimateUnlockCost : divineCost(p, j);
        const meta =
          j === 0
            ? "Passiv · immer aktiv"
            : (j === 1
                ? "Q · Aktiv · gratis"
                : "E · " + spellCost(f, 1) + " ☀") +
              " · " +
              spellCooldown(f, j - 1) +
              " s Abklingzeit";
        const state = locked
          ? "Gesperrt"
          : level
            ? "Stufe " + roman[level]
            : "Grundstufe";
        const ranks = [1, 2, 3, 4]
          .map((r) => {
            const held = r <= level,
              next = r === level + 1 && !locked && isFinite(cost),
              blocked = r === 4 && level < 4 && p.div.includes(4);
            return (
              '<div class="step ' +
              (r === 4 ? "legendRow " : "") +
              (held ? "held" : next ? "next" : blocked ? "unavailable" : "") +
              '"><strong>' +
              roman[r] +
              "</strong><span>" +
              rankEffect(f, j, r) +
              "</span><em>" +
              (held ? "✓" : blocked ? "Belegt" : divinePrices[r - 1] + " ☀") +
              "</em>" +
              (r === 4
                ? '<div class="legendInfo"><b>✦ ' +
                  legends[f][j][0] +
                  "</b> " +
                  legends[f][j][1] +
                  "</div>"
                : "") +
              "</div>"
            );
          })
          .join("");
        const label = locked
          ? "Freischalten"
          : "Stufe " + roman[level + 1] + " kaufen";
        let action = preview
          ? '<div class="powerNote">' +
            (locked
              ? "Freischaltung für " + ultimateUnlockCost + " ☀"
              : "Ab Spielbeginn verfügbar") +
            "</div>"
          : !isFinite(cost)
            ? '<div class="powerNote">' +
              (level === 4 ? "★ Legendär" : "Stufe IV bereits vergeben") +
              "</div>"
            : btn(
                "buy:" + (locked ? 10 : 11 + j),
                label + " · " + cost + " Gunst",
                "gold",
                p.g < cost,
              );
        return (
          '<article class="powerCard ' +
          (level === 4 ? "legend" : "") +
          '"><header><img alt="" src="' +
          (j ? spellIcons[2 * f + j - 1] : portraits[f]) +
          '"><div><small>' +
          meta +
          "</small><h3>" +
          name +
          '</h3></div></header><div class="powerText"><b>' +
          state +
          " · </b>" +
          powerText(p, false)[j] +
          '</div><div class="steps">' +
          ranks +
          "</div>" +
          action +
          "</article>"
        );
      })
      .join("") +
    "</div>"
  );
}
function opponentPage() {
  if (!G || G.winner >= 0) return;
  panel = "opponent";
  const p = G.ps[G.watch?viewSide:1],
    f = p.f,
    texts = powerText(p);
  const suffix = [" / Sekunde", " / Durchbruch", " / Abschuss"];
  const pathText =
    p.f === 7
      ? p.paths.map((v, i) => paths[i] + " " + v).join(" · ")
      : p.path < 0
        ? "Noch kein Gunstweg gewählt"
        : paths[p.path] + " · Stufe " + p.faith + "/" + maxFaithLevel;
  const bonusText =
    p.f === 7
      ? "Boni für neue Einheiten: +" +
        legacy(p).life +
        " % Leben. Samsara · −" +
        samsara(p) +
        " % Produktionszeit für Kreaturen."
      : p.path < 0
        ? "Noch kein zusätzlicher Gunstbonus."
        : "Aktueller Bonus: +" +
          fmt(pathBonus(p.path, p.faith)) +
          suffix[p.path] +
          (p.path === 1 ? " · Plünderer +" + tributeBonus(3, p.faith) : "") +
          ".";
  const states = ["Passiv", "Aktive Fähigkeit · Q", "Ultimative Kraft · E"];
  show(`<div class="row between"><div class="row">${badge(f)}<div><div class="label">${G.watch?(viewSide?"KI rechts":"KI links"):"Gegnerübersicht"}</div><h2>${factions[f]} · ${gods[f]}</h2></div></div>${btn("close", "Weiterspielen ×")}</div>
    ${opponentCards(p)}<div class="content enemy-overview"><div><div class="profile"><div class="label">Volksboni</div>${gifts[f].map((x) => "<p>◆ " + x + "</p>").join("")}</div>
      <div class="profile enemy-path"><div class="label">Gunstweg · Kaserne ${p.barracks}/10</div><h3>${pathText}</h3><p>${bonusText}</p>${p.f === 7 || p.path < 0 ? "" : '<div class="enemy-levels">' + Array.from({ length: maxFaithLevel }, (_, i) => '<i class="' + (i < p.faith ? "filled" : "") + '"></i>').join("") + "</div>"}</div></div>
    <div><div class="label">Götterkräfte von ${gods[f]}</div>${powers[f]
      .map((v, j) => {
        const locked = j === 2 && !p.ult,
          upgraded = p.div[j];
        return `<div class="tier enemy-power ${upgraded ? "done" : ""} ${locked ? "enemy-locked" : ""}"><img class="powerMini" alt="" src="${j ? spellIcons[f * 2 + j - 1] : portraits[f]}"><p><b>${v}</b><small>${states[j]}${j > 0 ? " · " + (j === 1 ? "Kostenlos" : spellCost(f, 1) + " Gunst") + " · " + spellCooldown(f, j - 1) + " s Abklingzeit" : ""}</small><span>${texts[j]}</span></p><div class="enemy-state ${upgraded ? "upgraded" : locked ? "locked" : ""}">${upgraded ? "Stufe " + roman[upgraded] : locked ? "Gesperrt" : j === 2 ? "Freigeschaltet" : "Grundstufe"}</div></div>`;
      })
      .join("")}</div></div>
    <div class="foot row between"><small>${G.watch?floor(p.g)+" Gunst · "+p.kills+" Abschüsse":"Gunstvorrat, geplante Käufe und verbleibende Abklingzeiten sind nicht sichtbar."}</small>${btn("close", "Zurück zur Schlacht", "gold")}</div>`);
}
function escortHint(f, t) {
  return supportRole(f, t)
    ? "<br><b>Unterstützung</b> · Folgt der Front und läuft ohne Begleitung selbständig weiter."
    : stats(f, t).r >= 120
      ? "<br><b>Fernkampf</b> · Hält hinter Nahkämpfern Abstand, rückt allein weiter vor."
      : "";
}
function book(t = index, enemy = false) {
  if (enemy && t === 10) {
    opponentPage();
    return;
  }
  index = t;
  panel = enemy ? "opponentUnit" : G ? "upgrade" : "inspect";
  let p = G ? G.ps[enemy ? (G.watch?viewSide:1) : 0] : player(mp ? mp.inspect : picks[who]),
    f = p.f,
    l = p.levels[t],
    preview = !G || enemy;
  let body =
    '<div class="row between"><div class="row">' +
    badge(f) +
    '<div><div class="label">' +
    (enemy ? "Gegnerübersicht" : G ? "Partie pausiert" : "Völkerübersicht") +
    "</div><h2>" +
    factions[f] +
    " · " +
    gods[f] +
    '</h2></div></div><div class="row">' +
    (!G && mp ? btn("netBrowse:-1","‹ Zurückblättern")+btn("netBrowse:1","Weiter ›") : "") +
    (G && !enemy ? btn("faith", "Gunst ausbauen · ☀ " + floor(p.g)) : "") +
    btn("close", G ? "Weiterspielen  ×" : "Zurück  ×") +
    '</div></div><div class="cards">' +
    p.levels
      .map((v, i) => card(p, i, v, i === t, !G, enemy ? "enemyUnit" : "unit"))
      .join("") +
    btn(
      enemy ? "opponent" : "god",
      '<div style="height:76px;background-size:cover;background-image:url(' +
        portraits[f] +
        ');background-position:center"></div><div class="rank godName">' +
        (f === 6
          ? "<span style='font-size:11px'>" + gods[f] + "</span>"
          : gods[f]) +
        "</div>",
      "card " + (t === 10 ? "current" : ""),
    ) +
    "</div>";
  if (t === 10) {
    body += divinePanel(p, preview);
  } else {
    let a = recruitStats(p, t, max(0, l)),
      txt = info(f, t),
      n = price(p, t);
    body +=
      '<div class="content"><div class="profile"><div class="row"><img class="pic" src="' +
      thumbs[f * 10 + t] +
      '"><div><div class="label">' +
      roleName(f, t) +
      "</div><h2>" +
      names[f][t] +
      "</h2><small>" +
      (l < 0
        ? enemy
          ? "Noch nicht freigeschaltet · Basiswerte"
          : "Freischaltung für " +
            n +
            " Gunst" +
            (t >= 6 && creatureDiscount(p)
              ? " · " + creatureDiscount(p) + " % Rabatt"
              : "")
        : l
          ? "Stufe " + roman[l]
          : "Grundstufe") +
      '</small></div></div><div class="stats">' +
      (f === 5 && t === 6 ? [
        ["Produktion", fmt(a.time) + " s"], ["Leben", fmt(a.h) + " LP"],
        ["Grundschaden", fmt(a.d)], ["Reichweite", fmt(a.r) + " Schritte"]
      ] : [
        ["Produktion", fmt(a.time) + " s"],
        ["Laufzeit", fmt(round(10000 / a.v) / 10) + " s"],
        ["Leben", fmt(a.h) + " LP"],
        ["Grundschaden", fmt(a.d * weapon(p, t))],
        ["Angriffe pro Sek.", fmt(1 / a.rate)],
        ["Reichweite", fmt(a.r) + " Schritte"],
        ["Nahschutz", fmt(a.m) + " %"],
        ["Fernschutz", fmt(a.p) + " %"],
      ])
        .map(([v, d]) => "<div>" + v + "<b>" + d + "</b></div>")
        .join("") +
      "</div>" +
      (f === 5 && t === 6
        ? '<table class="forms"><thead><tr><th>Form</th><th>Bär</th><th>Wolf</th></tr></thead><tbody>' +
          [["Laufzeit", "40 s", "15 s"], ["Angriffe pro Sekunde", "0,5", "1,25"], ["Nahschutz", "40 %", "10 %"], ["Fernschutz", "30 %", "5 %"]]
            .map(([k, bear, wolf]) => `<tr><th>${k}</th><td>${bear}</td><td>${wolf}</td></tr>`).join("") + "</tbody></table>"
        : "") +
      "<p><b>Durchbruch · +" + fmt(points(a, G?.time)) + " % am Balken · +" +
      breakthrough(p, t, max(0, l)) + " Gunst</b><br>" + txt[0] + escortHint(f, t) +
      '</p></div><div><div class="label">Verbesserungen</div>' +
      txt
        .slice(1)
        .map(
          (v, j) =>
            '<div class="tier perk ' +
            (l > j ? "done" : "") +
            '"><b>' +
            roman[j + 1] +
            '</b><p><span class="boost" title="Gesamtbonus auf Leben und Schaden gegenüber der Grundstufe">+' +
            bonuses[j + 1] +
            " % Leben und Schaden</span>" +
            v +
            "</p><b>" +
            (l > j
              ? "✓"
              : j === 3 && locked(p, t)
                ? "Belegt"
                : enemy
                  ? "Offen"
                  : upgradeCost(p, t, j) + " ☀") +
            "</b></div>",
        )
        .join("") +
      (!preview
        ? n === Infinity
          ? "<p>" +
            (l === 4
              ? "Legendäre Stufe erreicht."
              : "Legendäre Stufe dieser Kategorie bereits vergeben.") +
            "</p>"
          : btn(
              "buy:" + t,
              (l < 0
                ? "Freischalten"
                : l === 3
                  ? "Legendär verbessern"
                  : "Stufe " + roman[l + 1]) +
                " · " +
                n +
                " ☀",
              "gold",
              p.g < n,
            ) +
            (p.g < n ? " <small>Noch " + ceil(n - p.g) + " Gunst</small>" : "")
        : "") +
      "</div></div>";
  }
  body +=
    '<div class="row between foot"><small>Stufe IV ist für je eine Basiseinheit, eine Kreatur und eine Götterkraft möglich.</small>' +
    btn(
      enemy ? "opponent" : t === 10 ? "unit:0" : "god",
      t === 10 ? "Einheiten ansehen" : "Gott und Boni",
    ) +
    "</div>";
  show(body);
}
function choose(t) {
  let p = G.ps[0];
  if(t===10 && (p.gateCount!==7||p.goddess))return;
  if (p.levels[t] < 0) {
    book(t);
    return;
  }
  if(sessionLive()&&(mp.paused||mp.stalled))return;
  netCommand("unit",t);
  urTrain(p,t);
  hud();
}
function power(i) {
  let p = G.ps[0];
  $("tooltip").hidden = true;
  if (i && !p.ult) {
    book(10);
    return;
  }
  if(p.f===8&&i&&!p.gates)return toast("Öffne zuerst ein Tor");
  if(netCommand("cast",i))return;
  if (!cast(G, 0, i))
    toast(
      p.cd[i]
        ? "Noch " + ceil(p.cd[i]) + " Sekunden"
        : p.g < spellCost(p.f, i)
          ? "Zu wenig Gunst"
          : p.f === 1
            ? i
              ? "Kein Ziel unter der Schwelle"
              : "Keine Gerippe verfügbar"
            : p.f === 4
              ? i
                ? "Sonnenportal nicht verfügbar"
                : p.div[1] === 4
                  ? "Eigene Einheit auf dieser Linie nötig"
                  : "Basiseinheit und Verbündeten auf dieser Linie nötig"
              : "Kein gültiges Ziel",
    );
  else {
    beep(125, 0.6, 0.09, "triangle");
    toast(powers[p.f][i + 1]);
  }
}
function act(key) {
  let [a, i, j] = key.split(":");
  i = +i;
  j = +j;
  if(G?.watch && ["unit","upgrade","buy","power","confirm","path","commitPath","god","faith","training","barracks"].includes(a))return;
  if(onlineAction(a,i))return;
  switch (a) {
    case "main": mainMenu(); break;
    case "records": statistics(i,j); break;
    case "exportRecords": exportRecords(i); break;
    case "solo":
    case "spectator":
      screenMode = "setup";
      watch = a === "spectator";
      home();
      break;
    case "left": leftLevel=i;home();break;
    case "view": watchPanel(i);break;
    case "pace": pace=i; for(const el of $("spectate").querySelectorAll("[data-act^=pace]"))el.classList.toggle("selected",el.dataset.act==="pace:"+i);break;
    case "sound":
      sound = !sound;
      G ? pause() : home();
      break;
    case "full":
      if (document.fullscreenElement) document.exitFullscreen();
      else
        document.documentElement
          .requestFullscreen?.()
          .catch(() => toast("Vollbild ist hier nicht verfügbar."));
      break;
    case "pick":
      picks[i] = j;
      home();
      break;
    case "dif":
      difficulty = i;
      home();
      break;
    case "start":
      beginCountdown();
      break;
    case "results":
      if (G && G.winner >= 0) resultPage(i);
      break;
    case "home":
      home();
      break;
    case "inspect":
      who = i;
      book(10);
      break;
    case "pause":
      pause();
      break;
    case "close":
      closePanel();
      break;
    case "exit":
      panel = "exit";
      show(
        "<h2>Partie beenden?</h2><p>Dein Fortschritt in dieser Schlacht geht verloren.</p>" +
          btn("pause", "Zurück") +
          btn("home", "Beenden", "gold"),
        true,
      );
      break;
    case "chapter": help(i); break;
    case "help":
      help();
      break;
    case "opponent":
      if(!panel)viewSide=1; opponentPage();
      break;
    case "enemyUnit":
      if (G && G.winner < 0 && i >= 0 && i < 10) book(i, true);
      break;
    case "upgrade":
      book(G.ps[0].t);
      break;
    case "unit":
      if (panel) book(i);
      else choose(i);
      break;
    case "training":
      trainingPanel();
      break;
    case "barracks":
      if (!netCommand("buy", 17) && buy(G, 0, 17)) beep(820, 0.35);
      trainingPanel();
      break;
    case "faith":
      faith();
      break;
    case "path":
      if (G.ps[0].f !== 7 && G.ps[0].path < 0) {
        panel = "confirmPath";
        show(
          "<h2>" +
            paths[i] +
            " wählen?</h2><p>Du investierst " +
            pathPrice(G.ps[0], i) +
            " Gunst. Die beiden anderen Wege bleiben bis zur nächsten Partie gesperrt.</p>" +
            btn("faith", "Zurück") +
            btn("commitPath:" + i, "Weg festlegen", "gold"),
          true,
        );
        break;
      }
    case "commitPath":
      if (!netCommand("buy",14+i)&&buy(G, 0, 14 + i)) beep(820, 0.35);
      faith();
      break;
    case "god":
      book(10);
      break;
    case "buy":
      if (i >= 11 && i <= 13 && G.ps[0].div[i - 11] === 3) {
        panel = "confirm";
        show(
          "<h2>" +
            powers[G.ps[0].f][i - 11] +
            "</h2><p><b>✦ " +
            legends[G.ps[0].f][i - 11][0] +
            "</b><br>" +
            rankEffect(G.ps[0].f, i - 11, 4) +
            "<br>" +
            legends[G.ps[0].f][i - 11][1] +
            "</p><p>Für " +
            divinePrices[3] +
            " Gunst als einzige Götterkraft auf Stufe IV bringen?</p>" +
            btn("god", "Zurück") +
            btn("confirm:" + i, "Legendär verbessern", "gold"),
          true,
        );
        break;
      }
      if (i < 10 && G.ps[0].levels[i] === 3) {
        panel = "confirm";
        show(
          "<h2>" +
            names[G.ps[0].f][i] +
            "</h2><p>Für diese Partie nur diese " +
            (i < 6 ? "Basiseinheit" : "Spezialeinheit") +
            " auf Stufe IV bringen?</p>" +
            btn("unit:" + i, "Zurück") +
            btn("confirm:" + i, "Legendär verbessern", "gold"),
          true,
        );
        break;
      }
    case "confirm":
      if (!netCommand("buy",i)&&buy(G, 0, i)) beep(900, 0.33);
      book(index);
      break;
    case "power":
      power(i);
      break;
  }
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("[data-act]");
  if (!b || (panel && !overlay.contains(b))) return;
  try {
    if (!audio) audio = new AudioContext();
    audio.resume();
  } catch {}
  beep();
  act(b.dataset.act);
});
$("hud").onpointerover = (e) => {
  let b = e.target.closest("[data-unit],[data-power]");
  if (!b || panel || e.pointerType === "touch") return;
  let p = G.ps[0],
    i = +b.dataset.unit,
    k = +b.dataset.power,
    tt = $("tooltip");
  if (Number.isFinite(i)) {
    let a = recruitStats(p, i, p.levels[i]);
    tt.innerHTML =
      "<b>" +
      names[p.f][i] +
      "</b><p>" +
      roleName(p.f, i) +
      " · Produktion " + fmt(a.time) + " s<br>" +
      fmt(a.h) + " LP · " + fmt(a.d) + " Schaden pro Treffer</p><p>" +
      info(p.f, i)[0] +
      (p.f === 5 && i === 6 ? "<br>Bär: 40 % Nahschutz, 30 % Fernschutz.<br>Wolf: 10 % Nahschutz, 5 % Fernschutz." : "<br>" + fmt(1 / a.rate) + (a.rate === 1 ? " Angriff" : " Angriffe") + " pro Sekunde") +
      escortHint(p.f, i) +
      "</p><p><b>Durchbruch</b><br>+" + fmt(points(a, G?.time)) + " % am Balken · +" +
      breakthrough(p, i, p.levels[i]) +
      " Gunst" +
      "</p>";
  } else
    tt.innerHTML =
      "<b>" +
      powers[p.f][k + 1] +
      " · " +
      (k ? "E" : "Q") +
      "</b><p>" +
      powerText(p)[k + 1] +
      "</p><p>Abklingzeit: " + spellCooldown(p.f, k) + " s<br>" +
      (k ? "Kosten pro Einsatz: " + spellCost(p.f, k) + " Gunst" + (p.ult ? "" : "<br>Freischaltung: " + ultimateUnlockCost + " Gunst") : "Einsatz kostenlos") +
      "</p>";
  tt.style.left =
    clamp(
      (b.getBoundingClientRect().left - app.getBoundingClientRect().left) /
        scale -
        112,
      12,
      1200,
    ) + "px";
  tt.hidden = false;
};
$("hud").onpointerout = (e) => {
  if (!e.relatedTarget?.closest?.("[data-unit],[data-power]"))
    $("tooltip").hidden = true;
};
field.onpointerdown = (e) => { if(G?.watch)return;
  if (!panel && G) {
    selectLane(clamp(
      floor(
        ((e.clientY - field.getBoundingClientRect().top) / scale - 156) / 69.7,
      ),
      0,
      6,
    ));
    beep(360);
  }
};
onkeydown = (e) => {
  if (e.key === "Tab" && panel) {
    let all = [...overlay.querySelectorAll("button:enabled")];
    if (all.length) {
      e.preventDefault();
      let at = all.indexOf(document.activeElement);
      all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    }
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  let k = e.key.toLowerCase();
  if(mp&&!G){if(k==="escape"){if(panel)closePanel();else{leaveOnline();mainMenu()}}return}
  if (countdown) {
    if (k === "escape") home();
    return;
  }
  if (panel === "end" && k !== "escape") return;
  if (k === "escape") {
    if (panel === "end") act("home");
    else if (panel) closePanel();
    else if (G) pause();
    else if (screenMode === "setup") mainMenu();
    return;
  }
  if (
    (G?.watch && k==="u" && panel.startsWith("opponent")) || (k === "g" && (panel === "faith" || panel === "confirmPath")) ||
    (k === "k" && panel === "training") ||
    (k === "u" && panel === "upgrade") ||
    (k === "b" && (panel === "opponent" || panel === "opponentUnit"))
  ) {
    closePanel();
    return;
  }
  if (!G || panel) return;
  let p = G.ps[0];
  if(G.watch){if(k==="u"||k==="b")watchPanel(+(k==="b"));if(k===" "){e.preventDefault();pause()}return;}
  if (k === "w" || k === "arrowup") selectLane(max(0, p.lane - 1));
  if (k === "s" || k === "arrowdown") selectLane(min(6, p.lane + 1));
  if (/^[0-9]$/.test(k)) choose((+k + 9) % 10);
  if (k === "u") book(p.t);
  if (k === "g") faith();
  if (k === "k") trainingPanel();
  if (k === "b") opponentPage();
  if (k === "i" && G.ps[0].f===8) choose(10);
  if (k === "q" || k === "e") power(+(k === "e"));
  if (k === " ") {
    e.preventDefault();
    pause();
  }
};
document.addEventListener("visibilitychange", () => {
  if (countdown) countdown.last = performance.now();
  if (document.hidden && G && !panel && !mp) pause();
});
