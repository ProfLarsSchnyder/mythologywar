"use strict";
const clamp = (n, a, b) => Math.max(a, Math.min(b, n)),
  { min, max, abs, ceil, floor, round } = Math;
const factions = ["Griechen", "Ägypter"],
  gods = ["Zeus", "Anubis"];
const names = [
  [
    "Myrmidone",
    "Hoplit",
    "Kretischer Bogenschütze",
    "Olympischer Läufer",
    "Hetairoi",
    "Spartaner",
    "Minotaurus",
    "Medusa",
    "Zyklop",
    "Hydra",
  ],
  [
    "Chepeschkrieger",
    "Nilwache",
    "Nubischer Bogenschütze",
    "Grabräuber",
    "Streitwagen",
    "Pharaonenwache",
    "Mumie",
    "Selkets Wächter",
    "Anubiskrieger",
    "Sphinx",
  ],
];
const roles = [
  "Schwertkämpfer",
  "Speerkämpfer",
  "Bogenschütze",
  "Plünderer",
  "Kavallerie",
  "Schwere Infanterie",
  "Kreatur I",
  "Kreatur II",
  "Kreatur III",
  "Kreatur IV",
];
factions.push("Nordmänner", "Japaner", "Azteken", "Kelten");
gods.push("Odin", "Amaterasu", "Huitzilopochtli", "Morrígan");
names.push(
  [
    "Wikinger",
    "Speerwache",
    "Nordischer Jäger",
    "Räuber",
    "Nordischer Reiter",
    "Berserker",
    "Troll",
    "Walküre",
    "Frostriese",
    "Fenrir",
  ],
  [
    "Samurai",
    "Yari-Ashigaru",
    "Yumi-Schütze",
    "Shinobi",
    "Samurai-Reiter",
    "Kanabō-Krieger",
    "Kappa",
    "Kitsune",
    "Oni",
    "Ryū",
  ],
  [
    "Macuahuitl-Krieger",
    "Tempelwache",
    "Dschungelschütze",
    "Goldjäger",
    "Jaguarläufer",
    "Adlerkrieger",
    "Ahuizotl",
    "Tzitzimitl",
    "Tepeyollotl",
    "Quetzalcoatl",
  ],
  [
    "Clan-Krieger",
    "Stammeswache",
    "Waldläufer",
    "Kundschafter",
    "Clan-Reiter",
    "Clanwächter",
    "Púca",
    "Banshee",
    "Dullahan",
    "Baumgeist",
  ],
);
factions.push("Māori");
gods.push("Tāwhirimātea");
names.push([
  "Mere-Krieger",
  "Taiaha-Wache",
  "Bogenschütze",
  "Kundschafter",
  "Sturmläufer",
  "Pā-Wächter",
  "Taniwha",
  "Pouākai",
  "Patupaiarehe",
  "Manaia",
]);
const civDescriptions = [
  "Formiere eine Armee, halte die Front und brich mit koordinierter Übermacht durch.",
  "Nutze Untote als Schutzschild, gewinne den Abnutzungskampf und baue eine zweite Welle auf.",
  "Nutze die Wut verwundeter Krieger und schütze sie mit Walküren.",
  "Täusche Gegner, schaffe kurze Gelegenheiten und nutze sie für schnelle Durchbrüche.",
  "Verwandle Abschüsse, Opfer und Flüche in immer stärkeren Druck.",
  "Kontrolliere Gegner mit Fesseln und Verlangsamung und gewinne mit gezielten Gegenangriffen.",
  "Folge der Sturmfront und führe deine Krieger tief ins Feindesland.",
];
factions.push("Inder");
gods.push("Shiva");
names.push([
  "Khadga-Krieger",
  "Speerwache",
  "Dhanurdhara",
  "Späher",
  "Ashva-Reiter",
  "Palastwache",
  "Vasuki",
  "Hanuman",
  "Garuda",
  "Airavata",
]);
civDescriptions.push(
  "Baue alle drei Gunstwege aus. Verluste stärken deine künftigen Armeen.",
);
const paths = ["Tempel", "Tribut", "Opfergabe"];
const maxFaithLevel = 10;

const maxBarracks = 10;
const developmentCost = level => 40 + 15 * (level - 1);
const trainingDiscount = (p, t) => (p.barracks || 0) * (t < 6 ? 3 : 2);
function barracksPrice(p) {
  return p.barracks >= maxBarracks ? Infinity : developmentCost(p.barracks + 1);
}
function pathLevelCost(f, level) {
  const baseCost = developmentCost(level);
  return round(baseCost * (f === 0 ? 0.85 : 1));
}
function pathPrice(p, id) {
  return id >= 0 &&
    id < 3 &&
    pathRank(p, id) < maxFaithLevel &&
    (p.f === 7 || p.path === -1 || p.path === id)
    ? pathLevelCost(p.f, pathRank(p, id) + 1)
    : Infinity;
}
function pathBonus(path, level) {
  return path === 0
    ? 0.25 * level
    : path === 1
      ? tributePerLevel * level
      : 2 * level;
}
function killReward(p, t) {
  return (p.f === 4 ? 6 : 0) + (t >= 6 ? 7 : 3) + pathBonus(2, pathRank(p, 2));
}
const tributePerLevel = 7;
const ultimateUnlockCost = 90;
function tributeBonus(t, level) {
  return pathBonus(1, level) * (t === 3 ? 0.5 : 1);
}
function breakthrough(p, t, l) {
  return (
    (p.f === 3 ? 4 : 0) +
    (t === 3 ? (l >= 2 ? 25 : 15) : 5) +
    tributeBonus(t, pathRank(p, 1))
  );
}

function income(p, level = pathRank(p, 0)) {
  return 1 + pathBonus(0, level);
}
function weapon(p, t) {
  return 1; // Conditional faction bonuses are resolved during combat, not in base stats.
}
function upgradeCost(p, t, l) {
  return round(upCost[+(t >= 6)][l] * (p.f === 5 && l >= 2 ? 0.8 : 1));
}
const prices = [0, 0, 0, 35, 50, 60, 85, 105, 130, 155],
  upCost = [
    [30, 50, 90, 180],
    [50, 90, 150, 300],
  ];
const gifts = [
  [
    "Gunstweg-Ausbau 15 % günstiger.",
    "Phalanx: Verbündete im Umkreis von 200 Schritten senken den erlittenen Schaden. Einer gibt 10 %, zwei geben 15 %, ab drei sind es 20 %.",
    "Götterkräfte haben 20 % kürzere Abklingzeiten.",
  ],
  [
    "Du erhältst 2 Gunst je gefallener Basiseinheit und 4 je gefallener Kreatur.",
    "Fällt eine eigene Einheit endgültig, greifen Verbündete auf ihrer Linie 8 s lang 35 % schneller an.",
    "Jede Kreatur und jede 4. Basiseinheit hinterlassen beim endgültigen Tod ein Gerippe. Beschwörungen zählen nicht.",
  ],
  [
    "Hat der Angreifer weniger als 50 % Leben, bringt sein Abschuss 2 zusätzliche Gunst.",
    "Unter 50 % Leben greifen Verwundete bis zu 60 % schneller an.",
    "Verwundete Kreaturen unter 50 % Leben laufen 50 % schneller und ignorieren Verlangsamung.",
  ],
  [
    "Durchbrüche bringen +4 Gunst. Basiseinheiten rund 20 % günstiger freischalten.",
    "Alle Einheiten laufen 20 % schneller.",
    "Kreaturen brauchen 13 % weniger Produktionszeit.",
  ],
  [
    "Abschüsse bringen +6 Gunst.",
    "Nach einem Abschuss erhält der Angreifer 10 s lang +35 % Schaden und Lauftempo.",
    "Sonnenkraft: Kreaturen heilen nach jedem Abschuss 25 % ihres Lebens.",
  ],
  [
    "Einheitenstufen III und IV kosten 20 % weniger.",
    "Auf deiner Feldhälfte erleiden deine Einheiten 20 % weniger Schaden.",
    "Kreaturen verursachen gegen Ziele unter 50 % Leben +30 % Schaden.",
  ],
  [
    "Abschüsse in der Sturmfront bringen +3 Gunst.",
    "Auf der gegnerischen Hälfte +15 % Schaden.",
    "Auf zwei Sturmlinien steigen Schaden und Lauftempo um 35 %. Alle 15 s zieht der Sturm weiter.",
  ],
];
gifts.push([
  "Alle drei Gunstwege lassen sich unabhängig bis Stufe 10 ausbauen.",
  "Nach jeweils 25 eigenen Verlusten starten neue Truppen mit 5 % mehr Leben, maximal +25 %.",
  "Samsara verkürzt die Produktion von Kreaturen um 1 % je drei gefallene eigene Kreaturen, maximal 30 %.",
]);
const powers = [
  ["Aigis des Zeus", "Zeusblitz", "Zorn des Olymp"],
  ["Totenmarsch", "Totenerweckung", "Urteil des Anubis"],
  ["Huginn und Muninn", "Schlachtruf", "Einherjer"],
  ["Licht der Sonne", "Sonnenblendung", "Sonnenaufgang"],
  ["Sonnenstrahl", "Blutopfer", "Sonnenportal"],
  ["Todesomen", "Schrei der Morrígan", "Schleier der Anderswelt"],
  ["Nachhall des Sturms", "Sturmstoss", "Zorn des Himmels"],
];
powers.push(["Vergeltung Shivas", "Trishula", "Mahakala"]);
const spellCooldown = (f, k) =>
    [
      [48, 120],
      [45, 150],
      [50, 150],
      [50, 150],
      [45, 150],
      [55, 150],
      [50, 150],
      [50, 150],
      [50, 150],
    ][f][k],
  spellCost = (f, k) => (k ? (f >= 6 ? 45 : 40) : 0);
// Shared by simulation, opponent view, tooltips and upgrade cards.
const divinePrices = [40, 60, 90, 150];
const divine = {
  aegis: [35, 50, 70, 95, 125],
  bolt: [100, 120, 150, 190, 240],
  stun: [1, 1, 1.5, 2, 2.5],
  storm: [60, 70, 90, 120, 160],
  march: [10, 15, 25, 40, 60],
  boneHP: [80, 90, 105, 125, 150],
  boneD: [10, 15, 20, 30, 40],
  judge: [15, 20, 25, 35, 45],
  raven: [10, 15, 20, 25, 35],
  period: [25, 25, 25, 20, 20],
  cry: [10, 15, 25, 35, 50],
  ghostHP: [100, 115, 140, 175, 220],
  ghostD: [15, 20, 25, 35, 50],
  rage: [10, 15, 25, 35, 50],
  blind: [2, 2.5, 3, 4, 5],
  dawn: [20, 25, 35, 50, 70],
  ray: [75, 90, 115, 150, 200],
  offering: [15, 20, 30, 45, 65],
  portal: [10, 12.5, 15, 20, 30],
  omen: [10, 15, 25, 40, 60],
  fear: [2, 2.5, 3, 4, 5],
  mist: [10, 15, 25, 40, 60],
};
const legends = [
  [
    [
      "Donnerschild",
      "Bricht die Aigis, betäubt sie Feinde im Umkreis 100 für 1 s.",
    ],
    [
      "Kettenblitz",
      "Zwei weitere Feinde der Linie erleiden je 50 % Blitzschaden.",
    ],
    ["Donnersturm", "Alle getroffenen Gegner sind 2 s betäubt."],
  ],
  [
    ["Geisterschritt", "Skelette weichen dem ersten Waffentreffer aus."],
    ["Grabwache", "Jedes erweckte Skelett erhält 50 Schildpunkte."],
    ["Seelenernte", "Aus jedem regulären Opfer steigt sofort ein Skelett auf."],
  ],
  [
    ["Rabenschwarm", "Vier Raben greifen statt zwei an."],
    ["Hall der Berge", "Der Ruf erreicht auch beide Nachbarlinien."],
    ["Bifröst", "Alle sieben Einherjer starten in der Feldmitte."],
  ],
  [
    [
      "Ewige Flamme",
      "Jeder eigene Abschuss erneuert den Temposchub des Angreifers.",
    ],
    ["Sonnenfinsternis", "Nachbarlinien werden halb so lange geblendet."],
    ["Sonnenmantel", "Jede betroffene Einheit erhält einen Schild mit 75 LP."],
  ],
  [
    ["Zwillingssonne", "Ein zweiter Gegner wird mit voller Kraft getroffen."],
    [
      "Göttergabe",
      "Die ganze Linie profitiert, ohne dass jemand geopfert wird.",
    ],
    ["Sonnentor", "Auch auf den Nachbarlinien starten Truppen in der Mitte."],
  ],
  [
    ["Bann der Morrígan", "Das Omen verwurzelt sein Ziel zusätzlich für 2 s."],
    ["Nachhall", "Nach der Flucht können Gegner weitere 3 s nicht angreifen."],
    ["Geistermoor", "Im Nebel laufen alle Feinde 30 % langsamer."],
  ],
  [
    ["Sturmherz", "Im Nachhall zusätzlich +20 % Angriffstempo."],
    ["Donnerfront", "Betäubt zusätzlich 2 s."],
    ["Orkan", "Der Sturm gewährt +40 % Schaden und Lauftempo."],
  ],
];
legends.push([
  [
    "Göttliches Urteil",
    "Stirbt der Bezwinger binnen 5 s, verliert der nächste Gegner einmalig 25 % seiner maximalen LP.",
  ],
  ["Göttlicher Einschlag", "Dreizacke blockieren auch beide Nachbarlinien."],
  [
    "Ende der Zeit",
    "Stoppt die Produktion. Gefallene zerfallen ohne Todeseffekte und Wiederkehr zu Asche.",
  ],
]);
const wallHP = [200, 300, 400, 500, 500],
  freezeTime = [2, 3, 4, 5, 5];
function pathRank(p, i) {
  return p.f === 7 ? p.paths[i] : p.path === i ? p.faith : 0;
}
function legacy(p) {
  return {
    life: min(25, floor(p.lost / 25) * 5),
  };
}
function inheritStats(a, bonus) {
  if (!bonus) return a;
  a.h *= 1 + bonus.life / 100 / a.gain;

  return a;
}
const winds = {
  echo: [3, 5, 8, 12, 15],
  shove: [75, 100, 100, 150, 200],
  slow: [25, 25, 40, 40, 40],
  duration: [3, 3, 5, 5, 5],
  sky: [8, 10, 13, 17, 20],
};
function stormLane(p, time) {
  const phase = (p.stormStart + floor(time / 15)) % 10;
  return min(phase, 10 - phase);
}
function inStorm(p, lane, time) {
  if (p.f !== 6) return false;
  const a = stormLane(p, time);
  return p.skyUntil > time || lane === a || lane === a + 1;
}
function windPower(G, u) {
  const p = G.ps[u.s];
  if (p.f !== 6) return 0;
  if (p.skyUntil > G.time && p.div[2] === 4) return 0.4;
  return inStorm(p, u.lane, G.time) || u.echoUntil > G.time ? 0.35 : 0;
}
const numberDE = (n) => String(n).replace(".", ",");
function rankEffect(f, j, n) {
  if (f === 8) return urRank(j,n);
  if (f === 7)
    return [
      vengeancePct[n] + " % Lebensverlust beim Bezwinger",
      wallHP[n] +
        " LP" +
        (" · " + (min(n,3)+1)*10 + " % Reflexion"),
      freezeTime[n] + " s Zeitstillstand",
    ][j];
  if (f === 6)
    return [
      winds.echo[n] + " s Nachhall",
      winds.shove[n] +
        " Schritte · Lauftempo −" +
        winds.slow[n] +
        " % für " +
        winds.duration[n] +
        " s",
      winds.sky[n] + " s auf allen Linien",
    ][j];
  const v = divine;
  return [
    [
      v.aegis[n] + " Schildpunkte",
      v.bolt[n] + " Schaden · " + numberDE(v.stun[n]) + " s Betäubung",
      v.storm[n] + " Schaden, " + v.storm[n] / 2 + " je Nebenziel",
    ],
    [
      "+" + v.march[n] + " % Lauftempo",
      v.boneHP[n] + " LP · " + v.boneD[n] + " Schaden",
      "Hinrichtung bis " + v.judge[n] + " % LP",
    ],
    [
      (n === 4 ? 4 : 2) +
        " × " +
        v.raven[n] +
        " Schaden alle " +
        v.period[n] +
        " s",
      "+" + v.cry[n] + " % Schaden",
      v.ghostHP[n] + " LP · " + v.ghostD[n] + " Schaden",
    ],
    [
      "+" + v.rage[n] + " % Angriffstempo",
      numberDE(v.blind[n]) + " s Blendung",
      "+" + v.dawn[n] + " % Lauf- und Angriffstempo",
    ],
    [
      v.ray[n] + " Sonnenschaden",
      v.offering[n] + " % Heilung",
      numberDE(v.portal[n]) + " s Portalzeit",
    ],
    [
      "+" + v.omen[n] + " % erlittener Schaden",
      numberDE(v.fear[n]) + " s Flucht",
      v.mist[n] + " s Nebel",
    ],
  ][f][j];
}
function powerText(p, withLegend = true) {
  if (p.f === 8) return urText(p,withLegend);
  const [a, b, c] = p.div,
    v = divine;
  return [
    [
      "Mit zwei Verbündeten im Umkreis von 200 Schritten erhält die Einheit einmalig " +
        v.aegis[a] +
        " Schildpunkte.",
      "Das Ziel mit den meisten LP auf der Linie erleidet " +
        v.bolt[b] +
        " Schaden und ist " +
        numberDE(v.stun[b]) +
        " s betäubt.",
      "Je Linie " +
        v.storm[c] +
        " Schaden am Ziel mit den meisten LP und je " +
        v.storm[c] / 2 +
        " auf zwei weitere.",
    ],
    [
      "Skelette laufen " + v.march[a] + " % schneller.",
      "Alle Gerippe erheben sich mit " +
        v.boneHP[b] +
        " LP und " +
        v.boneD[b] +
        " Schaden. Ab Schwertkämpferstufe II je Stufe +5 % Schaden. Durchbruch: 1 % und 3 Gunst.",
      "Richtet Feinde bis " +
        v.judge[c] +
        " % Leben hin. " +
        (c === 4 ? "" : "Reguläre Opfer hinterlassen Gerippe."),
    ],
    [
      (a === 4 ? "Vier" : "Zwei") +
        " Raben treffen alle " +
        v.period[a] +
        " s das am schwersten verwundete Ziel unter 50 % Leben für je " +
        v.raven[a] +
        ".",
      "Entfernt negative Effekte auf der Linie und gewährt 6 s lang +" + v.cry[b] + " % Schaden.",
      "Je Linie ein Einherjer mit " +
        v.ghostHP[c] +
        " LP und " +
        v.ghostD[c] +
        " Schaden. Durchbruch 1 %.",
    ],
    [
      "Im ersten Kampf 5 s lang +" + v.rage[a] + " % Angriffstempo.",
      "Feinde der Linie können " + numberDE(v.blind[b]) + " s nicht angreifen.",
      "Entfernt negative Effekte deiner Armee. 10 s lang +" +
        v.dawn[c] +
        " % Lauf- und Angriffstempo.",
    ],
    [
      "Jeder fünfte Abschuss trifft den nächsten Feind mit " +
        v.ray[a] +
        " Sonnenschaden.",
      (b === 4
        ? "Alle Verbündeten der Linie erhalten"
        : "Opfert die Basiseinheit mit dem geringsten Lebensanteil auf der Linie. Alle übrigen Verbündeten dort erhalten") +
        " " +
        v.offering[b] +
        " % Heilung und 8 s +25 % Angriffstempo.",
      "Neue Einheiten der Linie starten " +
        numberDE(v.portal[c]) +
        " s lang in der Feldmitte.",
    ],
    [
      "Beim ersten Betreten deiner Hälfte erleiden Gegner 8 s lang +" +
        v.omen[a] +
        " % Schaden.",
      "Feinde der Linie fliehen " +
        numberDE(v.fear[b]) +
        " s und können nicht angreifen.",
      "Auf dem ganzen Feld gelten der Schutz deiner Hälfte und beide Púca-Formen für " +
        v.mist[c] +
        " s. Markiert neue Ziele mit Todesomen.",
    ],
    [
      "Beim Weiterziehen bleiben die Sturmwerte " +
        winds.echo[a] +
        " s erhalten. Keine Zusatzgunst im Nachhall.",
      "Stösst Feinde der Linie um " +
        winds.shove[b] +
        " Schritte zurück und bremst sie " +
        winds.duration[b] +
        " s um " +
        winds.slow[b] +
        " %.",
      "Alle Linien im Sturm für " +
        winds.sky[c] +
        " s. Kein zusätzlicher Nachhall.",
    ],
    [
      "Besiegt ein Gegner eine eigene Kreatur, verliert er " +
        vengeancePct[a] +
        " % seiner maximalen LP. Ignoriert Rüstung und Schilde.",
      "Dreizack blockiert Gegner 15 s. " + rankEffect(7, 1, b) + ".",
      "Hält alle gegnerischen Einheiten " +
        freezeTime[c] +
        " s an. Deine Truppen kämpfen weiter.",
    ],
  ][p.f].map(
    (t, j) =>
      t + (withLegend && p.div[j] === 4 ? " " + legends[p.f][j][1] : ""),
  );
}
const signatureType = [0, 6, 5, 4, 8, 9, 6, 7],
  undead = (u) => u.f === 1 && (u.t === 6 || u.kind === "bone");
