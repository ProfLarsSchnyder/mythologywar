const fs=require('fs'),d=JSON.parse(fs.readFileSync('v18-balance-report.json'));
const names=d.full.civs.map(c=>c.name),perc=x=>x.toFixed(1).replace('.',',')+' %',r2=x=>x.toFixed(2).replace('.',',');
const modes=['full','release','control','unit','paths','late','elite','mirror'];
let s='# Mythology War, Balance v18\n\n';
s+='## Methodik\n\n';
s+='Sieben Balancevarianten; A–F wurden in 5’940 Kalibrierungspartien geprüft. Variante F wurde vertieft getestet, dann wurde Variante G mit zwei gezielten Änderungen ausgewählt. Referenz: v17, 4’320 Partien im identischen Strategieraster und mit denselben Zufallsfolgen wie der v18-Haupttest. Die zusätzliche Release-Matrix und adaptive Kontrollpartien nutzen unabhängige Seeds. Festes echtes Spiel-Zeitintervall, vollständige Sieben-Linien-Partien, beide Seiten, 15-Minuten-Grenze, Unentschieden zählen als halber Sieg. Keine menschlichen Spielerdaten.\n\n';
s+='| Testserie | Partien | Regulär beendet | Simulierte Stunden | Median (Minuten) |\n|---|---:|---:|---:|---:|\n';
for(let k of ['baseline',...modes]){let v=d[k];s+=`| ${k} | ${v.games} | ${v.completed} | ${v.simulationHours} | ${v.medianMinutes} |\n`;}
s+='\n## Winrates\n\n';
s+='| Volk | v17 gleiche Seeds | Variante F gleiche Seeds | v18 alle Strategien | Adaptiv | Einheitenfokus | Gunstwege | Spätstart | Maximalstufen |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|\n';
for(let i=0;i<6;i++)s+='| '+names[i]+' | '+['baseline','candidateF','full','control','unit','paths','late','elite'].map(k=>perc(d[k].civs[i].wr)).join(' | ')+' |\n';
s+='\nDie künstlichen Spätstarts und die Einheitenfokus-Szenarien sind separat ausgewertet und fliessen nicht in die Hauptwinrate ein.\n\n';
s+='## Alle Paarungen (Haupttest)\n\n| Volk | '+names.join(' | ')+' |\n|---|'+names.map(()=> '---:').join('|')+'|\n';
for(let c of d.full.civs)s+='| '+c.name+' | '+c.matchups.map(m=>m?perc(m.wr):'—').join(' | ')+' |\n';
s+='\n## Einheitenfokus (20 Partien pro Einheit gegen adaptive KI)\n\nDie Winrate misst eine Strategie mit Haupt- und Unterstützungstruppen gegen eine adaptive KI, keine isolierte Kampfstärke. Die kleine Stichprobe und unterschiedliche Freischaltzeit begrenzen ihre Aussagekraft. Mehr Daten zu Nutzung, Produktion, Abschüssen und Durchbrüchen stehen in v18-balance-report.json.\n\n';
for(let c of d.unit.civs){s+='### '+c.name+'\n\n| Einheit | Fokus-Winrate | Ø produziert |\n|---|---:|---:|\n';for(let u of c.units)s+=`| ${u.name} | ${perc(u.focus.wr)} | ${u.focus.avgSpawned} |\n`;s+='\n';}
s+='## Änderungen\n\n';
s+='* Griechen: Speerleben 15 → 12 %, Rabatt 12 → 9 %, Formationstreffer 4 → 3 %, Formationsschutz 8/12 → 7/11 %, Hoplitenbonus 10 → 8 %, Minotaurus 8 → 9 s.\n';
s+='* Ägypter: Grundeinkommen +16 → +20 %, Untoten-Begleitschaden 8 → 10 %, Schutz 5/10 → 7/12 %.\n';
s+='* Nordmänner: Schwertschaden +3 → +4 %, Durchbruchbonus bleibt 1 Gunst, verwundete Truppen +8 → +9 % Schaden und +10/20 → +12/22 % Angriffstempo.\n';
s+='* Japaner: Laufbonus +6/9 → +10/13 %, Kavallerie +18 → +22 %, Kreaturenrabatt 25 → 30 % (Kitsune bleibt 64), Kitsune 126 → 137 Leben, +20 % beim ersten Treffer der Schwertkämpfer, Speerkämpfer und Bogenschützen; +8 % gegen geblendete, betäubte, verlangsamte oder gefesselte Ziele (nicht kumulativ).\n';
s+='* Azteken: Bonus pro Kill 0,9 → 1,2 Gunst, Heilung 8 → 10 %, Kreaturenlebensraub 15 → 19 % (Ausbau bleibt 38 %).\n';
s+='* Kelten: Bogenschützentreffer +7 → +5 %, Rabatt auf Gunstwege 20 → 10 %, Púca-Ausweichen 30/35 → 25/30 %.\n';
s+='\nReproduzierbar: node strategy-lab.cjs full results.json 8 engine.js 101 1. Die übrigen Modi sind control, unit, paths, late, elite, mirror.\n';
fs.writeFileSync('BALANCE-v18.md',s);
