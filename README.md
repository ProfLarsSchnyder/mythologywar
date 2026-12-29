# Mythology War

[Im Browser spielen](https://proflarsschnyder.github.io/mythologywar/)

Im Hauptmenü startet **Einzelspieler** die Völkerwahl für eine Partie gegen die KI. Unter **KI gegen KI** lassen sich beide Schwierigkeitsgrade getrennt wählen und das Duell mit bis zu achtfacher Geschwindigkeit beobachten. Multiplayer und Kampagne sind in Planung.

Zur Wahl stehen Griechen, Ägypter, Nordmänner, Japaner, Azteken, Kelten, Māori und Inder. Jedes Volk hat sechs Basiseinheiten, vier Kreaturen und einen Gott. Die Völkerwahl zeigt die jeweiligen Werte, Boni und Fähigkeiten.

## Steuerung

* W, S, Pfeiltasten oder ein Klick wählen eine der sieben Linien.
* 1 bis 9 und 0 wechseln die laufende Produktion. Bereits verstrichene Zeit bleibt erhalten.
* U öffnet Upgrades, G die Gunstwege und B die Gegnerübersicht. Die Schlacht pausiert während der Menüauswahl.
* Q und E aktivieren die Götterkräfte. Die ultimative Kraft muss zuerst freigeschaltet werden.
* Esc schliesst ein Menü, pausiert die Schlacht oder führt von der Völkerwahl zum Hauptmenü.

Wer den Durchbruchsbalken auf 100 % bringt, gewinnt. Ab Minute 10 zählen reguläre Durchbrüche doppelt, ab Minute 20 dreifach. Danach steigt der Faktor alle fünf Minuten um eins.

## Lokal spielen und entwickeln

Die index.html kann direkt im Browser geöffnet werden. Für die wechselnden Titelbilder den Ordner titles daneben behalten. Alternativ im Projektordner `python -m http.server 8000` starten und http://localhost:8000 aufrufen.

Die Quelldateien sind layout, engine.js, ui.js und draw.js. Nach Änderungen im Projektordner ausführen:

```sh
node build.cjs
node test.cjs
```

Die vorhandene index.html vor dem Build behalten, da sie einen Teil der Originalgrafiken enthält. Der Build kombiniert die Quellen mit diesen Grafiken. Die Tests prüfen die eingebettete Engine, unter anderem alle acht Völker, Einheitenstufen, Götterkräfte und gespiegelte Duelle.

Ältere Balanceberichte und Simulationen dokumentieren frühere Spielstände. Die aktuellen Spielwerte stehen in engine.js.

[Frühere Dokumentation mit Simulationsergebnissen für sechs Völker](docs/README-historisch.md)
