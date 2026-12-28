# KI-Vergleich

Die CSV enthält 732 Partien mit 20 Minuten Zeitlimit. Nur +50 und −50 sind Siege und Niederlagen. Die Produktionszahlen beziehen sich auf die erste Mannschaft, in Kartenreihenfolge. Völker von 0 bis 7 sind Griechen, Ägypter, Nordmänner, Japaner, Azteken, Kelten, Māori und Inder. Seite 0 spielt links.

- train und run sind zwei Suchrunden mit je vier Varianten. Die ersten Varianten sind verworfen. Gespiegelte Spiele können identisch verlaufen.
- valid und league prüfen die erste Auswahl. retry prüft andere Schwerpunkte für Azteken und Kelten.
- check und cup prüfen die endgültige Auswahl mit neuen Seeds. check vergleicht mit dem Vorgänger bei identischem Volk. cup vergleicht alle Völker unter der neuen KI. Vier Spiele je Paarung sind eine kleine Stichprobe.

Die beiden letzten Reihen lassen sich ab dem Commit mit diesem Dokument so wiederholen, jeweils mit Node 24.

```sh
git show f5ab3c2902a7a2eb401a14444a62c8453c78840c:engine.js > /tmp/mythologywar-previous.js
for i in 0 1 2 3 4 5 6 7; do
  node train.cjs /tmp/mythologywar-previous.js "$i" valid 17478
  node train.cjs /tmp/mythologywar-previous.js "$i" league 21621
done
```
