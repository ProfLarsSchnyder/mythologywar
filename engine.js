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
const gifts = [
  [
    "Speerkämpfer haben 12 % mehr Leben.",
    "Verbesserungen für Einheiten kosten 9 % weniger.",
  ],
  [
    "Bogenschützen haben 6 % mehr Reichweite.",
    "Das Grundeinkommen ist 20 % höher.",
  ],
];
const powers = [
  ["Göttliche Phalanx", "Zeusblitz", "Gewitter"],
  ["Totenwächter", "Totenwache", "Auferstehung"],
];
function powerText(p) {
  if (p.f >= 2) return divineText(p);
  const [passive, active, ult] = p.div;
  return p.f
    ? [
        "Untote und Einheiten hinter einem Untoten erleiden " +
          (passive ? 12 : 7) +
          " % weniger Waffenschaden (bis 180 Entfernung).",
        (active ? 3 : 2) + " Skelette erscheinen auf der gewählten Linie.",
        "Bis zu 8 gefallene Basiseinheiten der letzten 90 s kehren mit " +
          (ult ? 80 : 60) +
          " % Leben zurück.",
      ]
    : [
        "Truppen neben einer anderen regulären Einheit erleiden " +
          (passive ? 11 : 7) +
          " % weniger Waffenschaden (bis 200 Entfernung).",
        "Trifft den Gegner mit dem meisten Leben auf deiner Linie für " +
          (active ? 145 : 130) +
          " Schaden. Weitere nahe Gegner werden " +
          (active ? 2 : 1.5) +
          " s verlangsamt.",
        "Zwei Blitzwellen treffen pro Linie je einen Gegner für jeweils " +
          (ult ? 42 : 36) +
          " Schaden.",
      ];
}
const improvements = [
  [
    "7 % → 11 % Formationsschutz",
    "130 → 145 Schaden",
    "36 → 42 Schaden pro Blitz",
  ],
  ["7 % → 12 % Schutz durch Untote", "2 → 3 Skelette", "60 % → 80 % Leben"],
];
const paths = ["Tempel", "Tribut", "Opfergabe"];
const maxFaithLevel = 10;
// First three levels retain familiar prices; every subsequent cost grows faster.
function pathLevelCost(f, level) {
  const n = level - 1;
  const baseCost = 60 + 30*n + (n > 2 ? 5*(n-2)*(n-1) : 0);
  return round(baseCost * (f === 5 ? 0.9 : 1));
}
function pathPrice(p, id) {
  return id >= 0 && id < 3 && p.faith < maxFaithLevel && (p.path === -1 || p.path === id)
    ? pathLevelCost(p.f, p.faith + 1)
    : Infinity;
}
function pathBonus(path, level) {
  return path === 0 ? 0.25*level : path === 1 ? tributePerLevel*level : 2*level;
}
function killReward(p, t) {
  return (
    (p.f === 4 ? 1.2 : 0) + (t >= 6 ? 7 : 3) + (p.path === 2 ? pathBonus(2,p.faith) : 0)
  );
}
const tributePerLevel = 6;
const ultimateUnlockCost = 120;
// Faction powers have individual values, both sides use the same schedule.
const spellCosts = [[0,60],[0,55],[0,55],[0,65],[0,65],[0,65]];
const spellCooldowns = [[65,150],[55,145],[45,150],[65,155],[40,150],[60,155]];
const spellCost = (f,k) => spellCosts[f][k];
const spellCooldown = (f,k) => spellCooldowns[f][k];
const japaneseSpeed = enhanced => enhanced ? 1.13 : 1.1;
function breakthrough(p, t, l) {
  return (
    (p.f === 2 ? 1 : 0) +
    (t === 3 ? (l === 4 ? 35 : l >= 2 ? 20 : 15) : 5) +
    (p.path === 1 ? pathBonus(1,p.faith) : 0)
  );
}

function income(p, level = p.path === 0 ? p.faith : 0) {
  return (p.f === 1 ? 1.2 : 1) + pathBonus(0,level);
}
function weapon(p, t) {
  return 1; // Conditional faction bonuses are resolved during combat, not in base stats.
}
function upgradeCost(p, t, l) {
  return round(upCost[+(t >= 6)][l] * (p.f ? 1 : 0.91));
}
const prices = [0, 0, 0, 35, 60, 70, 85, 105, 130, 155],
  divCost = [80, 90, 120],
  upCost = [
    [30, 60, 100, 200],
    [50, 90, 150, 300],
  ];