const bonuses = [0, 5, 10, 15, 20];
// Produktion, Laufzeit, Leben, Schaden, Treffer/s, Reichweite, Nah/Fern, Durchbruch (nur Basis)
const roster = [
  [
    [4, 30, 95, 20, 1, 30, 10, 50, 2],
    [5, 32.5, 120, 30, 0.75, 60, 20, 0, 2],
    [6.5, 35, 75, 25, 0.65, 250, 0, 0, 3],
    [3, 18.5, 35, 5, 1, 25, 0, 0, 1],
    [8, 16, 210, 35, 0.85, 35, 25, 30, 4],
    [11, 45, 310, 55, 0.6, 35, 35, 15, 5],
  ],
  [
    [9, 25, 270, 50, 0.65, 45, 15, 15],
    [8, 30, 150, 25, 0.75, 225, 5, 5],
    [14.5, 35, 275, 65, 0.4, 275, 10, 15],
    [14.25, 30, 450, 30, 0.65, 75, 15, 10],
  ],
  [
    [5.5, 30, 125, 25, 0.75, 40, 15, 20],
    [9, 25, 250, 30, 0.75, 50, 15, 20],
    [9, 25, 275, 45, 0.6, 50, 20, 15],
    [14.5, 30, 300, 25, 1.2, 200, 20, 20],
  ],
  [
    [9, 27.5, 250, 30, 0.75, 40, 15, 10],
    [8, 15, 150, 10, 0.8, 175, 10, 20],
    [11, 40, 350, 35, 0.5, 60, 20, 15],
    [10.5, 17.5, 250, 40, 1, 40, 15, 15],
  ],
  [
    [6, 20, 150, 20, 1, 35, 10, 5],
    [8, 22.5, 100, 20, 0.9, 200, 0, 10],
    [12, 30, 300, 60, 0.6, 50, 20, 10],
    [15.5, 25, 300, 40, 0.65, 200, 10, 20],
  ],
  [
    [7, 22.5, 165, 35, 1, 35, 5, 10],
    [10, 30, 150, 20, 0.8, 225, 5, 10],
    [7.6, 20, 250, 30, 1, 40, 15, 10],
    [8, 25, 200, 10, 0.6, 225, 5, 10],
  ],
  [
    [8, 40, 225, 30, 0.5, 40, 40, 30],
    [6.25, 15, 150, 9, 0.8, 250, 5, 10],
    [10, 25, 250, 45, 0.8, 45, 20, 15],
    [10.5, 50, 500, 20, 0.5, 75, 25, 25],
  ],
  [
    [7.75, 25, 350, 30, 0.75, 45, 20, 15],
    [6.25, 15, 150, 30, 1.2, 40, 5, 10],
    [7, 15, 125, 0, 0.75, 200, 5, 5],
    [8.25, 20, 250, 35, 1, 50, 15, 10],
  ],
];
roster.push([
  [7, 25, 200, 20, 1, 40, 15, 5],
  [10, 25, 225, 35, 1, 45, 15, 10],
  [10, 20, 225, 30, 1, 45, 15, 10],
  [17, 40, 650, 80, 0.5, 50, 25, 20],
]);
// Use the original duration before faction bonuses or Samsara.
function creaturePoints(seconds) {
  if (seconds <= 6) return 4;
  if (seconds <= 8) return 5;
  if (seconds <= 10) return 6;
  if (seconds <= 12) return 8;
  if (seconds <= 15) return 10;
  if (seconds <= 18) return 12;
  return 15;
}
// Preserve breakthrough rewards when a production buff crosses a time tier.
const creatureScores = { 6: 6, 7: 5, 8: 8, 9: 10, 16: 4, 17: 6, 18: 6, 19: 10, 26: 6, 27: 5, 28: 8, 29: 8, 36: 4, 37: 5, 38: 8, 39: 10, 46: 5, 47: 6, 48: 6, 49: 10, 56: 5, 57: 5, 58: 8, 59: 10, 66: 6, 67: 4, 68: 5, 69: 6, 76: 5, 77: 6, 78: 8, 79: 15 };
function stats(f, t, l = 0) {
  let [time, run, h, d, aps, r, m, p, score] =
      t < 6 ? roster[0][t] : roster[f + 1][t - 6],
    baseScore =
      t < 6 ? score : (creatureScores[f * 10 + t] ?? creaturePoints(time)),
    gain = 1 + bonuses[clamp(l, 0, 4)] / 100;
  if (f === 3) {
    run /= 1.2;
    if (t >= 6) time = round(time * 87) / 100;
  }
  return {
    time,
    h: h * gain,
    d: d * gain,
    rate: 1 / aps,
    v: 1000 / run,
    r,
    m,
    p,
    score: baseScore,
    gain,
  };
}
const skills = `
Schildkampf|Verursacht 80 % mehr Schaden gegen Speerkämpfer. Fernschutz halbiert den Schaden von Fernangriffen.|Blockt den ersten Waffentreffer.|Jeder dritte Treffer betäubt 0,5 s.|Nach einem Block verursacht der nächste Hieb 50 % mehr Schaden.|Blockt zusätzlich jeden vierten Treffer.
Speerwall|Stoppt den Ansturm der Kavallerie und verursacht gegen sie 150 % mehr Schaden.|Erster Treffer bremst 3 s um 50 %.|Ein zweites Ziel hinter dem ersten erleidet den halben Schaden.|Erster Treffer hält 2 s fest.|Jeder dritte Stich trifft drei Ziele voll und stösst zurück.
Bogenschütze|Doppelter Schaden gegen schwere Infanterie.|Der erste Pfeil verursacht 50 % mehr Schaden.|Ignoriert die Hälfte des gegnerischen Fernschutzes.|Jeder dritte Pfeil verursacht doppelten Schaden.|Jede Salve trifft bis zu drei Ziele.
Plünderer|Ein Durchbruch bringt vor Boni 15 statt 5 Gunst.|Im letzten Drittel +30 % Lauftempo.|Jeder Durchbruch bringt nochmals 10 Gunst mehr.|Tod in Gegnerhälfte bringt 5 Gunst.|Umgeht den ersten Gegner und weicht dem ersten Waffentreffer aus.
Kavallerie|Der erste Angriff verursacht doppelten Schaden, ausser gegen Speerkämpfer.|Der Ansturm stösst das Ziel zurück und betäubt es 1 s.|Der Ansturm trifft ein zweites Ziel mit halbem Schaden.|Der Ansturm verursacht 300 % Schaden.|Abschuss erneuert Ansturm, jeweils +50 Prozentpunkte bis ein Speer stoppt.
Schwere Infanterie|Verursacht 30 % mehr Schaden gegen Kreaturen.|Unbeugsam: Immun gegen Rückstösse. Blockiert alle 8 s den ersten Kontrollversuch.|Jeder dritte Schlag trifft alle in Reichweite.|Titanenschlächter: Jeder dritte Schlag verursacht gegen Kreaturen zusätzlich 8 % ihrer maximalen LP als Waffenschaden.|Unter 30 % Leben wird die Einheit einmalig 4 s unverwundbar. Hinrichtungen bleiben tödlich.
Formationsbrecher|Jeder zweite Hieb stösst das Ziel 50 Schritte zurück.|Der Rückstoss beträgt 100 Schritte.|Stösst das Ziel gegen einen Gegner, erleiden beide 50 % des Waffenschadens.|Beide Gegner erleiden bei einer Kollision den vollen Waffenschaden.|Stampede: Rückstoss setzt sich durch die Reihe fort. Pro Ziel nur einmal Kollisionsschaden.
Versteinerung|Vier Treffer auf dasselbe Ziel versteinern für 1,7 s.|Bremst 3 s um 30 %.|Drei Treffer genügen.|Versteinerte Ziele erleiden 30 % mehr Schaden.|Erster Treffer je Ziel versteinert sofort.
Belagerung|Weitere Gegner im Radius von 75 Schritten um den Einschlag erleiden 35 % Schaden.|Der Wirkungsradius steigt auf 100 Schritte.|Weitere Gegner erleiden 55 % des direkten Treffers.|Das Hauptziel verliert 5 s lang 20 Prozentpunkte Fernschutz, höchstens bis auf 0 %.|Jeder dritte Fels verursacht doppelten Schaden im Radius von 150 Schritten und trifft auch Nachbarlinien.
Vielköpfigkeit|Zwei Köpfe beissen für je 50 % Schaden. Unter 75 %, 50 % und 25 % Leben wächst je ein Kopf. Sie teilen die Bisse auf oder greifen alle denselben Gegner an.|Giftzähne verursachen 3 s lang 5 Schaden pro Sekunde. Weitere Bisse erneuern das Gift.|Neue Köpfe erreichen Gegner in bis zu 150 Schritten Entfernung.|Todesraserei erhöht das Angriffstempo unter 50 % Leben um 30 %.|Ungeheuer von Lerna. Je zwei neue Köpfe pro Schwelle, bis zu acht. Neue Köpfe erreichen auch Nachbarlinien.
Wiederauferstehung|Kehrt einmal nach 3 s mit 35 % Leben zurück.|Bei der Rückkehr besitzt die Mumie 55 % ihrer Lebenspunkte.|Der Bezwinger der Mumie verursacht 5 s lang 25 % weniger Waffenschaden.|Todeskult: Auch vorläufige Tode gewähren der Linie 8 s +35 % Angriffstempo, nicht stapelbar.|Die Mumie kann zweimal zurückkehren. Eine Hinrichtung verhindert die Rückkehr.
Giftstachel|Gift für 5 s. Ignoriert Rüstung und kostet pro Sekunde 2 % der maximalen LP.|Vergiftete greifen 20 % langsamer an.|3 % der maximalen LP pro Sekunde.|Bis zwei Giftstapel pro Ziel.|Hat das vergiftete Ziel weniger als 50 % Leben, nimmt es doppelten Giftschaden.
Lebensraub|Heilt sich um 25 % des verursachten Waffenschadens.|Jeder Abschuss heilt 15 % der eigenen maximalen LP.|35 % Lebensraub.|Je Abschuss +15 % Schaden.|Der nächste Treffer nach einem Abschuss verursacht doppelten Schaden.
Fluch des Pharaos|Jeder Treffer senkt den Waffenschaden für 6 s um 7 %, bis zu viermal.|Entkräftung erlaubt fünf Stapel, bis zu 35 % weniger Waffenschaden.|Vergeltung lässt Angreifer pro Stapel 7 % ihres verursachten Waffenschadens selbst erleiden.|Verdammnis lähmt beim dritten Stapel einmal pro Gegner für 1 s.|Fluch der Ewigkeit erfasst auch Gegner im Radius von 150 Schritten, inklusive Nachbarlinien.
Trollblut|Regeneriert pro Sekunde 2,3 % der maximalen LP.|Unter 50 % Leben steigt die Regeneration auf 3,45 % pro Sekunde.|Jeder erfolgreiche Angriff heilt 2 % der maximalen LP.|Je Treffer auf dasselbe Ziel +5 % Angriffstempo bis +25 %. Zielwechsel setzt zurück.|Überlebt einmal mit 1 LP und heilt 5 s lang zusätzlich 10 % seiner maximalen LP pro Sekunde. Keine Rettung vor Hinrichtungen.
Schutz Walhallas|Alle 6 s erhält ein verwundeter Verbündeter im Radius von 150 Schritten für 8 s einen Schild mit 50 Schildpunkten.|Der Schild absorbiert 100 Schaden.|Der Radius steigt auf 250 Schritte und umfasst auch andere Linien.|Die Walküre vergibt alle 4 s einen Schild.|Bis zu drei Verbündete erhalten gleichzeitig einen Schild.
Frostaura|Gegner im Umkreis von 100 Schritten auf deiner Linie verlieren 30 % Angriffs- und Lauftempo. Nahkampfangreifer erleiden pro Treffer 7,5 Frostschaden.|Eisrüstung fügt Nahkampfangreifern pro Treffer 15 Frostschaden zu.|Die Aura erreicht 150 Schritte und erfasst Nachbarlinien.|Nach 5 s in der Aura frieren Gegner für 2 s ein. Danach beginnt die Zeit erneut.|Die Aura verursacht 10 Schaden pro Sekunde. Von diesem Riesen eingefrorene Gegner erleiden 50 % mehr Schaden.
Blutgeruch|+50 % Schaden gegen Ziele unter halbem Leben.|Das Ziel blutet 3 s lang und verliert dabei 10 LP pro Sekunde.|+40 % Lauftempo bei verwundetem Feind auf Linie.|Gegen Ziele unter 50 % Leben verursacht Fenrir doppelten Schaden.|Fenrir kämpft nach dem Tod 4 s weiter, kann aber keinen Durchbruch erzielen. Hinrichtungen verhindern die Raserei.
Flinkheit|Weicht Waffentreffern mit 25 % Chance aus.|35 % Ausweichchance.|Nach dem Ausweichen verursacht der nächste Schlag doppelten Schaden.|Nach dem Ausweichen greift Kappa 3 s lang 50 % schneller an.|45 % Ausweichchance. Bei jedem Ausweichen schlägt ein Wasserabbild einmal zu.
Täuschung|Merkt sich beim Start den letzten Kämpfer der Linie, sonst sich selbst. Bei Feindkontakt kopiert sie ihn mit 20 % LP und 15 % Schaden.|Schaden steigt auf 25 %. Abbilder haben nie Rüstung oder Fähigkeiten und bringen keine Gunst oder Durchbrüche.|Bei Feindkontakt entstehen zwei Abbilder.|Wer ein Abbild zerstört, wird 1,5 s betäubt.|Illusionsarmee ruft zusätzlich ein Abbild je Nachbarlinie. Alle Abbilder verschwinden mit Kitsune.
Rüstungsraub|Jeder Treffer senkt Nahschutz und Fernschutz des Ziels um je 5 Prozentpunkte.|Jeder Treffer senkt beide Schutzwerte um je 10 Prozentpunkte.|Übernimmt die Hälfte des entzogenen Schutzes, bis zu 50 % je Schutzwert.|Übernimmt den gesamten entzogenen Schutz, bis zu 50 % je Schutzwert.|Beide Schutzwerte des Gegners können auf −25 % sinken. Negative Werte erhöhen den erlittenen Schaden.
Feueratem|Trifft alle Ziele vor sich in Reichweite.|Verbrennt 3 s für 10 Schaden pro Sekunde.|Der Feueratem reicht 100 Schritte hinter das erste Ziel.|+30 % gegen brennende Ziele.|Jeder dritte Feueratem entzündet den Boden für 5 s. Gegner darin erleiden 20 Schaden pro Sekunde.
Hinterhalt|Abgetaucht nicht direkt durch Fernangriffe anvisierbar. Taucht nach Abschuss ab.|Beim Auftauchen verursacht der erste Angriff 150 % Schaden.|Unter Wasser +30 % Lauftempo.|Auftauchen verhindert 2 s lang Angriffe.|Schrecken der Tiefe: Unterquert abgetaucht den ersten Nahkämpfer, wenn dahinter ein Fernkämpfer steht.
Todesmal|Todesmal für 7 s. Beim Tod 55 Schaden im Radius 100. Jeder dritte Treffer aufs gleiche Ziel trifft es und sein Umfeld mit halber Explosionskraft.|Explosionsschaden steigt auf 75.|Markierte Gegner erleiden 20 % mehr Schaden.|Explosionen erreichen 150 Schritte und treffen auch Nachbarlinien.|Kettenreaktion überträgt das Todesmal auf alle von der Explosion getroffenen Gegner.
Raubtiersprung|Springt aus bis zu 150 Schritten Entfernung mit 150 % Schaden an. Nach jedem eigenen Abschuss in 0,65 s erneut bereit, auch bei Mumien.|Die Sprungweite steigt auf 250 Schritte.|Der Sprung verursacht doppelten Schaden.|Je Folgesprung +25 Prozentpunkte bis 300 % Schaden. Verfällt nach 8 s ohne Sprung.|Springt auch auf Nachbarlinien.
Sonnenfeder|Verbündete im Radius von 200 Schritten verursachen pro direktem Treffer zusätzlich 5,75 % der maximalen Ziel-LP als Schaden. Nicht stapelbar.|+20 % Angriffstempo für Verbündete.|Der Radius steigt auf 250 Schritte und umfasst auch andere Linien.|Bonusschaden steigt auf 11,5 % der maximalen Ziel-LP.|Göttlicher Siegeszug: Abschüsse in der Aura geben Verbündeten darin 5 s +35 % Schaden und Lauftempo.
Gestaltwandler|Der Púca kämpft auf deiner Hälfte als Bär und auf der gegnerischen als Wolf.|Als Bär regeneriert der Púca pro Sekunde 2 % seiner maximalen LP.|Nach dem Wechsel zum Wolf greift der Púca 5 s lang 50 % schneller an.|Der erste Wechsel zum Wolf heilt 30 % der maximalen LP.|Geist des Bären: Beim Wechsel bewacht einmalig ein Bär mit 50 % Leben die Mitte. Kein Durchbruch.
Todesprophezeiung|Markiert das relativ schwächste Ziel für 8 s. Pro Sekunde 5 Schaden plus 1 je 10 % fehlender LP, unabhängig von Rüstung. Nicht stapelbar.|Grundschaden steigt auf 10 pro Sekunde.|Je 10 % fehlender LP steigt der Schaden um 2 statt 1.|Beim Tod springt die Restdauer auf das relativ schwächste freie Ziel im Radius 150, auch auf Nachbarlinien.|Markiert bis zu drei Ziele nacheinander, auch auf Nachbarlinien. Danach greift sie das relativ schwächste an.
Hinrichtung|Bleiben nach dem Treffer höchstens 15 % Leben, stirbt das Ziel sofort. Rettungseffekte greifen nicht.|Die Hinrichtung greift bei höchstens 20 % Restleben.|+25 % gegen Ziele unter halbem Leben.|Jede Hinrichtung erhöht die Schwelle um 5 Prozentpunkte, bis auf 35 %.|Die Hinrichtungsschwelle kann auf bis zu 50 % steigen.
Wurzelgriff|Alle 6 s wird ein Gegner im Umkreis von 200 Schritten (erstmals 240) 3 s festgehalten. Er kann angreifen und ist danach 2 s vor erneutem Wurzelgriff geschützt.|Dornenfesseln halbieren das Angriffstempo gehaltener Gegner.|Hält bis zu zwei Gegner gleichzeitig fest.|Hält bis zu drei Gegner fest, auch auf Nachbarlinien.|Waldgefängnis verhindert während der 3 s auch Angriffe.
Flutwelle|Jeder dritte Angriff trifft Gegner bis 150 Schritte hinter dem Ziel mit halbem Schaden und stösst sie 50 Schritte zurück.|Die Welle reicht 200 Schritte hinter das Ziel.|Die Welle verursacht vollen Schaden.|Im Sturm jeder zweite Angriff.|Auch Nachbarlinien. Der Rückstoss beträgt 100 Schritte.
Jagd aus der Luft|Nach drei Angriffen 2 s unverwundbar in der Luft. Hält die Front. Sturzflug mit 150 % Schaden.|Der Sturzflug verursacht doppelten Schaden.|Landung betäubt 1 s.|Im Sturm nach zwei Angriffen.|300 % Schaden. Weitere Gegner im Radius von 100 Schritten erleiden die Hälfte.
Melodie des Lebens|Greift nie an. Heilt sofort, dann alle 5 s den relativ schwächsten Verbündeten im Radius von 200 Schritten um 40 LP. Keine Selbstheilung.|60 LP je Heilung.|Heilt bis zu zwei Verbündete.|Geheilte erhalten 5 s +20 % Angriffstempo, nicht stapelbar.|Heilt im Sturm alle Verbündeten um 80 LP, unabhängig von der Distanz. Ausserhalb bleiben zwei lokale Ziele.
Seelenmal|Jeder Treffer setzt für 5 s ein Seelenmal. Der nächste Waffentreffer eines anderen Einheitentyps verbraucht es für 25 Geistschaden ohne Rüstung.|40 Geistschaden.|Bis zu zwei Male je Ziel.|Im Sturm zwei Male pro Treffer.|Jenseits: Kämpft nach dem Tod 8 s unverwundbar weiter und löst eigene Male aus. Kein Durchbruch.
Umschlingen|Jeder dritte Angriff umschlingt für 2 s. Vasuki ist dabei unverwundbar und nicht anvisierbar. Beide setzen aus. Das Ziel erleidet 15 Schaden pro Sekunde.|Das Ziel erleidet 22,5 Würgeschaden pro Sekunde.|Verbündete verursachen am Ziel +30 % Schaden.|Jeder zweite Angriff umschlingt das Ziel.|Bis drei Ziele für 3 s.
Felswurf|Wirft alle 10 s einen Fels bis zu 250 Schritte weit und verursacht 40 Schaden. Greift weiter mit der Keule an.|Der Fels verursacht 50 Schaden.|Betäubt 1 s.|Jeder eigene Abschuss erneuert den Wurf.|Berggipfel trifft die Ziellinie und beide Nachbarlinien bis 100 Entfernung für 100 Schaden.
Raubflug|Wirft jeden Gegner einmal bis zu 150 Schritte zurück und verursacht 50 Schaden. Nach 2 s erneut bereit. Rückstossimmune Gegner bleiben stehen.|Die Wurfweite steigt auf 200 Schritte.|Der Aufprall verursacht 100 Schaden.|Im Flug unangreifbar.|Wirft Gegner bis zu 500 Schritte hinter die Formation. Je 50 Schritte Flugweite steigt der Schaden um 25.
Unaufhaltsam|Schiebt Gegner beim Angriff mit einem Viertel seines normalen Lauftempos zurück.|Immun gegen Rückstoss und Verlangsamung.|Im Kampf steigt das Lauftempo auf 40 % des normalen Werts.|Trifft bis vier Gegner mit vollem Schaden.|Volles Lauftempo im Kampf und immun gegen Kontrolle.`
  .trim()
  .split("\n")
  .map((row) => row.split("|"));

const details = (f, t) => skills[t < 6 ? t : f * 4 + t],
  roleName = (f, t) => (t < 6 ? roles[t] : details(f, t)[0]),
  info = (f, t) => details(f, t).slice(1);
function divineCost(p, j) {
  let l = p.div[j];
  return (j === 2 && !p.ult) || l >= 4 || (l === 3 && p.div.includes(4))
    ? Infinity
    : divinePrices[l];
}

const overtime = 600;
const tripleBreakthrough = 1200;
const breakthroughMultiplier = (seconds = 0) =>
  seconds < overtime
    ? 1
    : seconds < tripleBreakthrough
      ? 2
      : 3 + floor((seconds - tripleBreakthrough) / 300);
const points = (unit, seconds = 0) =>
  unit.score * (seconds < 300 ? 0.6 : breakthroughMultiplier(seconds));
function matchStats(f) {
  const units = () => Array(f===8?11:10).fill(0);
  return {
    trained: units(),
    defeats: units(),
    losses: units(),
    breaches: units(),
    laneBreaches: Array(7).fill(0),
    lanePoints: Array(7).fill(0),
    summoned: 0,
    refunds: 0,
    sacrifices: 0,
    unattendedKills: 0,
    income: 0,
    killGunst: 0,
    breachGunst: 0,
    damageBy: units(),
    damageTakenBy: units(),
    laneDamage: Array(7).fill(0),
    damage: 0,
    damageTaken: 0,
    damageOther: 0,
    damageSummoned: 0,
    shieldDamage: 0,
    shieldAbsorbed: 0,
    healed: 0,
    revivals: 0,
    spentUnlocks: 0,
    spentUnits: 0,
    spentFaith: 0,
    spentBarracks: 0,
    spentDivine: 0,
    spentSpells: 0,
    spells: [0, 0],
  };
}
function player(f) {
  return {
    f,
    g: 30,
    levels: prices.map((v) => (v ? -1 : 0)),
    paths: [0, 0, 0],
    lost: 0,
    mythLost: 0,
    path: -1,
    faith: 0,
    barracks: 0,
    bonus: 0,
    div: [0, 0, 0],
    wrapped: [],
    ult: false,
    cd: [0, 0],
    lane: 3,
    t: 0,
    productionTicks: 0,
    fallen: [],
    basicLosses: 0,
    kills: 0,
    passed: 0,
    tributePotential: 0,
    orders: 0,
    matchStats: matchStats(f),
    ...(f===8 ? {gates:0, gateCount:0, goddess:false} : {}),
    stormStart: f === 6 ? floor(Math.random() * 6) : 0,
  };
}
function match(a, b, level = 1) {
  return {
    ps: [player(a), player(b)],
    ...(a===8||b===8 ? {embers:[], returns:[], blessings:[]} : {}),
    time: 0,
    ticks: 0,
    units: [],
    bar: 50,
    fx: [],
    zones: [],
    waves: [],
    winner: -1,
    level,
    think: 1,
    buy: 4,
    id: 0,
    history: [{ time: 0, bar: 50 }],
  };
}
function locked(p, t) {
  return (
    p.levels.slice(t < 6 ? 0 : 6, t < 6 ? 6 : 10).includes(4) &&
    p.levels[t] !== 4
  );
}
// Individual unlock costs: combat value and support roles, rather than slot alone.
const creaturePrices = [
  [100, 95, 140, 120], // Greece
  [75, 105, 115, 135], // Egypt
  [85, 85, 105, 155], // Norse
  [65, 90, 120, 130], // Japan
  [75, 85, 80, 100], // Aztecs
  [80, 65, 120, 140], // Celts
  [100, 90, 95, 90],
];
creaturePrices.push([60, 100, 100, 160]);
function creatureDiscount(p) {
  if (!p.levels) return 0;
  const unlocked = p.levels.slice(6, 10).filter((level) => level >= 0).length;
  return min(unlocked, 3) * 10;
}
function unlockCost(p, t) {
  if (p.f===8 && t===10) return 0;
  if (t >= 6) {
    const base = creaturePrices[p.f][t - 6];
    return 5 * round((base * (100 - creatureDiscount(p))) / 500);
  }
  return p.f === 3 ? 5 * round((prices[t] * 0.8) / 5) : prices[t];
}
function price(p, t) {
  if (t===10) return Infinity;
  let l = p.levels[t];
  return l < 0
    ? unlockCost(p, t)
    : l === 4 || (l === 3 && locked(p, t))
      ? Infinity
      : upgradeCost(p, t, l);
}
function buy(G, s, t) {
  let p = G.ps[s],
    n =
      t >= 14
        ? (t === 17 ? barracksPrice(p) : pathPrice(p, t - 14))
        : t === 13 && !p.ult
          ? Infinity
          : t < 10
            ? price(p, t)
            : t === 10
              ? p.ult
                ? Infinity
                : ultimateUnlockCost
              : divineCost(p, t - 11);
  if (!Number.isFinite(n) || p.g < n) return false;
  p.g -= n;
  const m = p.matchStats;
  if (t === 17) m.spentBarracks += n;
  else if (t >= 14) m.spentFaith += n;
  else if (t >= 10) m.spentDivine += n;
  else if (p.levels[t] < 0) m.spentUnlocks += n;
  else m.spentUnits += n;
  if (t === 17) p.barracks++;
  else if (t >= 14) {
    p.path = t - 14;
    p.faith = ++p.paths[p.path];
  } else if (t === 10) p.ult = true;
  else if (t > 10) p.div[t - 11]++;
  else {
    let l = ++p.levels[t];
    for (let u of G.units)
      if (u.s === s && u.t === t && !u.summoned) {
        let a = inheritStats(stats(p.f, t, l), u.legacy);
        if (p.f===8) urBonus(p,a);
        u.hp *= a.h / u.h;
        // Preserve current form, attack cooldown and armour modifiers.
        Object.assign(u, { h: a.h, d: a.d, gain: a.gain, l });
        if (u.f === 2 && t === 9 && l === 4) effect(G, u, "chain");
      }
  }
  return true;
}
const dir = (s) => (s ? -1 : 1);
function spawn(G, s, t, lane, x = s ? 1000 : 0, kind = "", mult = 1) {
  let p = G.ps[s],
    l = kind === "bone" || t===10 ? 0 : max(0, p.levels[t]),
    a = stats(p.f, t, l);

  if (kind === "bone")
    Object.assign(a, {
      h: divine.boneHP[p.div[1]],
      d: divine.boneD[p.div[1]],
      rate: 1,
      r: 30,
      v: (1000 / 30) * (1 + divine.march[p.div[0]] / 100),
      p: 0,
      m: 10,
    });
  if (kind === "bone") {
    const gain = 1 + max(0, p.levels[0] - 1) * 0.05;
    a.d *= gain;
  }
  if (kind === "ghost")
    Object.assign(a, {
      h: divine.ghostHP[p.div[2]],
      d: divine.ghostD[p.div[2]],
      rate: 1,
      r: 30,
      v: 40,
      p: 15,
      m: 15,
    });
  const boon = p.f === 7 && !kind ? legacy(p) : null;
  inheritStats(a, boon);
  a.h *= mult;
  let u = {
    ...a,
    t,
    s,
    l,
    f: p.f,
    id: ++G.id,
    lane,
    x,
    hp: a.h,
    kind,
    summoned: !!kind,
    originType: kind === "child" ? t : undefined,
    cd: 0,
    shield: 0,
    first: true,
    hits: 0,
    heads: 1,
    stun: 0,
    slow: 0,
    poison: 0,
    skill: 0,
    flash: 0,
    revives: 0,
    swing: 0,
    rage: 0,
    age: 0,
    prevX: x,
    distance: 0,
    prevDistance: 0,
  };
  u.legacy = boon;
  if (p.f===8 && !kind) {
    urBonus(p,u); u.hp=u.h;
    if(t>=6) u.urn=[];
    if(t===10) { p.goddess=true; u.routeAt=G.time+5; }
  }
  if (keyOf(u) === 37) {
    // Snapshot before insertion. Later upgrades, deaths and lane changes cannot alter the copy.
    const model = G.units.findLast(v => v.s === s && v.lane === lane &&
      !v.summoned && !isWall(v) && live(v)) || u;
    const {t, h, d, r, rate, v} = model;
    u.pattern = {t, h, d, r, rate, v};
  }

  u.met = new Set();
  u.dive = u.f === 4 && t === 6;
  u.ready = u.f === 4 && t === 8;
  u.jumps = 0;
  u.wind = -1;
  if (!p.f && t === 9) u.heads = 2;
  G.units.push(u);
  if (u.summoned) p.matchStats.summoned++;
  else p.matchStats.trained[t]++;
  if (kind === "reborn") p.matchStats.revivals++;
  return u;
}
function effect(G, u, type, life = 0.45, extra = {}) {
  G.fx.push({
    type,
    x: u.x,
    lane: u.lane,
    s: u.s,
    life,
    total: life,
    ...extra,
  });
}
const live = (u) => u.hp > 0 && !u.gone,
  dist = (u, v) => Math.hypot(u.x - v.x, (u.lane - v.lane) * 100),
  ratio = (u) => u.hp / u.h,
  weakest = (a, b) => ratio(a) - ratio(b),
  keyOf = (u) => (u.summoned ? -1 : u.t < 6 ? u.t : u.f * 10 + u.t);
function near(G, u, r, side = u.s, wide = true) {
  return G.units.filter(
    (v) =>
      live(v) && v.s === side && (wide || u.lane === v.lane) && dist(u, v) <= r,
  );
}
function heal(G, u, n) {
  if (!live(u) || u.doom || u.hp >= u.h) return;
  n = min(n, u.h - u.hp);
  u.hp += n;
  G.ps[u.s].matchStats.healed += n;
  if (n > 2 || G.time >= (u.healAt || 0)) {
    effect(G, u, "heal", 0.45);
    u.healAt = G.time + 0.9;
  }
}
function shield(G, u, n, duration = 0) {
  if (u.shield > 0) return;
  u.shield = u.shieldMax = n;
  u.protect = duration;
  effect(G, u, "ward", 0.6);
}
const isWall = (u) => u.kind === "trident",
  colossus = (u) => keyOf(u) === 79 && u.l === 4,
  fixed = (u) =>
    u.kind === "bearSpirit" ||
    isWall(u) ||
    (u.l > 0 && [5, 79].includes(keyOf(u))),
  frozen = (G, s) => G.ps[s].freezeUntil >= G.time - 1e-8,
  ashes = (G, s) => frozen(G, s) && G.ps[s].ash;
