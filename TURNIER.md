# Mythology War · Vergleich der Strategien

In dieser Version hält der Pouākai im Flug die Front für zwei Sekunden. Die KI bewertet gegnerische Häufungen, die verbleibende Produktionszeit und die Partner auf jeder Linie. Die Simulation läuft mit denselben Werten wie das Spiel. Die Varianten aus den Einzeltests existieren nur im Arbeitsspeicher des Testprozesses.

## Daten

Die Datei turnier.csv enthält zwei Zeilen pro Spiel. Die Anzahl der Durchbrüche zählt regulär produzierte Einheiten. Die zehn letzten Spalten entsprechen den Karten von 1 bis 0. Zeitangaben sind Spielsekunden.

| Modus | Partien | Pro Paarung | Auswahl |
| --- | ---: | ---: | --- |
| hard | 896 | 32 | Schwere KI wählt frei |
| normal | 224 | 8 | Normale KI wählt frei |
| focus | 896 | 32 | Schwere KI mit vorgegebenem Forschungs- und Produktionsschwerpunkt |

Alle 28 Paarungen spielen mit Seitenwechsel. Im Fokustest treffen alle 16 Kombinationen der vier Kreaturen gegeneinander an. Die KI hat dieselben Kosten und Freischaltungen wie im normalen Spiel. Der Schwerpunkt garantiert keinen Einsatz. Der Gunstweg ist dort ebenfalls vorgegeben, ausser bei den Indern. Diese Partien separat auswerten. Die Siegquote einer Strategie enthält den Einfluss von Gunstweg, Gegner und Team. Eine geringe Quote ist kein isolierter Nachweis geringer Kampfkraft.

Die Datei vergleich.csv zeigt pro Variante 56 weitere Spiele mit jeweils einem Eingriff. Die reguläre Spalte greift auf die gleichen Startwerte aus Runde 0, 4, 8 und 12 der schweren KI zurück. Folgeentscheidungen, Laufzeiten und verbrauchte Zufallszahlen dürfen nach dem Eingriff abweichen. Ergebnisse nach 25 Minuten ohne Sieger sind Zeitlimits. Seitenwechsel mit gleichem Startwert sind keine unabhängigen Beobachtungen.

## Wiederholung mit Node 24

Alle Befehle im Repository ausführen. Die erste Schleife verteilt die 2'016 Partien auf acht Prozesse. Alternativ genügt ein einzelner Aufruf von node tournament.cjs ohne Argumente. Die Simulation protokolliert Käufe, Produktionsfolgen und Fähigkeiten mit 20 Ticks pro Sekunde. Für die Paarstatistik zählt pro Sekunde jedes Paar regulärer Einheiten auf derselben Linie bis Abstand 200. Die Schadensmatrix erfasst zugeordnete Treffer zwischen regulären Einheiten.

```sh
for i in 0 1 2 3 4 5 6 7; do
  node tournament.cjs "$i" 8 > "partien-$i.jsonl" &
done
wait
for i in 0 1 2 3 4 5 6 7 8 9; do
  node isolate.cjs "$i" > "vergleich-$i.csv"
done
git show 2c92e6b9ea413394b1cff3b979441df737d2ca3a:engine.js > /tmp/mythologywar-bot.js
node ai-duel.cjs /tmp/mythologywar-bot.js > ki-duelle.csv
node test.cjs
```

Die separaten 192 KI-Duelle vergleichen die vorherige und die neue KI unter identischen Kampfregeln mit demselben Volk. Spalten sind Volk, Startindex, neue Seite, Spielzeit, Ergebnis aus Sicht der neuen KI (1, 0 oder −1), dann beide Produktionslisten. Die Völker sind ab 0 in Menüfolge nummeriert. Der alte Trainingslauf in KI-Tests.md ist historisch und gehört zum vorherigen Commit.
