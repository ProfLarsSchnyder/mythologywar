# Mythology War

Griechen und Ägypter im Echtzeitduell gegen die KI. Die Partie läuft im Browser, ohne Konto oder externe Dienste.

[Direkt im Browser spielen](https://proflarsschnyder.github.io/mythologywar/)

Für eine lokale Partie das Repository herunterladen und die Datei `index.html` im Browser öffnen. Für die Entwicklung im Quellordner mit `python -m http.server 8000` starten und die Adresse http://localhost:8000 aufrufen.

## Bedienung

* W und S oder die Pfeiltasten wählen eine der sieben Linien. Ein Klick auf das Feld funktioniert ebenfalls.
* 1 bis 9 und 0 wählen den Truppentyp. Beim Wechsel bleiben die verstrichenen Sekunden erhalten. Reicht die Zeit für die neue Einheit bereits aus, erscheint nur eine Einheit und die Produktion beginnt wieder bei null.
* U öffnet das pausierte Upgrade-Menü. Q und E aktivieren die Kräfte des Gottes.
* Esc schliesst ein Menü oder pausiert das Spiel.

Jeder Durchbruch verschiebt die Frontanzeige. Wer sie auf 100 % bringt, gewinnt. Nach 12 Minuten zählen alle Durchbrüche doppelt.

## Tests

Mit `node test.cjs` lassen sich die Produktionszeiten und freien Laufzeiten aller Einheiten, die beiden Grenzen für legendäre Upgrades sowie zwei Belastungstests prüfen. Die Grafiken sind am Ende der HTML-Datei eingebettet.