function trishula(G, s, lane, l) {
  const d = dir(s);
  for (let i = 0; i < 7; i++) {
    if (abs(i - lane) > (l === 4 ? 1 : 0)) continue;
    const q = G.units
      .filter(
        (v) => v.s !== s && v.lane === i && live(v) && !v.wrap && !isWall(v),
      )
      .sort((a, b) => d * (a.x - b.x))[0];
    const x = clamp(q ? q.x - 12 * d : s ? 450 : 550, 0, 1000);
    const u = spawn(G, s, 0, i, x, "trident");
    G.ps[s].matchStats.summoned--;
    Object.assign(u, {
      hp: wallHP[l],
      h: wallHP[l],
      d: 0,
      m: 0,
      p: 0,
      v: 0,
      l,
      ttl: 15,
      r: 0,
      time: 0,
    });
    effect(G, u, "lotus", 0.55);
  }
}
const vengeancePct = [10, 15, 20, 25, 25];
function shivaStrike(G, target, rank) {
  // Divine damage has no unit killer. It cannot trigger reciprocal revenge.
  const loss = take(
    G,
    target,
    (target.h * vengeancePct[rank]) / 100,
    null,
    false,
    false,
    true,
  );
  if (!loss) return;
  if (rank === 4) target.judgmentUntil = G.time + 5;
  target.eyeUntil = G.time + 0.8;
  if (!live(target)) effect(G, target, "thirdEye", 0.8);
}
function passJudgment(G, u) {
  let closest = null,
    distance = Infinity;
  for (const v of G.units) {
    if (v.s !== u.s || !live(v) || v.wrap || isWall(v) || v.summoned) continue;
    const d = dist(u, v);
    if (d < distance) {
      closest = v;
      distance = d;
    }
  }
  // Rank III deals the same loss without marking a new carrier.
  if (closest) shivaStrike(G, closest, 3);
}
function carry(G, u, q, en) {
  const d = dir(u.s);
  let range = u.l ? 200 : 150;
  if (u.l === 4)
    for (const v of en)
      if (!isWall(v)) range = max(range, min(500, (v.x - q.x) * d + 35));
  u.grabbed ??= new Set();
  u.grabbed.add(q.id);
  const end = clamp(q.x + d * range, 0, 1000);
  u.lift = { q, from: u.x, start: q.x, end, left: 0.8 };
  q.carrier = u;
  q.coil = null;
  u.walk = q.walk = false;
}
function fly(G, u) {
  let a = u.lift,
    q = a.q;
  if (!live(q) || u.lane !== q.lane) {
    q.carrier = null;
    u.lift = null;
    return;
  }
  a.left = max(0, a.left - step);
  let f = 1 - a.left / 0.8;
  q.x = a.start + (a.end - a.start) * min(1, f / 0.75);
  u.x =
    a.from +
    dir(u.s) * min(abs(a.end - a.start) * 0.45, 80) * Math.sin(Math.PI * f);
  if (a.left < 1e-6) {
    u.x = a.from;
    u.lift = null;
    q.carrier = null;
    u.skill = 2;
    take(
      G,
      q,
      (u.l >= 2 ? 100 : 50) +
        (u.l === 4 ? 25 * floor(abs(q.x - a.start) / 50) : 0),
      u,
    );
    effect(G, q, "hit", 0.3);
  }
}
function constrict(G, u) {
  const a = u.wrap;
  a.left -= step;
  for (const v of a.targets)
    if (live(v) && v.coil === u) {
      if (v.lane !== u.lane || dist(u, v) > 140) v.coil = null;
      else take(G, v, (u.l ? 22.5 : 15) * step, u);
    }
  if (a.left < 1e-6 || !a.targets.some((v) => live(v) && v.coil === u)) {
    for (const v of a.targets) if (v.coil === u) v.coil = null;
    u.wrap = null;
  }
}
function boulder(G, u, q) {
  u.skill = 10;
  u.swing = 0.32;
  u.aim = q.x;
  u.stoneShot = { q, left: 0.45, x: u.x, lane: u.lane };
}
function impact(G, u) {
  const q = u.stoneShot.q;
  u.stoneShot = null;
  for (const v of u.l === 4
    ? G.units.filter(
        (v) =>
          v.s !== u.s && abs(v.lane - q.lane) <= 1 && abs(v.x - q.x) <= 100,
      )
    : [q])
    if (live(v) && !v.wrap) {
      take(G, v, u.l === 4 ? 100 : u.l ? 50 : 40, u);
      if (u.l >= 2) control(v, "stun", 1);
    }
  effect(G, q, "hit", 0.3);
}
function march(G, u, en, speed) {
  const d = dir(u.s),
    gap = 25;
  let dx = u.v * speed * step * (u.l === 4 ? 1 : u.l >= 2 ? 0.4 : 0.25);
  const crowd = en.filter(
    (q) => live(q) && !q.carrier && (q.x - u.x) * d <= u.r + 1,
  );
  if (crowd.some(fixed)) return;
  for (const q of crowd) {
    const lead = (q.x - u.x) * d;
    q.x = clamp(u.x + d * (dx + max(gap, lead)), 0, 1000);
  }
  u.x = clamp(u.x + d * dx, 0, 1000);
  u.distance += dx;
  u.walk = true;
}

function resistControl(u) {
  if (keyOf(u) !== 5 || !u.l || u.guardCD) return false;
  u.guardCD = 8;
  u.guardFlash = 0.4;
  return true;
}
function control(u, type, time) {
  if (isWall(u) || colossus(u) || (keyOf(u) === 79 && u.l && type === "slow"))
    return;
  if (type === "slow" && u.f === 2 && u.t >= 6 && ratio(u) < 0.5) return;
  if (resistControl(u)) return false;
  u[type] = max(u[type] || 0, time);
}
const debuffs =
  "slow stun root blind stone ice fear chill venom poison fire bleed torn omen mark prophecy curse hex silence chains".split(
    " ",
  );
function clean(u) {
  for (let k of debuffs) u[k] = 0;
  u.toxins = [];
  u.soulMarks = [];
  u.stings = [];
  u.rootedBy = null;
  u.gripRank = 0;
  u.deepFreeze = false;
  u.frostTime = 0;
}
function omen(G, u) {
  if (u.seen) return;
  u.seen = true;
  u.omen = 8;
  if (G.ps[1 - u.s].div[0] === 4) control(u, "root", 2);
  effect(G, u, "raven", 0.7);
}
function summonIllusions(G, u) {
  const pattern = u.pattern;
  const lanes = [u.lane];
  if (u.l >= 2) lanes.push(u.lane);
  if (u.l === 4) lanes.push(u.lane - 1, u.lane + 1);
  for (const [i, lane] of lanes.entries()) {
    if (lane < 0 || lane >= 7) continue;
    const sign = dir(u.s);
    let forward = i === 1 ? 52 : 28;
    for (const enemy of G.units) {
      const gap = (enemy.x - u.x) * sign;
      if (enemy.s !== u.s && enemy.lane === lane && live(enemy) && gap >= 0)
        forward = min(forward, max(0,gap-1));
    }
    const x = clamp(u.x + sign * forward, 0, 1000);
    const copy = spawn(G,u.s,pattern.t,lane,x,"shade");
    Object.assign(copy, pattern, {
      hp:pattern.h/5, h:pattern.h/5, d:pattern.d*(u.l ? 0.25 : 0.15),
      l:0, m:0, p:0, owner:u, originType:u.t,
    });
    effect(G,copy,"phantom",0.45);
  }
  u.mirrored = true;
}
function pharaohCurse(src, target) {
  const before = target.curse ? target.stacks : 0;
  target.stacks = min(src.l ? 5 : 4, before+1);
  target.curse = 6;
  target.sphinx = src;
  if (src.l >= 3 && target.stacks >= 3 && !target.condemned) {
    target.condemned = true;
    control(target,"stun",1);
    if (target.stun) target.chains = min(1,target.stun);
  }
}
function deathBurst(G, src, target, early) {
  const radius = src.l >= 3 ? 150 : 100;
  const damage = (src.l ? 75 : 55) * (early ? 0.5 : 1);
  effect(G,target,"nova",0.55,{radius,early});
  for (const v of near(G,target,radius,target.s,src.l>=3)) {
    if (v.wrap || v.flightUntil>G.time || isWall(v)) continue;
    if (src.l === 4 && v !== target) {
      v.mark = 7;
      v.marker = src;
      effect(G,target,"sunLink",0.32,{end:v.x,endLane:v.lane});
    }
    take(G,v,damage,src);
  }
}
function prophecyPower(v) {
  const rank = v.banshee.l;
  return (rank ? 10 : 5) + floor(10*(1-ratio(v))+1e-8)*(rank>=2 ? 2 : 1);
}
function canPredict(G,v) {
  return live(v) && !v.wrap && !v.carrier && !v.dive && !isWall(v) &&
    !(v.lift && v.l>=3) && !(v.flightUntil>G.time);
}
function passProphecy(G, u) {
  const next = near(G,u,150).filter(v => v !== u && !v.prophecy && canPredict(G,v))
    .sort((a,b)=>weakest(a,b) || dist(a,u)-dist(b,u) || a.id-b.id)[0];
  if (!next) return;
  next.banshee = u.banshee;
  next.prophecy = u.prophecy;
  effect(G,u,"soulFlight",0.42,{end:next.x,endLane:next.lane});
}
function take(
  G,
  u,
  n,
  src,
  execute = false,
  transfer = false,
  lifeLoss = false,
) {
  if (u.wrap || (u.lift && u.l >= 3)) return 0;
  if (u.flightUntil > G.time || u.spirit) return 0;
  if (!live(u) || (!execute && (u.iron || u.doom))) return 0;
  const p = G.ps[u.s],
    enemy = G.ps[1 - u.s],
    k = keyOf(u);
  if (execute) n = u.hp + u.shield;
  else if (!transfer && !lifeLoss) {
    if (
      u.coil &&
      live(u.coil) &&
      u.coil.l >= 2 &&
      src &&
      src !== u.coil &&
      src.s !== u.s
    )
      n *= 1.3;
    if (u.phalanx) n *= 1 - u.phalanx / 100;
    if (u.f === 5 && (p.mist > G.time || dir(u.s) * (u.x - 500) <= 0)) n *= 0.8;
    if (u.omen) n *= 1 + divine.omen[enemy.div[0]] / 100;
    if (u.mark && u.marker.l >= 2) n *= 1.2;
    if (u.ice && u.deepFreeze) n *= 1.5;
    if (u.stone && u.brittle) n *= 1.3;

    if (src?.f === 5 && src.t >= 6 && ratio(u) < 0.5) n *= 1.3;
  }
  if (u.f===8 && !execute && !transfer && !lifeLoss) n=urGuard(G,u,n,src);
  let block = lifeLoss ? 0 : min(u.shield, n);
  const effective = min(u.hp, max(0, n - block));
  const received = G.ps[u.s].matchStats;
  const attacker = G.ps[1 - u.s].matchStats;
  received.damageTaken += effective;
  received.shieldAbsorbed += block;
  if (!u.summoned) received.damageTakenBy[u.t] += effective;
  attacker.damage += effective;
  attacker.shieldDamage += block;
  attacker.laneDamage[u.lane] += effective;
  if (src && src.s !== u.s) {
    if (src.summoned) attacker.damageSummoned += effective;
    const type = src.summoned ? src.originType : src.t;
    if (Number.isInteger(type) && type >= 0 && type < attacker.damageBy.length)
      attacker.damageBy[type] += effective;
    else attacker.damageOther += effective;
  } else attacker.damageOther += effective;
  u.shield -= block;
  if (block && !u.shield && u.gateShield) {u.gateShield=false; if (!execute && u.l>=3) u.shatter=true;}
  if (block && !u.shield && u.thunderShield) {
    u.thunderShield = false;
    effect(G, u, "thunderbreak", 0.55);
    for (const a of near(G, u, 100, 1 - u.s)) control(a, "stun", 1);
  }
  u.hp -= n - block;
  if (
    isWall(u) &&
    src &&
    live(src) &&
    src.s !== u.s &&
    !isWall(src)
  )
    take(G, src, effective * ((min(u.l,3)+1)/10), u);
  if (n > 2) u.flash = 0.1;

  if (k === 5 && u.l === 4 && !u.saved && ratio(u) < 0.3 && u.hp > 0) {
    u.iron = 4;
    u.saved = true;
    effect(G, u, "ward", 0.8);
  }
  if (k === 9 && live(u)) grow(G, u);
  if (execute) {
    u.executed = true;
    effect(G, u, "execute", 0.72);
    combatCue(G,u,"Hingerichtet","power");
  }
  if (u.hp <= 0) {
    if (k === 26 && u.l === 4 && !u.burstUsed && !execute && !ashes(G, u.s)) {
      u.burstUsed = true;
      u.burst = 5;
      u.hp = 1;
      effect(G, u, "ward", 0.6);
      return effective;
    }
    if (ashes(G, u.s)) {
      u.killer = src;
      return effective;
    }
    if (!execute && k === 69 && u.l === 4 && !u.spirit) {
      u.spirit = true;
      u.doom = 8;
      u.hp = 1;
      u.killer = src;
      clean(u);
      effect(G, u, "spirit", 0.7);
    } else if (!execute && k === 29 && u.l === 4 && !u.doom) {
      u.doom = 4;
      u.killer = src;
      u.hp = 1;
      effect(G, u, "chain", 0.7);
    } else u.killer = src;
  }
  return effective;
}
function grow(G, u) {
  let count =
    2 +
    [0.75, 0.5, 0.25].filter((n) => ratio(u) < n).length * (u.l === 4 ? 2 : 1);
  if (count > u.heads) {
    u.grew = G.time;
    u.oldHeads = u.heads;
    u.heads = count;
    effect(G, u, "grow", 0.6);
  }
}
function raiseBone(G, s, b) {
  const u = spawn(G, s, 0, b.lane, b.x, "bone");
  if (G.ps[s].div[1] === 4) shield(G, u, 50);
  effect(G, u, "rise", 0.85);
}
const portalLane = (p, lane, time) =>
  p.portal?.until > time && abs(p.portal.lane - lane) <= p.portal.radius;
