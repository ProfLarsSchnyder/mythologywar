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

Die sechs Basistypen verwenden gemeinsame Werte. Unterschiede ergeben sich durch Volksboni, Götter und erworbene Verbesserungen. Jedes Volk hat vier eigene Kreaturen mit besonderen Fähigkeiten ab Freischaltung. Je nach Kreatur dauert die Produktion 4,5 bis 16 Sekunden. Lauftempo und Produktionszeit sind voneinander unabhängig. Schwere Infanterie verursacht 35 % mehr Schaden gegen Kreaturen.

Jede der vier Stufen verbessert die Fähigkeiten der Einheit im Kampf. Zusätzlich steigen Leben, Schaden, Angriffe pro Sekunde, Lauftempo und Reichweite insgesamt um 4, 10, 18 und 28 Prozent. Beide Schutzwerte erhalten 1, 2,5, 4,5 und 7 Prozentpunkte. Durchbrüche bringen je nach Stufe 0,2, 0,5, 0,9 und 1,4 zusätzliche Punkte. Die Boni sind bereits in den angezeigten Werten enthalten. Die Produktionsdauer bleibt unverändert.

Reguläre Abschüsse bringen 3 Gunst, Kreaturen 7. Beschworene Einheiten geben keine Abschussprämie und erzielen keine Durchbrüche. Der Tempel bringt je Stufe 0,25 Gunst pro Sekunde, Tribut 10 pro Durchbruch und Opfergabe 2 pro Abschuss. Ein Ausbau kostet 60, 90 und 120 Gunst, bei den Kelten jeweils 20 % weniger.

Im Göttermenü kannst du die passive Fähigkeit, die aktive Fähigkeit und die ultimative Kraft getrennt ausbauen. Die ultimative Kraft muss vor dem ersten Gebrauch freigeschaltet werden.

## Tests

`node test.cjs` prüft Produktion, Laufzeiten, 1’200 Wechsel, Überholmanöver, Treffer, Durchbrüche, alle 240 Stufen, Gunst, göttliche Kräfte und grosse Gefechte.

`node balance.cjs 18 58 1` simuliert 540 Partien. Die Parameter bestimmen die Zahl der Wiederholungen je geordneter Paarung, den Startwert für die Zufallsfolgen und die Schwierigkeit (0 leicht, 1 normal, 2 schwer). Die Völker spielen auf beiden Seiten mit rotierenden, jeweils unterschiedlichen Gunstwegen. Nach 30 simulierten Minuten noch offene Duelle zählen separat. Im Spiel selbst gibt es keine Zeitgrenze.
