# Mythology War, Balance v18

## Methodik

Insgesamt 32’910 simulierte Partien, davon 8’880 mit der veröffentlichten Version G (702,2 simulierte Spielstunden). Enthalten sind 5’940 Kalibrierungspartien, 4’320 Referenzpartien, 13’770 vertiefte Partien mit Variante F und 8’880 abschliessende Partien mit G. 240 frühe F-Spiegeltests wiederholten 120 Seeds; die 720 zusätzlichen F-Spiegeltests und 240 G-Spiegeltests nutzen unabhängige Seeds.

Sieben Balancevarianten; A–F wurden in 5’940 Kalibrierungspartien geprüft. Variante F wurde vertieft getestet, dann wurde Variante G mit zwei gezielten Änderungen ausgewählt. Referenz: v17, 4’320 Partien im identischen Strategieraster und mit denselben Zufallsfolgen wie der v18-Haupttest. Die zusätzliche Release-Matrix und adaptive Kontrollpartien nutzen unabhängige Seeds. Festes echtes Spiel-Zeitintervall, vollständige Sieben-Linien-Partien, beide Seiten, 15-Minuten-Grenze, Unentschieden zählen als halber Sieg. Keine menschlichen Spielerdaten.

| Testserie | Partien | Regulär beendet | Simulierte Stunden | Median (Minuten) |
|---|---:|---:|---:|---:|
| baseline | 4320 | 4308 | 341.3 | 4.35 |
| full | 4320 | 4309 | 346 | 4.43 |
| release | 690 | 687 | 55.5 | 4.49 |
| control | 1200 | 1197 | 105.9 | 4.97 |
| unit | 1200 | 1197 | 96.8 | 4.37 |
| paths | 270 | 269 | 23.3 | 4.61 |
| late | 480 | 480 | 25.9 | 2.86 |
| elite | 480 | 480 | 28.2 | 2.93 |
| mirror | 240 | 238 | 20.6 | 4.83 |

## Winrates

| Volk | v17 gleiche Seeds | Variante F gleiche Seeds | v18 alle Strategien | Adaptiv | Einheitenfokus | Gunstwege | Spätstart | Maximalstufen |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Griechen | 57,4 % | 48,0 % | 47,6 % | 49,4 % | 49,0 % | 43,3 % | 54,4 % | 35,6 % |
| Ägypter | 51,3 % | 52,9 % | 52,1 % | 51,1 % | 49,1 % | 59,4 % | 35,0 % | 42,5 % |
| Nordmänner | 54,1 % | 56,4 % | 55,1 % | 45,9 % | 51,2 % | 54,4 % | 49,4 % | 57,5 % |
| Japaner | 40,7 % | 43,6 % | 47,4 % | 57,8 % | 51,4 % | 46,7 % | 60,0 % | 66,9 % |
| Azteken | 42,5 % | 47,4 % | 47,4 % | 46,9 % | 50,2 % | 39,4 % | 58,1 % | 56,3 % |
| Kelten | 53,9 % | 51,6 % | 50,3 % | 49,0 % | 49,0 % | 56,7 % | 43,1 % | 41,3 % |

Die künstlichen Spätstarts und die Einheitenfokus-Szenarien sind separat ausgewertet und fliessen nicht in die Hauptwinrate ein.

## Alle Paarungen (Haupttest)

| Volk | Griechen | Ägypter | Nordmänner | Japaner | Azteken | Kelten |
|---|---:|---:|---:|---:|---:|---:|
| Griechen | — | 50,0 % | 42,2 % | 50,3 % | 52,4 % | 43,2 % |
| Ägypter | 50,0 % | — | 49,7 % | 55,0 % | 53,8 % | 52,1 % |
| Nordmänner | 57,8 % | 50,3 % | — | 54,3 % | 57,8 % | 55,0 % |
| Japaner | 49,7 % | 45,0 % | 45,7 % | — | 43,6 % | 53,3 % |
| Azteken | 47,6 % | 46,2 % | 42,2 % | 56,4 % | — | 44,6 % |
| Kelten | 56,8 % | 47,9 % | 45,0 % | 46,7 % | 55,4 % | — |

## Einheitenfokus (20 Partien pro Einheit gegen adaptive KI)

Die Winrate misst eine Strategie mit Haupt- und Unterstützungstruppen gegen eine adaptive KI, keine isolierte Kampfstärke. Die kleine Stichprobe und unterschiedliche Freischaltzeit begrenzen ihre Aussagekraft. Mehr Daten zu Nutzung, Produktion, Abschüssen und Durchbrüchen stehen in v18-balance-report.json.

### Griechen

| Einheit | Fokus-Winrate | Ø produziert |
|---|---:|---:|
| Myrmidone | 60,0 % | 51.1 |
| Hoplit | 5,0 % | 18.3 |
| Kretischer Bogenschütze | 85,0 % | 21.9 |
| Olympischer Läufer | 42,5 % | 18.7 |
| Hetairoi | 55,0 % | 16.5 |
| Spartaner | 30,0 % | 9.4 |
| Minotaurus | 40,0 % | 10 |
| Medusa | 25,0 % | 11.6 |
| Zyklop | 40,0 % | 7.3 |
| Hydra | 45,0 % | 4.7 |