function cast(G, s, k) {
  const p = G.ps[s],
    f = p.f,
    l = p.div[k + 1],
    lane = p.lane,
    all = G.units.filter(live),
    own = all.filter((u) => u.s === s),
    enemy = all
      .filter(
        (u) => u.s !== s && !u.wrap && !u.spirit && !(u.flightUntil > G.time),
      )
      .sort((a, b) => b.hp - a.hp),
    here = (u) => u.lane === lane,
    foes = enemy.filter(here),
    army = own.filter(here),
    cost = spellCost(f, k);
  if (
    frozen(G, s) ||
    p.cd[k] > 0 ||
    p.g < cost ||
    (k && !p.ult) ||
    G.winner >= 0
  )
    return false;
  const flash = (type, life = 1) => effect(G, { lane, x: 500, s }, type, life);
  if (f===8) { if(!urCast(G,s,k,l)) return false; }
  else if (!k)
    switch (f) {
      case 7:
        trishula(G, s, lane, l);
        break;
      case 6:
        if (!foes.length) return false;
        for (const v of foes) {
          windPush(v, s, winds.shove[l]);
          control(v, "slow", winds.duration[l]);
          v.drag = winds.slow[l] / 100;
          if (l === 4) control(v, "stun", 2);
        }
        flash("gust", 0.85);
        break;
      case 0:
        if (!foes.length) return false;
        effect(G, foes[0], "bolt", 0.6);
        control(foes[0], "stun", divine.stun[l]);
        take(G, foes[0], divine.bolt[l]);
        if (l === 4)
          for (const other of foes.slice(1, 3)) {
            effect(G, other, "arc", 0.55, { end: foes[0].x });
            take(G, other, divine.bolt[l] / 2);
          }
        break;
      case 1:
        if (!p.fallen.length) return false;
        for (let b of p.fallen.splice(0)) {
          raiseBone(G, s, b);
        }
        break;
      case 2:
        const warriors =
          l === 4 ? own.filter((u) => abs(u.lane - lane) <= 1) : army;
        if (!warriors.length) return false;
        for (let u of warriors) {
          clean(u);
          u.shout = 6;
          effect(G, u, "ward", 0.5);
        }
        flash("runes");
        break;
      case 3:
        if (!foes.length) return false;
        for (let u of foes) control(u, "blind", divine.blind[l]);
        if (l === 4)
          for (const a of enemy)
            if (abs(a.lane - lane) === 1)
              control(a, "blind", divine.blind[l] / 2);
        flash("sunburst");
        break;
      case 4: {
        let v =
          l === 4
            ? null
            : army.filter((u) => !u.summoned && u.t < 6).sort(weakest)[0];
        if (!army.length || (l < 4 && (!v || army.length < 2))) return false;
        if (v) {
          v.gone = true;
          p.matchStats.sacrifices++;
          effect(G, v, "sacrifice", 1);
        } else flash("sunburst");
        for (let u of army)
          if (u !== v) {
            heal(G, u, u.h * (divine.offering[l] / 100));
            u.offering = 8;
          }
        break;
      }
      case 5:
        if (!foes.length) return false;
        for (let u of foes) {
          if (control(u, "fear", divine.fear[l]) === false) continue;
          if (l === 4) control(u, "blind", u.fear + 3);
        }
        flash("flock", 1.3);
        break;
    }
  else
    switch (f) {
      case 7:
        G.ps[1 - s].freezeUntil = G.time + freezeTime[l];
        G.ps[1 - s].ash = l === 4;
        flash("lotus", 1);
        break;
      case 0:
        if (!enemy.length) return false;
        for (let i = 0; i < 7; i++) {
          let targets = enemy.filter((u) => u.lane === i).slice(0, 3);
          targets.forEach((u, j) => {
            effect(G, u, j ? "arc" : "bolt", 0.65, {
              end: targets[0].x,
              delay: i * 0.06,
            });
            take(G, u, divine.storm[l] / (j ? 2 : 1));
            if (l === 4) control(u, "stun", 2);
          });
        }
        flash("thunder", 1.4);
        break;
      case 1: {
        let victims = enemy.filter(
          (u) => ratio(u) <= divine.judge[l] / 100 + 1e-8,
        );
        if (!victims.length) return false;
        for (let u of victims) {
          take(G, u, 0, null, true);
          if (!u.summoned) {
            if (l === 4) raiseBone(G, s, u);
            else p.fallen.push({ x: u.x, lane: u.lane });
          }
        }
        break;
      }
      case 2:
        for (let i = 0; i < 7; i++) {
          let v = spawn(G, s, 0, i, l === 4 ? 500 : s ? 1000 : 0, "ghost");
          effect(G, v, "gate", 1);
        }
        break;
      case 3:
        if (!own.length) return false;
        for (let u of own) {
          clean(u);
          u.sun = 10;
          if (l === 4) shield(G, u, 75);
        }
        flash("dawn", 1.8);
        break;
      case 4:
        p.portal = {
          lane,
          radius: l === 4 ? 1 : 0,
          until: G.time + divine.portal[l],
        };
        break;
      case 5:
        p.mist = G.time + divine.mist[l];
        enemy.forEach((u) => omen(G, u));
        break;
      case 6:
        p.skyUntil = G.time + winds.sky[l];
        flash("hurricane", 1.2);
        break;
    }
  p.cd[k] = spellCooldown(f, k);
  p.g -= cost;
  p.matchStats.spentSpells += cost;
  p.matchStats.spells[k]++;
  resolve(G);
  return true;
}
function death(G, u) {
  let p = G.ps[u.s],
    b = G.ps[1 - u.s],
    v = u.killer,
    k = keyOf(u),
    m = b.matchStats,
    l = u.l;
  u.gone = true;
  if (isWall(u)) return;
  if (u.lift) {
    u.lift.q.carrier = null;
    u.lift = null;
  }
  if (
    u.coil?.wrap &&
    !u.coil.wrap.targets.some((v) => live(v) && v.coil === u.coil)
  )
    u.coil.wrap = null;
  if (u.wrap) for (const a of u.wrap.targets) if (a.coil === u) a.coil = null;
  if (u.urSummon) {urDepart(G,u);return;}
  if (keyOf(u)===90 && urReturn(G,u)) return;
  const ash = ashes(G, u.s);
  if (ash) {
    u.executed = true;
    effect(G, u, "ash", 0.7);
  }
  if (!ash && u.judgmentUntil >= G.time - 1e-8) passJudgment(G, u);
  if (v && keyOf(v) === 77 && v.l >= 3) v.skill = 0;
  if (p.f === 7 && !u.summoned) {
    p.lost++;
    if (u.t >= 6) {
      p.mythLost++;
      if (!ash && v && v.s !== u.s && live(v) && !v.summoned && !isWall(v))
        shivaStrike(G, v, p.div[0]);
    }
  }
  // Each defeated life refreshes the leap independently of final kill rewards.
  if (v && live(v) && v.s !== u.s && keyOf(v) === 48) {
    v.ready = true;
    v.leapWait = leapRecovery;
  }
  if (k === 16 && !ash) {
    if (l >= 2 && v) v.hex = 5;
    if (!u.executed && u.revives < (l === 4 ? 2 : 1)) {
      if (l >= 3)
        for (const ally of G.units)
          if (ally.s === u.s && live(ally) && ally.lane === u.lane)
            ally.fury = 8;
      p.wrapped.push({ u, at: G.time + 3 });
      return;
    }
  }
  if (!u.executed)
    effect(G, u, "fall", 0.35, {
      t: u.t,
      f: u.f,
      kind: u.kind,
      summoned: u.summoned,
      bear: u.bear,
      wolf: u.wolf,
      heads: u.heads,
      l: u.l,
      m: u.m,
      p: u.p,
      depth: u.depth,
      spread: u.spread,
    });
  if (u.kind === "shade") {
    if (!ash && u.owner?.l >= 3 && v && live(v)) control(v,"stun",1.5);
    return;
  }
  if (u.summoned) {
    if(v?.urSummon)return;
    b.g++;
    m.killGunst++;
    return;
  }
  if(G.embers) urDrop(G,u);
  p.matchStats.losses[u.t]++;
  const killerType = v?.summoned ? v.originType : v?.t;
  if (
    v?.s === 1 - u.s &&
    Number.isInteger(killerType) &&
    killerType >= 0 &&
    killerType < m.defeats.length
  )
    m.defeats[killerType]++;
  else m.unattendedKills++;
  b.kills++;
  if (!ash && p.f === 1) {
    // Summons and temporary mummy deaths have already returned above.
    if (u.t >= 6 || ++p.basicLosses % 4 === 0)
      p.fallen.push({ lane: u.lane, x: u.x });
    for (let a of G.units)
      if (a.s === u.s && a.lane === u.lane && live(a)) a.fury = 8;
  }
  let refund =
    (p.f === 1 ? (u.t >= 6 ? 4 : 2) : 0) +
    (k === 3 && l >= 3 && (u.x - 500) * dir(u.s) > 0 ? 5 : 0);
  p.g += refund;
  p.matchStats.refunds += refund;
  if(v?.urSummon) return;
  let reward = killReward(b, u.t) + (v?.f === 2 && ratio(v) < 0.5 ? 2 : 0);

  if (inStorm(b, v?.lane ?? u.lane, G.time)) reward += 3;
  m.killGunst += reward;
  b.g += reward;
  b.bonus += pathBonus(2, pathRank(b, 2));
  if (v && live(v)) {
    let id = keyOf(v);
    if (v.f === 3 && b.div[0] === 4 && !v.summoned) {
      v.rage = 5;
      effect(G, v, "solar", 0.5);
    }
    if (v.f === 4) {
      v.blood = max(v.blood || 0, 10);
      if (v.wind === 4)
        for (const wind of G.units) {
          if (
            wind === v ||
            !live(wind) ||
            wind.s !== v.s ||
            keyOf(wind) !== 49 ||
            wind.l !== 4 ||
            wind.coil ||
            wind.carrier ||
            dist(wind, v) > 250
          )
            continue;
          for (const ally of near(G, wind, 250))
            if (ally !== wind) {
              ally.blood = max(5, ally.blood || 0);
              ally.sunBlessing = 5;
            }
          effect(G,wind,"victoryWave",0.65);
        }
      if (v.t >= 6) heal(G, v, 0.25 * v.h);
    }
    if (id === 4 && v.l === 4) {
      v.first = true;
      v.chain = (v.chain || 0) + 1;
    }
    if (id === 18) {
      if (v.l) heal(G, v, 0.15 * v.h);
      if (v.l >= 3) v.souls = (v.souls || 0) + 1;
      if (v.l === 4) v.double = true;
    }
    if (id === 46) {
      v.dive = true;
      v.underpass = false;
    }
  }
  if (b.f === 4 && b.kills % 5 === 0) {
    for (const q of G.units
      .filter((a) => a.s === u.s && live(a) && !a.wrap)
      .sort((a, c) => dist(a, u) - dist(c, u))
      .slice(0, b.div[0] === 4 ? 2 : 1)) {
      effect(G, q, "solar", 0.55);
      take(G, q, divine.ray[b.div[0]]);
    }
  }
  if (ash) return;
  if (u.mark) deathBurst(G,u.marker,u,false);
  if (u.prophecy && u.banshee.l >= 3) passProphecy(G,u);
}
function resolve(G) {
  let done;
  do {
    done = true;
    for (let u of G.units)
      if (!u.gone && u.hp <= 0) {
        death(G, u);
        done = false;
      }
  } while (!done);
  G.units = G.units.filter((u) => live(u) && (!u.owner || live(u.owner)));
}
function infect(q, u) {
  q.stings = (q.stings || []).filter((t) => t > 0).slice(u.l >= 3 ? -1 : 0);
  if (u.l < 3) q.stings = [];
  q.stings.push(5);
  q.venom = 5;
  q.scorpion = u;
}
function windPush(v, s, n) {
  if (!fixed(v) && !v.wrap) v.x = clamp(v.x + dir(s) * n, 0, 1000);
}
function push(G, u, q, chain = false, seen = new Set()) {
  if (fixed(q) || q.wrap || seen.has(q)) return;
  const bull = keyOf(u) === 6,
    length = bull ? (u.l ? 100 : 50) : 45;
  seen.add(q);
  let d = dir(u.s),
    b = G.units
      .filter(
        (v) =>
          live(v) &&
          v.s === q.s &&
          v.lane === q.lane &&
          !seen.has(v) &&
          (v.x - q.x) * d >= 0 &&
          !v.wrap &&
          (v.x - q.x) * d <= length,
      )
      .sort((a, b) => dist(a, q) - dist(b, q))[0];
  q.x = clamp(q.x + d * length, 0, 1000);
  effect(G, q, "hit", 0.25);
  if (b && keyOf(u) === 6 && u.l >= 2) {
    const damage = u.d * (u.l >= 3 ? 1 : 0.5);
    if (seen.size === 1) take(G, q, damage, u);
    take(G, b, damage, u);
    if (chain) push(G, u, b, true, seen);
  }
}
const diveSeconds = 2;
function kappaEvades(rank) {
  return Math.random() < (rank === 4 ? 0.45 : rank ? 0.35 : 0.25);
}
// Feedback is visual only. Combine simultaneous salvos on the same target.
function combatCue(g, target, label, tone, loss=0, lag=0) {
  for (let j=g.fx.length-1;j>=0;j--) {
    const e=g.fx[j];
    if (e.type==="cue" && e.unit===target.id && e.label===label && e.total-e.life<0.18) {
      e.loss+=loss;
      return;
    }
  }
  effect(g,target,"cue",0.5+lag,{unit:target.id,label,tone,loss,lag});
}
function weaponHit(G, u, q, d, ranged) {
  if (
    !live(q) ||
    q.wrap ||
    q.iron ||
    (q.lift && q.l >= 3) ||
    q.flightUntil > G.time
  )
    return null;
  let id = keyOf(q),
    l = q.l;
  q.received = (q.received || 0) + 1;
  if (q.kind === "bone" && q.received === 1 && G.ps[q.s].div[0] === 4) {
    effect(G, q, "morph", 0.5);
    combatCue(G,q,"Abgewehrt","guard");
    return null;
  }
  if (
    id === 0 &&
    ((l && q.received === 1) || (l === 4 && q.received % 4 === 0))
  ) {
    q.counter = l >= 3;
    combatCue(G,q,"Block","guard",0,ranged?0.2:0);
    return null;
  }
  if (
    (id === 3 && l === 4 && q.received === 1) ||
    (id === 36 && kappaEvades(l))
  ) {
    q.dodge=0.42;
    combatCue(G,q,"Ausgewichen","evade");
    if (id === 36) {
      q.counter = l >= 2;
      if (l >= 3) q.haste = 3;
      if (l === 4) take(G, u, q.d, q);
    }
    return null;
  }
  let armor = ranged ? (q.torn ? min(q.p, max(0, q.p - 20)) : q.p) : q.m;
  if (ranged && u.t === 2 && u.l >= 2 && armor > 0) armor *= 0.5;

  let effective = take(G, q, d * (1 - armor / 100), u);
  if (!ranged && id === 28) take(G, u, l ? 15 : 7.5, q);
  if (u.curse && u.sphinx.l >= 2) take(G, u, effective * 0.07 * u.stacks, q);
  return effective;
}
function soulHit(G, u, victim) {
  if (!live(victim) || isWall(victim)) return;
  if (!victim.soulMarks && keyOf(u) !== 69) return;
  const marks = (victim.soulMarks || []).filter((m) => m.until > G.time);
  const manaia = keyOf(u) === 69;
  const index = marks.findIndex((m) => !manaia || (u.spirit && m.source === u));
  if (index >= 0) {
    const [m] = marks.splice(index, 1);
    const loss = take(G, victim, m.damage, m.source);
    if (loss) combatCue(G,victim,"Seelenmal","power",loss);
    effect(G, victim, "spirit", 0.35);
  }
  if (manaia && live(victim)) {
    const count = u.l >= 3 && inStorm(G.ps[u.s], u.lane, G.time) ? 2 : 1;
    for (let i = 0; i < count; i++)
      marks.push({ until: G.time + 5, damage: u.l ? 40 : 25, source: u });
    victim.soulMarks = marks.slice(u.l >= 2 ? -2 : -1);
  } else if (victim.soulMarks) victim.soulMarks = marks;
}
function strike(G, u, targets, hits) {
  if (keyOf(u) === 68) return;
  let q = targets[0],
    l = u.l,
    id = keyOf(u),
    d = u.d,
    first = u.first,
    jump = u.jump,
    diving = u.dive;
  const landing = id === 67 && u.landing;
  if (u.f === 6)
    d *= (1 + windPower(G, u)) * (dir(u.s) * (u.x - 500) > 0 ? 1.15 : 1);
  if (landing) d *= l === 4 ? 3 : l >= 1 ? 2 : 1.5;
  if (diving) effect(G, u, "splash", 0.5);
  u.hits++;
  u.first = false;
  u.swing = 0.32;
  u.aim = q.x;
  u.cd = u.rate;
  u.jump = false;
  u.dive = false;
  if (id === 4 && q.t === 1) u.chain = 0;
  const charge = id === 4 && first && q.t !== 1,
    horn = id === 6 && u.hits % 2 === 0,
    third = u.hits % 3 === 0;
  const fresh = !u.met.has(q.id);
  u.met.add(q.id);
  const counterStrike = u.counter || u.double;
  if (counterStrike) {
    d *= id === 0 ? 1.5 : 2;
    u.counter = u.double = false;
  }
  if (u.shout) d *= 1 + divine.cry[G.ps[u.s].div[1]] / 100;
  if (u.hex) d *= 0.75;
  if (u.blood) d *= 1.35;
  if (u.curse) d *= 1 - 0.07 * u.stacks;
  if (id===88) d *= 1 + .15*u.urn.length;
  if(u.grief>G.time) d*=1.4;
  if (u.souls) d *= 1 + 0.15 * u.souls;
  if (id === 2) {
    if (l && first) d *= 1.5;
    if (l >= 3 && third) d *= 2;
  }
  if (charge) d *= (l >= 3 ? 3 : 2) + 0.5 * (u.chain || 0);

  if (id === 46 && diving && l) d *= 1.5;
  if (id === 48 && jump)
    d *= (l >= 2 ? 2 : 1.5) + (l >= 3 ? 0.25 * min(4, u.jumps) : 0);

  const ranged = u.r >= 120;
  if (ranged)
    effect(
      G,
      u,
      u.t === 2 ? "arrow" : u.t === 8 && u.f === 0 ? "rock" : "spellShot",
      0.3,
      {
        caster: u.f*10+u.t,
        endLane: q.lane,
        end:
          id === 39
            ? clamp(
                u.x + dir(u.s) * max(u.r, dist(u, q) + (l >= 2 ? 100 : 0)),
                0,
                1000,
              )
            : q.x,
      },
    );
  let range = targets.filter((a) => dist(u, a) <= u.r + 0.01);
  let list = [q];
  if ((id === 1 && l >= 2) || (charge && l >= 2))
    list = targets
      .filter((a) => dist(u, a) <= u.r + 80)
      .slice(0, id === 1 && third && l === 4 ? 3 : 2);
  if (id === 79 && l >= 3) list = range.slice(0, 4);
  if (id === 2 && l === 4) list = range.slice(0, 3);
  if (id === 5 && l >= 2 && third) list = range;
  if (id === 39)
    list = targets.filter(
      (a) => dist(u, a) <= max(u.r + 0.01, dist(u, q) + (l >= 2 ? 100 : 0)),
    );
  if (id === 9) {
    // Two original heads bite at melee range. Longer necks can reach other lanes at level IV.
    const nearby = targets.filter(
      (v) => dist(u, v) <= (l >= 2 ? 150 : u.r) + 0.01,
    );
    if (l === 4)
      nearby.push(
        ...G.units.filter(
          (v) =>
            v.s !== u.s &&
            live(v) &&
            !v.wrap &&
            !v.carrier &&
            !(v.flightUntil > G.time) &&
            abs(v.lane - u.lane) === 1 &&
            dist(u, v) <= 150 &&
            (v.x - u.x) * dir(u.s) >= 0,
        ),
      );
    list = [q, range[1] || q];
    // The two short necks must bite in melee. Share longer bites evenly,
    // breaking ties in the existing front-to-back order.
    const counts = new Map(nearby.map(v => [v, list.filter(a => a === v).length]));
    while (nearby.length && list.length < u.heads) {
      const prey = nearby.reduce((a,b) => counts.get(a) <= counts.get(b) ? a : b);
      list.push(prey);
      counts.set(prey, counts.get(prey) + 1);
    }
    u.biteTargets = list.map(v => ({id:v.id, x:v.x, lane:v.lane}));
  }
  if (id === 39 && third && l === 4)
    G.zones.push({
      lane: u.lane,
      s: u.s,
      start: u.x,
      end: list.at(-1).x,
      life: 5,
      src: u,
    });
  if (id === 9) u.bite = G.time;
  // Lock in damage, counters and targets before either side takes a hit.
  // A lethal hit or stun cannot cancel a simultaneous attack already committed.
  if (hits) hits.push(applyHits);
  else applyHits();
  function applyHits() {
    if (u.f===8) urHit(G,u,q,d);
    for (let [i, b] of list.entries()) {
      if (!live(b)) continue;
      let n = d;
      if (id === 9) n *= 0.5;
      if (i && (charge || (id === 1 && !(third && l === 4)))) n *= 0.5;
      const typeFactor = id === 0 && b.t === 1 ? 1.8 :
        id === 1 && b.t === 4 ? 2.5 :
        id === 2 && b.t === 5 ? 2 :
        id === 5 && b.t >= 6 ? 1.3 : 1;
      n *= typeFactor;
      if (id === 5 && l >= 3 && third && b.t >= 6 && !isWall(b)) n += b.h * 0.08;
      if (id === 8 && third && l === 4) n *= 2;
      if (id === 29 && ratio(b) < 0.5) n *= l >= 3 ? 2 : 1.5;
      if (id === 39 && b.fire && l >= 3) n *= 1.3;
      if (id === 58 && l >= 2 && ratio(b) < 0.5) n *= 1.25;
      const shieldBefore = b.shield;
      if (!i && u.wind >= 0 && !isWall(b)) n += b.h * (u.wind >= 3 ? 0.115 : 0.0575);
      let hit = weaponHit(G, u, b, n, ranged);
      if(u.firstStun && first && hit!==null)control(b,'stun',1.5);
      if (hit !== null && !jump && b.shield < shieldBefore)
        combatCue(G,b,"Schild","guard",shieldBefore-b.shield,ranged?0.2:0);
      if (hit > 0) {
        const label = counterStrike ? "Gegenschlag" : charge ? "Ansturm" :
          landing ? "Sturzflug" : jump ? "Sprung" :
          id===2 && l>=3 && third ? "Dritter Pfeil" :
          id===2 && l && first ? "Erster Pfeil" :
          typeFactor>1 ? "Typ +"+round((typeFactor-1)*100)+" %" :
          !i && u.wind>=0 && !isWall(b) ? "Windbonus" :
          u.shout ? "Kriegsschrei" : u.blood ? "Blutrausch" :
          u.souls ? "Seelen" :
          u.f===6 && windPower(G,u) ? "Sturm" :
          u.f===6 && dir(u.s)*(u.x-500)>0 ? "Vorstoss" :
          id===29 && n>u.d ? "Blutgeruch" :
          id===39 && n>u.d ? "Feueratem" :
          id===8 && third && l===4 ? "Schwerer Wurf" :
          b.mark && b.marker.l>=2 ? "Todesmal" :
          b.omen ? "Todesomen" : b.stone && b.brittle ? "Brüchig" :
          n>u.d+0.001 ? "Bonus" : "";
        if (!i && u.wind >= 0 && !isWall(b))
          effect(G,b,"featherHit",0.34,{delay:ranged ? 0.24 : 0});
        if(label) combatCue(G,b,label,"power",hit,ranged?(id===39?0.05:0.24):0);
        if(ranged && !i) effect(G,b,"impact",0.24,{delay:id===39?0.05:0.25});
      }
      if (jump && !hit) {
        const dodged =
          hit === null &&
          !b.iron &&
          (keyOf(b) === 36 || keyOf(b) === 3 || b.kind === "bone");
        const text = dodged
          ? "Ausgewichen"
          : b.shield < shieldBefore
            ? "Schild"
            : "Block";
        effect(G, b, "leapHit", 0.65, { text, unit:b.id });
      }
      if (hit === null) continue;
      if (id === 26 && l >= 2 && live(u)) {
        heal(G, u, 0.02 * u.h);
        if (l >= 3) {
          u.duelHits =
            u.duelTarget === b.id ? min(5, (u.duelHits || 0) + 1) : 1;
          u.duelTarget = b.id;
        }
      }
      soulHit(G, u, b);
      if (landing && l >= 2) control(b, "stun", 1);

      if (!ranged) effect(G, b, "hit", 0.18, { absorbed: !hit });
      switch (id) {
        case 0:
          if (l >= 2 && third) control(b, "stun", 0.5);
          break;
        case 1:
          if (first && l) {
            control(b, "slow", 3);
            b.drag = 0.5;
            if (l >= 3) control(b, "root", 2);
          }
          if (l === 4 && third) push(G, u, b);
          break;
        case 4:
          if (charge && b.t !== 1) {
            if (l) push(G, u, b);
            if (l) control(b, "stun", 1);
          }
          break;
        case 6:
          if (horn) {
            push(G, u, b, l === 4);
          }
          break;
        case 7:
          if (l) {
            control(b, "slow", 3);
            b.drag = 0.3;
          }
          u.count = u.target === b.id ? u.count + 1 : 1;
          u.target = b.id;
          if (
            ((l === 4 && fresh) || u.count >= (l >= 2 ? 3 : 4)) &&
            !b.stoneWard
          ) {
            const applied = control(b, "stone", 1.7) !== false;
            b.brittle = applied && l >= 3;
            b.stoneWard = (b.stone || 0) + 2;
            u.count = 0;
          }
          break;
        case 8: {
          if (l >= 3) b.torn = 5;
          let big = third && l === 4;
          for (let a of near(G, b, big ? 150 : l ? 100 : 75, b.s, big))
            if (a !== b) weaponHit(G, u, a, n * (l >= 2 ? 0.55 : 0.35), true);
          effect(G, b, "crater", 0.55, { radius: big ? 150 : l ? 100 : 75, delay:0.25 });
          break;
        }
        case 9:
          if (l) {
            b.toxins = [G.time + 3];
            b.hydra = u;
            b.poison = 3;
          }
          break;
        case 17:
          infect(b, u);
          break;
        case 18:
          heal(G, u, hit * (l >= 2 ? 0.35 : 0.25));
          break;
        case 19:
          for (const v of l === 4 ? near(G,b,150) : [b])
            if (live(v) && !isWall(v) && !v.wrap) pharaohCurse(u,v);
          break;
        case 29:
          if (l) {
            b.bleed = 3;
            b.fenrir = u;
          }
          break;
        case 38:
          for (let stat of ["m", "p"]) {
            let loss = max(0, min(b[stat] + (l === 4 ? 25 : 0), l ? 10 : 5));
            b[stat] -= loss;
            if (l >= 2) u[stat] = min(50, u[stat] + loss * (l === 2 ? 0.5 : 1));
          }
          effect(G, b, "shatter", 0.4, { end: u.x });
          break;
        case 39:
          if (l) {
            b.fire = 3;
            b.dragon = u;
          }
          break;
        case 46:
          if (l >= 3 && diving) control(b, "silence", 2);
          break;
        case 47:
          b.mark = 7;
          b.marker = u;
          u.sigilHits = u.sigilId === b.id ? u.sigilHits+1 : 1;
          u.sigilId = b.id;
          b.sigil = u.sigilHits % 3;
          if (!b.sigil) deathBurst(G,u,b,true);
          break;
        case 57:
          // Resolve at hit time as several Banshees can select the same target in a tick.
          if (!b.prophecy && G.units.filter(v=>v.prophecy && v.banshee===u && live(v)).length < (l===4?3:1)) {
            b.prophecy = 8;
            b.banshee = u;
          }
          break;
        case 58: {
          let cutoff =
            (l ? 20 : 15) +
            (l >= 3 ? min(l === 4 ? 30 : 15, (u.execs || 0) * 5) : 0);
          if (!b.spirit && b.hp <= (b.h * cutoff) / 100) {
            if (live(b)) take(G, b, 0, u, true);
            else {
              b.executed = true;
              effect(G, b, "execute", 0.72);
              combatCue(G,b,"Hingerichtet","power");
            }
            u.execs = (u.execs || 0) + 1;
          }
          break;
        }
      }
    }
    if (id === 76 && live(u) && !u.coil && u.hits % (l >= 3 ? 2 : 3) === 0) {
      const held = range
        .filter(
          (v) =>
            live(v) &&
            !v.wrap &&
            !v.coil &&
            !v.lift &&
            !colossus(v) &&
            !isWall(v),
        )
        .slice(0, l === 4 ? 3 : 1).filter(v => !resistControl(v));
      if (held.length) {
        u.wrap = { targets: held, left: l === 4 ? 3 : 2 };
        u.wrapStart = G.time;
        for (const v of held) v.coil = u;
      }
    }
    if (id === 66 || id === 67) {
      const every = l >= 3 && inStorm(G.ps[u.s], u.lane, G.time) ? 2 : 3;
      if (landing) {
        if (l === 4)
          for (const v of near(G, q, 100, 1 - u.s))
            if (v !== q) weaponHit(G, u, v, d * 0.5, false);
      } else if ((u.rhythm = (u.rhythm || 0) + 1) >= every && live(u)) {
        u.rhythm = 0;
        if (id === 67) {
          // All attackers committed before take-off must still connect this tick.
          const takeOff = () => {
            if (!live(u)) return;
            u.flightUntil = G.time + diveSeconds;
            u.quarry = q;
          };
          if (hits) hits.push(takeOff);
          else takeOff();
        } else {
          const range = l ? 200 : 150;
          effect(G, q, "tide", 0.65, { s: u.s, wide: l === 4, range });
          for (const v of G.units) {
            const dx = (v.x - q.x) * dir(u.s);
            if (
              v === q ||
              !live(v) ||
              v.s === u.s ||
              abs(v.lane - q.lane) > (l === 4 ? 1 : 0) ||
              dx < 0 ||
              dx > range
            )
              continue;
            weaponHit(G, u, v, d * (l >= 2 ? 1 : 0.5), false);
            windPush(v, u.s, l === 4 ? 100 : 50);
          }
        }
      }
    }
  }
}
function prepare(G, u) {
  const p = G.ps[u.s],
    enemy = G.ps[1 - u.s],
    k = keyOf(u),
    l = u.l;
  u.prevX = u.x;
  u.prevDistance = u.distance;
  u.walk = false;
  if (isWall(u)) {
    if ((u.ttl -= step) < 1e-6) u.gone = true;
    return;
  }
  if (u.stoneShot && (u.stoneShot.left -= step) < 1e-6) impact(G, u);
  if (u.biteTargets && G.time - u.bite > 0.7) delete u.biteTargets;
  u.waiting = u.retreating = false;
  u.age += step;

  if (p.f === 6) {
    const lane = stormLane(p, G.time),
      here = u.lane === lane || u.lane === lane + 1;
    if (u.onFront && !here && !(p.skyUntil > G.time))
      u.echoUntil = G.time + winds.echo[p.div[0]];
    if (here) u.echoUntil = 0;
    u.onFront = here;
  }
  if (u.doom && u.doom <= step + 0.00001) {
    u.hp = 0;
    u.gone = false;
    return;
  }
  if (u.protect && u.protect <= step + 0.00001) u.shield = 0;
  const burning = u.fire > 0;
  const thaw = u.ice > 0;
  if (u.prophecy) {
    const amount = min(step,u.prophecy)*prophecyPower(u);
    take(G,u,amount,u.banshee);
    if (!live(u)) {
      u.prophecy = max(0,u.prophecy-step);
      return;
    }
  }
  for (let t of timers)
    if (u[t]) u[t] = max(0, round((u[t] - step) * 1000) / 1000);
  if (!u.root) { u.gripRank = 0; u.rootedBy = null; }
  if (thaw && !u.ice) {
    effect(G,u,"thaw",0.42);
    u.deepFreeze = false;
  }
  u.wind = -1;
  u.frost = null;
  u.phalanx = 0;
  if (u.f === 2 && u.t >= 6 && ratio(u) < 0.5) u.slow = 0;
  if (enemy.f === 5 && (enemy.mist > G.time || dir(u.s) * (u.x - 500) >= 0))
    omen(G, u);
  if (u.kind === "bearSpirit") {
    u.bear = true;
    u.x = 500;
    heal(G, u, u.h * step * 0.02);
  }
  if (k === 56) {
    const away = dir(u.s) * (u.x - 500) > 0,
      both = p.mist > G.time;
    if (away && !u.away) {
      if (l >= 2) u.wolfRush = 5;
      if (!u.changed) {
        u.changed = true;
        if (l >= 3) heal(G, u, u.h * 0.3);
        if (l === 4) {
          const bear = spawn(G, u.s, 6, u.lane, 500, "bearSpirit", 0.5);
          bear.bear = true;
          bear.originType = 6;
          effect(G, bear, "morph", 0.9);
        }
      }
      effect(G, u, "morph", 0.9);
    }
    u.away = away;
    u.bear = !away || both;
    u.wolf = away || both;
    const m = u.bear ? 40 : 10,
      guard = u.bear ? 30 : 5;
    u.m += m - (u.formM ?? 40);
    u.p += guard - (u.formP ?? 30);
    u.formM = m;
    u.formP = guard;
    u.rate = 1 / (u.wolf ? 1.25 : 0.5);
    u.v = 1000 / (u.wolf ? 15 : 40);
    if (u.bear && l) heal(G, u, u.h * 0.02 * step);
  }
  if (k === 9) grow(G, u);
  if (k === 26) {
    heal(
      G,
      u,
      step * u.h * ((l && ratio(u) < 0.5 ? 0.0345 : 0.023) + (u.burst ? 0.1 : 0)),
    );
    if (u.burst) u.burst = max(0, round((u.burst - step) * 1000) / 1000);
  }
  if (u.stings?.length) {
    const l = u.scorpion.l;
    take(
      G,
      u,
      step *
        u.h *
        (l >= 2 ? 0.03 : 0.02) *
        u.stings.length *
        (l === 4 && ratio(u) < 0.5 ? 2 : 1),
      u.scorpion,
    );
    u.stings = u.stings.map((t) => t - step).filter((t) => t > 1e-7);
  }
  if (u.poison)
    take(G, u, step * 5 * u.toxins.filter((t) => t > G.time).length, u.hydra);

  if (burning) take(G, u, step * 10, u.dragon);
  if (u.bleed) take(G, u, step * 10, u.fenrir);

}
const timers = [
  ...debuffs,
  ..."guardCD guardFlash sunBlessing gripLock swing flash wolfRush skill melody fury offering blood rage sun shout ward iron protect haste stoneWard doom jumpAnim leapWait dodge".split(
    " ",
  ),
];
const stopped = (u) => u.stun || u.stone || u.ice;
function melody(G, u) {
  const local = [],
    front = [];
  for (const v of G.units) {
    if (
      v === u ||
      v.s !== u.s ||
      !live(v) ||
      v.doom ||
      v.spirit ||
      isWall(v) ||
      v.hp >= v.h
    )
      continue;
    if (u.l === 4 && inStorm(G.ps[u.s], v.lane, G.time)) front.push(v);
    else if (dist(u, v) <= 200) local.push(v);
  }
  local.sort(weakest);
  const nearby = local.slice(0, u.l >= 2 ? 2 : 1);
  if (!nearby.length && !front.length) return;
  u.skill = 5;
  effect(G, u, "song", 0.85);
  function restore(v, hp) {
    heal(G, v, hp);
    if (u.l >= 3) v.melody = 5;
  }
  for (const v of nearby) restore(v, u.l ? 60 : 40);
  for (const v of front) restore(v, 80);
}
function aura(G, u) {
  if (isWall(u) || u.carrier || u.coil) return;
  let k = keyOf(u),
    l = u.l;
  if (!u.f) {
    let group = near(G, u, 200);
    u.phalanx =
      group.length >= 4
        ? 20
        : group.length === 3
          ? 15
          : group.length === 2
            ? 10
            : 0;
    if (group.length >= 3)
      for (let a of group)
        if (!a.aigis) {
          a.aigis = true;
          a.thunderShield = !a.shield && G.ps[u.s].div[0] === 4;
          shield(G, a, divine.aegis[G.ps[u.s].div[0]]);
        }
  }
  if (stopped(u) || u.fear || u.wrap) return;
  if (k === 28)
    for (let a of near(G, u, l >= 2 ? 150 : 100, 1 - u.s, l >= 2))
      if (!a.frost || a.frost.l < l) a.frost = u;
  if (k === 49)
    for (let a of near(G, u, l >= 2 ? 250 : 200, u.s, l >= 2))
      if (keyOf(a) !== 49) a.wind = max(a.wind, l);
  if (k === 68 && !u.skill && !u.silence) melody(G, u);
  if (k === 27 && !u.skill) {
    let allies = near(G, u, l >= 2 ? 250 : 150, u.s, l >= 2)
      .filter((v) => v !== u && v.hp < v.h && !v.shield && !v.doom)
      .sort(weakest)
      .slice(0, l === 4 ? 3 : 1);
    for (let a of allies) {
      shield(G, a, l ? 100 : 50, 8);
      effect(G, u, "beam", 0.5, { end: a.x, to: a.lane });
      u.skill = l >= 3 ? 4 : 6;
    }
  }
  if (k === 59 && !u.skill) {
    const caught = near(G,u,u.gripped ? 200 : 240,1-u.s,l>=3)
      .filter(v=>!v.root && !v.gripLock && !v.wrap && !isWall(v) &&
        !colossus(v) && !v.carrier && !(v.flightUntil>G.time))
      .sort((a,b)=>dist(a,u)-dist(b,u))
      .slice(0,l>=3 ? 3 : l>=2 ? 2 : 1);
    if (caught.length) {
      u.gripped = true;
      u.skill = 6;
      for (const a of caught) {
        if (control(a,"root",3) === false) continue;
        a.rootedBy = u;
        a.gripLock = a.root+2;
        a.gripStart = G.time;
        a.gripRank = l;
        if (l===4) control(a,"silence",a.root);
      }
    }
  }
}
const leapTime = 0.35,
  leapRecovery = 0.65;
function leapX(u, prey) {
  const d = dir(u.s);
  return clamp(prey.x - d * min(24, max(0, (prey.x - u.x) * d)), 0, 1000);
}
// Valkyrie, Quetzalcoatl, Patupaiarehe and Banshee follow a fighting ally.
// Two supports cannot escort each other. Work in the direction of travel.
const supportRole = (f, t) =>
  (f === 8 && t === 6) ||
  (f === 2 && t === 7) ||
  (f === 4 && t === 9) ||
  (f === 5 && t === 7) ||
  (f === 6 && t === 8);
const isEscort = (u) =>
  live(u) && !u.summoned && !u.doom && !supportRole(u.f, u.t);
