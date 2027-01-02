# Mythology War

[Im Browser spielen](https://proflarsschnyder.github.io/mythologywar/)

Im Hauptmenü startet **Einzelspieler** die Völkerwahl für eine Partie gegen die KI. Unter **KI gegen KI** lassen sich beide Schwierigkeitsgrade getrennt wählen und das Duell mit bis zu achtfacher Geschwindigkeit beobachten. Die Kampagne ist in Planung.

## Statistik

Unter **Statistik** findest du deine abgeschlossenen Partien gegen die KI und online. Du kannst die Bilanz nach Modus filtern und die gefilterten Spiele als CSV exportieren. Die Ergebnisse bleiben in diesem Browserprofil auf diesem Gerät, auch wenn du den Spielernamen änderst. Das Löschen der Websitedaten entfernt die Statistik. Abbrüche und KI gegen KI zählen nicht.

## Multiplayer

Öffne **Multiplayer**, gib deinen Spielernamen ein und erstelle einen Raum. Dein Name wird lokal im Browser gespeichert. Dein Gegenüber wählt in der Lobby **Beitreten**. Die Räume sind für alle in der Lobby sichtbar und haben keinen Einladungscode. Über **Völker ansehen** kannst du Einheiten, Gott und Boni aller neun Völker prüfen. Beide wählen ihr Volk oder Zufall und drücken **Bereit**. Erst wenn der Gastgeber **Starten** wählt, beginnt der Countdown. Die Auslosung erfolgt für jede Seite unabhängig, auch zweimal dasselbe Volk ist möglich. Für einen Test am selben Gerät verwende ein normales und ein privates Browserfenster.

Beide spielen von links. Menüs unterbrechen das Duell nicht. Über Esc kann ein Spieler eine Pause anfragen, der andere bestätigt sie. Lass beide Spielfenster während der Partie geöffnet und im Vordergrund. Bei einem längeren Verbindungsabbruch endet die Partie.

Der Gastgeber berechnet die Partie. Supabase vermittelt die anonyme Anmeldung, die Lobby und einen privaten Realtime-Kanal pro Duell. Beim nächsten Lobby- oder Raumzugriff werden Räume nach 90 Sekunden ohne Lebenszeichen eines Spielers oder nach 10 Minuten ohne Gegner entfernt. Für ein eigenes Projekt anonyme Anmeldung aktivieren, supabase/rooms.sql ausführen und in multiplayer.js Projekt-URL und öffentlichen Publishable Key setzen. Das mitgelieferte Supabase SDK wird nur im Multiplayer geladen.

Zur Wahl stehen Griechen, Ägypter, Nordmänner, Japaner, Azteken, Kelten, Māori, Inder und Sumerer. Jedes Volk hat sechs Basiseinheiten, vier Kreaturen und einen Gott. Die Völkerwahl zeigt die jeweiligen Werte, Boni und Fähigkeiten.

## Sumerer

Der erste reguläre Durchbruch je Linie öffnet ein Tor und bringt 5 zusätzliche Gunst. Nach sieben Toren lässt sich Inanna über die elfte Karte oder die Taste I ausbilden. Sie kann nur einmal gleichzeitig auf dem Feld stehen. Drei natürliche Seelen erlauben ihr eine einmalige Rückkehr.

Galla verteilt Seelen, Lamassu schützt die Front, Humbaba verwandelt sich und Gilgamesch ruft Geister. Q erzeugt goldene Seelen und Schilde. E ruft je offenem Tor einen Wächter, der die Gegner von hinten verfolgt.

Auf Schwer stehen für die bisherigen acht Völker auch Formation, Horizont und Horizont II zur Wahl. Für die Sumerer spielt vorerst die regelbasierte KI Uruk auf der gewählten Schwierigkeit.

## Steuerung

* Ein blauer Schild zeigt abgefangene Treffer, ein Nachbild zeigt Ausweichen und goldene Funken zeigen Bonustreffer. Der Ring um ein Mal zeigt seine Restzeit.
* W, S, Pfeiltasten oder ein Klick wählen eine der sieben Linien.
* 1 bis 9 und 0 wechseln die laufende Produktion. Bereits verstrichene Zeit bleibt erhalten.
* U öffnet Upgrades, G die Gunstwege und B die Gegnerübersicht. Die Schlacht pausiert während der Menüauswahl.
* Q und E aktivieren die Götterkräfte. Die ultimative Kraft muss zuerst freigeschaltet werden.
* Esc schliesst ein Menü, pausiert die Schlacht oder führt von der Völkerwahl zum Hauptmenü.

Wer den Durchbruchsbalken auf 100 % bringt, gewinnt. Bis 5:00 zählen reguläre Durchbrüche zu 60 %, danach zu 100 %. Ab Minute 10 zählen reguläre Durchbrüche doppelt, ab Minute 20 dreifach. Danach steigt der Faktor alle fünf Minuten um eins.

## Lokal spielen und entwickeln

Die index.html kann direkt im Browser geöffnet werden. Für die wechselnden Titelbilder den Ordner titles daneben behalten. Alternativ im Projektordner `python -m http.server 8000` starten und http://localhost:8000 aufrufen.

Die Quelldateien sind layout, engine.js, ai-versions.js, ui.js, draw.js, multiplayer.js, statistics.js und combat-view.js. Nach Änderungen im Projektordner ausführen:

```sh
node build.cjs
node test.cjs
node movement-test.cjs
node combat-view-test.cjs
node multiplayer-test.cjs
node statistics-test.cjs
node specials-test.cjs
node sumer-test.cjs
```

Die vorhandene index.html vor dem Build behalten, da sie einen Teil der Originalgrafiken enthält. Der Build kombiniert die Quellen mit diesen Grafiken. Die Tests prüfen die eingebettete Engine, unter anderem alle neun Völker, Einheitenstufen, Götterkräfte und gespiegelte Duelle.

Ältere Balanceberichte und Simulationen dokumentieren frühere Spielstände. Die aktuellen Spielwerte stehen in engine.js.

[Frühere Dokumentation mit Simulationsergebnissen für sechs Völker](docs/README-historisch.md)