### Ägypter

| Einheit | Fokus-Winrate | Ø produziert |
|---|---:|---:|
| Chepeschkrieger | 50,0 % | 51.3 |
| Nilwache | 5,0 % | 16.1 |
| Nubischer Bogenschütze | 80,0 % | 16.7 |
| Grabräuber | 25,0 % | 17.1 |
| Streitwagen | 80,0 % | 20.8 |
| Pharaonenwache | 35,0 % | 8.7 |
| Mumie | 5,0 % | 19.9 |
| Selkets Wächter | 45,0 % | 9.6 |
| Anubiskrieger | 35,0 % | 7.7 |
| Sphinx | 35,0 % | 7.7 |

### Nordmänner

| Einheit | Fokus-Winrate | Ø produziert |
|---|---:|---:|
| Wikinger | 85,0 % | 44.8 |
| Speerwache | 0,0 % | 17.4 |
| Nordischer Jäger | 60,0 % | 22 |
| Räuber | 35,0 % | 16.9 |
| Nordischer Reiter | 47,5 % | 21.2 |
| Berserker | 15,0 % | 9.5 |
| Troll | 45,0 % | 9.2 |
| Walküre | 45,0 % | 8.4 |
| Frostriese | 35,0 % | 7 |
| Fenrir | 45,0 % | 6.6 |

### Japaner

| Einheit | Fokus-Winrate | Ø produziert |
|---|---:|---:|
| Samurai | 45,0 % | 64.5 |
| Yari-Ashigaru | 0,0 % | 18 |
| Yumi-Schütze | 60,0 % | 19.1 |
| Shinobi | 17,5 % | 16.8 |
| Samurai-Reiter | 60,0 % | 17.2 |
| Kanabō-Krieger | 25,0 % | 8.7 |
| Kappa | 90,0 % | 16.8 |
| Kitsune | 40,0 % | 9.9 |
| Oni | 30,0 % | 9.4 |
| Ryū | 40,0 % | 5.2 |

### Azteken

| Einheit | Fokus-Winrate | Ø produziert |
|---|---:|---:|
| Macuahuitl-Krieger | 40,0 % | 46.4 |
| Tempelwache | 0,0 % | 14.8 |
| Dschungelschütze | 70,0 % | 17.9 |
| Goldjäger | 10,0 % | 18.5 |
| Jaguarläufer | 55,0 % | 16.7 |
| Adlerkrieger | 55,0 % | 10.2 |
| Ahuizotl | 60,0 % | 13.2 |
| Tzitzimitl | 45,0 % | 9 |
| Tzinacantli | 55,0 % | 11.6 |
| Quetzalcoatl | 35,0 % | 4.9 |

### Kelten

| Einheit | Fokus-Winrate | Ø produziert |
|---|---:|---:|
| Clan-Krieger | 65,0 % | 49 |
| Stammeswache | 0,0 % | 19.6 |
| Waldläufer | 85,0 % | 19.2 |
| Kundschafter | 20,0 % | 18.4 |
| Clan-Reiter | 55,0 % | 15.8 |
| Clanwächter | 35,0 % | 9.7 |
| Púca | 20,0 % | 18.6 |
| Banshee | 35,0 % | 7.4 |
| Dullahan | 35,0 % | 9.6 |
| Baumgeist | 30,0 % | 3.8 |

## Änderungen

* Griechen: Speerleben 15 → 12 %, Rabatt 12 → 9 %, Formationstreffer 4 → 3 %, Formationsschutz 8/12 → 7/11 %, Hoplitenbonus 10 → 8 %, Minotaurus 8 → 9 s.
* Ägypter: Grundeinkommen +16 → +20 %, Untoten-Begleitschaden 8 → 10 %, Schutz 5/10 → 7/12 %.
* Nordmänner: Schwertschaden +3 → +4 %, Durchbruchbonus bleibt 1 Gunst, verwundete Truppen +8 → +9 % Schaden und +10/20 → +12/22 % Angriffstempo.
* Japaner: Laufbonus +6/9 → +10/13 %, Kavallerie +18 → +22 %, Kreaturenrabatt 25 → 30 % (Kitsune bleibt 64), Kitsune 126 → 137 Leben, +20 % beim ersten Treffer der Schwertkämpfer, Speerkämpfer und Bogenschützen; +8 % gegen geblendete, betäubte, verlangsamte oder gefesselte Ziele (nicht kumulativ).
* Azteken: Bonus pro Kill 0,9 → 1,2 Gunst, Heilung 8 → 10 %, Kreaturenlebensraub 15 → 19 % (Ausbau bleibt 38 %).
* Kelten: Bogenschützentreffer +7 → +5 %, Rabatt auf Gunstwege 20 → 10 %, Púca-Ausweichen 30/35 → 25/30 %.

Reproduzierbar: node strategy-lab.cjs full results.json 8 engine.js 101 1. Die übrigen Modi sind control, unit, paths, late, elite, mirror.