// Ausbildung, Leben, Treffer, Intervall, Tempo, Reichweite, Schutz Nah/Fern, Durchbruch
const base = [
  [4, 100, 19, 1, 47, 32, 10, 60, 2],
  [5, 118, 28, 1.4, 40, 60, 5, 0, 2],
  [6.5, 68, 18, 1.5, 38, 250, 0, 0, 3],
  [3, 36, 5, 1, 68, 26, 0, 0, 1],
  [8, 210, 36, 1.2, 78, 35, 24, 10, 4],
  [12, 310, 53, 1.6, 26, 36, 35, 15, 4],
];
const monsters = [
  [
    [9, 275, 49, 1.6, 48, 43, 16, 15, 4],
    [8, 132, 28, 1.6, 40, 214, 5, 10, 3],
    [13, 263, 51, 2.7, 30, 270, 12, 15, 6],
    [15, 395, 27, 1.6, 32, 72, 15, 12, 7],
  ],
  [
    [5, 116, 23, 1.3, 40, 40, 15, 20, 2],
    [10, 259, 36, 1.4, 52, 52, 16, 18, 4],
    [10, 286, 44, 1.65, 44, 48, 19, 16, 5],
    [14, 369, 56, 1.9, 37, 100, 18, 20, 6],
  ],
];
const common = [
  [
    "Schild gegen Pfeile. +80 % Schaden gegen Speere.",
    "Blockt die Hälfte des ersten Waffentreffers.",
    "Jeder dritte Hieb betäubt kurz.",
    "Heilt sich nach jedem Abschuss um 20 %.",
    "Jeder dritte Hieb trifft alle Gegner in Reichweite doppelt.",
  ],
  [
    "2,5-facher Schaden gegen Kavallerie. Stoppt den Ansturm.",
    "Erster Stich bremst 2 s.",
    "Durchsticht das Ziel und trifft den Gegner dahinter.",
    "Hält anstürmende Reiter beim ersten Stich fest.",
    "Wirft 35 % erlittenen Nahkampfschadens zurück.",
  ],
  [
    "Schiesst über Verbündete hinweg. +100 % Waffenschaden gegen schwere Infanterie.",
    "Erster Pfeil bremst 2 s.",
    "Jeder dritte Pfeil vergiftet das Ziel für 1,5 s.",
    "Bevorzugt verwundete Gegner in Reichweite und verursacht gegen Ziele unter 50 % Leben 15 % mehr Waffenschaden.",
    "Salve gegen bis zu drei verschiedene Ziele. Gegen schwere Infanterie insgesamt +150 % Waffenschaden.",
  ],
  [
    "Schwach im Kampf. Ein Durchbruch bringt 15 Gunst statt 5.",
    "Sprintet auf dem letzten Drittel der Linie.",
    "Nach einem Durchbruch startet der nächste Plünderer im Sprint. +5 Gunst.",
    "Weicht 40 % der Pfeile aus.",
    "Umgeht den ersten Feind und bringt 35 Gunst.",
  ],
  [
    "Erster Treffer doppelt stark, ausser gegen Speere. 28 % weniger Schaden durch Fernangriffe von Kreaturen.",
    "Der Ansturm stösst Gegner ausser Speeren zurück.",
    "Der Ansturm trifft auch einen zweiten Gegner.",
    "Der Ansturm betäubt und verursacht 40 % mehr Schaden.",
    "Nach jedem Abschuss neuer Ansturm und 20 % Heilung.",
  ],
  [
    "Hoher Nahkampfschutz. +30 % Schaden gegen Kreaturen.",
    "Blockt die Hälfte des ersten Waffentreffers.",
    "Jeder dritte Schlag trifft nahe Gegner mit.",
    "Unter halbem Leben gerät die Einheit einmal in Raserei.",
    "Unter 40 % Leben einmalig ein Schild über 40 % des maximalen Lebens.",
  ],
];
const myth = [
  [
    [
      "Beim ersten Kontakt stösst er bis zu drei Feinde zurück.",
      "+20 % Leben",
      "Stösst Feinde doppelt so weit zurück.",
      "+45 % Schaden beim ersten Ansturm",
      "Erdbeben betäubt getroffene Gegner für 3,5 s.",
    ],
    [
      "Versteinert alle 8 s ein Ziel für 2 s. Pro Ziel nur einmal in 5 s.",
      "+20 % Leben",
      "Versteinerung dauert 2,5 s.",
      "Versteinerte Gegner erleiden 40 % mehr Schaden.",
      "Versteinert bis zu vier Gegner gleichzeitig.",
    ],
    [
      "Felsbrocken treffen eine ganze Gruppe. Nebenziele erleiden 65 % Schaden.",
      "+20 % Schaden",
      "50 % grösserer Einschlag",
      "Einschlag verlangsamt 3 s.",
      "Rollende Felsen treffen auch die zweite Reihe (Radius 145).",
    ],
    [
      "Heilt 1,5 % pro Sekunde. Bei 75, 50 und 25 % Leben wächst je ein Kopf (+65 % Grundschaden).",
      "+20 % Leben",
      "Neue Köpfe schützen nahe Verbündete mit einem Schild von 18 Leben.",
      "Jeder Biss vergiftet sein Ziel.",
      "Zerfällt in zwei kleinere Hydras mit je 40 % Leben.",
    ],
  ],
  [
    [
      "Steht einmal mit 50 % Leben wieder auf.",
      "+15 % Schaden",
      "Wiederkehr mit 65 % Leben",
      "Nach Wiederkehr 4 s doppeltes Angriffstempo",
      "Zweite Wiederkehr mit 40 % Leben.",
    ],
    [
      "Gift verursacht 5 s lang 9 direkten Schaden pro Sekunde.",
      "+20 % Leben",
      "Gift wirkt 7 s.",
      "Gift verlangsamt zusätzlich.",
      "Vergiftet auch Gegner in der Nähe.",
    ],
    [
      "Eigene und verbündete Abschüsse im Umkreis von 175 beschwören ein Skelett (4 s Abklingzeit, maximal 3).",
      "+20 % Schaden",
      "Skelette haben 50 % mehr Leben.",
      "Jede Beschwörung heilt 15 % Leben.",
      "Zwei Skelette pro Beschwörung, maximal 4.",
    ],
    [
      "Sandsturm bremst Gegner im Umkreis um 30 % und senkt ihr Angriffstempo.",
      "+20 % Leben",
      "Grösserer Sandsturm",
      "Sturm schwächt Angriffsschaden um 20 %.",
      "Sturm trifft auch Nachbarlinien und verursacht 8 Schaden pro Sekunde.",
    ],
  ],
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
    "Tzinacantli",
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
gifts.push(
  [
    "Schwertkämpfer verursachen 4 % mehr Schaden.",
    "Jeder Durchbruch bringt 1 Gunst mehr.",
  ],
  [
    "Kavallerie reitet 22 % schneller.",
    "Oni und Ryū kosten 30 % weniger zum Freischalten. Kappa: 75 Gunst, Kitsune: 80 Gunst.",
  ],
  [
    "Schwere Infanterie greift 8 % schneller an.",
    "Pro besiegtem Gegner 1,2 Gunst mehr.",
  ],
  [
    "Schützen haben +5 % Schaden und +5 % Reichweite.",
    "Gunstwege kosten 10 % weniger.",
  ],
);
powers.push(
  ["Walvater", "Kampfrausch", "Einherjer"],
  ["Morgenlicht", "Sonnensegen", "Himmelsgrotte"],
  ["Blutbund", "Opferritus", "Blutsonne"],
  ["Schicksalsfäden", "Dornenhain", "Rabenschwarm"],
);
const civDescriptions = [
  "Formiere eine Armee, halte die Front und brich mit koordinierter Übermacht durch.",
  "Nutze Untote als Schutzschild, gewinne den Abnutzungskampf und baue eine zweite Welle auf.",
  "Erzwinge frühe Durchbrüche mit aggressiven Wellen und verwundeten Kriegern.",
  "Täusche Gegner, schaffe kurze Gelegenheiten und nutze sie für schnelle Durchbrüche.",
  "Verwandle Abschüsse, Opfer und Flüche in immer stärkeren Druck.",
  "Kontrolliere Gegner mit Fesseln und Verlangsamung und gewinne mit gezielten Gegenangriffen.",
];
const thirdGift = [
  "Einheiten in Formation verursachen 3 % mehr Waffenschaden (Verbündeter in 200 Reichweite derselben Linie).",
  "Untote und Einheiten hinter Untoten verursachen 10 % mehr Waffenschaden.",
  "Einheiten unter 40 % Leben verursachen 9 % mehr Waffenschaden.",
  "Erster Treffer von Schwertkämpfern, Speerkämpfern und Bogenschützen +20 % Schaden. Gegen geblendete, betäubte, verlangsamte oder gefesselte Feinde +8 % Schaden (nicht kumulativ).",
  "Nach einem regulären Abschuss heilt der Angreifer 10 % seines maximalen Lebens.",
  "Der erste Treffer einer Einheit verlangsamt den Gegner für 0,6 Sekunden.",
];
for (let f = 0; f < gifts.length; f++) gifts[f].push(thirdGift[f]);
// Bonuses apply to trained units, including myth creatures, not summoned copies.
function adjacentAlly(G, u, range = 200) {
  return G.units.some(
    (v) =>
      v !== u &&
      v.s === u.s &&
      !v.summoned &&
      v.hp > 0 &&
      !v.gone &&
      v.lane === u.lane &&
      abs(v.x - u.x) <= range,
  );
}
function undead(u) {
  return u.f === 1 && (u.t === 6 || u.kind === "bone" || u.kind === "reborn");
}
function undeadScreen(G, u) {
  return (
    undead(u) ||
    G.units.some(
      (v) =>
        v !== u &&
        v.s === u.s &&
        v.hp > 0 &&
        !v.gone &&
        v.lane === u.lane &&
        undead(v) &&
        (v.x - u.x) * dir(u.s) > 0 &&
        abs(v.x - u.x) <= 180,
    )
  );
}
const controlFactor = (p) => (p.f === 5 ? (p.div[0] ? 1.3 : 1.15) : 1);
const signatureType = [1, 2, 0, 4, 5, 2];
const signatureText = [
  "Phalanx: Mit einem Verbündeten in der Nähe 8 % weniger Waffenschaden.",
  "Totenwache: Hinter Untoten fliegt jeder dritte Pfeil doppelt.",
  "Letztes Aufbäumen: Unter 40 % Leben wird der nächste Angriff auf höchstens 0,4 s verkürzt (einmal).",
  "Morgenritt: Der Ansturm entfernt Gift und Verlangsamung.",
  "Sonnenopfer: Nach einem Opferritus 20 % Leben zurück.",
  "Jagd: +25 % Pfeilschaden gegen gefesselte oder betäubte Ziele.",
];
const creatureRoles = [
  ["Frontbrecher", "Versteinerung", "Belagerung", "Regeneration"],
  ["Wiederkehr", "Giftstachel", "Totenbeschwörung", "Sandsturm"],
  ["Regeneration", "Heilung", "Frost", "Verfolgung"],
  ["Hinterhalt", "Illusionen", "Betäubung", "Gezeiten"],
  ["Lebensraub", "Fluch", "Schützenjagd", "Wirbelsturm"],
  ["Ausweichen", "Schreckensruf", "Hinrichtung", "Wurzeln"],
];
const roleName = (f, t) => (t < 6 ? roles[t] : creatureRoles[f][t - 6]);

improvements.push(
  ["12 % → 22 %", "17 s und Schild mit 35 Leben", "70 % → 100 % Leben"],
  ["10 % → 13 % Lauftempo", "35 → 50 %, Schild 25 → 35", "4 → 6 Sekunden"],
  [
    "19 % → 38 % Kreaturen / 8 % → 18 % bedingt",
    "60 % → 80 %",
    "10 → 14 s, Schild 40 → 85",
  ],
  ["15 % → 30 %", "66 → 92 Schaden, 4 → 6 s", "10 → 14 Sekunden"],
);
function divineText(p) {
  let [a, b, c] = p.div;
  return [
    [
      "Unter 40 % Leben greifen Truppen " + (a ? 22 : 12) + " % schneller an.",
      "Die Einheiten der Linie greifen " +
        (b ? 17 : 12) +
        " s lang 50 % schneller an. Löst Fesseln und Verlangsamung.",
      "Ein Krieger pro Linie mit " +
        (c ? 100 : 70) +
        " % Leben. Keine Durchbruchspunkte.",
    ],
    [
      "Truppen laufen " +
        (a ? 13 : 10) +
        " % schneller, nahe einer Illusion zusätzlich 3 %.",
      "Heilt Verbündete um " +
        (b ? 50 : 35) +
        " %. Entfernt Gift und Verlangsamung, gibt " +
        (b ? 35 : 25) +
        " Schildpunkte.",
      "Gegner können " + (c ? 6 : 4) + " s nicht angreifen.",
    ],
    [
      "Kreaturen haben " +
        (a ? 38 : 19) +
        " % Lebensraub. Reguläre Einheiten mit Opferritus oder gegen verfluchte Gegner haben " +
        (a ? 18 : 8) +
        " % Lebensraub.",
      "Die schwächste Basiseinheit opfert 25 % ihres maximalen Lebens (kann daran sterben). Alle Überlebenden verursachen 15 s lang " +
        (b ? 80 : 60) +
        " % mehr Schaden.",
      "Auch neue Truppen erhalten für den Rest der Blutsonne 60 % Lebensraub und +25 % Angriffstempo. Dauer " +
        (c ? 14 : 10) +
        " s. Schild " +
        (c ? 85 : 40) +
        ".",
    ],
    [
      "Verlangsamungen, Wurzeln und Betäubungen dauern " +
        (a ? 30 : 15) +
        " % länger.",
      "Dornen treffen jeden Gegner der Linie für " +
        (b ? 92 : 66) +
        " Schaden und halten ihn " +
        (b ? 6 : 4) +
        " s fest.",
      "Für " +
        (c ? 14 : 10) +
        " s ziehen Raben Gegnern 4 Leben pro Sekunde ab und senken ihr Angriffstempo um 32 %.",
    ],
  ][p.f - 2];
}
monsters.push(
  [
    [10, 242, 40, 1.4, 40, 42, 14, 12, 4],
    [7, 140, 22, 1.45, 62, 195, 7, 8, 3],
    [12, 407, 65, 2, 30, 59, 17, 15, 7],
    [10, 325, 50, 1.4, 79, 44, 13, 10, 5],
  ],
  [
    [7.5, 236, 40.5, 1.35, 53, 48, 10, 10, 3],
    [7, 137, 26, 1.4, 57, 170, 8, 6, 3],
    [12, 332, 55, 1.65, 38, 53, 17, 12, 5],
    [13, 267, 45, 1.8, 56, 206, 12, 10, 6],
  ],
  [
    [8, 240, 39, 1.4, 60, 40, 10, 12, 3],
    [9, 155, 29, 1.5, 40, 227, 6, 9, 4],
    [7, 195, 37, 1.4, 76, 55, 10, 13, 3],
    [12, 267, 46, 1.8, 57, 167, 15, 13, 5],
  ],
  [
    [5, 130, 27.5, 1.35, 72, 36, 8, 8, 2],
    [9, 178, 32, 1.4, 49, 219, 5, 11, 4],
    [9, 286, 55, 1.6, 66, 45, 17, 16, 4],
    [15, 463, 65, 1.9, 31, 80, 22, 12, 7],
  ],
);
function traits(i, base, second, third, last) {
  return [base, "", second, third, last];
}
myth.push(
  [
    traits(
      6,
      "Regeneriert 3 % Leben pro Sekunde.",
      "Regeneriert unter 50 % Leben 4,5 % pro Sekunde.",
      "Heilt 10 % nach einem Abschuss.",
      "Doppelte Regeneration im Kampf und 25 % Heilung pro Abschuss.",
    ),
    traits(
      7,
      "Heilt alle 4 s einen Verbündeten in der Nähe um 40. Bevorzugt reguläre Truppen.",
      "Heilt 55 Leben.",
      "Heilt zwei Ziele.",
      "Belebt alle 10 s einen gefallenen Krieger dieser Linie mit halbem Leben.",
    ),
    traits(
      8,
      "Treffer bremsen nahe Gegner 3 s.",
      "Bremst für 5 s.",
      "Trifft umstehende Gegner mit 35 % Schaden.",
      "Jeder dritte Hieb friert Gegner für 3 s ein.",
    ),
    traits(
      9,
      "Jeder Abschuss heilt 5 % Leben und erhöht Tempo und Schaden um 10 %, bis zu fünfmal.",
      "Bis zu acht Verstärkungen.",
      "15 % Heilung pro Abschuss.",
      "Verschlingt alle 8 s einen Basiskrieger im Nahkampf.",
    ),
  ],
  [
    traits(
      6,
      "Zieht bei Kontakt einen Fernkämpfer aus bis zu 210 Entfernung heran.",
      "Reichweite 280.",
      "Betäubt für 1 s.",
      "Zieht drei Schützen heran und betäubt sie 2 s.",
    ),
    traits(
      7,
      "Beschwört beim Erscheinen zwei Vorhut-Illusionen mit 30 % Leben und 30 % Schaden.",
      "Illusionen haben 40 % Leben.",
      "Illusionen verursachen 45 % Schaden.",
      "Im Kampf alle 8 s neue Illusionen, maximal vier pro Kitsune.",
    ),
    traits(
      8,
      "Jeder dritte Schlag betäubt 2 s.",
      "Betäubung dauert 3 s.",
      "Dritter Treffer verursacht 50 % mehr Schaden.",
      "Schockwelle trifft eine ganze Gruppe.",
    ),
    traits(
      9,
      "Alle 6 s erfasst eine Flut Gegner rund um das Ziel.",
      "Flut alle 4 s.",
      "Der Sog bremst getroffene Gegner 4 s.",
      "Flutet drei Linien und hinterlässt 3 s einen Strudel.",
    ),
  ],
  [
    traits(
      6,
      "Heilt sich um 33 % des Waffenschadens.",
      "50 % Lebensraub.",
      "Heilt 10 % nach einem Abschuss.",
      "70 % Lebensraub. Überschuss wird zum Schild.",
    ),
    traits(
      7,
      "Getroffene Gegner erleiden 5 s lang 20 % mehr Schaden.",
      "Fluch dauert 8 s.",
      "Fluch erhöht Schaden um 30 %.",
      "Verfluchte Gegner explodieren beim Tod.",
    ),
    traits(
      8,
      "Springt bis zu 220 weit auf einen Fernkämpfer. Sprungtreffer +25 % Schaden.",
      "Sprungweite 285.",
      "Erster Sprungtreffer doppelt stark.",
      "Springt nach jedem Abschuss erneut und heilt 25 %.",
    ),
    traits(
      9,
      "Alle 6 s schleudert ein Wirbelsturm Gegner zurück.",
      "Sturm alle 4 s.",
      "20 Sturmschaden; der Sturm markiert Ziele 4 s lang (+15 % erlittener Schaden).",
      "Sturm erfasst auch die Nachbarlinien.",
    ),
  ],
  [
    traits(
      6,
      "Weicht 25 % der Waffenangriffe aus.",
      "30 % Ausweichchance. Verlangsamt beim Ausweichen den Angreifer für 1,5 s.",
      "Nach Ausweichen 2 s schneller angreifen.",
      "Nach jedem dritten Ausweichen hinter den Gegner springen und doppelten Schaden verursachen.",
    ),
    traits(
      7,
      "Schrei treibt nahe Gegner alle 7 s zurück.",
      "Alle 5 s ein Schrei.",
      "Betäubt zusätzlich 1 s.",
      "Schrei auf drei Linien senkt 5 s den Schaden.",
    ),
    traits(
      8,
      "Richtet Gegner sofort hin, auch wenn erst der aktuelle Treffer sie unter 22 % Leben bringt.",
      "Schwelle steigt auf 28 %.",
      "Heilt nach einer Hinrichtung 15 %.",
      "Richtet Basiseinheiten bereits unter 40 % hin.",
    ),
    traits(
      9,
      "Verwurzelt Gegner alle 6 s für 2 s und heilt nahe Verbündete um 25.",
      "Bindet für 3 s.",
      "Heilt 45 Leben.",
      "Bindet drei Linien und beschwört zwei Baumwesen, maximal vier gleichzeitig.",
    ),
  ],
);

function restore(G, u, n) {
  if(u.hp > 0) {
    const before=u.hp;
    u.hp=min(u.h,u.hp+n);
    G.ps[u.s].matchStats.healed+=max(0,u.hp-before);
  }
}
function circle(G, u, r, wide = false, friendly = false) {
  return G.units.filter(
    (b) =>
      b.hp > 0 &&
      (b.s === u.s) === friendly &&
      abs(b.lane - u.lane) <= +wide &&
      abs(b.x - u.x) <= r,
  );
}
function conjure(G, u, t, n, cap, scale) {
  let count = G.units.filter((b) => b.parent === u.id && b.hp > 0).length;
  for (let i = 0; i < min(n, cap - count); i++) {
    let v = spawn(
      G,
      u.s,
      t,
      u.lane,
      clamp(u.x - dir(u.s) * (i + 1) * 20, 0, 1000),
      "shade",
      scale,
    );
    v.l = 0;
    v.parent = u.id;
    v.originType = u.originType ?? u.t;
    if (u.f === 3 && u.t === 7 && t === 7) {
      // Shades screen the real Kitsune instead of hiding behind her.
      v.r = min(v.r, 86);
      v.v *= 1.07;
      if (perk(u, "decoy")) v.shield = 12;
      let gap = 45;
      for (const b of G.units)
        if (
          b.s !== u.s &&
          b.lane === u.lane &&
          b.hp > 0 &&
          (b.x - u.x) * dir(u.s) >= 0
        )
          gap = min(gap, (b.x - u.x) * dir(u.s));
      v.x = v.prevX = clamp(
        u.x + dir(u.s) * min(gap * 0.6, 17 * (i + 1)),
        1,
        999,
      );
      v.fox = perk(u, "fox");
    }
    v.d *= u.t === 7 && u.l >= 3 ? 0.45 : 0.3;
  }
}
function specialCast(G, p, s, k, enhanced) {
  let own = G.units.filter((u) => u.s === s && u.hp > 0),
    enemy = G.units.filter((u) => u.s !== s && u.hp > 0),
    allies = own.filter((u) => u.lane === p.lane),
    foes = enemy.filter((u) => u.lane === p.lane);
  if (!k) {
    if (p.f === 5) {
      if (!foes.length) return false;
      for (let b of foes) {
        b.root = max(b.root || 0, (enhanced ? 6 : 4) * (p.div[0] ? 1.3 : 1.15));
        take(G, b, enhanced ? 92 : 66);
      }
    } else {
      if (!allies.length) return false;
      if (p.f === 2)
        for (let b of allies) {
          b.fury = enhanced ? 17 : 12;
          b.slow = b.root = 0;
          if (enhanced) b.shield = max(35, b.shield);
        }
      if (p.f === 3) {
        if (!allies.some((b) => b.hp < b.h || b.poison || b.slow)) return false;
        for (let b of allies) {
          restore(G, b, b.h * (enhanced ? 0.50 : 0.35));
          b.poison = 0;
          b.slow = 0;
          b.shield = max(b.shield, enhanced ? 35 : 25);
        }
      }
      if (p.f === 4) {
        let sacrifice = allies
          .filter((u) => !u.summoned && u.t < 6)
          .sort((a, b) => a.hp - b.hp)[0];
        if (!sacrifice || allies.length < 2) return false;
        // A blood offering costs life rather than a healthy unit.
        sacrifice.hp -= sacrifice.h * 0.25;
        if (sacrifice.hp <= 0) {
          sacrifice.gone = true;
          p.matchStats.sacrifices++;
          G.units = G.units.filter((u) => u !== sacrifice);
        }
        for (let b of allies) {
          if (b.gone) continue;
          if (b.t === 5 && b.l) restore(G, b, b.h * 0.2);
          b.blood = 15;
          b.amp = enhanced ? 1.8 : 1.6;
        }
      }
    }
  } else {
    if (p.f === 2) {
      for (let lane = 0; lane < 7; lane++)
        spawn(G, s, 0, lane, s ? 990 : 10, "ghost", enhanced ? 1 : 0.7);
    }
    if (p.f === 3) {
      if (!enemy.length) return false;
      for (let b of enemy) b.blind = enhanced ? 6 : 4;
    }
    if (p.f === 4) {
      if (!own.length) return false;
      for (let b of own) {
        b.sun = enhanced ? 14 : 10;
        b.shield = max(b.shield, enhanced ? 85 : 40);
      }
      p.sunUntil = G.time + (enhanced ? 14 : 10);
    }
    if (p.f === 5) {
      if (!enemy.length) return false;
      for (let b of enemy) b.birds = enhanced ? 14 : 10;
    }
  }
  for (let b of k
    ? p.f === 3 || p.f === 5
      ? enemy
      : own
    : p.f === 5
      ? foes
      : allies)
    effect(G, b, "magic");
  return true;
}
function creatureAura(G, u) {
  let { t, l, f, s } = u;
  if (
    f === 3 &&
    t === 7 &&
    !u.summoned &&
    (!u.shadesCalled || (l === 4 && !u.skill && circle(G, u, 200).length))
  ) {
    conjure(G, u, 7, 2, 4, l >= 2 ? 0.40 : 0.30);
    u.shadesCalled = true;
    u.skill = 8;
  }
  if (f === 2) {
    if (t === 6)
      restore(G, 
        u,
        u.h *
          (l >= 2 && u.hp < u.h * 0.5 ? 0.045 : 0.03) *
          step *
          (l === 4 && u.cd > 0 ? 2 : 1),
      );
    if (t === 7) {
      if (!u.skill) {
        let allies = circle(G, u, 200, false, true)
          .filter((b) => b !== u && b.hp < b.h)
          .sort((a, b) => Number(a.summoned)-Number(b.summoned) || a.hp / a.h - b.hp / b.h)
          .slice(0, l >= 3 ? 2 : 1);
        for (let b of allies) {
          restore(G, b, l >= 2 ? 55 : 40);
          if (perk(u, "purify")) b.poison = 0;
          if (perk(u, "ward")) b.shield = max(15, b.shield);
          effect(G, b, "magic");
        }
        if (allies.length) u.skill = 4;
      }
      if (l === 4 && !u.raise) {
        let p = G.ps[s],
          i = p.fallen.findIndex(
            (b) => b.lane === u.lane && G.time - b.at < 90,
          );
        if (i >= 0) {
          let v = spawn(
            G,
            s,
            p.fallen.splice(i, 1)[0].t,
            u.lane,
            u.x,
            "reborn",
          );
          v.hp *= 0.5;
          u.raise = 10;
        }
      }
    }
  }
  if (f === 5 && t === 9 && !u.skill) {
    let nearby = circle(G, u, 140, l === 4),
      friends = circle(G, u, 140, false, true).filter(
        (b) => b !== u && b.hp < b.h,
      );
    if (nearby.length || friends.length) {
      for (let b of nearby) {
        b.root = max(
          b.root || 0,
          (l >= 2 ? 3 : 2) * (G.ps[s].div[0] ? 1.3 : 1.15),
        );
        if (perk(u, "thorns")) take(G, b, 20, u);
      }
      for (let b of friends) {
        restore(G, b, l >= 3 ? 45 : 25);
        if (perk(u, "grove")) b.slow = 0;
      }
      if (l === 4) conjure(G, u, 5, 2, 4, 0.35);
      u.skill = 6;
      effect(G, u, "magic");
    }
  }
}
function specialHit(G, u, q, targets, hit, d) {
  let { f, t, l, s } = u;
  if (f === 2) {
    if (t === 9 && l === 4 && q.t < 6 && !u.skill) {
      take(G, q, q.hp + q.shield, u);
      restore(G, u, u.h * 0.15);
      u.skill = 8;
      return;
    }
    hit(q, d * (1 + (u.feast || 0) * 0.1), t === 7);
    if (t === 8)
      for (let b of circle(G, q, 90, false, true)) {
        b.slow = l >= 2 ? 5 : 3;
        if (b !== q && l >= 3) hit(b, d * 0.35);
        if (l === 4 && u.hits % 3 === 0) b.stun = 3;
      }
  }
  if (f === 3) {
    if (t === 8 && u.hits % 3 === 0) {
      for (let b of targets.filter(
        (b) => abs(b.x - q.x) < (l === 4 ? 170 : 40),
      )) {
        hit(b, d * (l >= 3 ? 1.5 : 1));
        b.stun = l >= 2 ? 3 : 2;
      }
      effect(G, q, "magic");
      return;
    }
    if (t === 9 && !u.skill) {
      const center = q.x;
      for (let b of circle(G, q, 105, l === 4, true)) {
        if (b !== q) hit(b, d * 0.65, true);
        if (perk(u, "tide")) b.x = clamp(b.x + dir(s) * 28, 1, 999);
        if (l >= 3) b.slow = max(b.slow, 4);
      }
      if (l === 4) G.zones.push({ x: center, lane: q.lane, s, life: 3 });
      u.skill = l >= 2 ? 4 : 6;
      effect(G, u, "wave", 0.36, { end: center });
    }
    hit(q, d, t === 7 || t === 9);
  }
  if (f === 4) {
    if (t === 7) {
      q.curse = l >= 2 ? 8 : 5;
      q.mark = l >= 3 ? 1.30 : 1.20;
      q.eclipse = perk(u, "eclipse") ? q.curse : 0;
      q.explode = l === 4;
    }
    if (t === 9 && !u.skill) {
      if (perk(u, "wind"))
        for (let friend of circle(G, u, 220, false, true)) friend.poison = 0;
      for (let b of circle(G, q, 87, l === 4, true)) {
        b.x = clamp(b.x + dir(s) * 55, 1, 999);
        if (l >= 3) {
          hit(b, 20);
          if (!b.curse || b.mark <= 1.15) {
            b.curse = max(b.curse || 0, 4);
            b.mark = 1.15;
            b.eclipse = 0;
            b.explode = false;
          }
        }
      }
      effect(G, q, "magic");
      u.skill = l >= 2 ? 4 : 6;
    }
    hit(q, u.jumped ? (l >= 3 ? 2 : 1.25) * d : d, t === 7 || t === 9);
    u.jumped = false;
  }
  if (f === 5) {
    if (t === 7 && !u.skill) {
      for (let b of circle(G, q, 94, l === 4, true)) {
        b.x = clamp(b.x + dir(s) * 54, 1, 999);
        if (l >= 3) b.stun = G.ps[s].div[0] ? 1.3 : 1.15;
        if (perk(u, "wail")) b.fear = l === 4 ? 5 : 2;
      }
      u.skill = l >= 2 ? 5 : 7;
      effect(G, q, "magic");
    }
    if (t === 8) {
      const threshold = l === 4 && q.t < 6 ? 0.4 : l >= 2 ? 0.28 : 0.22;
      // Check both before and after the actual weapon hit. Armour and shields
      // are resolved first; executions bypass any remaining shield as before.
      const execute = () => {
        if (q.hp <= 0 || q.hp >= q.h * threshold) return false;
        take(G, q, q.hp + q.shield, u);
        effect(G, q, "magic", 0.35);
        if (l >= 3) restore(G, u, u.h * 0.15);
        return true;
      };
      if (!execute()) {
        hit(q, d);
        execute();
      }
      return;
    }
    hit(q, d, t === 7);
  }
}

// Reusable combat triggers for creature tiers. An empty slot already has
// a dedicated event in the creature's own attack, aura or death handler.
const giftsByTier = [
  [
    ["guard", "slow", "cleave"],
    ["venom", "gaze"],
    ["push", "break"],
    ["hydra", "clean"],
  ],
  [
    ["wrap", "burst"],
    ["poisonFang", "break"],
    ["guard", "escort"],
    ["push", "guard"],
  ],
  [
    ["guard", "clean"],
    ["purify", "ward"],
    ["ice", "push"],
    ["hunt", "sprint"],
  ],
  [
    ["slow", "guard"],
    ["decoy", "blind", "fox"],
    ["guard", "push", "cleave"],
    ["tide", "break"],
  ],
  [
    ["claw", "guard"],
    ["eclipse", "slow", "blind"],
    ["blind", "guard", "break"],
    ["wind", "slow"],
  ],
  [
    ["sprint", "slow"],
    ["wail", "blind"],
    ["hunt", "sprint"],
    ["guard", "thorns", "grove"],
  ],
];
const perkText = {
  guard: "Halbiert den ersten Waffentreffer.",
  slow: "Erster Treffer bremst 2 s.",
  cleave: "Jeder dritte Schlag trifft Umstehende.",
  venom: "Schlangengift wirkt beim ersten Treffer 2 s.",
  gaze: "Versteinerte können nicht ausweichen.",
  hydra: "Jeder neue Kopf heilt sofort 5 % Leben.",
  wrap: "Beim Aufstehen einmalig alle Fesseln abstreifen.",
  poisonFang: "Giftige Stiche heilen den Wächter um 10 % des Schadens.",
  escort: "Neue Skelette starten mit einem Schild von 20 Leben.",
  purify: "Heilung entfernt Gift.",
  ward: "Heilung gewährt einen Schild von 15 Leben.",
  ice: "Der erste Hieb friert ein Ziel 1 s ein.",
  hunt: "Bei verwundeten Zielen unter halbem Leben +20 % Schaden.",
  decoy: "Illusionen erhalten einen Schild von 12 Leben.",
  fox: "Zerfallende Illusionen blenden nahe Feinde 1 s.",
  tide: "Die Flut schiebt ihre Ziele ein Stück zurück.",
  claw: "Der erste Biss hält das Ziel 1 s fest.",
  eclipse: "Verfluchte Gegner verursachen 15 % weniger Waffenschaden.",
  wind: "Der Sturm entfernt Gift bei nahen Verbündeten.",
  wail: "Der Schrei schwächt Angriffe 2 s lang um 25 %.",
  thorns: "Wurzeln verursachen 20 Schaden.",
  grove: "Die Heilung entfernt Verlangsamung.",
  push: "Stösst das erste Ziel zurück.",
  break: "Jeder dritte Treffer betäubt kurz.",
  clean: "Reinigt sich einmal von Gift oder Verlangsamung.",
  burst: "Verlangsamt bei Wiederkehr nahe Feinde.",
  sprint: "Sprint im letzten Liniendrittel.",
  heal: "Heilt sich nach einem Abschuss um 20 %.",
  blind: "Erster Treffer blendet 1 s.",
};
function perk(u, key) {
  if (!u.l) return false;
  if (u.t < 6)
    return (
      (key === "guard" && (u.t === 0 || u.t === 5)) ||
      (key === "slow" && (u.t === 1 || u.t === 2)) ||
      (key === "sprint" && u.t === 3) ||
      (key === "heal" && u.t === 0 && u.l >= 3) ||
      (key === "break" && u.t === 0 && u.l >= 2) ||
      (key === "cleave" && u.t === 5 && u.l >= 2)
    );
  let i = giftsByTier[u.f][u.t - 6].indexOf(key);
  return i >= 0 && u.l > i;
}
function info(f, t) {
  if (t < 6) {
    let row = common[t].slice();
    if (t === signatureType[f]) row[1] += " " + signatureText[f];
    return row;
  }
  let row = myth[f][t - 6].slice();
  giftsByTier[f][t - 6].forEach(
    (key, i) =>
      (row[i + 1] = (i === 0 ? "" : row[i + 1] + " ") + perkText[key]),
  );
  return row;
}
const bonuses = [0, 4, 10, 18, 28];
function stats(f, t, l = 0) {
  l = clamp(l, 0, 4);
  let [time, h, d, rate, v, r, m, p, score] =
    t < 6 ? base[t] : monsters[f][t - 6];
  if (!f && t === 1) h *= 1.12;
  if (f === 1 && t === 2) r *= 1.06;
  if (f === 2 && t === 0) d *= 1.04;
  if (f === 3 && t === 4) v *= 1.22;
  if (f === 4 && t === 5) rate /= 1.08;
  if (f === 5 && t === 2) {
    d *= 1.05;
    r *= 1.05;
  }
  v *= t < 6 ? [0.72, 0.75, 0.77, 0.8, 0.8, 0.84][t] : 0.9;
  const boost = bonuses[l];
  const gain = 1 + boost / 100;
  h *= gain;
  d *= gain;
  rate /= gain;
  v *= gain;
  r *= gain;
  score *= 2;
  return { time, h, d, rate, v, r, m, p, score };
}
const overtime = 900;
const breakthroughScale = 0.74;
const breakthroughMultiplier = (seconds = 0) => seconds < overtime ? 1 : 2 + floor((seconds - overtime) / 300);
const points = (unit, seconds = 0) =>
  round(unit.score * breakthroughScale) * breakthroughMultiplier(seconds);
function matchStats() {
  const units = () => Array(10).fill(0);
  return { trained: units(), defeats: units(), losses: units(), breaches: units(),
    laneBreaches: Array(7).fill(0), lanePoints: Array(7).fill(0), summoned: 0, sacrifices: 0,
    unattendedKills: 0, income: 0, killGunst: 0, breachGunst: 0,
    damageBy: units(), damageTakenBy: units(), laneDamage: Array(7).fill(0),
    damage: 0, damageTaken: 0, damageOther: 0, damageSummoned: 0,
    shieldDamage: 0, shieldAbsorbed: 0, healed: 0, revivals: 0,
    spentUnlocks: 0, spentUnits: 0, spentFaith: 0, spentDivine: 0,
    spentSpells: 0, spells: [0,0] };
}
function player(f) {
  return {
    f,
    g: 30,
    levels: prices.map((v) => (v ? -1 : 0)),
    path: -1,
    faith: 0,
    bonus: 0,
    div: [false, false, false],
    ult: false,
    cd: [0, 0],
    lane: 3,
    t: 0,
    productionTicks: 0,
    fallen: [],
    kills: 0,
    passed: 0,
    orders: 0,
    matchStats: matchStats(),
  };
}
function match(a, b, level = 1) {
  return {
    ps: [player(a), player(b)],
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
    history: [{time:0,bar:50}],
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
  [90,100,125,130], // Greece
  [85,105,130,145], // Egypt
  [80,95,120,150],  // Norse
  [75,80,91,109],   // Japan
  [80,100,125,130], // Aztecs
  [80,110,135,155], // Celts
];
function unlockCost(p, t) {
  return t >= 6 ? creaturePrices[p.f][t-6] : prices[t];
}
function price(p, t) {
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
        ? pathPrice(p, t - 14)
        : t === 13 && !p.ult
          ? Infinity
          : t < 10
            ? price(p, t)
            : t === 10
              ? p.ult
                ? Infinity
                : ultimateUnlockCost
              : p.div[t - 11]
                ? Infinity
                : divCost[t - 11];
  if (!Number.isFinite(n) || p.g < n) return false;
  p.g -= n;
  const m=p.matchStats;
  if(t>=14)m.spentFaith+=n;
  else if(t>=10)m.spentDivine+=n;
  else if(p.levels[t]<0)m.spentUnlocks+=n;
  else m.spentUnits+=n;
  if (t >= 14) {
    p.path = t - 14;
    p.faith++;
  } else if (t === 10) p.ult = true;
  else if (t > 10) p.div[t - 11] = true;
  else {
    let l = ++p.levels[t];
    for (let u of G.units)
      if (u.s === s && u.t === t && !u.summoned) {
        let a = stats(p.f, t, l);
        u.hp *= a.h / u.h;
        u.cd *= a.rate / u.rate;
        Object.assign(u, a, { l });
      }
  }
  return true;
}
const dir = (s) => (s ? -1 : 1);
function spawn(G, s, t, lane, x = s ? 1000 : 0, kind = "", mult = 1) {
  let p = G.ps[s],
    l = kind === "bone" ? 0 : max(0, p.levels[t]),
    a = stats(p.f, t, l);
  if (kind === "bone") Object.assign(a, { h: 50, d: 12, r: 32, v: 45, p: 10 });
  if (kind === "child") {
    a.d *= 0.6;
    l = 0;
  }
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
  if (t === 3 && !kind && p.relay) {
    u.dash = 5;
    p.relay = false;
  }
  if (p.sunUntil > G.time && !u.summoned) {
    u.sun = p.sunUntil - G.time;
    u.shield = p.div[2] ? 85 : 40;
  }
  G.units.push(u);
  if(u.summoned)p.matchStats.summoned++;
  else p.matchStats.trained[t]++;
  if(kind==="reborn")p.matchStats.revivals++;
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
function take(G, u, n, src) {
  if (u.hp <= 0) return;
  if (u.stun > 0 && u.brittle) n *= 1.4;
  let block = min(u.shield, n);
  const effective = min(u.hp,max(0,n-block));
  const received = G.ps[u.s].matchStats;
  const attacker = G.ps[1-u.s].matchStats;
  received.damageTaken+=effective;
  received.shieldAbsorbed+=block;
  if(!u.summoned)received.damageTakenBy[u.t]+=effective;
  attacker.damage+=effective;
  attacker.shieldDamage+=block;
  attacker.laneDamage[u.lane]+=effective;
  if(src && src.s!==u.s){
    if(src.summoned)attacker.damageSummoned+=effective;
    const type=src.summoned?src.originType:src.t;
    if(Number.isInteger(type)&&type>=0&&type<10)attacker.damageBy[type]+=effective;
    else attacker.damageOther+=effective;
  } else attacker.damageOther+=effective;
  u.shield -= block;
  u.hp -= n - block;
  if (n > 2) u.flash = 0.1;
  if (u.t === 5 && u.l === 4 && !u.saved && u.hp > 0 && u.hp < u.h * 0.4) {
    u.shield = 0.4 * u.h;
    u.saved = true;
  }
  if (u.hp <= 0) u.killer = src;
}
function cast(G, s, k) {
  let p = G.ps[s],
    cost = spellCost(p.f,k),
    enhanced = p.div[k + 1];
  if (p.g < cost || p.cd[k] > 0 || (k && !p.ult)) return false;
  if (p.f >= 2) {
    if (!specialCast(G, p, s, k, enhanced)) return false;
  } else if (!p.f) {
    if (!k) {
      let u = G.units
        .filter((u) => u.s !== s && u.lane === p.lane && u.hp > 0)
        .sort((a, b) => b.hp - a.hp)[0];
      if (!u) return false;
      effect(G, u, "bolt", 0.6);
      take(G, u, enhanced ? 145 : 130);
      for (const v of circle(G, u, 90, false, true))
        if (v !== u) v.slow = max(v.slow, enhanced ? 2 : 1.5);
    } else
      for (let i = 0; i < 2; i++)
        G.waves.push({ s, at: G.time + i * 1.5, n: enhanced ? 42 : 36 });
  } else if (!k) {
    for (let i = 0; i < (enhanced ? 3 : 2); i++)
      spawn(G, s, 0, p.lane, (s ? 990 : 10) + dir(s) * i * 22, "bone", 1);
  } else {
    let dead = p.fallen.filter((b) => G.time - b.at < 90).slice(-8);
    if (!dead.length) return false;
    for (let b of dead) {
      let u = spawn(G, s, b.t, b.lane, s ? 990 : 10, "reborn");
      u.hp *= enhanced ? 0.8 : 0.6;
      effect(G, u, "magic");
    }
    p.fallen = [];
  }
  p.g -= cost;
  p.matchStats.spentSpells+=cost;
  p.matchStats.spells[k]++;
  p.cd[k] = spellCooldown(p.f,k);
  return true;
}
function death(G, u) {
  let p = G.ps[u.s],
    enemy = G.ps[1 - u.s],
    a = u.killer;
  if (u.f === 1 && u.t === 6 && u.revives < (u.l === 4 ? 2 : 1)) {
    u.revives++;
    p.matchStats.revivals++;
    if (perk(u, "wrap")) u.root = u.slow = u.blind = 0;
    if (perk(u, "burst"))
      for (let b of circle(G, u, 95)) b.slow = max(b.slow, 2);
    u.hp = u.h * (u.revives === 2 ? 0.4 : u.l >= 2 ? 0.65 : 0.5);
    u.rage = u.l >= 3 ? 4 : 0;
    u.poison = 0;
    u.stun = 0;
    effect(G, u, "magic");
    return;
  }
  effect(G, u, "fall", 0.5, { t: u.t, f: u.f, kind: u.kind });
  if (!u.summoned) {
    const reward=killReward(enemy,u.t);
    enemy.g += reward;
    enemy.matchStats.killGunst+=reward;
    p.matchStats.losses[u.t]++;
    if(a && !a.summoned && a.s!==u.s) enemy.matchStats.defeats[a.t]++;
    else enemy.matchStats.unattendedKills++;
    if (enemy.path === 2) enemy.bonus += pathBonus(2,enemy.faith);
    enemy.kills++;
    if (u.t < 6) {
      p.fallen.push({ t: u.t, lane: u.lane, at: G.time });
      if (p.fallen.length > 12) p.fallen.shift();
    }
    if (!u.f && u.t === 9 && u.l === 4)
      for (let j of [-1, 1])
        spawn(G, u.s, 9, u.lane, clamp(u.x + j * 12, 1, 999), "child", 0.4);
    if (a && a.hp > 0) {
      if (a.f === 4 && !a.summoned) restore(G, a, a.h * 0.1);
      if (perk(a, "heal")) restore(G, a, a.h * 0.20);
      if (a.t === 4 && a.l === 4) {
        a.first = true;
        restore(G,a,a.h*0.2);
      }
      if (a.f === 2 && a.t === 6 && a.l >= 3)
        restore(G, a, a.h * (a.l === 4 ? 0.25 : 0.1));
      if (a.f === 2 && a.t === 9) restore(G, a, a.h * (a.l >= 3 ? 0.15 : 0.05));
      if (a.f === 2 && a.t === 9)
        a.feast = min(a.l >= 2 ? 8 : 5, (a.feast || 0) + 1);
      if (a.f === 4 && a.t === 6 && a.l >= 3) restore(G, a, a.h * 0.1);
      if (a.f === 4 && a.t === 8 && a.l === 4) {
        a.leaped = false;
        restore(G, a, a.h * 0.25);
      }
    }
    if (enemy.f === 1) {
      const priest = G.units.filter(v => v.s !== u.s && v.f === 1 && v.t === 8 &&
        !v.summoned && !v.gone && v.hp > 0 && v.lane === u.lane &&
        (v === a || abs(v.x - u.x) <= 175) && (v.raiseAt || 0) <= G.time)
        .sort((v,w) => abs(v.x-u.x)-abs(w.x-u.x))[0];
      if (priest) {
        const cap = priest.l === 4 ? 4 : 3;
        const live = G.units.filter(v => v.parent === priest.id && v.hp > 0 && !v.gone).length;
        for (let j = 0; j < min(priest.l === 4 ? 2 : 1, cap-live); j++) {
          const minion=spawn(G,priest.s,0,priest.lane,clamp(priest.x-j*20*dir(priest.s),1,999),"bone",priest.l>=2?1.5:1);
          minion.parent=priest.id;
          minion.originType=priest.t;
          if(perk(priest,"escort")) minion.shield=20;
        }
        if(priest.l>=3 && live<cap) restore(G, priest,priest.h*0.15);
        priest.raiseAt=G.time+4;
      }

    }
  }
  if (u.fox) for (let b of circle(G, u, 90)) b.blind = max(b.blind || 0, 1);
  if (u.curse && u.explode)
    for (let b of circle(G, u, 90, false, true)) take(G, b, 50);
  u.gone = true;
}
function strike(G, u, targets) {
  let { s, l, t, f } = u,
    q = targets[0],
    p = G.ps[s],
    first = u.first;
  u.first = false;
  u.hits++;
  u.swing = 0.32;
  u.aim = q.x;
  u.cd = u.rate;
  let d = u.d * weapon(p, t) * (u.weak ? 0.8 : 1);
  if (u.eclipse) d *= 0.85;
  if (perk(u, "hunt") && q.hp < q.h * 0.5) d *= 1.2;
  if (u.blood) d *= u.amp;
  if (u.fear) d *= 0.75;
  const trained = !u.summoned;
  if (trained && f === 0 && adjacentAlly(G, u)) d *= 1.03;
  if (trained && f === 1 && undeadScreen(G, u)) d *= 1.1;
  if (trained && f === 2 && u.hp < u.h * 0.4) d *= 1.09;
  let hit = (b, amount = d, ranged = false) => {
    if (u.hp <= 0 || b.hp <= 0) return;
    if (trained && f === 3) {
      if (first && t <= 2) amount *= 1.2;
      else if (b.stun > 0 || b.blind > 0 || b.slow > 0 || b.root > 0) amount *= 1.08;
    }
    if (b.f === 0 && adjacentAlly(G, b))
      amount *= G.ps[b.s].div[0] ? 0.89 : 0.93;
    if (b.f === 1 && undeadScreen(G, b))
      amount *= G.ps[b.s].div[0] ? 0.88 : 0.93;
    if (
      !(b.stun && b.petrified) &&
      b.f === 5 &&
      b.t === 6 &&
      Math.random() < (b.l >= 2 ? 0.30 : 0.25)
    ) {
      b.evades = (b.evades || 0) + 1;
      if (b.l >= 2) u.slow = max(u.slow, 1.5 * controlFactor(G.ps[b.s]));
      if (b.l >= 3) b.rage = 2;
      if (!b.root && b.l === 4 && b.evades % 3 === 0) {
        take(G, u, b.d * 2, b);
        b.x = clamp(u.x + dir(b.s) * 10, 1, 999);
      }
      return;
    }
    if (
      b.f === 0 &&
      b.t === 1 &&
      b.l &&
      G.units.some(
        (v) =>
          v !== b &&
          v.hp > 0 &&
          v.s === b.s &&
          v.lane === b.lane &&
          abs(v.x - b.x) <= 115,
      )
    )
      amount *= 0.92;
    if (f === 5 && t === 2 && l && (b.root || b.stun)) amount *= 1.25;
    if (b.curse) amount *= b.mark;
    if (
      !(b.stun && b.petrified) &&
      t === 2 &&
      b.t === 3 &&
      b.l >= 3 &&
      Math.random() < 0.4
    )
      return;
    if (perk(b, "guard") && !b.blocked) {
      amount *= 0.5;
      b.blocked = true;
      effect(G, b, "magic", 0.22);
    }
    if (b === q) {
      if (first) {
        if (perk(u, "ice")) b.stun = max(b.stun, 1);
        if (perk(u, "claw")) b.root = max(b.root || 0, 1);
        if (perk(u, "slow")) b.slow = max(b.slow, 2 * controlFactor(p));
        if (trained && f === 5) b.slow = max(b.slow, 0.6 * controlFactor(p));
        if (perk(u, "blind")) b.blind = 1;
        if (perk(u, "venom")) {
          b.poison = max(b.poison, 2);
          b.venom = u;
        }
        if (perk(u, "push")) b.x = clamp(b.x + dir(s) * 27, 1, 999);
        if (t === 1 && l >= 3 && b.t === 4)
          b.root = max(
            b.root || 0,
            2 * (f === 5 ? (p.div[0] ? 1.3 : 1.15) : 1),
          );
      }
      if (u.hits % 3 === 0) {
        if (perk(u, "break"))
          b.stun = max(0.4 * (f === 5 ? (p.div[0] ? 1.3 : 1.15) : 1), b.stun);
        if (t === 2 && l >= 2) {
          b.poison = max(b.poison, 1.5);
          b.venom = u;
        }
      }
    }
    let v = amount * (1 - (ranged ? b.p : b.m) / 100);
    if (ranged && t >= 6 && b.t === 4) v *= 0.72;
    let actual = min(max(0, b.hp), max(0, v - b.shield));
    take(G, b, v, u);
    let drain = max(
      u.sun ? 0.6 : 0,
      f === 4 && t >= 6 ? (p.div[0] ? 0.38 : 0.19) : 0,
      f === 4 && t < 6 && !u.summoned && (u.blood || b.curse)
        ? p.div[0]
          ? 0.18
          : 0.08
        : 0,
      f === 4 && t === 6 ? (l === 4 ? 0.7 : l >= 2 ? 0.5 : 0.33) : 0,
    );
    if (perk(u, "poisonFang")) restore(G, u, actual * 0.1);
    if (drain) {
      if (f === 4 && t === 6 && l === 4)
        u.shield = min(
          u.h * 0.6,
          u.shield + max(0, u.hp + actual * drain - u.h),
        );
      restore(G, u, actual * drain);
    }
    if (!ranged && b.t === 1 && b.l === 4) take(G, u, v * 0.35, b);
    effect(G, b, "hit", 0.24);
  };
  if (perk(u, "cleave") && u.hits % 3 === 0)
    for (let v of targets.slice(1)) if (abs(v.x - q.x) < 64) hit(v, d * 0.5);
  if (t === 0) {
    for (let b of l === 4 && u.hits % 3 === 0
      ? targets.filter((b) => abs(b.x - u.x) <= u.r + 1e-7)
      : [q])
      hit(b, d * (b.t === 1 ? 1.8 : 1) * (l === 4 && u.hits % 3 === 0 ? 2 : 1));
  }
  if (t === 1) {
    hit(q, d * (q.t === 4 ? 2.5 : 1));
    if (l >= 2 && targets[1] && abs(targets[1].x - q.x) < 58)
      hit(targets[1], d * 0.55);
  }
  if (t === 2)
    for (let b of targets
      .filter((b) => abs(b.x - u.x) <= u.r + 1e-7)
      .slice(0, l === 4 ? 3 : 1)) {
      effect(G, u, "arrow", 0.27, { end: b.x });
      hit(b, d * (b.t === 5 ? heavyArrowMultiplier + (l === 4 ? 0.5 : 0) : 1) * (l >= 3 && b.hp < b.h * 0.5 ? 1.15 : 1), true);
      if (
        f === 1 &&
        l &&
        u.hits % 3 === 0 &&
        b.hp > 0 &&
        G.units.some(
          (v) =>
            v.hp > 0 &&
            v.lane === u.lane &&
            v.s === s &&
            (v.summoned || v.t === 6) &&
            (v.x - u.x) * dir(s) > 0 &&
            (b.x - v.x) * dir(s) >= 0,
        )
      ) {
        effect(G, u, "arrow", 0.38, { end: b.x });
        hit(b, d * (b.t === 5 ? heavyArrowMultiplier + (l === 4 ? 0.5 : 0) : 1) * (l >= 3 && b.hp < b.h * 0.5 ? 1.15 : 1), true);
      }
    }
  if (t === 3 || t === 5) hit(q, t === 5 && q.t >= 6 ? d * 1.30 : d);
  if (t === 4) {
    let charge = first && q.t !== 1;
    hit(q, d * (charge ? (l >= 3 ? 2.8 : 2) : 1));
    if (l && charge) {
      if (f === 3) {
        u.poison = u.slow = 0;
        effect(G, u, "magic");
      }
      if (l >= 2 && targets[1] && abs(targets[1].x - q.x) < 65)
        hit(targets[1], d);
      if (l >= 3) q.stun = max(q.stun, f === 5 ? (p.div[0] ? 1.3 : 1.15) : 1);
      q.x = clamp(q.x + dir(s) * 34, 1, 999);
    }
  }
  if (t < 6) return;
  if (f >= 2) {
    specialHit(G, u, q, targets, hit, d);
    return;
  }
  if (!f) {
    if (t === 6) {
      if (first) {
        for (let b of targets.filter((b) => abs(b.x - q.x) < 100).slice(0, 3)) {
          hit(b, d * (l >= 3 ? 1.45 : 1));
          b.x = clamp(b.x + dir(s) * (l >= 2 ? 96 : 48), 2, 998);
          if (l === 4) b.stun = 3.5;
        }
        effect(G, q, "magic");
      } else hit(q);
    }
    if (t === 7) {
      hit(q, d, true);
      effect(G, u, "ray", 0.32, { end: q.x });
      if (u.skill <= 0) {
        for (let b of targets
          .filter((b) => abs(b.x - u.x) <= u.r + 1e-7)
          .slice(0, l === 4 ? 4 : 1)) {
          if (b.stoneWard) continue;
          b.stoneWard = 5;
          b.stun = (l >= 2 ? 2.5 : 2) * (b.t >= 6 ? 0.65 : 1);
          b.brittle = l >= 3;
          b.petrified = l >= 2;
        }
        u.skill = 8;
      }
    }
    if (t === 8) {
      effect(G, u, "rock", 0.45, { end: q.x });
      for (let b of targets)
        if (abs(b.x - q.x) < (l === 4 ? 145 : l >= 2 ? 96 : 64)) {
          hit(b, b === q ? d : d * 0.65, true);
          if (l >= 3) b.slow = 3;
        }
    }
    if (t === 9) {
      hit(q, d * (1 + 0.65 * (u.heads - 1)));
      if (l >= 3) {
        q.poison = 4;
        q.venom = u;
      }
    }
  } else {
    if (t === 6 || t === 8 || t === 9) hit(q);
    if (t === 7) {
      hit(q);
      for (let b of targets)
        if (b === q || (l === 4 && abs(b.x - q.x) < 95)) {
          b.poison = l >= 2 ? 7 : 5;
          b.venom = u;
          if (l >= 3) b.slow = max(b.slow, b.poison);
        }
    }
  }
}

// The AI sees only deployed units. Score each route by expected time to contact,
// remaining health, counter units and the chance to get there before a breach.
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
function aiDps(a,b,t,first=true){
  const ranged=a.r>=120;
  let x=a.d/a.rate*(1-(ranged?b.p:b.m)/100);
  if(t===0&&b.t===1)x*=1.8;
  if(t===1&&b.t===4)x*=2.5;
  if(t===2&&b.t===5)x*=heavyArrowMultiplier+(a.l===4?0.5:0);
  if(t===4&&b.t!==1&&first)x*=1.32;
  if(t===5&&b.t>=6)x*=1.30;
  if(ranged&&t>=6&&b.t===4)x*=.72;
  return x;
}
function aiFactionSynergy(p,t,v){
  const own=v.army,enemy=v.foes,front=own.filter(u=>u.r<120&&u.t!==3&&!u.summoned).length,back=own.filter(u=>u.r>=120&&!u.summoned).length;
  let bonus=synergyWeight(p.f,t,v);
  if(p.f===0){
    if(t===1&&front>0&&enemy.some(u=>u.t===4||u.t===5))bonus+=1.5;
    if(t===2&&front>back)bonus+=1.15;
    if(t===6&&back>0&&enemy.length>=2)bonus+=1.2;
    if(t===7&&front>0&&enemy.some(u=>u.t>=6))bonus+=1.15;
  }
  if(p.f===3){
    if(t===7&&front>0&&enemy.length)bonus+=1.15;
    if(t===6&&back>0&&enemy.some(u=>u.r<120))bonus+=.8;
    if(t===4&&enemy.some(u=>u.slow||u.blind||u.stun||u.root))bonus+=1.2;
    if(t===9&&enemy.length>=3&&front>0)bonus+=1.4;
  }
  if(p.f===4&&t===5&&front>=2&&v.q)bonus+=.9;
  return bonus;
}
function aiAffinity(p,t,level,v){
  const a={...stats(p.f,t,level),t,l:level},q=v.q;
  const ownFront=v.army.filter(u=>u.r<120&&u.t!==3),ownBack=v.army.filter(u=>u.r>=120);
  const myth=[ [1.13,1.35,1.15,1.2],[1.42,1.05,1.25,1.15],[1.16,1.14,1.12,1.18],[1.18,1.43,1.18,1.1],[1.25,1.1,1.22,1.12],[1.27,1.22,1.22,1.15] ];
  let factor=t>=6?myth[p.f][t-6]:1;
  let dps=a.d/a.rate,health=a.h*(t===5&&level===4?1.4:1);
  if(t===3)return q?-6:0;
  if(!q)return (Math.sqrt(dps*health)/a.time)/9*factor;
  const foes=v.foes.slice(0,3);
  let matchup=0;
  for(const b of foes){
    const theirs=aiDps(b,a,b.t,b.first);
    const ours=aiDps(a,b,t,true);
    const gap=(a.r-b.r)/(a.v+b.v);
    const firstStrike=gap>0?ours*min(4,gap):theirs*max(-4,gap);
    const expectedDamage=ours*max(1,(health+min(0,firstStrike))/max(3,theirs))+max(0,firstStrike);
    const durability=b.hp+b.shield+(b.t===5&&b.l===4&&!b.saved?b.h*.4:0)+(b.f===1&&b.t===6?b.h*((b.revives||0)===0?(b.l>=2?.65:.5):0)+(b.l===4&&(b.revives||0)<2?b.h*.4:0):0);
    matchup+=min(2.8,max(.25,expectedDamage/max(30,durability)));
  }
  matchup/=foes.length;
  // Ranged troops benefit from a screen; an unsupported archer is vulnerable to a charge.
  let screen=0;
  if(a.r>=120) {
    screen=ownFront.length?min(3.5,1.4*ownFront.length):q.t===4?-3.5:-.3;
    if(ownBack.length>ownFront.length+1)screen-=1.8;
  } else if(ownBack.length>ownFront.length)screen+=1.7;
  if(t===1&&q.t===4)screen+=2.3;
  if((t===4||p.f===4&&t===8)&&v.foes.some(b=>b.r>=120))screen+=1.5;
  if(t===2&&v.foes.some(b=>b.t===5))screen+=1.25;
  if((t===4||p.f===4&&t===8)&&v.foes.some(b=>b.r>=120&&b.l>=2))screen+=.65;
  return min(7.5,Math.sqrt(dps*health)/a.time/6.5*factor)+matchup*2.0+screen+aiFactionSynergy(p,t,v)*1.1;
}
function smartOrder(G,s,lanes,eta,plan,dif){
  const p=G.ps[s],elapsed=p.productionTicks/tickRate,available=p.levels.map((l,t)=>l>=0?t:-1).filter(t=>t>=0);
  const statsBy=available.map(t=>[t,stats(p.f,t,p.levels[t])]);
  const margin=s?G.bar:100-G.bar;
  const currentLeft=max(0,stats(p.f,p.t,p.levels[p.t]).time-elapsed);
  const main=plan===3?2:plan===4?5:plan===1?3:plan===2?1:plan>=5?plan+1:-1;
  const totalTrained=p.matchStats.trained.reduce((n,v)=>n+v,0);
  const support=plan===3?1:plan===4?4:plan>=5?0:-1;
  let best=null,current=null;
  for(const v of lanes){
    const q=v.q,threat=q?eta(q):999;
    const screen=v.army.some(u=>u.r<120&&u.hp>0);
    const surplus=v.a-v.b;
    const pressure=q?max(0,v.b-v.a):0;
    const urgent=q&&!screen&&v.a<3&&threat<12;
    const laneScore=q?3+min(14,pressure*.85)+max(0,12-threat)*(screen?.15:.65)-max(0,surplus-6)*.6:7-max(0,v.a-1)*1.0;
    for(const [t,a] of statsBy){
      const left=max(0,a.time-elapsed);
      if(urgent&&left>threat-.05)continue;
      let value=laneScore;
      if(q){
        value+=aiAffinity(p,t,p.levels[t],v)+p.levels[t]*.95;
        if(urgent)value+=4+max(0,8-threat)*.9;
        if(t===3)value-=10;
      }else{
        value+=points(a,G.time)/a.time*4+a.v*.045+p.levels[t]*.85;
        if(t===3)value+=(p.path===1?4.2:2.7);
        if(v.a>0&&t===3)value-=2;
      }
      if(t===main)value+=t>=6?2.8:1.5;
      if(t===support)value+=.65;
      if(q&&t>=6){
        value+=1.15+min(1.4,aiFactionSynergy(p,t,v)*.45);
        if(p.levels[t]>=1)value+=.5;
      }
      // A small diversity preference, overridden when a genuine counter or breach is paramount.
      if(totalTrained>=8&&!urgent){
        const share=p.matchStats.trained[t]/totalTrained;
        value-=max(0,share-.45)*4.5;
        if(t>=6&&share<.08&&q)value+=.75;
      }
      if(t===signatureType[p.f])value+=.65;
      // Prefer completing a production cycle instead of endlessly extending it.
      value-=max(0,left-currentLeft)*(elapsed>1.5?.9:.25);
      if(p.t===t&&p.lane===v.i)value+=elapsed>1.5?2.8:0.6;
      if(margin>=75&&urgent)value+=5;
      if(!q&&margin>=78)value-=3;
      if(dif===1)value+=Math.random()*1.8;
      else value+=Math.random()*.65;
      const cand={t,lane:v.i,value,urgent};
      if(t===p.t&&v.i===p.lane)current=cand;
      if(!best||value>best.value)best=cand;
    }
  }
  if(!best)return;
  if(elapsed>2&&current&&best.value-current.value<(best.urgent?2:4))best=current;
  p.t=best.t;p.lane=best.lane;
}
function ai(G, s = 1, dif = G.level) {
  const p = G.ps[s];
  if (G.time < (p.thinkAt ?? 0.5)) return;
  const modern=dif>0&&!p.policy;
  p.thinkAt = G.time + [3.6, 1.65, 1.45][dif];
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
    return { i, q, score, a, b, army, foes };
  });
  let ranked = lanes.slice().sort((a, b) => b.score - a.score),
    def = ranked[0];
  let open = ranked.filter((v) => !v.q && !v.a);
  const focus = signatureType[p.f];
  const plans=[[3,5,7],[3,6,8],[3,3,6],[5,6,8],[3,3,6],[3,7,8]][p.f];
  if(p.aiPlan==null)p.aiPlan=plans[floor(Math.random()*plans.length)];
  const plan=p.aiPlan, planCore=plan===3?2:plan===4?5:plan===1?3:plan===2?1:plan>=5?plan+1:-1;
  const planSupport=plan===3?1:plan===4?4:plan>=5?0:-1;
  const actualType=p.t,actualLane=p.lane;
  const rangeThreat=en.filter(v=>v.r>=120).length;
  const armoredThreat=en.filter(v=>v.t===5).length;
  const mythThreat=en.filter(v=>v.t>=6&&!v.summoned).length;
  const rushCounter=rangeThreat>=3&&rangeThreat>=en.length*.4;
  const heavyCounter=mythThreat>=3&&mythThreat>=en.length*.35;
  const plannedResearch=t=>{
    if(!plan)return 0;
    if(t===planCore)return modern?(p.levels[t]<0?24:p.levels[t]<2?18:p.levels[t]===2?12:5):(p.levels[t]<0?55:p.levels[t]<2?42:p.levels[t]===2?28:10);
    if(t===planSupport)return modern?(p.levels[t]<0?12:p.levels[t]<2?8:3):(p.levels[t]<0?19:p.levels[t]<2?15:3);
    if(t>=6&&t<=9)return (p.levels[t]<0&&G.time<180)?(modern?-10:-24):0;
    return 0;
  };
  // Economic forecast uses recent real event rates, blended with lifetime activity.
  if(modern){
    if(!p.ecoSample)p.ecoSample={time:G.time,kills:p.kills,passed:p.passed,kr:0,pr:0};
    const m=p.ecoSample,delta=G.time-m.time;
    if(delta>=20){
      m.kr=.50*m.kr+.50*(p.kills-m.kills)/delta;
      m.pr=.50*m.pr+.50*(p.passed-m.passed)/delta;
      m.time=G.time;m.kills=p.kills;m.passed=p.passed;
    }
    const life=max(40,G.time);
    p.ecoRates=[.25,6*(.55*p.passed/life+.45*m.pr),2*(.55*p.kills/life+.45*m.kr)];
    if(p.path<0&&(G.time>=30||p.g>=65)){
      const forecast=p.ecoRates.slice();
      if([2,3].includes(p.f))forecast[1]+=.035;
      if([1,4,5].includes(p.f))forecast[2]+=.035;
      // Avoid betting on a single early breakthrough.
      if(p.passed<2)forecast[1]*=.7;
      p.strategy=p.pathPlan>=0?p.pathPlan:forecast.indexOf(max(...forecast));
    }
  }else if (p.strategy == null && (G.time >= 30 || p.g >= 65))
    p.strategy = p.passed >= p.kills * .55 + 2 ? 1 : p.kills >= 5 ? 2 : (p.f===2||p.f===3?1:0);
  const path = 14 + (p.path < 0 ? (p.strategy ?? 0) : p.path);
  const swordPressure =
    en.filter((u) => u.t === 0).length >= 3 &&
    en.filter((u) => u.t === 0).length >= en.length * 0.48;
  const primary = swordPressure && p.levels[4] >= 0 ? 4 : 0;
  const research = (t) =>
    t < 10
      ? price(p, t)
      : t >= 14
        ? pathPrice(p, t - 14)
        : t === 10
          ? p.ult
            ? Infinity
            : ultimateUnlockCost
          : p.div[t - 11] || (t === 13 && !p.ult)
            ? Infinity
            : divCost[t - 11];
  // Upgrade a useful core before buying all the expensive unit unlocks.
  // A single reserved purchase prevents spells from repeatedly resetting savings.
  if (G.time >= (p.buyAt || 0)) {
    p.buyAt = G.time + 1.5;
    const choices = [];
    const add = (t, score) => {
      score += plannedResearch(t);
      if (Number.isFinite(research(t)))
        choices.push({ t, score, cost: research(t) });
    };
    const spec = [6, 7, 8, 9].filter((t) => p.levels[t] >= 0);
    const coreLevels = p.levels.slice(0, 6).reduce((n, l) => n + max(0, l), 0);
    for (let t = 0; t < 10; t++) {
      const l = p.levels[t];
      const use = own.filter((u) => u.t === t && !u.summoned).length;
      const suitable = en.filter(
        (u) => u.t < 6 && counters[u.t].includes(t),
      ).length;
      const need=modern?lanes.reduce((n,v)=>n+(v.q?max(0,v.b-v.a)*min(12,max(0,aiAffinity(p,t,max(0,l),v)))/12:0),0):0;
      const demand=modern?min(16,need*.6):0;
      const usage=modern&&G.time>30?min(18, (p.matchStats.trained[t]/max(1,p.matchStats.trained.reduce((x,y)=>x+y,0)))*35):0;
      if (l < 0) {
        if (t === 3) add(t, 27 + (p.path === 1 ? 15 : 0) + (rushCounter ? 32 : 0) + (modern&&p.strategy===1?12:0));
        if (t === 4)
          add(
            t,
            45 + demand +
              min(30, suitable * 7) +
              (focus === t ? 10 : 0) +
              (swordPressure ? 38 : 0) +
              (p.f === 1 && coreLevels >= 1 ? 26 : 0),
          );
        if (t === 5) add(t, 35 + demand + min(15, suitable * 5) + (focus === t ? 9 : 0)+(heavyCounter?28:0));
        if (t >= 6)
          add(
            t,
            (spec.length === 0
              ? coreLevels >= (p.f === 1 ? 1 : 2)
                ? 79
                : 40
              : G.time>=140&&spec.length<2?(modern?65:55): G.time>=250?(modern?48:42):25) -
              (t - 6) * 1.5 +
              (t === 6 ? 5 : 0) + (modern?demand*.65:0) -
              research(t) * 0.12,
          );
      } else {
        let value =
          30 + demand*.5 + usage +
          min(16, use * 5) +
          min(12, suitable * 3) +
          (t === primary ? 17 : 0) +
          (t === focus && focus !== 2 ? 8 : 0);
        if (t === 3) value -= 14;
        if (t >= 6)
          value += 18 + (l === 0 ? 12 : 0) + (p.f === 1 && t === 6 ? 10 : 0);
        if (l === 1 || l === 2) value += 8;
        if (t === 4 && swordPressure) value += 24;
        if(modern&&t===2&&armoredThreat>=2)value+=min(20,armoredThreat*5);
        if (l === 3) value += 13;
        if (!use && t !== primary && t !== focus && t < 6) value -= 16;
        add(t, value - research(t) * 0.12);
      }
    }
    if (p.strategy != null && p.faith < maxFaithLevel) {
      const reward = p.path < 0 ? p.strategy : p.path;
      const future =
        reward === 0
          ? 0.25
          : reward === 1
            ? (tributePerLevel * p.passed) / max(25, G.time)
            : (2 * p.kills) / max(25, G.time);
      if(modern){
        const cost=research(path),rate=p.ecoRates[reward];
        const progress=abs(G.bar-50)/50;
        const horizon=max(35, (1-progress)*420 + max(0,210-G.time)*.45);
        const ratio=rate*horizon/cost;
        // Buy a profitable investment, not all ten levels regardless of battlefield pressure.
        const danger=(s?G.bar:100-G.bar)>=76;
        if(!danger && (p.faith===0||ratio>.68)){
          add(path, (p.faith===0?58:42)+min(55,ratio*26)-min(22,cost*.042)+
            (coreLevels>=1&&p.faith===0?18:0)+(!p.faith&&G.time<100?7:0));
        }
      }else if (p.faith < 3) {
        add(path, 58 + min(27,future*33) - p.faith*12 -
            (G.time>300?18:0) + (!p.faith && coreLevels>=1?33:0));
      } else {
        const cost = research(path);
        const remaining = max(45, 300*(1-abs(G.bar-50)/50) + max(0,240-G.time)*0.4);
        const payback = future*remaining/cost;
        if (payback >= 0.75) add(path, 32+min(54,payback*26)-min(20,cost*0.055));
      }
    }
    add(
      11,
      (spec.length ? 42 : 18) + (p.f === 2 || p.f === 3 || p.f === 5 ? 10 : 0),
    );
    add(10, coreLevels>=3&&G.time>125?72+(G.time>210?10:0):28);
    add(12, p.aiCasts >= 2 ? (modern?51+min(12,p.aiCasts*1.4):49) : 10);
    add(13, p.aiUlts >= 1 ? 54 : 12);
    if (
      !choices.some((c) => c.t === p.saveFor) ||
      p.saveFor == null ||
      (swordPressure && p.levels[4] < 0 && coreLevels > 0 && p.g >= price(p, 4))
    ) {
      choices.sort((a, b) => b.score - a.score);
      if (coreLevels === 0 && p.g >= price(p, 0)) choices.unshift({ t: 0 });
      p.saveFor = choices[0]?.t;
    }
    if(modern){
      const current=choices.find(c=>c.t===p.saveFor);
      const challenger=choices.filter(c=>c.cost<=p.g).sort((a,b)=>b.score-a.score)[0];
      if(p.aiSavingFor!==p.saveFor){p.aiSavingFor=p.saveFor;p.aiSavingSince=G.time;}
      if(challenger&&current&&challenger.t!==current.t&&current.cost>p.g&&
        (challenger.score>current.score+22 || (G.time-p.aiSavingSince>24&&challenger.score>=current.score-6))){
        p.saveFor=challenger.t;p.aiSavingFor=challenger.t;p.aiSavingSince=G.time;
      }
    }
    const bank=p.ult&&p.cd[1]<=0&&G.time>125&&(p.f===1?p.fallen.length>=3:p.f===4?own.length>=4:en.length>=4);
    if(bank&&p.lastUltSave==null)p.lastUltSave=G.time;
    if(!bank)p.lastUltSave=null;
    if(p.saveFor!=null&&(!bank||p.g>=research(p.saveFor)+spellCost(p.f,1)||G.time-p.lastUltSave>25)&&buy(G,s,p.saveFor))p.saveFor=null;
  }
  const margin = s ? G.bar : 100 - G.bar;
  // Estimate the effective impact on living, engaged units, not just their count.
  const impact = (v) => {
    const engaged = v.army.filter((a) =>
      v.foes.some((b) => abs(a.x - b.x) < max(a.r, b.r) + 170),
    );
    const near = v.foes.filter((b) => eta(b) < 8);
    const danger=modern&&near.length&&!v.army.length?1.22:1;
    if (p.f === 0) {
      const target = v.foes.slice().sort((a, b) => b.hp - a.hp)[0];
      return target
        ? min(target.hp, p.div[1] ? 145 : 130) *
            (target.hp <= (p.div[1] ? 145 : 130) ? 1.3 : 1) *
            (engaged.length || near.length ? danger : 0.45)
        : 0;
    }
    if (p.f === 1)
      return v.q && eta(v.q) > 1 && eta(v.q) < (modern?14:10) && v.b > v.a + (modern?2.5:5)
        ? 125 + min(55, v.b * 4)
        : 0;
    if (p.f === 2)
      return engaged.reduce((n, u) => n + min(u.hp, 100) * 0.85 + (modern?(u.d/u.rate)*.45:0), 0);
    if (p.f === 3)
      return v.army.reduce(
        (n, u) =>
          n +
          min(u.h - u.hp, u.h * (p.div[1] ? 0.50 : 0.35)) *
            (engaged.includes(u) ? 1.3 : 0.7)+(modern&&engaged.includes(u)&&u.hp<u.h?min(18,max(0,25-u.shield)):0),
        0,
      );
    if (p.f === 4) {
      const sacrifice = v.army
        .filter((u) => !u.summoned && u.t < 6)
        .sort((a, b) => a.hp - b.hp)[0];
      const beneficiaries = engaged.filter((u) => u !== sacrifice);
      return sacrifice &&
        (beneficiaries.length >= 1 && v.army.length >= 2)
        ? max(
            0,
            beneficiaries.reduce(
              (n, u) => n + ((8 * u.d) / u.rate) * (p.div[1]?0.8:0.6) + min(100,u.hp)*0.18,
              0,
            ) -
              min(sacrifice.hp,sacrifice.h*0.25) * 0.4,
          )
        : 0;
    }
    return v.foes.reduce(
      (n, u) =>
        n +
        min(u.hp, p.div[1] ? 92 : 66) *
          (engaged.length || near.length ? 1.3 : 0.6) * (modern&&eta(u)<5?1.25:1),
      0,
    );
  };
  const target = lanes
    .map((v) => ({ v, value: impact(v) }))
    .sort((a, b) => b.value - a.value)[0];
  const urgent = margin >= 77 && target.v.q && eta(target.v.q) < 8;
  // Free tactical powers never compete with research or the ultimate reserve.
  // Require a worthwhile tactical situation, not a bank balance or arbitrary timer.
  const worthwhile = [90,125,75,50,100,90][p.f];
  if (
    p.cd[0] <= 0 &&
    target.value >= (urgent ? worthwhile * 0.65 : worthwhile)
  ) {
    const prev = p.lane;
    p.lane = target.v.i;
    if (cast(G, s, 0)) {
      p.lastActive = G.time;
      p.aiCasts = (p.aiCasts || 0) + 1;
    }
    p.lane = prev;
  }
  const engagedCount=own.filter(u=>en.some(v=>v.lane===u.lane&&abs(v.x-u.x)<max(u.r,v.r)+100)).length;
  const ultValue =
    p.f===0?lanes.filter(v=>v.q).length>=3||(!modern&&en.length>=7):
    p.f===1?p.fallen.filter(v=>G.time-v.at<90).length>=4:
    p.f===2?lanes.filter(v=>v.q&&v.b>v.a).length>=3||margin>=65:
    p.f===3?engagedCount>=3&&en.length>=4&&( !modern || lanes.filter(v=>v.q&&v.army.length).length>=2 || en.length>=7):
    p.f===4?own.length>=5&&engagedCount>=2:
    en.length>=6&&(engagedCount>=2||margin>=65);
  if (p.ult && p.cd[1] <= 0 && ultValue && p.g >= spellCost(p.f,1) &&
       (G.time>=130||margin>=75)) {
    if (cast(G,s,1)) {p.aiUlts=(p.aiUlts||0)+1;p.lastUltSave=null;}
  }
  if(dif>0&&!p.policy){
    smartOrder(G,s,lanes,eta,plan,dif);
    return;
  }
  if (p.t >= 6 && elapsed > 0) {
    if (!lanes[p.lane].q && def.b > 8) p.lane = def.i;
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
    let timed = options.filter((j) => stats(p.f, j).time - elapsed < eta(q));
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
      (!q || lane.a > 3 || stats(p.f, j).time - elapsed < eta(q) - 1),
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
  p.lane = lane.i;
  if (elapsed < 3.8 || (q && eta(q) < 5) || (p.t === 3 && q)) p.t = t;
  if(dif>0&&plan){
    if(elapsed<1.65){
      const tactical=rushCounter&&p.levels[4]>=0?1:heavyCounter&&p.levels[5]>=0?4:plan;
      plannedOrder(G,s,lanes,def,eta,tactical);
    }else if(!(def.q&&eta(def.q)<5&&def.b>def.a+7)){
      p.t=actualType;p.lane=actualLane;
    }
  }
  // A cheap favour runner is useful only while the opponent concentrates elsewhere.
  if(dif>0&&plan&&p.levels[3]>=0&&elapsed<1.65&&open.length>=3&&rangeThreat>=3&&def.score<10&&Math.random()<.33){p.t=3;p.lane=open[0].i;}

}

function synergyWeight(f,t,lane){
  const own=lane.army.filter(u=>!u.gone&&u.hp>0);
  const count=k=>own.filter(u=>u.t===k&&!u.summoned).length;
  const enemy=lane.foes.filter(u=>!u.gone&&u.hp>0);
  const norm=(want,have)=>Math.max(0,want-have);
  if(f===1){
    if(t===6)return Math.min(3,norm(count(2)+1,count(6)));
    if(t===2)return Math.min(3,norm(count(6)*2,count(2)))+(own.some(undead)?1:0);
    if(t===8&&enemy.length&&count(2)+count(6)>0)return count(8)?0:2;
  }
  if(f===2){
    if(t===7)return Math.min(4,norm(count(6),count(7))*3);
    if(t===6)return Math.min(3,norm(count(7)+1,count(6))*2);
  }
  if(f===4){
    const melee=own.filter(u=>u.r<120&&!u.summoned&&u.t!==3).length;
    const cursed=enemy.some(u=>u.curse>0);
    if(t===7&&melee>=2&&!count(7))return 3;
    if(cursed&&[0,4,5,6,8].includes(t))return 1.5;
    if(t===8&&enemy.some(u=>u.r>=120))return 2;
  }
  if(f===5){
    const control=count(6)+count(7)+count(9);
    if(t===2)return Math.min(3,norm(control*2,count(2)))+(enemy.some(u=>u.root||u.stun)?1:0);
    if([6,7,9].includes(t)&&count(2)>control&&!count(t))return 1.5;
  }
  return 0;
}
function plannedOrder(G,s,lanes,def,eta,i){
  const p=G.ps[s];
  const avail=t=>p.levels[t]>=0;
  const pressure=def.q&&def.b>def.a+7&&eta(def.q)<11;
  let pool=lanes;
  let lane=lanes[p.lane];
  if(!pressure){
    const score=v=>{
      if(i===1)return (v.q?-12:10)-v.a*1.7 + (v.q?Math.min(10,eta(v.q))*0.2:0);
      if(i===2||i===3)return (v.q?5:1)+Math.min(16,v.a)*0.6-Math.max(0,v.a-v.b-6)*1.15;
      if(i===4)return (v.q?4:1)+Math.min(14,v.b)*0.45-Math.max(0,v.a-v.b-4)*0.9;
      const target=i+1;
      if(stats(p.f,target).r>=120)return (v.q?4:1)+Math.min(16,v.a)*0.65-Math.max(0,v.a-v.b-8)*1.0;
      return (v.q?3:1)+Math.min(15,v.b)*0.35-Math.max(0,v.a-v.b-6)*1.1;
    };
    pool=lanes.map(v=>({v,score:score(v)+Math.min(2,synergyWeight(p.f,i>=5?i+1:i===3?2:0,v)*.5)+Math.random()*5})).sort((a,b)=>b.score-a.score);
    lane=pool[0].v;
  } else lane=def;
  const q=lane.q,front=lane.army.filter(u=>u.r<120&&!u.summoned).length,arch=lane.army.filter(u=>u.t===2).length;
  let weighted;
  if(i===1)weighted=q?[[4,4],[0,3],[1,2],[3,.4]]:[[3,6],[4,4],[0,1]];
  if(i===2)weighted=[[1,4],[0,4],[2,front>arch?3:1]];
  if(i===3)weighted=[[2,front>arch?8:1],[1,3],[0,3],[5,2]];
  if(i===4)weighted=[[5,6],[4,5],[0,2],[1,2],[2,1]];
  if(i>=5){let target=i+1; weighted=[[target,avail(target)?(front||stats(p.f,target).r<120?9:3):0],[0,3],[1,2],[2,stats(p.f,target).r<120?3:1],[4,1],[5,1]];}
  // Complement an existing group, without buying/spawning locked units or overriding urgent counters.
  if(!pressure&&i!==1){
    for(let t=0;t<10;t++){
      if(!avail(t))continue;
      const extra=synergyWeight(p.f,t,lane);
      if(!extra)continue;
      const entry=weighted.find(([v])=>v===t);
      if(entry)entry[1]+=extra;
      else weighted.push([t,extra]);
    }
  }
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
function productionDuration(p) {
  return round(stats(p.f, p.t).time * tickRate);
}
function tick(G, bot = true) {
  if (G.winner >= 0) return;
  let dt = step;
  G.time = ++G.ticks / tickRate;
  for (const u of G.units) {
    u.prevX = u.x;
    u.prevDistance = u.distance;
  }
  if (bot) ai(G);
  G.fx = G.fx.filter((e) => (e.life -= dt) > 0);
  for (let s = 0; s < 2; s++) {
    let p = G.ps[s];
    const beforeGunst=p.g;
    p.g = round((p.g + dt * income(p)) * 10000) / 10000;
    p.matchStats.income+=p.g-beforeGunst;
    if (p.path === 0) p.bonus += dt * pathBonus(0,p.faith);
    p.cd = p.cd.map((x) => max(0, round((x - dt) * 1000) / 1000));
    if (++p.productionTicks >= productionDuration(p)) {
      spawn(G, s, p.t, p.lane);
      if (p.t >= 6) p.thinkAt = G.time;
      p.productionTicks = 0;
    }
  }
  for (let w of G.waves)
    if (G.time >= w.at) {
      for (let i = 0; i < 7; i++) {
        let u = G.units.find((b) => b.s !== w.s && b.lane === i && b.hp > 0);
        if (u) {
          effect(G, u, "bolt", 0.55);
          take(G, u, w.n);
        }
      }
    }
  G.waves = G.waves.filter((w) => w.at > G.time);
  for (let z of G.zones) {
    z.life -= step;
    for (let b of G.units)
      if (b.s !== z.s && abs(b.lane - z.lane) <= 1 && abs(b.x - z.x) < 112)
        take(G, b, step * 10);
  }
  G.zones = G.zones.filter((z) => z.life > 0);
  let lanes = Array.from({ length: 7 }, () => [[], []]);
  for (let u of G.units) {
    u.weak = false;
    u.storm = false;
    lanes[u.lane][u.s].push(u);
  }
  for (let u of G.units)
    if (u.hp > 0 && u.f === 1 && u.t === 9 && !u.stun) {
      for (let b of G.units)
        if (
          b.s !== u.s &&
          abs(b.lane - u.lane) <= (u.l === 4 ? 1 : 0) &&
          abs(b.x - u.x) < (u.l >= 2 ? 205 : 140)
        ) {
          b.slow = max(b.slow, 0.15);
          b.weak ||= u.l >= 3;
          b.storm = true;
          if (u.l === 4) take(G, b, 8 * dt, u);
        }
    }
  // Summons enter combat on the next tick, when they are also targetable.
  for (let u of G.units.slice()) {
    u.age += dt;
    for (let key of [
      "fury",
      "root",
      "raise",
      "stoneWard",
      "curse",
      "eclipse",
      "fear",
      "blood",
      "sun",
      "birds",
      "blind",
    ])
      if (u[key]) u[key] = max(0, u[key] - dt);
    if (u.birds) take(G, u, 4 * dt);
    u.walk = false;
    for (let k of ["skill", "stun", "slow", "swing", "flash", "rage"])
      u[k] = max(0, u[k] - dt);
    if (!u.stun) u.brittle = u.petrified = false;
    if (perk(u, "clean") && !u.cleansed && (u.poison > 0 || u.slow > 0)) {
      u.cleansed = true;
      u.poison = u.slow = 0;
      effect(G, u, "magic");
    }
    if (
      u.f === 2 &&
      u.t === 0 &&
      u.l &&
      !u.lastStand &&
      u.hp < u.h * 0.4 &&
      u.hp > 0
    ) {
      u.lastStand = true;
      u.cd = min(u.cd, 0.4);
      effect(G, u, "magic");
    }
    if (u.t === 5 && u.l >= 3 && !u.enraged && u.hp < u.h * 0.5) {
      u.rage = 3;
      u.enraged = true;
    }
    if (u.poison > 0) {
      u.poison -= dt;
      take(G, u, dt * 9, u.venom);
    }
    if (u.hp <= 0 || u.stun) continue;
    if (u.f >= 2 && u.t >= 6) creatureAura(G, u);
    if (u.t === 9 && !u.f) {
      const oldHeads = u.heads;
      u.heads = max(u.heads, 5 - ceil((u.hp / u.h) * 4));
      if (u.heads > oldHeads) {
        if (perk(u, "hydra")) restore(G, u, 0.05 * u.h * (u.heads - oldHeads));
        if (u.l >= 2)
          for (const ally of circle(G, u, 125, false, true))
            if (ally !== u && !ally.summoned)
              ally.shield = max(ally.shield, 18);
      }
      restore(G,u,u.h*dt*0.015);
    }
    let slow = u.slow ? 0.7 : 1;
    u.cd -=
      dt *
      slow *
      (u.rage ? 2 : 1) *
      (u.fury ? 1.5 : 1) *
      (u.sun ? 1.25 : 1) *
      (u.birds ? 0.68 : 1) *
      (u.f === 2 && u.hp < u.h * 0.4 ? (G.ps[u.s].div[0] ? 1.22 : 1.12) : 1);
    let d = dir(u.s),
      en = lanes[u.lane][1 - u.s]
        .filter((b) => !b.gone && b.hp > 0 && (b.x - u.x) * d >= 0)
        .sort((a, b) => (a.x - b.x) * d),
      q = en[0];
    if (u.t === 2 && u.l >= 3 && q && abs(q.x - u.x) <= u.r + 1e-7) {
      en.sort(
        (a, b) =>
          (abs(a.x - u.x) > u.r + 1e-7) - (abs(b.x - u.x) > u.r + 1e-7) ||
          a.hp / a.h - b.hp / b.h,
      );
      q = en[0];
    }
    if (
      !u.leaped &&
      !u.root &&
      ((u.t === 6 && u.f === 3) || (u.t === 8 && u.f === 4))
    ) {
      let pull = u.f === 3;
      let victims = en
        .filter(
          (b) =>
            b.r >= 120 &&
            abs(b.x - u.x) <
              (pull ? (u.l >= 2 ? 280 : 210) : u.l >= 2 ? 285 : 220),
        )
        .slice(0, pull && u.l === 4 ? 3 : 1);
      for (let b of victims) {
        u.leaped = true;
        u.justMoved = true;
        effect(G, b, "magic");
        if (pull) {
          b.x = clamp(u.x + d * 26, 1, 999);
          if (u.l >= 3) b.stun = u.l === 4 ? 2 : 1;
        } else {
          u.x = clamp(b.x - d * 26, 1, 999);
          u.jumped = true;
        }
        q = b;
      }
    }
    // Rebuild the front after a pull or leap. A second target may now be closer.
    if (u.justMoved) {
      en = en
        .filter((b) => (b.x - u.x) * d >= 0)
        .sort((a, b) => (a.x - b.x) * d || a.id - b.id);
      q = en[0];
      u.justMoved = false;
    }
    if (q && abs(q.x - u.x) <= u.r + 1e-7) {
      if (u.t === 3 && u.l === 4 && !u.skipped && !u.root) {
        const next = en[1];
        const gap = next ? (next.x - q.x) * d : Infinity;
        if (gap > 1) u.x = q.x + d * min(8, gap / 2);
        else if (next) u.x = q.x;
        u.skipped = true;
        effect(G, u, "magic");
      } else if (u.cd <= 0 && !u.blind)
        strike(G, u, q === en[0] ? en : [q, ...en.filter((b) => b !== q)]);
    } else {
      if (u.root) continue;
      u.walk = true;
      let travel =
        u.v *
        dt *
        slow *
        (1 + (u.feast || 0) * 0.1) *
        (u.f === 3
          ? japaneseSpeed(G.ps[u.s].div[0]) *
            (lanes[u.lane][u.s].some(
              (v) =>
                v.kind === "shade" &&
                v !== u &&
                !v.gone &&
                v.hp > 0 &&
                abs(v.x - u.x) <= 170,
            )
              ? 1.03
              : 1)
          : 1);
      if (
        (u.dash && u.age < u.dash) ||
        (perk(u, "sprint") && (u.s ? 1000 - u.x : u.x) > 666)
      )
        travel *= 1.35;
      // Allies can pass freely, but never step through the nearest enemy.
      if (q) travel = min(travel, max(0, (q.x - u.x) * d - u.r));
      u.x += d * travel;
      u.distance += travel;
    }
  }
  // Explosions can kill units already visited. Resolve each death once before scoring.
  let pending;
  do {
    pending = false;
    for (let u of G.units)
      if (u.hp <= 0 && !u.gone) {
        death(G, u);
        pending = true;
      }
  } while (pending);
  for (let u of G.units) {
    if (!u.gone && u.hp > 0 && (u.s ? u.x <= 0 : u.x >= 1000)) {
      let p = G.ps[u.s];
      u.gone = true;
      if (!u.summoned) {
        const gain = breakthrough(p, u.t, u.l);
        if (p.path === 1) p.bonus += pathBonus(1,p.faith);
        p.g += gain;
        p.matchStats.breachGunst+=gain;
        p.matchStats.breaches[u.t]++;
        p.matchStats.laneBreaches[u.lane]++;
        p.passed++;
        if (u.t === 3 && u.l >= 2) p.relay = true;
        let score = points(u, G.time);
        p.matchStats.lanePoints[u.lane]+=score;
        G.bar += dir(u.s) * score;
        effect(G, u, "score", 1.15, {
          text: "+" + score + " %" + (u.s ? "" : "   +" + gain + " ☀"),
        });
      }
    }
  }
  G.units = G.units.filter((u) => !u.gone);
  G.bar = clamp(round(G.bar), 0, 100);
  if (!G.bar || G.bar === 100) G.winner = G.bar === 100 ? 0 : 1;
  if(G.ticks%(tickRate*10)===0||G.winner>=0)G.history.push({time:G.time,bar:G.bar});
}