const inFinalStretch = (u) => (u.s ? u.x <= 100 : u.x >= 900);
function supportMove(u, troops, target, stride, flightGap, movers) {
  const d = dir(u.s);
  let lead = -Infinity;
  for (const v of troops) {
    if (v.lane !== u.lane || !isEscort(v)) continue;
    lead = max(lead, (v.x - u.x) * d);
  }
  // March alone until a new escort passes. An unarmed healer has no firing range.
  const alone = lead < 0;
  const healer = keyOf(u) === 68;
  const stop = alone && !healer ? u.r : 30;
  const gap = keyOf(u) === 86 ? 90 : keyOf(u) === 57 ? 100 : 70;
  const delta = min(
    alone ? Infinity : lead - gap,
    stride * (lead > 200 ? 1.2 : 1),
    flightGap,
    target && !(healer && keyOf(target) === 68) ? (target.x - u.x) * d - stop : Infinity,
  );
  if (delta < 0.001) return;
  u.advance = d * delta;
  movers.push(u);
}
function actUnit(G, u, lanes, { hits, marches, movers }) {
  if (isWall(u) || u.carrier || (u.coil && live(u.coil))) return;
  if (u.lift) {
    fly(G, u);
    return;
  }
  if (u.wrap) {
    constrict(G, u);
    return;
  }
  if (colossus(u)) {
    for (const name of [
      "stun",
      "blind",
      "slow",
      "stone",
      "chill",
      "root",
      "ice",
      "fear",
      "silence",
    ])
      u[name] = 0;
    u.frostTime = 0;
    u.rootedBy = null;
  }
  const foes = lanes[u.lane][1 - u.s];
  let p = G.ps[u.s],
    k = keyOf(u),
    l = u.l,
    d = u.kind==="urWatch" ? -dir(u.s) : dir(u.s),
    frac = ratio(u);
  if (k === 67 && u.flightUntil) {
    if (u.flightUntil > G.time) return;
    u.flightUntil = 0;
    const available = (v) =>
      v &&
      live(v) &&
      !v.wrap &&
      !v.carrier &&
      !(v.lift && v.l >= 3) &&
      (v.x - u.x) * d >= 0 &&
      v.lane === u.lane &&
      !(v.flightUntil > G.time) &&
      dist(u, v) <= u.r + 1;
    const prey = available(u.quarry)
      ? u.quarry
      : foes.filter(available).sort((a, b) => dist(u, a) - dist(u, b))[0];
    u.quarry = null;
    if (prey) {
      u.landing = true;
      strike(G, u, [prey], hits);
      u.landing = false;
    } else u.cd = 0;
    effect(G, u, "landing", 0.45);
    return;
  }
  if (u.frost) {
    let a = u.frost;
    if (a.l === 4) take(G, u, step * 10, a);
    if (a.l >= 3 && !u.ice) {
      u.frostTime = (u.frostTime || 0) + step;
      if (u.frostTime >= 4.999) {
        control(u, "ice", 2);
        u.deepFreeze = !!u.ice && a.l === 4;
        u.frostTime = 0;
      }
    }
  } else u.frostTime = 0;
  // Keep the target until touchdown. No strike or reset while airborne.
  if (u.prey) {
    if (u.jumpAnim) return;
    const prey = u.prey;
    u.prey = null;
    if (!live(u)) return;
    if (
      !live(prey) ||
      prey.wrap ||
      prey.lane !== u.toLane ||
      stopped(u) ||
      u.fear ||
      u.blind ||
      u.silence ||
      u.root ||
      (prey.x - u.x) * d < 0 ||
      dist(prey, u) > (l ? 250 : 150) + 40
    ) {
      u.ready = true;
      return;
    }
    if (u.lane !== prey.lane) {
      const old = lanes[u.lane][u.s];
      old.splice(old.indexOf(u), 1);
      lanes[prey.lane][u.s].push(u);
    }
    u.lane = prey.lane;
    u.x = u.prevX = leapX(u, prey);
    u.jumps = u.until >= G.time ? u.jumps + 1 : 0;
    u.until = G.time + 8;
    u.jump = true;
    u.entered ||= G.time;
    strike(G, u, [prey]);
    return;
  }
  if (!live(u) || stopped(u)) return;
  if (u.fear) {
    if (!u.root && u.kind !== "bearSpirit") {
      u.x = clamp(u.x - d * step * u.v, 0, 1000);
      u.distance += step * u.v;
      u.walk = true;
    }
    return;
  }
  // An airborne bird still holds its ground position for ordinary movement.
  // It remains untargetable, so ranged attackers can fire past it.
  let flightGap = Infinity;
  for (const v of foes)
    if (v.flightUntil > G.time && live(v)) {
      const gap = (v.x - u.x) * d;
      if (gap >= 0) flightGap = min(flightGap, max(0, gap - 30));
    }
  let ranged = u.r >= 120;
  let en = foes
      .filter(
        (v) =>
          live(v) &&
          !v.carrier &&
          !(v.lift && v.l >= 3) &&
          !v.wrap &&
          v.lane === u.lane &&
          ((v.x - u.x) * d >= 0 || (v.kind==="urWatch" && dist(v,u)<=u.r)) &&
          !(v.flightUntil > G.time) &&
          !(ranged && v.dive),
      )
      .sort((a, b) => (a.x - b.x) * d || a.id - b.id),
    q = en[0];
  const frontTarget = q;
  if (k === 57) {
    const capacity = l===4 ? 3 : 1;
    const free = G.units.filter(v=>v.prophecy && v.banshee===u && live(v)).length < capacity;
    const candidates = (l===4 ? G.units : foes)
      .filter(v=>v.s!==u.s && canPredict(G,v) && abs(v.lane-u.lane)<=(l===4?1:0) && dist(u,v)<=u.r)
      .sort((a,b)=>(free ? Number(!!a.prophecy)-Number(!!b.prophecy) : 0) ||
        weakest(a,b) || dist(a,u)-dist(b,u) || a.id-b.id);
    if (candidates.length) {
      en = candidates;
      q = en[0];
    }
  }
  if (k === 48 && u.ready && !u.leapWait && !u.root && !u.blind && !u.silence) {
    let prey = near(G, u, l ? 250 : 150, 1 - u.s, l === 4)
      .filter(
        (v) =>
          !v.wrap &&
          !(v.flightUntil > G.time) &&
          (v.x - u.x) * d >= 0 &&
          abs(v.lane - u.lane) <= 1,
      )
      .sort((a, b) => dist(a, u) - dist(b, u))[0];
    if (prey) {
      u.prey = prey;
      u.toLane = prey.lane;
      u.jumpAnim = leapTime;
      u.ready = false;
      return;
    }
  }
  let engaged = q && abs(q.x - u.x) <= u.r + 0.001;
  if (q && !u.skill && !u.silence && !u.blind) {
    if (k === 77 && !u.stoneShot && dist(u, q) <= 250 && !q.dive) {
      boulder(G, u, q);
      return;
    }
    if (
      k === 78 &&
      engaged &&
      !fixed(q) &&
      !u.root &&
      !u.grabbed?.has(q.id) &&
      !q.lift
    ) {
      carry(G, u, q, en);
      return;
    }
  }
  if (engaged && !u.entered) {
    u.entered = G.time;
    if (u.f === 3 && !u.summoned) u.rage = 5;
  }
  if (engaged && k===37 && !u.mirrored && !u.silence) summonIllusions(G,u);
  let speed =
    (u.blood ? 1.35 : 1) *
    (u.frost && !colossus(u) ? 0.7 : 1) *
    (u.sun ? 1 + divine.dawn[p.div[2]] / 100 : 1);
  if (u.f === 2 && u.t >= 6 && frac < 0.5) speed *= 1.5;
  if (u.kind==="enkidu") {
    const king=G.units.find(v=>v.id===u.master);
    if(king&&(u.x-king.x)*d>=30)speed=min(speed,king.walk?king.v/u.v:0);
  }
  if (u.f === 6) speed *= 1 + windPower(G, u);

  if (u.f===8 && !u.summoned && (p.gateCount===7 || !(p.gates & (1<<u.lane)))) speed*=1+urSpeed[p.div[0]]/100;
  if(u.grief>G.time) speed*=1.25;
  if (u.slow) speed *= 1 - u.drag;
  const rival = G.ps[1 - u.s];
  if (rival.mist > G.time && rival.div[2] === 4) speed *= 0.7;
  if (k === 46 && u.dive && l >= 2) speed *= 1.3;
  if (k === 29 && l >= 2 && foes.some((a) => live(a) && ratio(a) < 0.5))
    speed *= 1.4;
  if (k === 3 && l && d * (u.x - 500) > 1000 / 6) speed *= 1.3;
  if (k === 26 && q && u.duelTarget !== q.id) {
    u.duelTarget = q.id;
    u.duelHits = 0;
  }
  let aps =
    (u.f === 2 ? 1 + (u.doom ? 1 : 0.6 * max(0, 1 - 2 * frac)) : 1) *
    (1 + (u.duelHits || 0) * 0.05) *
    (u.wolf && u.wolfRush ? 1.5 : 1) *
    (u.haste ? 1.5 : 1) *
    (u.fury ? 1.35 : 1) *
    (u.offering ? 1.25 : 1) *
    (u.wind >= 1 ? 1.2 : 1) *
    (u.sun ? 1 + divine.dawn[p.div[2]] / 100 : 1) *
    (u.rage ? 1 + divine.rage[p.div[0]] / 100 : 1);
  if(k===88 && l>=2) aps*=1+.1*u.urn.length;
  if(u.grief>G.time) aps*=1.3;
  if (u.root && u.gripRank >= 1) aps *= 0.5;
  if (u.venom && u.scorpion.l) aps *= 0.8;
  if (u.frost && !colossus(u)) aps *= 0.7;
  if (u.melody) aps *= 1.2;
  if (
    p.f === 6 &&
    u.echoUntil > G.time &&
    p.div[0] === 4 &&
    !inStorm(p, u.lane, G.time)
  )
    aps *= 1.2;
  if (k === 9 && l >= 3 && frac < 0.5) aps *= 1.3;
  u.cd = max(0, u.cd - step * aps);
  if (supportRole(u.f, u.t) && (!inFinalStretch(u) || k === 68)) {
    if (k !== 68 && engaged && u.cd <= 0.000001 && !u.blind && !u.silence)
      strike(G, u, en, hits);
    if (!u.root && !u.swing)
      supportMove(
        u,
        inFinalStretch(u) ? [] : lanes[u.lane][u.s],
        frontTarget,
        step * u.v * speed, flightGap, movers,
      );
    return;
  }
  if (engaged) {
    if (
      k === 46 &&
      l === 4 &&
      u.dive &&
      !u.underpass &&
      !u.root &&
      q.r < 120 &&
      !isWall(q) &&
      en.slice(1).some((b) => b.r >= 120)
    ) {
      u.x = clamp(q.x + d * min(5, abs(en[1].x - q.x) / 2), 0, 1000);
      u.underpass = true;
      effect(G, u, "splash", 0.45);
    } else if (k === 3 && l === 4 && !u.skipped && !u.root) {
      u.x = q.x + d * min(5, en[1] ? abs(q.x - en[1].x) / 2 : 5);
      u.skipped = true;
      effect(G, u, "magic");
    } else if (u.cd <= 0.000001 && !u.blind && !u.silence)
      strike(G, u, en, hits);
    if (k === 79 && !u.root)
      marches.push(() => {
        if (live(u) && !u.root && !stopped(u)) march(G, u, en, speed);
      });
  } else if (!u.root && u.kind !== "bearSpirit") {
    // Keep Manaia within reach of the nearest archer without stopping a solo push.
    if (k === 69 && !u.spirit && !inFinalStretch(u)) {
      let gap = Infinity;
      for (const ally of lanes[u.lane][u.s]) {
        if (ally.t !== 2 || !isEscort(ally)) continue;
        const offset = (ally.x - u.x) * d;
        if (abs(offset) < abs(gap)) gap = offset;
      }
      if (abs(gap) < 300 && !(q && abs(q.x-u.x) < 260))
        speed *= gap > 0 ? 1.3 : gap < -130 ? 0.45 : gap < -90 ? 0.57 : 1;
    }
    let travel = min(
      flightGap,
      step * u.v * speed,
      q ? max(0, abs(q.x - u.x) - (u.kind==="urWatch"?20:u.r)) : Infinity,
    );
    if (ranged && !u.summoned) {
      // Close the formation once the leading escort reaches the final stretch.
      // Still stop at the escort itself and respect normal attack range.
      let lead = -Infinity;
      for (const ally of lanes[u.lane][u.s]) {
        const ahead = (ally.x - u.x) * d;
        if (ahead >= 0 && ally.r < 120 && isEscort(ally))
          lead = max(lead, ahead - (inFinalStretch(ally) ? 0 : 90));
      }
      if (lead !== -Infinity) travel = min(travel, max(0, lead));
    }
    if (travel <= 0) return;
    u.advance = d * travel;
    movers.push(u);
  }
}
function divineTick(G, p, s) {
  if (p.f === 2 && G.time >= (p.birdAt ?? divine.period[p.div[0]])) {
    let l = p.div[0];
    for (let i = 0; i < (l === 4 ? 4 : 2); i++) {
      let victim = G.units
        .filter((a) => live(a) && !a.wrap && a.s !== s && ratio(a) < 0.5)
        .sort(weakest)[0];
      if (!victim) break;
      p.birdAt = G.time + divine.period[l];
      effect(G, victim, "raven", 0.65, { delay: i * 0.12, s });
      take(G, victim, divine.raven[l]);
    }
  }
  p.wrapped = p.wrapped.filter(({ u, at }) => {
    if (G.time + 1e-8 < at) return true;
    let a = spawn(G, s, 6, u.lane, u.x);
    p.matchStats.trained[6]--;
    p.matchStats.revivals++;
    a.revives = u.revives + 1;
    a.hp = a.h * (a.l ? 0.55 : 0.35);
    effect(G, a, "rise", 0.8);
    return false;
  });
}
function updateBattle(G) {
  G.ps.forEach((p, s) => !frozen(G, s) && divineTick(G, p, s));
  for (let z of G.zones) {
    for (let a of G.units)
      if (
        a.s !== z.s &&
        a.lane === z.lane &&
        (z.start - a.x) * (z.end - a.x) <= 0
      )
        take(G, a, 20 * step, z.src);
    z.life -= step;
  }
  G.zones = G.zones.filter((z) => z.life > 0);
  for (let u of G.units)
    if (live(u)) {
      if (frozen(G, u.s) && !isWall(u)) {
        u.walk = false;
        if (u.flightUntil > G.time - step) u.flightUntil += step;
        continue;
      }
      prepare(G, u);
    }
  for (const u of G.units) if (live(u) && !frozen(G, u.s)) aura(G, u);
  if(G.embers) urTick(G);
  const lanes = Array.from({ length: 7 }, () => [[], []]);
  for (let u of G.units) if (live(u)) lanes[u.lane][u.s].push(u);
  // Both armies decide range before ordinary movement. Special landings
  // still resolve on touchdown, independently of the weapon cooldown.
  const pending = { hits: [], marches: [], movers: [] };
  for (const u of G.units.slice())
    if (live(u) && !frozen(G, u.s)) actUnit(G, u, lanes, pending);
  for (const u of pending.movers) {
    if (!live(u) || u.carrier || u.coil || u.root || stopped(u)) continue;
    u.x += u.advance;
    u.distance += abs(u.advance);
    u.walk = true;
  }
  // The iterator also visits take-offs appended after the committed hits.
  for (const hit of pending.hits) hit();
  for (const move of pending.marches) move();
  if(G.embers)urBreak(G);
  resolve(G);
  for (let u of G.units)
    if (
      live(u) &&
      !u.carrier &&
      !u.lift &&
      !isWall(u) &&
      (u.kind==="urWatch" ? (u.s ? u.x>=1000 : u.x<=0) : (u.s ? u.x <= 0 : u.x >= 1000))
    ) {
      if (u.spirit || u.kind === "bearSpirit") {
        u.x = clamp(u.x, 0, 1000);
        continue;
      }
      u.gone = true;
      if (u.doom || u.kind === "shade" || u.urSummon) continue;
      let p = G.ps[u.s],
        gain = u.summoned
          ? u.kind === "bone"
            ? 3
            : 0
          : breakthrough(p, u.t, u.l),
        score = u.summoned ? 1 : points(u, G.time),
        m = p.matchStats;
      if (p.f===8 && !u.summoned) {
        if(u.t===10)p.goddess=false;
        if(!(p.gates & (1<<u.lane))) {urOpen(G,u,p); gain+=5;}
      }
      p.g += gain;
      m.breachGunst += gain;
      m.laneBreaches[u.lane]++;
      m.lanePoints[u.lane] += score;
      p.passed++;
      if (!u.summoned) {
        m.breaches[u.t]++;
        p.tributePotential += tributeBonus(u.t, 1);
        p.bonus += tributeBonus(u.t, pathRank(p, 1));
      }
      G.bar += dir(u.s) * score;
      effect(G, u, "score", 1.15, {
        text: "+" + score + " %" + (u.s || !gain ? "" : "   +" + gain + " ☀"),
      });
    }
  G.units = G.units.filter(live);
}
const heavyArrowMultiplier = 2;
const counters = [
  [5, 4, 0],
  [0, 2],
  [4, 0],
  [0, 2],
  [1, 5],
  [2],
  [5, 2],
  [4, 5],
  [5, 4],
  [5, 2],
];
// Tactical evaluation based only on publicly deployed units and our own upgrades.
function aiDps(a, b, t, first = true) {
  const ranged = a.r >= 120;
  let x = (a.d / a.rate) * (1 - (ranged ? b.p : b.m) / 100);
  if (t === 0 && b.t === 1) x *= 1.8;
  if (t === 1 && b.t === 4) x *= 2.5;
  if (t === 2 && b.t === 5) x *= heavyArrowMultiplier;
  if (t === 4 && b.t !== 1 && first) x *= 1.32;
  if (t === 5 && b.t >= 6) x *= 1.3;

  return x;
}
function aiFactionSynergy(p, t, v) {
  const own = v.army,
    enemy = v.foes,
    front = own.filter((u) => u.r < 120 && u.t !== 3 && !u.summoned).length,
    back = own.filter((u) => u.r >= 120 && !u.summoned).length;
  let bonus = synergyWeight(p.f, t, v);
  if (p.f === 4 && t === 9 && front && !own.some(a=>a.t===9)) bonus += enemy.some(a=>a.h>=300) ? 4 : 1.5;
  if (p.f === 4 && (t===0 || t===2) && own.some(a=>a.t===9)) bonus += 2;
  if (p.f === 2 && t===8 && enemy.filter(a=>a.r<120).length>=2) bonus+=3;
  if (p.f === 7 && t===9 && back && !front && enemy.length) bonus+=3;
  if (supportRole(p.f,t) && own.some(a=>a.t===t)) bonus-=5;
  if (t===2 && front && enemy.some(a=>a.t===5)) bonus+=1.5;
  if (p.f === 0) {
    if (t === 1 && front > 0 && enemy.some((u) => u.t === 4)) bonus += 1.5;
    if (t === 2 && front > back) bonus += 1.15;
    if (t === 6 && back > 0 && enemy.length >= 2) bonus += 1.2;
    if (t === 7 && front > 0 && enemy.some((u) => u.t >= 6)) bonus += 1.15;
  }
  if (p.f === 3) {
    if (t === 7 && front > 0 && enemy.length) bonus += 1.15;
    if (t === 6 && back > 0 && enemy.some((u) => u.r < 120)) bonus += 0.8;
    if (t === 4 && enemy.some((u) => u.slow || u.blind || u.stun || u.root))
      bonus += 1.2;
    if (t === 9 && enemy.length >= 3 && front > 0) bonus += 1.4;
  }
  if (p.f === 4 && t === 5 && front >= 2 && v.q) bonus += 0.9;
  return bonus;
}
function aiAffinity(p, t, level, v) {
  const a = { ...recruitStats(p, t, level), t, l: level },
    q = v.q;
  const ownFront = v.army.filter((u) => u.r < 120 && u.t !== 3),
    ownBack = v.army.filter((u) => u.r >= 120);
  const myth = [
    [1.13, 1.35, 1.15, 1.2],
    [1.42, 1.05, 1.25, 1.15],
    [1.16, 1.14, 1.12, 1.18],
    [1.18, 1.43, 1.18, 1.1],
    [1.25, 1.1, 1.22, 1.12],
    [1.27, 1.22, 1.22, 1.15],
    [1.24, 1.22, 1.05, 1.2],
    [1.18, 1.2, 1.16, 1.35],
  ];
  let factor = t >= 6 ? myth[p.f][t - 6] : 1;
  let dps = a.d / a.rate,
    health = a.h * (t === 5 && level === 4 ? 1.4 : 1);
  if (t === 3) return q ? -6 : 0;
  if (!q) return (Math.sqrt(dps * health) / a.time / 9) * factor;
  const foes = v.foes.slice(0, 3);
  let matchup = 0;
  for (const b of foes) {
    const theirs = aiDps(b, a, b.t, b.first);
    const ours = aiDps(a, b, t, true);
    const gap = (a.r - b.r) / (a.v + b.v);
    const firstStrike = gap > 0 ? ours * min(4, gap) : theirs * max(-4, gap);
    const expectedDamage =
      ours * max(1, (health + min(0, firstStrike)) / max(3, theirs)) +
      max(0, firstStrike);
    const durability =
      b.hp +
      b.shield +
      (b.t === 5 && b.l === 4 && !b.saved ? b.h * 0.6 : 0) +
      (b.f === 1 && b.t === 6
        ? b.h * ((b.revives || 0) === 0 ? (b.l ? 0.6 : 0.4) : 0) +
          (b.l === 4 && (b.revives || 0) < 2 ? b.h * 0.6 : 0)
        : 0);
    matchup += min(2.8, max(0.25, expectedDamage / max(30, durability)));
  }
  matchup /= foes.length;
  // Ranged troops benefit from a screen; an unsupported archer is vulnerable to a charge.
  let screen = 0;
  if (a.r >= 120) {
    screen = ownFront.length
      ? min(3.5, 1.4 * ownFront.length)
      : q.t === 4
        ? -3.5
        : -0.3;
    if (ownBack.length > ownFront.length + 1) screen -= 1.8;
  } else if (ownBack.length > ownFront.length) screen += 1.7;
  if (t === 1 && q.t === 4) screen += 2.3;
  if (q.t >= 6 && t === 5) screen += 2;
  if (keyOf(q) === 58 && p.f === 2 && t === 6) screen -= 7;
  if (q.dive && a.r >= 120) screen -= 6;
  if ((t === 4 || (p.f === 4 && t === 8)) && v.foes.some((b) => b.r >= 120))
    screen += 1.5;
  if (t === 2 && v.foes.some((b) => b.t === 5)) screen += 5;
  if (t === 2 && ownFront.length > ownBack.length) screen += 3;
  if (t === 5 && q.t >= 6 && q.r < 120) screen += 3;
  if (t === 5 && keyOf(q) === 58) screen += 3;
  if (
    (t === 4 || (p.f === 4 && t === 8)) &&
    v.foes.some((b) => b.r >= 120 && b.l >= 2)
  )
    screen += 0.65;
  return (
    min(7.5, (Math.sqrt(dps * health) / a.time / 6.5) * factor) +
    matchup * 2.0 +
    screen +
    aiFactionSynergy(p, t, v) * 1.1
  );
}
// Pair a recently produced front with its complement. Avoid reinforcing a lost race.
const formationPairs = [
  [
    [8, 7],
    [8, 2],
    [7, 4],
    [7, 2],
    [0, 7],
  ],
  [
    [8, 4],
    [7, 4],
    [2, 0],
  ],
  [
    [4, 7],
    [0, 7],
    [1, 7],
    [6, 7],
    [9, 7],
  ],
  [
    [7, 4],
    [7, 9],
    [7, 0],
  ],
  [
    [7, 4],
    [8, 7],
    [6, 8],
  ],
  [
    [7, 2],
    [2, 7],
    [7, 4],
  ],
  [
    [6, 8],
    [7, 8],
    [8, 0],
    [8, 1],
  ],
  [
    [7, 4],
    [6, 4],
    [2, 7],
    [6, 7],
  ],
];
function formationValue(p, v, t) {
  const recent = v.army.filter(
    (u) => live(u) && !u.summoned && !inFinalStretch(u),
  );
  if (!recent.length || recent.length >= 4 || recent.some((u) => u.t === t))
    return 0;
  if (t === 4 && v.foes.some((u) => u.t === 1)) return 0;
  return formationPairs[p.f].some(
    ([lead, follow]) =>
      follow === t && recent.some((u) => u.t === lead && ratio(u) > 0.4),
  )
    ? 4
    : 0;
}
// Prefer complementary recruits. Re-evaluate once per decision using visible opponents.
const openingUnit = [7, 7, 7, 7, 7, 6, 7, 7];
// Offline training changes only these scores, never clocks, prices or unit stats.
const decisionWeights = {
  matchup:1, cost:1, continuity:1, escort:1, defence:1, flank:1,
  upgrade:1, economy:1, training:1, divine:1, cast:1
};
// Paired rollout estimates from ai-fit.cjs (62193, 99176, 18311). Opening rows
// contain an average and eight faction adjustments. Follow-up rows contain
// the average and adjustments for ranged presence and crowded lanes.
const rolloutScores = {
  3: {
    6: {
      6: [-1, 4, -8, 4, -8],
      7: [-5, 1, -5, 3, -9],
      8: [-11, 0, -5, 0, -6],
      9: [-11, 2, -10, 0, -6],
    },
    8: {
      6: [8, 3, 0, 4, -1],
      7: [0, 0, 0, 0, 0],
      8: [4, 3, -2, 3, -2],
      9: [-6, -1, -1, -2, -1],
    },
    first: {
      6: [6, 8, -3, -3, 0, 8, -3, -3, -3],
      7: [-16, -4, -4, 2, 0, -21, 7, 2, 7],
      8: [22, -10, -10, 12, 0, 1, 18, 1, 1],
      9: [-4, 2, -9, 2, 0, -15, 13, -4, 8],
    },
  },
  4: {
    6: {
      6: [0, 0, 0, 0, 0],
      7: [3, 2, -2, -1, 3],
      8: [1, 0, 0, 4, -5],
      9: [-5, -3, 3, -3, 2],
    },
    8: {
      6: [5, 3, -2, 4, -3],
      7: [3, 1, -1, 2, -1],
      8: [0, 0, 0, 0, 0],
      9: [0, 0, 0, 0, 0],
    },
    first: {
      6: [-3, 1, 1, 1, 1, 0, 1, -10, 1],
      7: [7, 2, -3, 8, -3, 0, 25, -25, 2],
      8: [15, 16, 16, -7, 10, 0, -7, -12, -7],
    },
  },
};
function investmentSignals(p, lanes, time) {
  const table=rolloutScores[p.f];
  if (!table || time<20) return null;
  const visible=lanes.map(v=>v.foes.filter(u=>live(u) && !u.summoned));
  const enemy=visible.find(row=>row.length)?.[0];
  if (!enemy) return null;
  const unlocked=[6,7,8,9].filter(t=>p.levels[t]>=0);
  if (!unlocked.length) return {first:true, score:t=>{
    const row=table.first[t];
    return row ? row[0]+(row[1+enemy.f]??0) : 0;
  }};
  const lead=unlocked[0];
  if (unlocked.length!==1 || p.levels[lead]!==1 || p.matchStats.trained[lead]<2 ||
      !table[lead]) return null;
  const ranged=visible.some(row=>row.some(u=>u.r>=120));
  const crowded=visible.some(row=>row.length>=2);
  return {first:false, score:t=>{
    const row=table[lead][t];
    return row ? row[0]+(row[ranged?2:1]+row[crowded?4:3])/2 : 0;
  }};
}
function assessArmy(p, lanes, time, danger, eta) {
  const w = p.weights || decisionWeights;
  const contested = lanes.filter(v=>v.q);
  const fronts = lanes.filter(v=>v.army.some(u=>isEscort(u) && u.r<120 && u.t!==3));
  const gaps = lanes.filter(v=>!v.q && !v.army.length).length;
  const exposed = contested.some(v=>eta(v.q)<9 && !v.army.some(isEscort));
  const safe = !exposed && danger<65;
  p.opportunity = {
    raid: safe && gaps>=2 && (p.passed>0 || p.path===1 || contested.length>=3),
    invest: safe && time<600 && danger>20,
    magic: contested.filter(v=>v.army.length).length>=2 || exposed
  };
  // Re-evaluate the core periodically. Give an existing investment some inertia.
  if (time < p.reviewAt) return;
  p.reviewAt = rolloutScores[p.f] && time<20 ? min(20,time+8) : time+8;
  const signal=investmentSignals(p,lanes,time);
  const options = [6,7,8,9].map(t=>{
    const rank = p.levels[t], a = stats(p.f,t,max(0,rank));
    const useful = contested.reduce((sum,v)=>sum+aiAffinity(p,t,max(0,rank),v),0)
      / max(1,contested.length);
    const back = a.r>=120;
    const position = back ? (fronts.length ? 2 : -3) : (exposed ? 2 : 0);
    const cost = rank<0 ? unlockCost(p,t) : 0;
    const fit = w.matchup*useful + position - w.cost*(cost/22+a.time/5);
    const lead = fit + (signal?.first ? 0.38*signal.score(t) : 0)
      + w.continuity*((rank>=0 ? 3+rank : 0) +
      (p.aiOpening===t ? 1 : 0) + (p.recentTraining?.includes(t) ? 1 : 0));
    return {t,back,lead,fit};
  });
  const first = options.filter(o=>!supportRole(p.f,o.t)).sort((a,b)=>b.lead-a.lead)[0];
  const second = options.filter(o=>o!==first).map(o=>{
    const helper = supportRole(p.f,o.t);
    const cover = helper ? (fronts.length ? 5 : -6) : o.back!==first.back ? 3 : 0;
    const gain=signal && !signal.first ? signal.score(o.t)*0.45 : 0;
    return {t:o.t, score:o.fit+w.escort*cover+(p.levels[o.t]>=0 ? 2 : 0)+gain};
  }).sort((a,b)=>b.score-a.score)[0];
  if (signal?.first && p.saveFor===p.aiOpening && first.t!==p.aiOpening) p.saveFor=null;
  p.aiOpening=first.t;
  p.aiPartner=second.t;
  p.aiPlan=first.t-1;
}
const companions = [
  [6, 8, 7, 2],
  [9, 6, 7, 6],
  [7, 6, 7, 7],
  [7, 8, 7, 7],
  [8, 8, 7, 8],
  [7, 9, 7, 7],
  [8, 8, 7, 7],
  [7, 6, 7, 7],
];
function readBattle(p, en, plan) {
  const count = Array(10).fill(0);
  for (const v of en) if (live(v) && !v.summoned && !v.doom) count[v.t]++;
  const n = count.reduce((x, y) => x + y, 0);
  const target = count.indexOf(max(...count));
  const mass = n >= 2 && count[target] >= 3 && count[target] >= n * 0.5;
  const sample = en.find((u) => u.t === target && !u.summoned);
  const ranged = sample && sample.r >= 120;
  const counter = !mass
    ? -1
    : target === 4
      ? 1
      : target === 5
        ? 2
        : target === 1
          ? 0
          : target === 3
            ? 0
            : target === 0
              ? -1
              : target === 2
                ? 4
                : ranged
                  ? p.f === 4
                    ? 8
                    : 0
                  : 5;
  const primary = p.aiOpening ?? openingUnit[p.f];
  let partner = companions[p.f][primary - 6];
  if (p.f === 4 && p.aiOpening == null && (p.levels[9] >= 0 || (plan === 6 && p.levels[7] >= 1 && en.some(a=>a.h >= 250)))) partner=9;
  // Once the frontline is established, respond to crowded lanes and wounded targets.
  if (p.f === 5 && p.aiOpening == null && p.levels[6] >= 3) {
    const injured = en.filter((v) => !v.summoned && ratio(v) < 0.55).length;
    const busy = en.some(
      (v) => en.filter((u) => u.lane === v.lane && !u.summoned).length >= 3,
    );
    partner =
      busy && p.levels[7] >= 0
        ? 9
        : injured >= 2 || (p.aiPlan === 7 && !busy)
          ? 8
          : 7;
  }
  // A screen of spears can make a mounted response to ranged units wasteful.
  const answer = p.opportunity && counter===4 && count[1]>=2 ? 0 : counter;
  return { counter:answer, target, primary, partner: p.aiPartner ?? partner, mass: mass && answer >= 0 };
}
function pairScore(p, v, t, b, threat) {
  const front = v.army.filter(
    (a) =>
      isEscort(a) &&
      a.t !== 3 &&
      !a.summoned &&
      a.r < 120 &&
      !inFinalStretch(a),
  );
  const behind = v.army.filter(
    (a) =>
      !a.summoned &&
      !inFinalStretch(a) &&
      (a.r >= 120 || supportRole(p.f, a.t)),
  );
  const has = (i) => v.army.some((a) => a.t === i && !a.summoned);
  if (supportRole(p.f, t)) {
    if (has(t) || (!front.length && v.army.length)) return -13;
    if (front.length && threat > 3) return 7 + min(4, front.length * 2);
  }
  if (t === 4 && v.foes.some((a) => a.t === 1)) return -10;
  if (p.f === 5) {
    if (t === 7 && front.length && !has(7)) return v.foes.length >= 2 ? 19 : 11;
    if (t === 9 && has(7) && !has(9) && threat > 14) return 21;
    if (t === 8 && (has(7) || has(9) || (v.q && ratio(v.q) < 0.5))) return 17;
    if (t === 6 && v.q && threat < 14 && !front.length) return 6;
  }
  if (p.f === 1 && v.q) {
    const bones = v.army.some((u) => u.kind === "bone" && live(u));
    if (t === 6 && !has(6) && !bones && (has(9) || has(7))) return 16;
    if (t === 9 && !has(9) && (bones || front.length)) return 14;
    if (t === 8 && !has(8) && (bones || has(7))) return 13;
    if (t === 7 && !has(7) && (bones || has(8) || has(6))) return 12;
  }
  if (p.f === 4 && v.q) {
    // Put the mark behind a screen. Cover an exposed caster or finish its mark.
    if (t === 7 && !has(7) && front.length) return 14;
    if (has(7) && !front.length && !supportRole(p.f, t)) {
      if (t === 8 && (v.foes.some((a) => a.mark) || v.foes.length >= 2))
        return 16;
      if (t === 6 && v.foes.some((a) => a.r >= 120)) return 12;
      if (t === 0 && p.levels[8] < 0) return 9;
    }
  }
  if (t === b.partner && has(b.primary) && !has(t)) return 11;
  if (t === b.primary && has(b.partner) && !has(t)) return 5;
  if (behind.length && !front.length && t === 0) return 4;
  if (front.length && !behind.length && t === 2 && v.foes.length >= 2) return 5;
  return 0;
}
function smartOrder(G, s, lanes, eta, plan, dif) {
  const p = G.ps[s],
    elapsed = p.productionTicks / tickRate,
    available = p.levels.map((l, t) => (l >= 0 ? t : -1)).filter((t) => t >= 0);
  const statsBy = available.map((t) => [t, recruitStats(p, t, p.levels[t])]);
  const margin = s ? G.bar : 100 - G.bar;
  const currentLeft = max(0, productionTime(p) - elapsed);
  const battle =
    p.battleRead ??
    readBattle(
      p,
      lanes.flatMap((v) => v.foes),
      plan,
    );
  const main =
    (p.f >= 6 || p.aiOpening != null) &&
    p.levels[battle.primary] >= 0 &&
    plan >= 5
      ? battle.primary
      : plan === 3
        ? 2
        : plan === 4
          ? 5
          : plan === 1
            ? 3
            : plan === 2
              ? 1
              : plan >= 5
                ? plan + 1
                : -1;
  const totalTrained = p.matchStats.trained.reduce((n, v) => n + v, 0);
  const recent = p.recentTraining || [];
  const mythShare = recent.filter(t => t >= 6).length / max(1, recent.length);
  const planned = p.opportunity != null;
  const weights = p.weights || decisionWeights;
  const committed = planned && p.t>=6 && elapsed>=4 && margin<65 && currentLeft<=4;
  const dangerous = (u) => !committed || points(u,G.time)>=4;
  const support = plan === 3 ? 1 : plan === 4 ? 4 : plan >= 5 ? 0 : -1;
  const opener = p.f === 6 ? 8 : p.f === 2 ? 7 : -1;
  const emergency = lanes.some(
    (v) => v.q && dangerous(v.q) && eta(v.q) < 10 && !v.army.some(isEscort),
  );
  const canOpenSupport =
    opener >= 0 &&
    p.levels[opener] >= 0 &&
    margin < 65 &&
    !lanes.some(
      (v) =>
        v.army.some((u) => u.t === opener && live(u)) ||
        (v.q && eta(v.q) < 12 && !v.army.some(isEscort)),
    );
  let best = null,
    current = null;
  for (const v of lanes) {
    const q = v.q,
      threat = q ? eta(q) : 999;
    const screen = v.army.some(
      (u) =>
        u.r < 120 && u.t !== 3 && u.hp > 0 && (!q || (q.x - u.x) * dir(s) >= 0),
    );
    const hasEscort = v.army.some(isEscort);
    const waiting =
      !hasEscort &&
      v.army.some((u) => supportRole(u.f, u.t) && !inFinalStretch(u));
    const surplus = v.a - v.b;
    const pressure = q ? max(0, v.b - v.a) : 0;
    const urgent =
      q && !screen && threat < 10 && dangerous(q) && !(q.doom || q.kind === "shade");
    const laneScore = q
      ? 3 +
        min(14, pressure * 0.85) +
        max(0, 12 - threat) * (screen ? 0.15 : 0.65) -
        max(0, surplus - 6) * 0.6
      : 7 - max(0, v.a - 1) * 1.0;
    for (const [t, a] of statsBy) {
      const supportFirst =
        canOpenSupport &&
        t === opener &&
        !v.army.length &&
        threat > max(0, a.time - elapsed) + productionTime(p, 0) + 6 &&
        (p.f === 2 ||
          plan === 7 ||
          inStorm(p, v.i, G.time + max(0, a.time - elapsed) + 12));
      if (supportRole(p.f, t) && !hasEscort && !supportFirst) continue;
      const left = max(0, a.time - elapsed);
      if (urgent && left >= threat) continue;
      let value = laneScore;
      if (!emergency && waiting && t !== 3 && a.r < 120) value += 6;
      {
        if (q && !q.doom && q.kind !== "shade") {
          if (planned && !screen && left < threat) {
            // Intercept with a ready counter before committing to a slow recruit.
            if (q.t === 4 && t === 1) value += 12;
            if (q.t === 1 && t === 0) value += 6;
            if (q.t === 5 && t === 2) value += 7;
            if (q.t === 2 && t === 4 && !v.foes.some(u=>u.t===1)) value += 8;
            if (urgent) value += weights.defence * (min(12, points(q,G.time)*1.5) + 6 - left);
          }
          if (q.t === 4 && t === 1) value += 2;
          if (q.t === 5 && t === 2) value += 2;
          if (q.t === 2 && t === 4) value += 4;
          if (t === 5 && keyOf(q) === 58) value += 4;
          if (q.t === 3 && q.l === 4 && !screen && a.r < 120) value -= 6;
          if (urgent && t === 3) continue;
          if (!screen && threat < 6 && left < threat) value += 2;
        } else if (q) value -= 9;
        if (p.f === 0 && t !== 3 && v.formation > 0 && surplus < 6)
          value += min(1.8, v.formation);
        if (portalLane(p, v.i, G.time + left)) {
          // A midpoint spawn cannot intercept a runner already past the portal.
          if (urgent && threat * q.v <= 500 + left * q.v) continue;
          if (!q || threat * q.v > 500 + left * q.v) value += 9;
        }
        if (t === main && t >= 6 && (!urgent || left < threat - 1))
          value += dif === 2 ? 3 : 1.5;
        if (!q && t >= 6 && a.v > 36) value += dif === 2 ? 3 : 1.5;
      }
      if (q) {
        value += aiAffinity(p, t, p.levels[t], v) + p.levels[t] * 0.95;
        if (urgent) value += 4 + max(0, 8 - threat) * 0.9;
        if (t === 3) value -= 10;
        if (q.t >= 6 && t === 5 && !screen && left < threat && !q.dive)
          value += 1.5;
        if (q.t === 1 && t === 4 && !screen) value -= 7;
        if (q.t === 5 && t >= 6 && !screen && a.r < 120) value -= 2;
        if (q.t === 2 && t === 5 && !screen) value -= 5;
      } else {
        value +=
          (points(a, G.time) / a.time) * 4 + a.v * 0.045 + p.levels[t] * 0.85;
        if (t === 3) value += p.path === 1 ? 4.2 : 2.7;
        if (v.a > 0 && t === 3) value -= 2;
      }
      if (t === main) value += t >= 6 ? 2.8 : 1.5;
      if (t === support) value += 0.65;
      if (q && t >= 6) {
        value += 1.15 + min(1.4, aiFactionSynergy(p, t, v) * 0.45);
        if (p.levels[t] >= 1) value += 0.5;
      }
      // A small diversity preference, overridden when a genuine counter or breach is paramount.
      if (totalTrained >= 8 && !urgent) {
        const share = p.matchStats.trained[t] / totalTrained;
        value -= max(0, share - 0.45) * 4.5;
        if (t >= 6 && share < 0.08 && q) value += 0.75;
      }
      if (t === signatureType[p.f]) value += 0.65;
      if (t >= 6 && t !== main && p.levels[t] >= 1 && q && screen) value += 1;
      if (
        !urgent &&
        t === main &&
        p.f === 2 &&
        t === 6 &&
        v.foes.some((a) => keyOf(a) === 58)
      )
        value -= 6;
      if (!urgent) {
        if (
          t === 3 &&
          !q &&
          !v.army.length &&
          G.time > 50 &&
          G.time >= (p.raidAt || 0)
        )
          value += p.path === 1 ? 9 : 5;
        if (
          a.r >= 120 &&
          v.army.some((u) => u.r >= 120) &&
          v.army.filter((u) => u.r < 120).length <= 1
        )
          value -= 5;
        if (p.f === 0 && t !== 3) {
          if (t === 6 && q && !screen) value += 3;
          if (t === 9 && p.levels[9] >= 0 && elapsed > 4) value += 2;
        }
        if (t === main && t >= 6 && screen && v.army.length < 3) value += 2;
        if (t === main && t === 2 && !screen) value -= 3;
        if (t >= 6 && a.r >= 120 && screen && v.foes.length) value += 2;
        if (t === 5 && q?.t >= 6 && left <= threat) value += 2;
      }
      // Prefer completing a production cycle instead of endlessly extending it.
      value -= max(0, left - currentLeft) * (elapsed > 1.5 ? 0.9 : 0.25);
      if (p.t === t && p.lane === v.i) value += elapsed > 1.5 ? 2.8 : 0.6;
      if (
        t === 3 &&
        !q &&
        v.a === 0 &&
        p.path === 1 &&
        G.time >= (p.raidAt || 0)
      )
        value += 5;
      if (p.f === 5 && t === 6 && p.levels[t] >= 2) value += 2;
      if (margin >= 75 && urgent) value += 5;
      if (!q && margin >= 78) value -= 3;
      if (dif === 1) value += Math.random() * 1.8;
      else value += Math.random() * 0.65;
      if (p.f === 7 && !urgent && q && !v.army.some((a) => a.t === t)) {
        if (t === 6 && screen && v.foes.length >= 2) value += 17;
        if (t === 8 && q.t >= 6 && !fixed(q)) value += 20;
        if (
          t === 9 &&
          screen &&
          threat > 14 &&
          margin < 55 &&
          !v.army.some(isWall)
        )
          value += 30;
        if (t === 6 && q.t >= 6 && threat > 9) value += 10;
      }
      if (p.f === 6 && !urgent) {
        if (t === 9 && v.army.some((a) => isEscort(a) && a.t !== 9)) value += 6;
        if (t !== 9 && v.army.some((a) => a.t === 9)) value += 5;
        // Estimate first contact, including the remaining training time.
        const travel = q ? max(0, (s ? 1000-q.x : q.x)-left*q.v-a.r)/(a.v+q.v) : 500/a.v;
        if (inStorm(p, v.i, G.time + left + travel)) value += planned ? 7 : 2.5;
        if (planned && t===2 && v.army.some(u=>u.t===9) && !v.army.some(u=>u.t===2))
          value += 12; // Repeated ranged hits consume Manaia's soul marks.
        if (t === 8) value += screen && !v.army.some((x) => x.t === t) ? 2 : -4;
        // Use the second creature for crowded lanes, not single-unit races.
        if (t === 6 && v.foes.length > 1 && !v.army.some((x) => x.t === 6))
          value += 17;
        if (
          (t === 8 || t === 9) &&
          screen &&
          v.foes.length &&
          !v.army.some((x) => x.t === t)
        )
          value += t === 8 ? 13 : 16;
        if (t === 7 && v.q?.t === 5 && !screen) value -= 4;
      }
      if (!urgent) {
        value += formationValue(p, v, t);
        if (supportFirst) value += p.f === 2 ? 14 : 19;
        if (
          !emergency &&
          waiting &&
          v.army.some((u) => [27, 68].includes(keyOf(u)))
        ) {
          const escort =
            q?.t === 4
              ? 1
              : p.f === 2 &&
                  p.levels[4] >= 0 &&
                  !v.foes.some((u) => u.t === 1) &&
                  threat > 10
                ? 4
                : 0;
          if (t === escort) value += 23;
        }
        if (supportRole(p.f, t) && v.army.some((u) => u.t === t)) value -= 10;
      }
      if (q && battle.mass && v.foes.some((u) => u.t === battle.target)) {
        if (t === battle.counter && (t !== 4 || !v.foes.some((u) => u.t === 1)))
          value += screen ? 3 : 6;
        if (t === 5 && battle.target === 2) value -= 6;
        if (t === 6 && p.f === 2 && keyOf(q) === 58) value -= 15;
      }
      if (!urgent && !emergency) {
        if (
          t === battle.primary &&
          !supportRole(p.f, t) &&
          (!q || q.t !== 5 || screen)
        ) {
          const repeated = v.army.some((u) => u.t === t);
          const pressure =
            battle.mass &&
            q?.t === battle.target &&
            p.levels[battle.counter] >= 0;
          const crowded =
            repeated &&
            v.army.some((u) => u.t === t && ratio(u) > 0.35) &&
            p.levels[battle.partner] >= 0;
          value += pressure ? 6 : crowded ? 1 : repeated ? 4 : 8;
        }
        if (!supportFirst && v.army.length)
          value += pairScore(p, v, t, battle, threat);
        if (supportFirst && p.matchStats.trained[t] === 0) value += 16;
        if (
          t === battle.partner &&
          !v.army.some((u) => u.t === t) &&
          v.army.some(
            (u) =>
              u.t === battle.primary && ratio(u) > 0.45 && !inFinalStretch(u),
          ) &&
          (t !== 4 || !v.foes.some((u) => u.t === 1))
        )
          value += 8;
      }
      if (p.f === 5 && p.aiOpening == null && t === 6 && !urgent) value += 3;
      // Favour inexpensive, upgraded escorts when the last wave was top heavy.
      // Keep urgent counters and support rescues independent of army composition.
      if (!urgent && !emergency && !supportFirst && recent.length >= 4) {
        if (t >= 6) {
          value -= max(0, mythShare - 0.42) * 28;
          value -= max(0, recent.filter(n => n === t).length - 2) * 2;
        } else if (t !== 3) {
          value += min(3, p.levels[t]) * 1.25;
          if (q && counters[q.t]?.includes(t)) value += 2;
          if (!screen && v.army.some(a => a.r >= 120) && t !== 2) value += 3;
        }
      }
      if (planned && !urgent && !emergency) {
        const front = v.army.some(u=>isEscort(u) && u.r<120 && u.t!==3 && !inFinalStretch(u));
        if (t===3 && !q && !v.army.length && G.time >= (p.raidAt||0))
          value += weights.flank * (p.opportunity.raid ? 12 : p.path===1 ? 7 : 0);
        if (supportRole(p.f,t) && front && !v.army.some(u=>u.t===t))
          value += weights.escort * (v.foes.length ? 8 : 3);
        if (t===battle.partner && v.army.some(u=>u.t===battle.primary && !inFinalStretch(u))
            && !v.army.some(u=>u.t===t)) value += 7;
        if (t===2 && front && q && q.t!==0 && !v.army.some(u=>u.t===2)) value += 3;
        if (t===5 && q?.t>=6 && !screen && p.levels[t]>0) value += 3;
        if (t===4 && !q && !v.army.length && p.opportunity?.raid) value += 6;
        if (t===4 && q?.r>=120 && !v.foes.some(u=>u.t===1)) value += 8;
        if (t===battle.partner && front && !v.army.some(u=>u.t===t) &&
            !p.recentTraining?.includes(t) && threat>left+4) value += 8;
        if (t>=6 && recent.length>=4) {
          value -= max(0,recent.filter(n=>n===t).length-3)*2;
          if (v.army.some(u=>u.t===t && ratio(u)>0.5)) value -= 6;
        }
        if (!q && v.army.length>=2 && !waiting) value -= 8;
        if (t===battle.primary && !screen && !v.army.length) value += 4;
        if (t===battle.primary && !p.matchStats.trained[t]) value += 12;
        if (t===p.t && committed) value += 8;
        if (t===2 && q?.t===0 && (!front || recent.includes(2))) value -= 9;
        // Heavy infantry can hold monsters when there are no hostile archers.
        if (t===5 && q?.t>=6 && !v.foes.some(u=>u.t===2) && !front) value += 7;
        if (t===2 && front && q && !v.army.some(u=>u.r>=120) &&
            p.levels[battle.primary]<0 && recent.at(-1)!==2 && !v.foes.some(u=>u.t===4)) value += 7;
        if (t===0 && !q && p.levels[t]>=1 && recent.at(-2)!==0) value += 2;
        if (q && t===0 && q.t>=6 && !screen) value -= 5;
      }
      // Switching to a shorter recruit forfeits excess time. Preserve it unless
      // the next breach needs an immediate answer.
      if (planned && t!==p.t && !urgent) value -= max(0,elapsed-a.time)*5;
      const cand = { t, lane: v.i, value, urgent };
      if (t === p.t && v.i === p.lane) current = cand;
      if (!best || value > best.value) best = cand;
    }
  }
  if (!best) return;
  if (
    p.f === 7 &&
    p.t === 9 &&
    elapsed > 1 &&
    margin < 65 &&
    !best.urgent &&
    current &&
    !lanes.find((v) => v.i === p.lane).army.some((u) => u.t === 9)
  )
    return;
  if (
    elapsed > 2 &&
    current &&
    best.value - current.value < (best.urgent ? 2 : 4)
  )
    best = current;
  p.t = best.t;
  p.lane = best.lane;
}
function ai(G, s = 1, dif = G.level) {
  if(G.ps[s].f===8) return urBot(G,s,dif);
  const p = G.ps[s];

  if (G.time < (p.thinkAt ?? 0.5)) {
    if (
      dif > 0 &&
      !p.policy &&
      dif === 2 &&
      p.productionTicks + 1 >= productionDuration(p) &&
      !supportRole(p.f, p.t) &&
      p.t !== 3
    ) {
      let best = 0;
      for (const v of G.units) {
        if (
          v.s === s ||
          !live(v) ||
          v.doom ||
          v.kind === "shade" ||
          isWall(v) ||
          (v.t === 3 && v.l === 4 && !v.skipped)
        )
          continue;
        const eta = (s ? 1000 - v.x : v.x) / v.v;
        if (
          eta > 4 ||
          G.units.some(
            (u) =>
              u.s === s &&
              u.lane === v.lane &&
              isEscort(u) &&
              (v.x - u.x) * dir(s) >= 0,
          )
        )
          continue;
        const danger = points(v, G.time) / (eta + 1);
        if (danger > best) {
          p.lane = v.lane;
          best = danger;
        }
      }
    }
    return;
  }
  const modern = dif > 0 && !p.policy;
  p.thinkAt = G.time + [3.6, 1.65, 1.45][dif];
  if (modern && dif===2) {
    // Reassess shortly before a recruit is ready so the lane choice is current.
    const remaining = productionDuration(p) - p.productionTicks;
    if (remaining>1) p.thinkAt = min(p.thinkAt, G.time+(remaining-1)*step);
  }
  let en = G.units.filter((u) => u.s !== s),
    own = G.units.filter((u) => u.s === s);
  const elapsed = p.productionTicks / tickRate,
    eta = (u) => (s ? 1000 - u.x : u.x) / u.v;
  let lanes = Array.from({ length: 7 }, (_, i) => {
    let foes = en.filter((u) => u.lane === i).sort((a, b) => eta(a) - eta(b)),
      army = own.filter((u) => u.lane === i);
    const force = (n, u) =>
      n +
      u.time *
        ((u.hp / u.h) * 0.7 + 0.3) *
        (1 + u.l * 0.12) *
        (u.summoned ? 0.48 : 1);
    let q = foes[0],
      a = army.reduce(force, 0),
      b = foes.reduce(force, 0);
    let score = q
      ? b -
        a +
        max(0, 13 - eta(q)) * (a ? 0.23 : 0.94) +
        (q.t === 3 && !a ? 4 : 0)
      : 3 - a * 0.78;
    if (q && !a && eta(q) < max(0.2, 4 - elapsed)) score -= 14;
    if (p.lane === i) score += 1;
    score += Math.random() * [14, 5, 4.5][dif];
    const formation =
      p.f === 0
        ? own.filter(
            (u) => abs(u.lane - i) <= 1 && (s ? 1000 - u.x : u.x) < 200,
          ).length
        : 0;
    return { i, q, score, a, b, army, foes, formation };
  });
  let ranked = lanes.slice().sort((a, b) => b.score - a.score),
    def = ranked[0];
  let open = ranked.filter((v) => !v.q && !v.a);
  const focus = signatureType[p.f];
  const weights = p.weights || decisionWeights;
  if (modern && (p.opportunity || (p.aiPlan == null && p.aiOpening == null))) {
    assessArmy(p, lanes, G.time, s ? G.bar : 100-G.bar, eta);
    if (p.saveFor>=6 && p.saveFor<=9 && p.saveFor!==p.aiOpening && p.saveFor!==p.aiPartner)
      p.saveFor=null;
  }
  // Opening priorities. Pair support units with a front instead of massing them alone.
  const plans = [
    [5, 5, 6, 6, 7, 7, 7, 8],
    modern ? [5, 5, 6, 7, 7, 7, 8] : [5, 6, 6, 6, 7, 6],
    [5, 5, 6, 7, 8],
    modern ? [5, 5, 5, 7, 7, 7, 8] : [6, 6, 6, 7, 7, 7, 7],
    [5, 5, 6, 7, 7, 7],
    [5, 5, 5, 6, 7, 7, 8],
    [5, 6, 6, 7, 7, 8],
    [5, 6, 6, 7, 8],
  ][p.f];
  if (p.aiPlan == null) p.aiPlan = plans[floor(Math.random() * plans.length)];
  if (modern && p.aiOpening == null) {
    if (p.f === 0) p.aiOpening = p.aiPlan === 7 ? 6 : p.aiPlan + 1;
    if (p.f === 2) p.aiOpening = p.aiPlan === 6 ? 8 : p.aiPlan + 1;
  }
  // Keep a deliberate test opening intact. Otherwise build a frontline before Kitsune.
  if (
    modern &&
    (p.f === 3 || p.f === 1) &&
    p.aiOpening == null &&
    p.aiPlan >= 5
  )
    p.aiOpening = p.aiPlan + 1;
  const battle = (p.battleRead = readBattle(p, en, p.aiPlan));
  const plan = p.aiPlan,
    planCore =
      (p.f >= 6 || p.aiOpening != null) && plan >= 5
        ? battle.primary
        : plan === 3
          ? 2
          : plan === 4
            ? 5
            : plan === 1
              ? 3
              : plan === 2
                ? 1
                : plan >= 5
                  ? plan + 1
                  : -1;
  const planSupport = plan === 3 ? 1 : plan === 4 ? 4 : plan >= 5 ? 0 : -1;
  const actualType = p.t,
    actualLane = p.lane;
  const rangeThreat = en.filter((v) => v.r >= 120).length;
  const armoredThreat = en.filter((v) => v.t === 5).length;
  const mythThreat = en.filter((v) => v.t >= 6 && !v.summoned).length;
  const rushCounter = rangeThreat >= 3 && rangeThreat >= en.length * 0.4;
  const heavyCounter = mythThreat >= 3 && mythThreat >= en.length * 0.35;
  const plannedResearch = (t) => {
    if (!plan) return 0;
    if (modern && t < 10) {
      if (t === 0 && p.levels[0] < 1) return 12;
      if (t === 1 && en.filter((v) => v.t === 4).length >= 2) return 10;
      if (t === 4 && rushCounter) return 18;
      if (p.opportunity) {
        if (t === battle.primary) return p.levels[t]<0 ? 52 : p.levels[t]<2 ? 18 : 0;
        if (t === battle.partner && p.levels[battle.primary]>=0 && p.levels[t]<0) return 32;
        return 0;
      }
      const partner =
        p.f >= 6 && plan !== 6 && plan >= 5
          ? plan + 1
          : p.f === 0 && plan === 8
            ? 6
            : p.f === 2 && plan === 5
              ? 7
              : p.f === 4 && plan === 7
                ? 9
                : p.f === 5 && plan === 8
                  ? 7
                  : p.f === 3 && plan === 7
                    ? 6
                    : p.f === 3 && plan === 6
                      ? 9
                      : p.f === 1 && plan === 7
                        ? 9
                        : -1;
      if (p.f === 7 && t === partner && p.levels[7] >= 1 && p.levels[t] < 0)
        return 155;
      if (
        p.f === 6 &&
        t === partner &&
        p.levels[7] >= (partner === 8 ? 1 : 2) &&
        p.levels[t] < 0
      )
        return 115;
      if (t === partner && p.levels[planCore] >= 1 && p.levels[t] < 0)
        return 28;
      if (p.f === 5 && t === planCore && p.levels[t] >= 2) return 38;
      if (
        p.f === 1 &&
        t === 7 &&
        plan !== 6 &&
        p.levels[planCore] >= 1 &&
        p.levels[t] < 0
      )
        return 35;
      if (t === 5 && heavyCounter && p.levels[5] < 0) return 10;
      if (t === planCore && t >= 6 && p.levels[0] >= 1)
        return p.levels[t] < 0 ? 65 : p.levels[t] < 3 ? 30 : 15;
    }
    if (t === planCore)
      return modern
        ? p.levels[t] < 0
          ? 50
          : p.levels[t] < 2
            ? 18
            : p.levels[t] === 2
              ? 12
              : 5
        : p.levels[t] < 0
          ? 55
          : p.levels[t] < 2
            ? 42
            : p.levels[t] === 2
              ? 28
              : 10;
    if (t === planSupport)
      return modern
        ? p.levels[t] < 0
          ? 12
          : p.levels[t] < 2
            ? 8
            : 3
        : p.levels[t] < 0
          ? 19
          : p.levels[t] < 2
            ? 15
            : 3;
    if (t >= 6 && t <= 9)
      return p.levels[t] < 0 && G.time < 180 ? (modern ? -10 : -24) : 0;
    return 0;
  };
  // Economic forecast uses recent real event rates, blended with lifetime activity.
  if (modern) {
    if (!p.ecoSample)
      p.ecoSample = {
        time: G.time,
        kills: p.kills,
        tribute: p.tributePotential,
        kr: 0,
        pr: 0,
      };
    const m = p.ecoSample,
      delta = G.time - m.time;
    if (delta >= 20) {
      m.kr = 0.5 * m.kr + (0.5 * (p.kills - m.kills)) / delta;
      m.pr = 0.5 * m.pr + (0.5 * (p.tributePotential - m.tribute)) / delta;
      m.time = G.time;
      m.kills = p.kills;
      m.tribute = p.tributePotential;
    }
    const life = max(40, G.time);
    p.ecoRates = [
      0.25,
      (0.55 * p.tributePotential) / life + 0.45 * m.pr,
      2 * ((0.55 * p.kills) / life + 0.45 * m.kr),
    ];
    if (p.path < 0 && (G.time >= 30 || p.g >= 65)) {
      const forecast = p.ecoRates.slice();
      if ([2, 3].includes(p.f)) forecast[1] += 0.035;
      if ([1, 4, 5].includes(p.f)) forecast[2] += 0.035;
      // Avoid betting on a single early breakthrough.
      if (p.passed < 2) forecast[1] *= 0.7;
      if (p.opportunity?.raid && open.length >= 2 && p.passed) forecast[1] += 0.22;
      if (p.opportunity?.invest && G.time<100 && p.passed===0) forecast[0] += 0.1;
      // Keep the path decision open until the first combats yield information.
      if (!p.kills && !p.passed && G.time < 48) forecast.fill(-1);
      if (p.levels[3] >= 0 || plan === 1) forecast[1] += 0.35;
      if (plan === 8 && lanes.filter((v) => !v.q).length >= 4 && p.f !== 1)
        forecast[1] += 0.3;
      if (G.time < 80 && p.passed + p.kills < 5) {
        if (plan === 5 || plan === 7) forecast[2] += 0.26;
        if (plan === 8 && open.length >= 3 && p.passed > 0) forecast[1] += 0.3;
      }
      if (p.passed >= 1 && p.passed * 3 >= p.kills) forecast[1] += 0.15;
      p.strategy =
        p.pathPlan >= 0
          ? p.pathPlan
          : max(...forecast) < 0
            ? null
            : forecast.indexOf(max(...forecast));
    }
  } else if (p.strategy == null && (G.time >= 30 || p.g >= 65))
    p.strategy =
      p.passed >= p.kills * 0.55 + 2
        ? 1
        : p.kills >= 5
          ? 2
          : p.f === 2 || p.f === 3
            ? 1
            : 0;
  const path = 14 + (p.path < 0 ? (p.strategy ?? 0) : p.path);
  const swordPressure =
    en.filter((u) => u.t === 0).length >= 3 &&
    en.filter((u) => u.t === 0).length >= en.length * 0.48;
  const primary = swordPressure && p.levels[4] >= 0 ? 4 : 0;
  const research = (t) =>
    t < 10
      ? price(p, t)
      : t >= 14
        ? (t === 17 ? barracksPrice(p) : pathPrice(p, t - 14))
        : t === 10
          ? p.ult
            ? Infinity
            : ultimateUnlockCost
          : divineCost(p, t - 11);
  // Upgrade a useful core before buying all the expensive unit unlocks.
  // A single reserved purchase prevents spells from repeatedly resetting savings.
  if (G.time >= (p.buyAt || 0)) {
    p.buyAt = G.time + 1.5;
    const choices = [];
    const signal = p.opportunity && investmentSignals(p,lanes,G.time);
    const add = (t, score) => {
      score += plannedResearch(t);
      if (modern && t < 10) {
        if (p.f === 5 && p.aiOpening == null && t === 6 && p.levels[0] >= 1)
          score += 85;
        if (
          t === battle.primary &&
          p.levels[0] >= 1 &&
          (p.levels[t] < 1 || p.matchStats.trained[t] >= 2)
        )
          score += p.levels[t] < 0 ? 70 : 32;
        if (p.opportunity) {
          const rank = p.levels[t];
          if (signal && !signal.first && t>=6) score += clamp(5*signal.score(t),-60,60);
          const core = p.levels[battle.primary];
          if (t === battle.partner && rank<0 && core>=1 && p.matchStats.trained[battle.primary]>=3)
            score += supportRole(p.f,t) ? 120 : core===1 ? 35 : 95;
          if (rank>=0 && t>=6 && p.matchStats.trained[t]===0) return;
          if (rank>=2 && t>=6 && !p.recentTraining?.includes(t)) score -= 35;
          if (t===3 && rank<0 && p.opportunity?.raid && open.length>=2 && core>=1) score += 100;
          if (t===4 && rank<0 && rangeThreat>=2) score += 30;
          if (t===1 && en.some(u=>u.t===4)) score += 30;
          if (t===2 && armoredThreat>=1) score += 15;
          if (rank<0 && t<6 && core<2 && !(t===4 && rushCounter)) score -= 65;
          if (t===5 && rank<0 && core>=2 && mythThreat>=2 && rangeThreat<2) score += 25;
          if (t===battle.primary && rank<2) score += rank<0 ? 120 : 60*weights.upgrade;
          if (t===battle.partner && rank===0 && supportRole(p.f,t) &&
              p.matchStats.trained[t]>=2 && own.some(u=>u.t===t)) score += 58;
          if (t===battle.primary && rank===2) score += 85*weights.upgrade;
          if (t===battle.primary && rank===3 && p.recentTraining?.filter(n=>n===t).length>=3) score += 70;
          if (t===0 && rank===1 && core>=1) score += 20;
        } else if (
          t === battle.partner &&
          p.levels[battle.primary] >=
            (p.f === 5 && p.aiOpening == null
              ? 3
              : p.aiPlan === 7 || p.f === 5
                ? 1
                : 2) &&
          p.levels[t] < 0 &&
          (p.f === 5 ||
            p.aiPlan === 7 ||
            p.matchStats.trained[battle.primary] >= 5)
        )
          score +=
            p.f === 5 && p.aiOpening == null
              ? p.levels[6] === 4 ||
                (s ? G.bar : 100 - G.bar) > 54 ||
                en.length >= 5
                ? 230
                : 58
              : p.aiPlan === 7 || p.f === 5
                ? 188
                : 148;
        if (battle.mass && t === battle.counter && p.levels[t] <= 2)
          score += p.levels[t] < 0 ? 32 : 15;
        if (
          t === battle.primary &&
          battle.mass &&
          p.levels[battle.counter] < 0 &&
          p.levels[t] >= 1
        )
          score -= 10;
      }
      if (t >= 11 && t <= 13) {
        // Prefer a branch that complements the army once a core is established.
        const branch = t - 11;
        const preference =
          plan === 8 ? 2 : plan === 5 || plan === 3 || plan === 4 ? 0 : 1;
        const canUsePassive =
          p.f !== 1 || p.fallen.length >= 2 || p.matchStats.summoned > 0;
        if (branch === 0 && !canUsePassive) score -= 20;
        if (
          coreLevels >= 3 &&
          branch === preference &&
          (branch !== 2 || p.aiUlts)
        )
          score +=
            branch === 0
              ? [26, 21, 15, 20, 20, 12, 18, 17][p.f]
              : branch === 2
                ? 12
                : 6;
        score += [0, 3, 7, 16][p.div[branch]] || 0;
      }
      if (t < 6 && p.levels[t] >= 0 && p.matchStats.trained[t]) {
        const use = min(5, p.matchStats.trained[t]);
        score += min(44, (use + 1) * 300 / price(p, t));
      }
      if (p.opportunity && t>=14 && t<17 && p.path<0 && p.levels[battle.primary]>=0) score += 95*weights.economy;
      if (p.opportunity && t===16 && p.paths[2]<3 && p.ecoRates[2]>0.34 && G.time<250) score+=40;
      if (p.opportunity?.magic && t>=10 && t<=13 && developed>=3 && (t!==12 || p.aiCasts)) score += 28*weights.divine;
      if (p.opportunity?.invest && t===17) score += 35*weights.training;
      if (Number.isFinite(research(t)))
        choices.push({ t, score, cost: research(t) });
    };
    const spec = [6, 7, 8, 9].filter((t) => p.levels[t] >= 0);
    const coreLevels = p.levels.slice(0, 6).reduce((n, l) => n + max(0, l), 0);
    // A creature-led army can also be ready for infrastructure and powers.
    const developed = coreLevels + (p.opportunity ? max(0,p.levels[battle.primary]) : 0);
    for (let t = 0; t < 10; t++) {
      const l = p.levels[t];
      const use = own.filter((u) => u.t === t && !u.summoned).length;
      const suitable = en.filter(
        (u) => u.t < 6 && counters[u.t].includes(t),
      ).length;
      const need = modern
        ? lanes.reduce(
            (n, v) =>
              n +
              (v.q
                ? (max(0, v.b - v.a) *
                    min(12, max(0, aiAffinity(p, t, max(0, l), v)))) /
                  12
                : 0),
            0,
          )
        : 0;
      const demand = modern ? min(16, need * 0.6) : 0;
      const usage =
        modern && G.time > 30
          ? min(
              18,
              (p.matchStats.trained[t] /
                max(
                  1,
                  p.matchStats.trained.reduce((x, y) => x + y, 0),
                )) *
                35,
            )
          : 0;
      if (l < 0) {
        if (t === 3)
          add(
            t,
            27 +
              (p.path === 1 ? 15 : 0) +
              (open.length >= 3 && G.time > 55 && p.faith ? 45 : 0) +
              (modern && p.strategy === 1 ? 12 : 0),
          );
        if (t === 4)
          add(
            t,
            45 +
              demand +
              min(30, suitable * 7) +
              (focus === t ? 10 : 0) +
              (swordPressure ? 38 : 0) +
              (p.f === 1 && coreLevels >= 1 ? 15 : 0),
          );
        if (t === 5)
          add(
            t,
            35 +
              demand +
              min(15, suitable * 5) +
              (focus === t ? 9 : 0) +
              (heavyCounter ? 55 : mythThreat >= 2 ? 25 : 0),
          );
        if (t >= 6)
          add(
            t,
            (spec.length === 0
              ? coreLevels >= (p.f === 1 ? 1 : 2)
                ? 79
                : 40
              : G.time >= 140 && spec.length < 2
                ? modern
                  ? 65
                  : 55
                : G.time >= 250
                  ? modern
                    ? 48
                    : 42
                  : 25) -
              (t - 6) * 1.5 +
              (t === 6 ? 5 : 0) +
              (modern ? demand * 0.65 : 0) -
              research(t) * 0.12,
          );
      } else {
        let value =
          30 +
          demand * 0.5 +
          usage +
          min(16, use * 5) +
          min(12, suitable * 3) +
          (t === primary ? 17 : 0) +
          (t === focus && focus !== 2 ? 8 : 0);
        if (t === 3) value -= 14;
        if (t >= 6)
          value += 18 + (l === 0 ? 12 : 0) + (p.f === 1 && t === 6 ? 10 : 0);
        if (l === 1 || l === 2) value += 8;
        if (t === 4 && swordPressure) value += 24;
        if (modern && t === 2 && armoredThreat >= 2)
          value += min(20, armoredThreat * 5);
        if (l === 3) value += 13;
        if (!use && t !== primary && t !== focus && t < 6) value -= 16;
        add(t, value - research(t) * 0.12);
      }
    }
    if (p.f === 7) {
      if (G.time > 40)
        for (let i = 0; i < 3; i++)
          if (p.paths[i] < 10) {
            const rate = p.ecoRates?.[i] ?? [0.25, 0.1, 0.18][i];
            if (rate > 0)
              add(
                14 + i,
                42 +
                  min(53, rate * 95) -
                  p.paths[i] * 15 +
                  (p.paths[i] === 0 ? 15 : 0),
              );
          }
      if (G.time > 260 && p.levels[9] < 0 && own.length >= 3) add(9, 112);
    } else if (p.strategy != null && p.faith < maxFaithLevel) {
      const reward = p.path < 0 ? p.strategy : p.path;
      const future =
        reward === 0
          ? 0.25
          : reward === 1
            ? p.tributePotential / max(25, G.time)
            : (2 * p.kills) / max(25, G.time);
      if (modern) {
        const cost = research(path),
          rate = p.ecoRates[reward];
        const progress = abs(G.bar - 50) / 50;
        const horizon = max(
          35,
          (1 - progress) * 420 + max(0, 210 - G.time) * 0.45,
        );
        const ratio = (rate * horizon) / cost;
        // Buy a profitable investment, not all ten levels regardless of battlefield pressure.
        const danger = (s ? G.bar : 100 - G.bar) >= 76;
        if (!danger && (p.faith === 0 || ratio > 0.68)) {
          add(
            path,
            (p.faith === 0 ? 58 : 42) +
              min(55, ratio * 26) -
              min(22, cost * 0.042) +
              (coreLevels >= 1 && p.faith === 0 ? 18 : 0) +
              (!p.faith && G.time < 100 ? 7 : 0),
          );
        }
      } else if (p.faith < 3) {
        add(
          path,
          58 +
            min(27, future * 33) -
            p.faith * 12 -
            (G.time > 300 ? 18 : 0) +
            (!p.faith && coreLevels >= 1 ? 33 : 0),
        );
      } else {
        const cost = research(path);
        const remaining = max(
          45,
          300 * (1 - abs(G.bar - 50) / 50) + max(0, 240 - G.time) * 0.4,
        );
        const payback = (future * remaining) / cost;
        if (payback >= 0.75)
          add(path, 32 + min(54, payback * 26) - min(20, cost * 0.055));
      }
    }
    add(
      11,
      (spec.length ? 42 : 18) + (p.f === 2 || p.f === 3 || p.f === 5 ? 10 : 0),
    );
    add(
      10,
      developed >= 3 && G.time > 125 ? 81 + (G.time > 210 ? 24 : 0) : 28,
    );
    add(
      12,
      p.aiCasts >= 2 ? (modern ? 51 + min(12, p.aiCasts * 1.4) : 49) : 10,
    );
    add(13, p.aiUlts >= 1 ? 54 : 12);
    if (developed >= 2 && (s ? G.bar : 100 - G.bar) < 76 && p.barracks < maxBarracks) {
      const basic = (p.recentTraining || []).filter(t => t < 6).length;
      add(17, 56 + min(40, G.time / 8) + basic * 2 - 5 * p.barracks);
    }
    if (
      !choices.some((c) => c.t === p.saveFor) ||
      p.saveFor == null ||
      (swordPressure && p.levels[4] < 0 && coreLevels > 0 && p.g >= price(p, 4))
    ) {
      choices.sort((a, b) => b.score - a.score);
      if (coreLevels === 0 && p.g >= price(p, 0)) choices.unshift({ t: 0 });
      p.saveFor = choices[0]?.t;
    }
    if (modern) {
      const current = choices.find((c) => c.t === p.saveFor);
      const challenger = choices
        .filter((c) => c.cost <= p.g)
        .sort((a, b) => b.score - a.score)[0];
      if (p.aiSavingFor !== p.saveFor) {
        p.aiSavingFor = p.saveFor;
        p.aiSavingSince = G.time;
      }
      if (
        challenger &&
        current &&
        challenger.t !== current.t &&
        current.cost > p.g &&
        (challenger.score > current.score + 22 ||
          (G.time - p.aiSavingSince > 24 &&
            challenger.score >= current.score - 6))
      ) {
        p.saveFor = challenger.t;
        p.aiSavingFor = challenger.t;
        p.aiSavingSince = G.time;
      }
    }
    if (
      modern &&
      battle.mass &&
      p.levels[battle.counter] < 0 &&
      p.levels[battle.primary] >= 2 &&
      choices.some((c) => c.t === battle.counter) &&
      p.g >= price(p, battle.counter)
    )
      p.saveFor = battle.counter;
    const bank =
      p.ult &&
      p.cd[1] <= 0 &&
      G.time > 125 &&
      (p.f === 1
        ? en.some((u) => ratio(u) <= divine.judge[p.div[2]] / 100)
        : p.f === 4
          ? own.length >= 3
          : en.length >= 3);
    if (bank && p.lastUltSave == null) p.lastUltSave = G.time;
    if (!bank) p.lastUltSave = null;
    if (
      p.saveFor != null &&
      (!bank ||
        p.g >= research(p.saveFor) + spellCost(p.f, 1) ||
        G.time - p.lastUltSave > 25) &&
      buy(G, s, p.saveFor)
    )
      p.saveFor = null;
  }
  const margin = s ? G.bar : 100 - G.bar;
  // Estimate the effective impact on living, engaged units, not just their count.
  const impact = (v) => {
    const engaged = v.army.filter((a) =>
      v.foes.some((b) => abs(a.x - b.x) < max(a.r, b.r) + 170),
    );
    const near = v.foes.filter((b) => eta(b) < 8);
    const danger = modern && near.length && !v.army.length ? 1.22 : 1;
    if (p.f === 0) {
      const target = v.foes.filter(u=>!u.wrap && !u.spirit && !(u.flightUntil>G.time)).sort((a, b) => b.hp - a.hp)[0];
      return target
        ? min(target.hp, divine.bolt[p.div[1]]) *
            (target.hp <= divine.bolt[p.div[1]] ? 1.3 : 1) *
            (engaged.length || near.length ? danger : 0.45)
        : 0;
    }
    if (p.f === 1)
      return v.q &&
        eta(v.q) > 1 &&
        eta(v.q) < (modern ? 14 : 10) &&
        v.b > v.a + (modern ? 2.5 : 5)
        ? 125 + min(55, v.b * 4)
        : 0;
    if (p.f === 2)
      return engaged.reduce(
        (n, u) =>
          n + min(u.hp, 100) * 0.85 + (modern ? (u.d / u.rate) * 0.45 : 0),
        0,
      );
    if (p.f === 7)
      return v.q ? 60 + 90 / (1 + eta(v.q) / 5) + v.foes.length * 10 : 0;
    if (p.f === 6) return v.foes.length * 45 + (v.q && eta(v.q) < 6 ? 70 : 0);
    if (p.f === 3) return engaged.length * 85;
    if (p.f === 4) {
      if (p.div[1] === 4) return engaged.length * 105;
      const sacrifice = v.army
        .filter((u) => !u.summoned && u.t < 6)
        .sort(weakest)[0];
      const beneficiaries = engaged.filter((u) => u !== sacrifice);
      return sacrifice && beneficiaries.length >= 1 && v.army.length >= 2
        ? max(
            0,
            beneficiaries.reduce(
              (n, u) =>
                n +
                ((8 * u.d) / u.rate) * (p.div[1] ? 0.8 : 0.6) +
                min(100, u.hp) * 0.18,
              0,
            ) -
              min(sacrifice.hp, sacrifice.h * 0.25) * 0.4,
          )
        : 0;
    }
    return v.foes.reduce(
      (n, u) =>
        n +
        min(u.hp, p.div[1] ? 92 : 66) *
          (engaged.length || near.length ? 1.3 : 0.6) *
          (modern && eta(u) < 5 ? 1.25 : 1),
      0,
    );
  };
  const impacts = lanes.map(impact);
  const spread = modern && p.div[1]===4 ? (p.f===2 || p.f===7 ? 1 : p.f===3 ? 0.5 : 0) : 0;
  const target = lanes
    .map((v,i) => ({ v, value: p.f===3 && !v.foes.length ? 0 :
      impacts[i]+spread*((impacts[i-1]||0)+(impacts[i+1]||0)) }))
    .sort((a, b) => b.value - a.value)[0];
  const urgent = margin >= 77 && target.v.q && eta(target.v.q) < 8;
  // Free tactical powers never compete with research or the ultimate reserve.
  // Require a worthwhile tactical situation, not a bank balance or arbitrary timer.
  const worthwhile = [90, 125, 75, 50, 100, 90, 85, 75][p.f];
  if (
    p.cd[0] <= 0 &&
    (p.f === 1
      ? p.fallen.length >= 4 ||
        (p.fallen.length >= 2 &&
          (!modern ||
            p.fallen.some(
              (b) =>
                lanes[b.lane].army.length ||
                lanes[b.lane].foes.some((v) => abs(v.x - b.x) < 175),
            ))) ||
        (modern &&
          p.fallen.some((b) =>
            lanes[b.lane].foes.some(
              (v) => eta(v) < 5 && (v.x - b.x) * dir(s) >= 0,
            ),
          ))
      : target.value >= weights.cast * (urgent ? worthwhile * 0.65 : worthwhile))
  ) {
    const prev = p.lane;
    p.lane = target.v.i;
    if (cast(G, s, 0)) {
      p.lastActive = G.time;
      p.aiCasts = (p.aiCasts || 0) + 1;
    }
    p.lane = prev;
  }
  const engagedCount = own.filter((u) =>
    en.some((v) => v.lane === u.lane && abs(v.x - u.x) < max(u.r, v.r) + 100),
  ).length;
  const ultValue =
    p.f === 7
      ? engagedCount >= 3 || en.some((v) => eta(v) < 3 && v.t >= 6)
      : p.f === 6
        ? own.filter((u) => !inStorm(p, u.lane, G.time)).length >= 3 &&
          engagedCount >= 1
        : p.f === 0
          ? lanes.filter((v) => v.q).length >= 3 || (!modern && en.length >= 7)
          : p.f === 1
            ? en.some((a) => ratio(a) <= divine.judge[p.div[2]] / 100)
            : p.f === 2
              ? lanes.filter((v) => v.q && v.b > v.a).length >= 3 ||
                margin >= 65
              : p.f === 3
                ? engagedCount >= 2 &&
                  en.length >= 3 &&
                  (!modern ||
                    lanes.filter((v) => v.q && v.army.length).length >= 2 ||
                    en.length >= 7)
                : p.f === 4
                  ? own.length >= 3 && (open.length > 0 || engagedCount >= 2)
                  : en.length >= 4 && (engagedCount >= 2 || margin >= 65);
  if (
    p.ult &&
    p.cd[1] <= 0 &&
    ultValue &&
    p.g >= spellCost(p.f, 1) &&
    (G.time >= 130 || margin >= 75)
  ) {
    if (p.f === 4) {
      // Choose the widest safe portal corridor when adjacent lanes are available.
      const radius = p.div[2] === 4 ? 1 : 0;
      const corridor = lanes.map((v) => ({
        i: v.i,
        score: lanes.reduce(
          (n, a) =>
            abs(a.i - v.i) > radius
              ? n
              : n + (a.q ? 1 : 4) + (a.i === v.i && !a.q ? 2 : 0),
          0,
        ),
      }));
      p.lane = corridor.sort(
        (a, b) => b.score - a.score || abs(a.i - p.lane) - abs(b.i - p.lane),
      )[0].i;
    }
    if (cast(G, s, 1)) {
      p.aiUlts = (p.aiUlts || 0) + 1;
      p.lastUltSave = null;
    }
  }
  if (dif > 0 && !p.policy) {
    for (const v of lanes) {
      v.foes = v.foes.filter(live);
      v.army = v.army.filter(live);
      v.q = v.foes[0];
    }
    smartOrder(G, s, lanes, eta, plan, dif);
    return;
  }
  if (p.t >= 6 && elapsed > 0) {
    if (!lanes[p.lane].q && def.b > 8 && !supportRole(p.f, p.t)) p.lane = def.i;
    if (supportRole(p.f, p.t) && !lanes[p.lane].army.some(isEscort)) p.t = 0;
    return;
  }
  let lane =
    open.length && def.score < 12 && Math.random() < (p.f === 2 ? 0.42 : 0.36)
      ? open[0]
      : def;
  if ((p.f === 0 || p.f === 4) && def.score < 9) {
    const formation = ranked.filter(
      (v) =>
        v.q &&
        v.army.some((u) => !u.summoned && u.hp > u.h * 0.35) &&
        v.a >= 3 &&
        v.a <= v.b + 6 &&
        eta(v.q) > 6,
    );
    if (formation.length && Math.random() < (p.f === 0 ? 0.32 : 0.2))
      lane = formation[0];
  }
  let q = lane.q,
    options = (
      q
        ? q.t >= 6
          ? q.r >= 120
            ? [4, 0, 5]
            : [5, 2]
          : counters[q.t]
        : [4, 3, 0, 2]
    ).filter((t) => p.levels[t] >= 0);
  if (!options.length) options = [0, 1, 2];
  if (q && options.includes(focus) && focus !== 2) options.push(focus);
  const select = (pool, score) =>
    pool
      .map((t) => ({ t, value: score(t) + Math.random() * 2 }))
      .sort((a, b) => b.value - a.value)[0].t;
  const matchup = (t) => {
    let value = q?.t === 0 && t === 4 ? 3.8 : q?.t === 0 && t === 5 ? 2.8 : 0;
    if (t === 2 && q && q.t !== 0 && p.f === 1 && lane.army.some(undead))
      value += 1.4;
    if (t === 2 && q && q.t !== 0 && p.f === 5 && (q.root || q.stun || q.slow))
      value += 1.5;
    if (
      t === 1 &&
      q &&
      p.f === 0 &&
      lane.army.length &&
      (q.t === 4 || q.t === 5)
    )
      value += 1;
    return value;
  };
  let t = select(
    options,
    (t) =>
      p.levels[t] * 1.3 + matchup(t) + (t === focus && focus !== 2 ? 0.6 : 0),
  );
  if (q && dif === 2 && eta(q) < 7) {
    let timed = options.filter((j) => productionTime(p, j) - elapsed < eta(q));
    if (timed.length) {
      t = select(
        timed,
        (j) =>
          p.levels[j] * 1.6 +
          matchup(j) +
          (j === focus && focus !== 2 ? 0.6 : 0),
      );
    } else if (eta(q) < 5) t = 0;
  }
  let specs = [6, 7, 8, 9].filter(
    (j) =>
      p.levels[j] >= 0 &&
      (!q || lane.a > 3 || productionTime(p, j) - elapsed < eta(q) - 1),
  );
  if (
    specs.length &&
    Math.random() <
      (p.f === 1 && specs.includes(6)
        ? 0.55
        : p.f === 3 && specs.includes(7) && lane.q && lane.q.r < 120
          ? 0.52
          : lane.foes.length >= 2
            ? 0.67
            : 0.3) &&
    def.score < 17
  ) {
    const best = specs.filter((j) => {
      if (!q) return stats(p.f, j).v >= 43;
      if (p.f === 2 && j === 7) return lane.army.some((v) => v.hp < v.h);
      if (p.f === 3 && j === 7) return lane.foes.some((v) => v.r < 120);
      if ((p.f === 4 && j === 8) || (p.f === 3 && j === 6))
        return lane.foes.some((v) => v.r >= 120);
      if (lane.foes.length > 1) return j >= 8 || (p.f === 0 && j === 6);
      return lane.a > 0 ? stats(p.f, j).r >= 120 : stats(p.f, j).r < 120;
    });
    const pool = best.length ? best : specs;
    t = select(pool, (t) => p.levels[t] * 1.4);
  }

  if (dif === 0 && Math.random() < 0.4) {
    t = floor(Math.random() * 3);
    lane = lanes[floor(Math.random() * 7)];
  }
  p.lane = p.portal?.until > G.time ? p.portal.lane : lane.i;
  if (elapsed < 3.8 || (q && eta(q) < 5) || (p.t === 3 && q)) p.t = t;
  if (dif > 0 && plan) {
    if (elapsed < 1.65) {
      const tactical =
        rushCounter && p.levels[4] >= 0
          ? 1
          : heavyCounter && p.levels[5] >= 0
            ? 4
            : plan;
      plannedOrder(G, s, lanes, def, eta, tactical);
    } else if (!(def.q && eta(def.q) < 5 && def.b > def.a + 7)) {
      p.t = actualType;
      p.lane = actualLane;
    }
  }
  // A cheap favour runner is useful only while the opponent concentrates elsewhere.
  if (
    dif > 0 &&
    plan &&
    p.levels[3] >= 0 &&
    elapsed < 1.65 &&
    open.length >= 3 &&
    rangeThreat >= 3 &&
    def.score < 10 &&
    Math.random() < 0.33
  ) {
    p.t = 3;
    p.lane = open[0].i;
  }
  if (supportRole(p.f, p.t) && !lanes[p.lane].army.some(isEscort)) p.t = 0;
}

