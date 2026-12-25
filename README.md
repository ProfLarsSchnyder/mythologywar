# Mythology War

Griechen, Ägypter, Nordmänner, Japaner, Azteken und Kelten im Echtzeitduell gegen die KI. Die Partie läuft im Browser, ohne Konto oder externe Dienste.

[Direkt im Browser spielen](https://proflarsschnyder.github.io/mythologywar/)

Für eine lokale Partie das Repository herunterladen und die Datei `index.html` im Browser öffnen. Für die Entwicklung im Quellordner mit `python -m http.server 8000` starten und die Adresse http://localhost:8000 aufrufen.

## Bedienung

* W und S oder die Pfeiltasten wählen eine der sieben Linien. Ein Klick auf das Feld funktioniert ebenfalls.
* 1 bis 9 und 0 wählen den Truppentyp. Beim Wechsel bleiben die verstrichenen Sekunden erhalten. Reicht die Zeit für die neue Einheit bereits aus, erscheint nur eine Einheit und die Produktion beginnt wieder bei null.
* U öffnet das pausierte Upgrade-Menü. Q und E aktivieren die Kräfte des Gottes.
* G öffnet die Gunstwege. Der erste bestätigte Kauf legt den Weg für die laufende Partie fest. Jeder Weg hat drei Stufen.
* Esc schliesst ein Menü oder pausiert das Spiel.

Jeder Durchbruch verschiebt die Frontanzeige. Wer sie auf 100 % bringt, gewinnt. Nach 6 Minuten zählen alle Durchbrüche doppelt.

## Einheiten und Gunst

Die sechs Basistypen verwenden gemeinsame Werte. Unterschiede ergeben sich durch Volksboni, Götter und erworbene Verbesserungen. Jedes Volk hat vier eigene Kreaturen mit besonderen Fähigkeiten ab Freischaltung. Je nach Kreatur dauert die Produktion 4,5 bis 15 Sekunden. Lauftempo und Produktionszeit sind voneinander unabhängig. Schwere Infanterie verursacht 35 % mehr Schaden gegen Kreaturen.

Jede der vier Stufen verbessert die Fähigkeiten der Einheit im Kampf. Zusätzlich steigen Leben, Schaden, Angriffe pro Sekunde, Lauftempo und Reichweite insgesamt um 4, 10, 18 und 28 Prozent. Nahschutz, Fernschutz und Durchbruchspunkte bleiben bei allen vier Upgrades unverändert. Die Boni sind bereits in den angezeigten Werten enthalten. Die Produktionsdauer bleibt unverändert.

Reguläre Abschüsse bringen 3 Gunst, Kreaturen 7. Beschworene Einheiten geben keine Abschussprämie und erzielen keine Durchbrüche. Der Tempel bringt je Stufe 0,25 Gunst pro Sekunde, Tribut 5 pro Durchbruch und Opfergabe 2 pro Abschuss. Ein Ausbau kostet 60, 90 und 120 Gunst, bei den Kelten jeweils 20 % weniger.

Im Göttermenü kannst du die passive Fähigkeit, die aktive Fähigkeit und die ultimative Kraft getrennt ausbauen. Die ultimative Kraft muss vor dem ersten Gebrauch freigeschaltet werden.

## Völker und Konter

Die Völker sind freie Spielinterpretationen ihrer Sagenwelt. Jedes hat einen eigenen Effekt ab Stufe I bei einer Basiseinheit. In der Völkerübersicht finden sich die Boni, die Stärken und ein Gegenmittel.

| Volk | Stufe I | Spielweise |
| --- | --- | --- |
| Griechen | Hoplit | Die Phalanx hält länger, wenn eine zweite Einheit in der Nähe ist. Medusa hält einzelne Angreifer auf. |
| Ägypter | Nubischer Bogenschütze | Mumien und beschworene Kämpfer decken die Schützen. Jeder dritte Pfeil erhält einen zweiten Schuss, wenn ein solcher Verbündeter vor dem Ziel steht. |
| Nordmänner | Wikinger | Der erste Fall unter 40 % Leben löst einen sofortigen Angriff aus, sobald ein Ziel in Reichweite ist. Walküren heilen die Front. |
| Japaner | Samurai-Reiter | Ein erfolgreicher Ansturm entfernt Gift und Verlangsamung. Kitsune lenken Angriffe ab und Kappa ziehen Fernkämpfer heran. |
| Azteken | Adlerkrieger | Der Opferritus heilt Adlerkrieger auf der Linie. Blutsonne stärkt die eigenen Reihen, auch nachrückende Truppen. |
| Kelten | Waldläufer | Pfeile treffen gefesselte und betäubte Gegner härter. Ein Baumgeist hält Ziele fest, die Banshee schafft Abstand. |

## Tests

`node test.cjs` prüft Produktion, Laufzeiten, 1’200 Wechsel, Überholmanöver, Treffer, Durchbrüche, alle 240 Stufen, Gunst, göttliche Kräfte und grosse Gefechte.

`node balance.cjs 36 402 1` spielt alle 15 Paarungen je 36 Mal in beiden Richtungen, insgesamt 1’080 Partien. Jede Rückrunde startet mit demselben Zufallswert und vertauschten Seiten. Die Gunstwege bleiben beim jeweiligen Volk. Je neun Runden durchlaufen alle Kombinationen der drei Wege.

Der erste Parameter ist die Anzahl der Wiederholungen, der zweite der Startwert. Der dritte wählt 0 für leicht, 1 für normal oder 2 für schwer. Nach 30 simulierten Minuten noch offene Partien werden separat ausgewiesen. Im Spiel selbst gibt es keine Zeitgrenze.

`node balance.cjs 12 402 3` prüft in 360 Duellen die späten Ausbaustufen. Alle Einheiten starten mindestens auf Stufe II. Die legendären Basiseinheiten und Kreaturen wechseln von Runde zu Runde. Alle drei Götterkräfte sind ausgebaut. Weitere Käufe sind in diesem Test deaktiviert.

## Simulationen

Die Tabelle zeigt die Siegquote pro Volk. In jeder Paarung wechseln beide Völker die Seite. Die normal gestarteten Partien beginnen mit denselben Ressourcen wie gegen einen Menschen. Im separaten Test der Ausbaustufen starten beide Seiten mit allen Kreaturen und verstärkten Götterkräften.

| Volk | Normal | Schwer | Ausbaustufen |
| --- | ---: | ---: | ---: |
| Griechen | 53,6 % | 45,6 % | 53,3 % |
| Ägypter | 50,0 % | 51,1 % | 55,8 % |
| Nordmänner | 44,4 % | 51,7 % | 52,5 % |
| Japaner | 49,2 % | 53,9 % | 55,0 % |
| Azteken | 50,0 % | 44,4 % | 43,3 % |
| Kelten | 52,8 % | 53,3 % | 40,0 % |

### Normal

1080 Partien, davon 0 nach 30 Minuten offen. Median der Spielzeit 378 Sekunden.

| Siege der Zeile gegen | Griechen | Ägypter | Nordmänner | Japaner | Azteken | Kelten |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Griechen | · | 58,3 % | 50,0 % | 63,9 % | 55,6 % | 40,3 % |
| Ägypter | 41,7 % | · | 62,5 % | 51,4 % | 50,0 % | 44,4 % |
| Nordmänner | 50,0 % | 37,5 % | · | 40,3 % | 55,6 % | 38,9 % |
| Japaner | 36,1 % | 48,6 % | 59,7 % | · | 48,6 % | 52,8 % |
| Azteken | 44,4 % | 50,0 % | 44,4 % | 51,4 % | · | 59,7 % |
| Kelten | 59,7 % | 55,6 % | 61,1 % | 47,2 % | 40,3 % | · |

### Schwer

540 Partien, davon 0 nach 30 Minuten offen. Median der Spielzeit 352 Sekunden.

| Siege der Zeile gegen | Griechen | Ägypter | Nordmänner | Japaner | Azteken | Kelten |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Griechen | · | 58,3 % | 44,4 % | 36,1 % | 50,0 % | 38,9 % |
| Ägypter | 41,7 % | · | 55,6 % | 52,8 % | 55,6 % | 50,0 % |
| Nordmänner | 55,6 % | 44,4 % | · | 44,4 % | 69,4 % | 44,4 % |
| Japaner | 63,9 % | 47,2 % | 55,6 % | · | 47,2 % | 55,6 % |
| Azteken | 50,0 % | 44,4 % | 30,6 % | 52,8 % | · | 44,4 % |
| Kelten | 61,1 % | 50,0 % | 55,6 % | 44,4 % | 55,6 % | · |

### Ausbaustufen

360 Partien, davon 0 nach 30 Minuten offen. Median der Spielzeit 254 Sekunden.

| Siege der Zeile gegen | Griechen | Ägypter | Nordmänner | Japaner | Azteken | Kelten |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Griechen | · | 54,2 % | 54,2 % | 54,2 % | 50,0 % | 54,2 % |
| Ägypter | 45,8 % | · | 50,0 % | 50,0 % | 66,7 % | 66,7 % |
| Nordmänner | 45,8 % | 50,0 % | · | 62,5 % | 62,5 % | 41,7 % |
| Japaner | 45,8 % | 50,0 % | 37,5 % | · | 62,5 % | 79,2 % |
| Azteken | 50,0 % | 33,3 % | 37,5 % | 37,5 % | · | 58,3 % |
| Kelten | 45,8 % | 33,3 % | 58,3 % | 20,8 % | 41,7 % | · |

Einzelne Paarungen haben kleinere Stichproben als die Gesamtquoten. Die KI kann andere Strategien bevorzugen als menschliche Spieler. Ergebnisse sind keine Prognose für einzelne Duelle.