function synergyWeight(f, t, lane) {
  const own = lane.army.filter((u) => !u.gone && u.hp > 0);
  const count = (k) => own.filter((u) => u.t === k && !u.summoned).length;
  const enemy = lane.foes.filter((u) => !u.gone && u.hp > 0);
  const norm = (want, have) => Math.max(0, want - have);
  if (f === 1) {
    if (t === 6) return Math.min(3, norm(count(2) + 1, count(6)));
    if (t === 2)
      return (
        Math.min(3, norm(count(6) * 2, count(2))) + (own.some(undead) ? 1 : 0)
      );
    if (t === 8 && enemy.length && count(2) + count(6) > 0)
      return count(8) ? 0 : 2;
  }
  if (f === 2) {
    if (t === 7) return Math.min(4, norm(count(6), count(7)) * 3);
    if (t === 6) return Math.min(3, norm(count(7) + 1, count(6)) * 2);
  }
  if (f === 4) {
    const melee = own.filter(
      (u) => u.r < 120 && !u.summoned && u.t !== 3,
    ).length;
    const cursed = enemy.some((u) => u.mark > 0);
    if (t === 7 && melee >= 2 && !count(7)) return 3;
    if (cursed && [0, 4, 5, 6, 8].includes(t)) return 1.5;
    if (t === 8 && enemy.some((u) => u.r >= 120)) return 2;
  }
  if (f === 5) {
    const control = count(6) + count(7) + count(9);
    if (t === 2)
      return (
        Math.min(3, norm(control * 2, count(2))) +
        (enemy.some((u) => u.root || u.stun) ? 1 : 0)
      );
    if ([6, 7, 9].includes(t) && count(2) > control && !count(t)) return 1.5;
  }
  return 0;
}
function plannedOrder(G, s, lanes, def, eta, i) {
  const p = G.ps[s];
  const avail = (t) => p.levels[t] >= 0;
  const pressure = def.q && def.b > def.a + 7 && eta(def.q) < 11;
  let pool = lanes;
  let lane = lanes[p.lane];
  if (!pressure) {
    const score = (v) => {
      if (i === 1)
        return (
          (v.q ? -12 : 10) -
          v.a * 1.7 +
          (v.q ? Math.min(10, eta(v.q)) * 0.2 : 0)
        );
      if (i === 2 || i === 3)
        return (
          (v.q ? 5 : 1) +
          Math.min(16, v.a) * 0.6 -
          Math.max(0, v.a - v.b - 6) * 1.15
        );
      if (i === 4)
        return (
          (v.q ? 4 : 1) +
          Math.min(14, v.b) * 0.45 -
          Math.max(0, v.a - v.b - 4) * 0.9
        );
      const target = i + 1;
      if (stats(p.f, target).r >= 120)
        return (
          (v.q ? 4 : 1) +
          Math.min(16, v.a) * 0.65 -
          Math.max(0, v.a - v.b - 8) * 1.0
        );
      return (
        (v.q ? 3 : 1) +
        Math.min(15, v.b) * 0.35 -
        Math.max(0, v.a - v.b - 6) * 1.1
      );
    };
    pool = lanes
      .map((v) => ({
        v,
        score:
          score(v) +
          Math.min(
            2,
            synergyWeight(p.f, i >= 5 ? i + 1 : i === 3 ? 2 : 0, v) * 0.5,
          ) +
          Math.random() * 5,
      }))
      .sort((a, b) => b.score - a.score);
    lane = pool[0].v;
  } else lane = def;
  const q = lane.q,
    front = lane.army.filter((u) => u.r < 120 && !u.summoned).length,
    arch = lane.army.filter((u) => u.t === 2).length;
  let weighted;
  if (i === 1)
    weighted = q
      ? [
          [4, 4],
          [0, 3],
          [1, 2],
          [3, 0.4],
        ]
      : [
          [3, 6],
          [4, 4],
          [0, 1],
        ];
  if (i === 2)
    weighted = [
      [1, 4],
      [0, 4],
      [2, front > arch ? 3 : 1],
    ];
  if (i === 3)
    weighted = [
      [2, front > arch ? 8 : 1],
      [1, 3],
      [0, 3],
      [5, 2],
    ];
  if (i === 4)
    weighted = [
      [5, 6],
      [4, 5],
      [0, 2],
      [1, 2],
      [2, 1],
    ];
  if (i >= 5) {
    let target = i + 1;
    weighted = [
      [
        target,
        avail(target) ? (front || stats(p.f, target).r < 120 ? 9 : 3) : 0,
      ],
      [0, 3],
      [1, 2],
      [2, stats(p.f, target).r < 120 ? 3 : 1],
      [4, 1],
      [5, 1],
    ];
  }
  // Complement an existing group, without buying/spawning locked units or overriding urgent counters.
  if (!pressure && i !== 1) {
    for (let t = 0; t < 10; t++) {
      if (!avail(t)) continue;
      const extra = synergyWeight(p.f, t, lane);
      if (!extra) continue;
      const entry = weighted.find(([v]) => v === t);
      if (entry) entry[1] += extra;
      else weighted.push([t, extra]);
    }
  }
  let candidates = weighted.filter(([t, w]) => avail(t) && w > 0);
  if (!candidates.length) return;
  if (q && pressure) {
    const choices = candidates.filter(
      ([t]) => productionTime(p, t) <= eta(q) - 0.1,
    );
    if (choices.length) candidates = choices;
    else return;
  }
  const sum = candidates.reduce((n, [t, w]) => n + w, 0);
  let draw = Math.random() * sum;
  let picked =
    candidates.find(([t, w]) => (draw -= w) <= 0)?.[0] ?? candidates[0][0];
  // Retain tactical counters on urgent lanes instead of blindly spawning a preferred unit.
  if (q && Math.random() < (pressure ? 0.65 : 0.22)) {
    let possible = (
      q.t >= 6 ? (q.r >= 120 ? [4, 0, 5] : [5, 2]) : counters[q.t]
    ).filter((t) => avail(t) && (!pressure || productionTime(p, t) < eta(q)));
    if (possible.length)
      picked = possible.sort((a, b) => p.levels[b] - p.levels[a])[0];
  }
  p.lane = lane.i;
  p.t = picked;
}

const tickRate = 20,
  step = 1 / tickRate;
// Retain elapsed time between frames. A long stall can take multiple frames to catch up.
function advance(g, seconds, bot = true) {
  g.remainder = (g.remainder || 0) + seconds;
  const count = min(40, floor((g.remainder + 1e-9) * tickRate));
  for (let i = 0; i < count && g.winner < 0; i++) tick(g, bot);
  g.remainder = max(0, g.remainder - count * step);
  return min(step, g.remainder);
}
// One elapsed clock per side. Switching units changes only the target duration.
function samsara(p) {
  return p.f === 7 ? min(30, floor(p.mythLost / 3)) : 0;
}
function productionDuration(p, t = p.t) {
  const pct = t >= 6 ? samsara(p) : 0;
  // Multiply all reductions before rounding once to the simulation clock.
  return round(stats(p.f, t).time * tickRate * (100 - pct) * (100 - trainingDiscount(p, t)) / 10000);
}
function productionTime(p, t = p.t) {
  return productionDuration(p, t) / tickRate;
}
function recruitStats(p, t, l = 0) {
  const a = stats(p.f, t, l);
  if (p.f===8) urBonus(p,a);
  if (p.barracks || p.f === 7) a.time = productionTime(p, t);
  if (p.f === 7) {
    inheritStats(a, legacy(p));
  }
  return a;
}
function tick(G, bot = true) {
  if (G.winner >= 0) return;
  let dt = step;
  G.time = ++G.ticks / tickRate;
  for (const u of G.units) {
    u.prevX = u.x;
    u.prevDistance = u.distance;
  }
  if (bot) {
    if (G.watch) ai(G,0,G.leftLevel);
    ai(G);
  }
  G.fx = G.fx.filter((e) =>
    e.delay > 0 ? ((e.delay -= dt), true) : (e.life -= dt) > 0,
  );
  for (let s = 0; s < 2; s++) {
    let p = G.ps[s];
    const beforeGunst = p.g;
    p.g = round((p.g + dt * income(p)) * 10000) / 10000;
    p.matchStats.income += p.g - beforeGunst;
    p.bonus += dt * pathBonus(0, pathRank(p, 0));
    p.cd = p.cd.map((x) => max(0, round((x - dt) * 1000) / 1000));
    if (
      !(frozen(G, s) && p.ash) &&
      ++p.productionTicks >= productionDuration(p)
    ) {
      const trained=p.t;
      spawn(G, s, p.t, p.lane, portalLane(p, p.lane, G.time) ? 500 : undefined);
      if (p.t === 3) {
        p.raidAt = G.time + 30;
        p.thinkAt = G.time;
      }
      if (p.t >= 6) p.thinkAt = G.time;
      if (bot && (s || G.watch)) {
        (p.recentTraining ||= []).push(p.t);
        if (p.recentTraining.length > 8) p.recentTraining.shift();
      }
      if(trained===10)p.t=p.beforeQueen??0;
      p.productionTicks = 0;
    }
  }
  updateBattle(G);
  G.bar = clamp(round(G.bar*100)/100, 0, 100);
  if (!G.bar || G.bar === 100) G.winner = G.bar === 100 ? 0 : 1;
  if (G.ticks % (tickRate * 10) === 0 || G.winner >= 0)
    G.history.push({ time: G.time, bar: G.bar });
}


// Uruk. Production slot 10 is independent of purchase action 10 (ultimate).
factions.push("Sumerer");
gods.push("Inanna");
civDescriptions.push("Öffne die sieben Tore, sammle Seelen und führe Inanna aus der Unterwelt zurück.");
names.push(["Schildträger von Ur","Speerwache von Lagasch","Bogenschütze von Eridu","Plünderer von Kisch","Streitwagen von Uruk","Königsgarde von Uruk","Galla","Lamassu","Humbaba","Gilgamesch","Inanna"]);
roster.push([
  [6,20,130,14,.8,225,5,10,4],
  [10,40,400,25,.65,55,25,25,6],
  [11,30,300,45,.8,60,15,10,8],
  [13,30,350,50,.75,55,20,15,10],
  [20,25,450,55,.8,250,15,20,12]
]);
creaturePrices.push([70,100,115,140]);
gifts.push([
  "Erster regulärer Durchbruch je Linie gibt 5 zusätzliche Gunst und öffnet ein Tor. Leben und Schaden steigen insgesamt um 1/2/3/4/6/8/10 %.",
  "Tote beider Seiten hinterlassen 40 s lang Seelen. Kreaturen sammeln sie im Umkreis von 100 Schritten ihrer Linie. Beschwörungen sind ausgenommen.",
  "Sieben Tore schalten Inanna frei (I). Einmal gleichzeitig. Jeder dritte Angriff trifft zwei weitere Fronten für je 35. Verteilt alle 5 s eine freie Seele. Drei natürliche Seelen ermöglichen einmalig die Rückkehr mit 35 % Leben."
]);
skills.push(
 ["Seelengeleit","Sammelt sechs Seelen in 300 Schritten auch auf Nachbarlinien. Übergibt alle 2 s eine an Verbündete innerhalb von 220. Allein alle 4 s +25 Schaden für eine Seele.","Sammelradius 400.","Versorgt auch benachbarte Linien.","Übergaben verursachen 30 Schaden an Gegnern im Umkreis von 100 beim Empfänger.","Übergaben geben 35 Schild für 6 s. Eigene Seelengeschosse +50 Schaden."],
 ["Wächter der Schwelle","Speichert zwei Seelen. Im Kampf gibt eine Seele 70 Schild für 12 s. Frühestens alle 3 s erneuerbar.","90 Schild und drei Speicherplätze.","Schützt zusätzlich den verwundetsten Verbündeten der Linie in 150 Schritten mit 35 Schild für 6 s.","Schildbruch verursacht 25 Schaden und bremst Gegner der Linie in 100 Schritten um 35 % für 2 s.","120 Schild. Solange aktiv, erleiden Verbündete bis 180 Schritte hinter ihm 25 % weniger Schaden."],
 ["Die sieben Schrecken","Bis zu drei Seelen für je 18 s. Je +15 % Schaden. Zwei treffen ein weiteres Ziel mit 40 %, drei treffen drei weitere mit 50 %.","Seelen wirken 25 s.","Je Seele +10 % Angriffstempo.","Flächenschaden trifft alle weiteren Gegner der Linie im Umkreis von 100 um das Ziel.","Ewiger Hunger – verschlungene Seelen wirken dauerhaft."],
 ["Heer der Vergessenen","Zwei Seelen rufen alle 8 s einen Geist für 12 s. 45 % Grundleben und 50 % Schaden. Keine Fähigkeiten, Gunst oder Durchbrüche.","60 % Leben und Schaden.","16 s Dauer, drei Speicherplätze.","Zwei Geister pro Linie, alle 6 s.","Enkidu übernimmt 20 % Schaden in 120 Schritten. Sein Tod gibt für 8 s +40 % Schaden, +30 % Angriffstempo und +25 % Lauftempo."],
 ["Herrin der sieben Tore",gifts[8][2]]
);
powers.push(["Göttliche Bestimmung","Stern der Inanna","Öffnung der Unterwelt"]);
legends.push([["Triumph","Bei sieben Toren gilt der volle Bonus überall."],["Morgenstern","Nach 5 s folgt eine zweite Welle mit 40 Schild."],["Zangenangriff","Der erste Treffer betäubt für 1,5 s."]]);
const urSpeed=[5,8,11,15,20], urBoost=[0,1,2,3,4,6,8,10],
 urStars=[2,2,3,3,4], urWard=[25,35,35,50,60], urDmg=[35,40,45,50,60];
function urRank(j,n){
  return ["+"+urSpeed[n]+" % Lauftempo",urStars[n]+" Seelen und "+urWard[n]+" Schild",
    (65+15*n)+" LP · "+urDmg[n]+" Schaden · "+[14,15,16,18,20][n]+" s"][j];
}
function urText(p,legend){
  return ["Auf Linien mit geschlossenem Tor, ab sieben Toren überall. ",
    "Auf der gewählten Linie für bis zu drei Verbündete, Schild für 6 s. Goldene Seelen gelten nicht für Inannas Rückkehr. ",
    "Ein schneller Wächter je offenem Tor greift von hinten an. Keine Durchbrüche. "]
    .map((t,j)=>t+urRank(j,p.div[j])+(legend&&p.div[j]===4?" "+legends[8][j][1]:""));
}
function urBonus(p,a){
  const scale=1+urBoost[p.gateCount]/100;
  a.h*=scale; a.d*=scale;
}
function urOpen(G,u,p){
  p.gates|=1<<u.lane;
  const previous=100+urBoost[p.gateCount++];
  const scale=(100+urBoost[p.gateCount])/previous;
  for(const a of G.units) if(live(a)&&a.s===u.s&&!a.summoned){
    a.hp*=scale; a.h*=scale; a.d*=scale;
  }
  effect(G,u,"urGate",1.2);
  if(p.gateCount===7) p.ascend=G.time;
}
function urTrain(p,t){
  if(t===10){
    if(p.f!==8||p.gateCount!==7||p.goddess)return false;
    if(p.t!==10)p.beforeQueen=p.t;
  }else if(!(p.levels[t]>=0))return false;
  p.t=t;
  return true;
}
function urSummon(G,u,kind,h,d,aps,run,r,m,p,duration,code){
  const x=clamp(u.x+(kind==="urWatch"?0:20*dir(u.s)),0,1000);
  const a=spawn(G,u.s,0,u.lane,x,kind);
  return Object.assign(a,{h,hp:h,d,rate:1/aps,v:1000/run,r,m,p,l:0,
    urSummon:true,artCode:code,expires:G.time+duration,master:u.id,originType:u.t});
}
function urBless(G,z){
  const targets=near(G,z,200,z.s,false).filter(a=>!a.summoned).sort((a,b)=>dist(a,z)-dist(b,z));
  for(const a of targets.slice(0,3))urShield(G,a,z.power,z.second?5:6);
  effect(G,z,"urStar",1);
}
function urCast(G,s,k,l){
  const p=G.ps[s],lane=p.lane;
  if(k){
    if(!p.gates)return false;
    for(let i=0;i<7;i++)if(p.gates&(1<<i)){
      const a=urSummon(G,{s,lane:i,x:s?0:1000},"urWatch",65+l*15,urDmg[l],1.2,8,40,10,10,[14,15,16,18,20][l],92);
      a.firstStun=l===4;
      effect(G,a,"urGate",.8);
    }
  }else{
    const front=G.units.filter(a=>live(a)&&!a.summoned&&a.s===s&&a.lane===lane).sort((a,b)=>(b.x-a.x)*dir(s))[0];
    const z={s,lane,x:front?.x??500,power:urWard[l]};
    urBless(G,z);
    if(l===4)G.blessings.push({...z,at:G.time+5,power:40,second:true});
    for(let i=0;i<urStars[l];i++)G.embers.push({lane,x:clamp(z.x+(i-1)*14,0,1000),side:s,until:G.time+20,code:80});
  }
  return true;
}
function urGuard(G,u,n,src){
  if(u.summoned)return n;
  if(G.units.some(v=>v!==u&&v.s===u.s&&v.lane===u.lane&&keyOf(v)===87&&v.l===4&&live(v)&&v.gateShield&&v.shield>0&&
      (v.x-u.x)*dir(u.s)>=0&&abs(v.x-u.x)<=180))n*=.75;
  if(keyOf(u)===89&&u.friend){
    const a=G.units.find(v=>v.id===u.friend&&live(v)&&dist(v,u)<=120);
    if(a){const share=min(a.hp,n*.2);take(G,a,share,src,false,true,true);n-=share;}
  }
  return n;
}
function urReturn(G,u){
  if(!u.returned&&!u.executed&&!ashes(G,u.s)&&u.urn.length===3){
    u.urn=[];u.returned=true;
    G.returns.push({s:u.s,x:u.x,lane:u.lane,at:G.time+3});
    effect(G,u,"urGate",3);
    return true;
  }
  G.ps[u.s].goddess=false;
  return false;
}
function urDepart(G,u){
  if(u.kind==="enkidu"){
    const king=G.units.find(a=>a.id===u.master&&live(a));
    if(king){king.grief=G.time+8;effect(G,king,"urStar",.8);}
  }
}
function urDrop(G,u){
  const old=G.embers.filter(e=>e.lane===u.lane&&e.side==null&&!e.dest);
  if(old.length>=7)G.embers.splice(G.embers.indexOf(old[0]),1);
  G.embers.push({x:u.x,lane:u.lane,until:G.time+40,code:u.f*10+u.t});
}
function urCap(a){
  return !a.urn||a.returned?0:a.t===6?6:a.t===7&&a.l===0||a.t===9&&a.l<2?2:3;
}
function urEligible(a,e){
  return live(a)&&!a.carrier&&!a.coil&&!stopped(a)&&!a.silence&&
    (e.side==null||e.side===a.s&&a.t!==10);
}
function urRange(a,e){
  return a.t===6?abs(a.lane-e.lane)<=1&&dist(a,e)<=(a.l?400:300):
    a.lane===e.lane&&dist(a,e)<=(a.t===10?180:100);
}
function urChoose(list,value){
  if(!list.length)return;
  const low=Math.min(...list.map(value)),ties=list.filter(a=>value(a)===low);
  return ties.length===1?ties[0]:ties[floor(Math.random()*ties.length)];
}
function urReceive(G,a,e){
  a.urn.push({code:e.code,side:e.side,at:G.time});
  if(a.t===8&&a.urn.length===3)effect(G,a,"urStar",.65);
}
function urSpace(G,a){
  return urCap(a)-a.urn.length-G.embers.filter(e=>e.dest===a.id).length;
}
function urCollect(G,team){
  G.embers=G.embers.filter(e=>{
    if(e.dest){
      const a=team.find(v=>v.id===e.dest&&live(v));
      if(a&&e.arrive>G.time)return true;
      if(a&&a.urn.length<urCap(a)){urReceive(G,a,e);return false;}
      delete e.dest;
    }
    return e.until>G.time;
  });
  for(const e of G.embers){
    if(e.dest)continue;
    const a=urChoose(team.filter(a=>!(a.pickAt>G.time)&&urEligible(a,e)&&urRange(a,e)&&urSpace(G,a)>0),a=>dist(a,e));
    if(a){a.pickAt=G.time+.5;e.dest=a.id;e.arrive=G.time+.4;}
  }
}
function urFighting(G,a){
  return G.units.some(b=>b.s!==a.s&&live(b)&&b.lane===a.lane&&dist(a,b)<=max(a.r,b.r));
}
function urShield(G,a,n,time){
  if(a.gateShield&&a.shield)return;
  if(a.shield<=n){a.shield=0;shield(G,a,n,time);}
}
function urRelay(G,a,team){
  const e=a.urn[0];
  a.recipient=null;
  if(!e)return;
  const target=urChoose(team.filter(v=>v.s===a.s&&v.t!==6&&urEligible(v,e)&&urSpace(G,v)>0&&
    abs(v.lane-a.lane)<=(a.l>=2?1:0)&&dist(v,a)<=220),v=>dist(v,a));
  a.recipient=target?.id;
  if(!target||a.sendAt>G.time)return;
  a.sendAt=G.time+2;
  urReceive(G,target,a.urn.shift());
  effect(G,a,"urSend",.4,{end:target.x,toLane:target.lane});
  if(a.l>=3){
    effect(G,target,"urBurst",.45);
    for(const b of near(G,target,100,1-a.s))take(G,b,30,a);
  }
  if(a.l===4)urShield(G,target,35,6);
}
function urRoute(G,a,team){
  if(a.routeAt>G.time)return;
  const e=G.embers.find(e=>!e.dest&&e.side==null&&e.lane!==a.lane&&
    !team.some(v=>urEligible(v,e)&&urRange(v,e)&&urSpace(G,v)>0));
  if(!e)return;
  const b=urChoose(team.filter(b=>b.s===a.s&&b.t!==10&&b.lane!==e.lane&&urEligible(b,e)&&
    urSpace(G,b)>0&&urFighting(G,b)),b=>b.urn.length/urCap(b));
  if(!b)return;
  a.routeAt=G.time+5;
  effect(G,{...e,s:a.s},"urGate",.5);
  e.dest=b.id;e.arrive=G.time+.4;
}



function urKing(G,u){
  if(u.l===4&&!u.friend){
    const a=urSummon(G,u,"enkidu",170,25,.85,25,45,15,10,Infinity,91);
    u.friend=a.id;
  }
  if(u.urn.length<2||u.ghostAt>G.time)return;
  const ghosts=G.units.filter(v=>v.s===u.s&&v.lane===u.lane&&v.kind==="urGhost"&&live(v));
  if(ghosts.length>=2||u.l<3&&ghosts.some(v=>v.master===u.id))return;
  const [token]=u.urn.splice(0,2);
  let code=token.code;
  if(code===68||code===90)code=80;
  const a=stats(floor(code/10),code%10);
  urSummon(G,u,"urGhost",min(u.l?180:150,a.h*(u.l?.6:.45)),min(u.l?35:30,a.d*(u.l?.6:.5)),1/a.rate,1000/a.v,a.r,0,0,u.l>=2?16:12,code);
  u.ghostAt=G.time+(u.l>=3?6:8);
}
function urTick(G){
  for(const z of G.returns)if(z.at<=G.time){
    const a=spawn(G,z.s,10,z.lane,z.x);
    a.hp*=.35;a.returned=true;
    G.ps[z.s].matchStats.trained[10]--;
    G.ps[z.s].matchStats.revivals++;
    effect(G,a,"urStar",.8);
  }
  G.returns=G.returns.filter(z=>z.at>G.time);
  for(const z of G.blessings)if(z.at<=G.time)urBless(G,z);
  G.blessings=G.blessings.filter(z=>z.at>G.time);
  const team=[];
  for(const a of G.units){
    if(a.urSummon&&(a.expires<=G.time||a.kind==="enkidu"&&!G.units.some(v=>v.id===a.master&&live(v))))a.gone=true;
    if(!a.urn||!live(a))continue;
    if(a.t===8&&a.l!==4)a.urn=a.urn.filter(e=>e.at+(a.l?25:18)>G.time);
    if(!a.shield)a.gateShield=false;
    if(!frozen(G,a.s))team.push(a);
  }
  urCollect(G,team);
  for(const a of team){
    if(!urEligible(a,{}))continue;
    if(a.t===6)urRelay(G,a,team);
    if(a.t===10)urRoute(G,a,team);
    if(a.t===9&&urFighting(G,a))urKing(G,a);
    if(a.t===7&&!a.shield&&a.urn.length&&!(a.guardAt>G.time)&&urFighting(G,a)){
      a.urn.shift();a.gateShield=true;a.guardAt=G.time+3;
      shield(G,a,a.l===4?120:a.l?90:70,12);
      if(a.l>=2){
        const ally=near(G,a,150,a.s,false).filter(v=>v!==a&&!v.summoned).sort(weakest)[0];
        if(ally)urShield(G,ally,35,6);
      }
    }
  }
}
function urBreak(G){
  for(const a of G.units)if(a.shatter){
    a.shatter=false;
    effect(G,a,"urBurst",.5);
    for(const b of near(G,a,100,1-a.s,false)){
      take(G,b,25,a);control(b,"slow",2);b.drag=.35;
    }
  }
}
function urHit(G,u,q,d){
  const k=keyOf(u);
  if(k===86&&u.urn.length&&!u.recipient&&!(u.boltAt>G.time)&&
    (u.urn.length>1||ratio(u)<.5)){
    u.urn.shift();u.boltAt=G.time+4;take(G,q,u.l===4?50:25,u);
    effect(G,q,"urBurst",.35);
  }
  if(k===88&&u.urn.length>=2){
    const many=u.urn.length===3;
    const other=near(G,q,100,q.s,false).filter(v=>v!==q).sort((a,b)=>dist(a,q)-dist(b,q));
    for(const v of other.slice(0,u.l>=3?Infinity:many?3:1))weaponHit(G,u,v,d*(many?.5:.4),false);
    effect(G,q,"urBurst",.35);
  }
  if(k===90){
    effect(G,q,"urStar",.45);
    if(u.hits%3)return;
    const lanes=new Set([u.lane]);
    for(const a of G.units.filter(a=>a.s===u.s&&!a.summoned&&live(a)).sort((a,b)=>(b.x-a.x)*dir(u.s))){
      if(lanes.has(a.lane)||!urFighting(G,a))continue;
      const target=near(G,a,1000,1-u.s,false).sort((a1,b)=>dist(a1,a)-dist(b,a))[0];
      if(!target)continue;
      lanes.add(a.lane);take(G,target,35,u);effect(G,target,"urStar",.7);
      if(lanes.size===3)break;
    }
  }
}
// Initial rule policy for the ninth roster, separate from the eight trained books.
function urBot(G,s,dif){
  const p=G.ps[s];
  if(p.planAt>G.time)return;
  p.planAt=G.time+[3,1.5,.75][dif];
  const lanes=Array.from({length:7},(_,lane)=>{
    const a=G.units.filter(v=>v.lane===lane&&live(v));
    const foes=a.filter(v=>v.s!==s),own=a.filter(v=>v.s===s);
    const risk=foes.reduce((n,v)=>n+v.hp*(1+(500-v.x)*dir(s)/500),0)-own.reduce((n,v)=>n+v.hp,0);
    const closed=!(p.gates&(1<<lane));
    return {lane,own,foes,risk,closed,score:max(risk,0)+(closed?75:0)+(foes.length?0:85)-own.length*45+Math.random()*(dif?55:260)};
  });
  const battle=lanes.filter(a=>a.own.length&&a.foes.length).sort((a,b)=>b.own.length-a.own.length)[0];
  if(battle&&!p.cd[0]){p.lane=battle.lane;cast(G,s,0);}
  if(p.ult&&p.gateCount&&!p.cd[1]&&lanes.some(a=>(p.gates&(1<<a.lane))&&a.foes.length))cast(G,s,1);
  const a=lanes.sort((a,b)=>b.score-a.score)[0],lv=p.levels;
  const melee=a.foes.some(v=>v.t===4)?1:a.foes.some(v=>v.t===5)?2:0;
  const focus=a.foes.length>=2?8:a.risk>200?7:9;
  const orders=[3,focus,6,7,8,9,5,4].filter(t=>lv[t]<0);
  const goal=lv[3]<0?3:lv.slice(6).every(l=>l<0)?focus:
    !p.barracks?17:!p.faith?15:lv[6]<0?6:!p.ult&&p.gateCount>=2?10:
    lv[focus]<2?focus:orders[0]??[17,15,11,12,13,focus,2].find(i=>i===17?p.barracks<10:i===15?p.faith<10:i>10?Number.isFinite(divineCost(p,i-11)):Number.isFinite(price(p,i)));
  if(goal!=null)buy(G,s,goal);
  if(p.t===10)return;
  const t=p.gateCount===7&&!p.goddess?10:
    a.foes.length===0&&a.closed&&lv[3]>=0?3:
    a.own.some(v=>v.t>=7)&&!a.own.some(v=>v.t===6)&&lv[6]>=0?6:
    melee&&a.risk>0?melee:
    a.foes.some(v=>v.t>=6)&&lv[5]>=0?5:
    [focus,8,9,7].find(i=>lv[i]>=0)??melee;
  if(p.lastProduced!==p.matchStats.trained.join() || p.productionTicks+10>=productionDuration(p)){
    p.lane=a.lane;
    if(p.lastProduced!==p.matchStats.trained.join()){p.lastProduced=p.matchStats.trained.join();urTrain(p,t);}
  }
}
