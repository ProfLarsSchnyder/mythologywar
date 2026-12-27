# Mythology War · KI und Spieltests

Vergleich mit 5d682cb. Die Einheitenwerte, Produktionszeiten und Kosten blieben unverändert.

## Direkter Vergleich

In 384 Partien spielten die neue und die bisherige KI mit identischem Volk, gleicher Schwierigkeit und wechselnden Startseiten. Beide verwendeten dieselben Kampfregeln und erhielten gleich viel Startgunst. Die neue KI gewann 340 Partien, auf Normal 172 von 192 und auf Schwer 168 von 192. Der Test misst die Spielstärke gegen die vorherige KI. Er sagt wenig über die Schwierigkeit für Menschen aus.

Die KI prüft, ob ein Verteidiger den Gegner noch abfangen kann. Ein Verbündeter, der bereits am Angreifer vorbeigelaufen ist, schützt die Linie nicht. Die KI berücksichtigt die verbleibende Bauzeit, offene Linien, Gegenangriffe und das Sonnenportal. Sie investiert gezielter in ihren gewählten Einheitentyp. Die Nordmänner eröffnen öfter mit Trollen und können später Walküren zur Unterstützung holen.

## Alle gegen alle

15 Paarungen mit je 80 Partien, je zur Hälfte Normal und Schwer. Jede Startseite kam gleich häufig vor. Pro Volk wurden 400 Partien gewertet. Die beiden Testserien mit 720 und 480 Partien verwendeten unterschiedliche Zufallsfolgen. Nach der letzten Anpassung der nordischen Eröffnung wurden alle 400 betroffenen Partien und deren 64 direkte Vergleiche erneut gespielt. Die neuen Ergebnisse ersetzen die bisherigen.

| Volk | Normal | Schwer | Gesamt |
|---|---:|---:|---:|
| Griechen | 48,5 % | 49,0 % | 48,75 % |
| Ägypter | 46,0 % | 49,0 % | 47,50 % |
| Nordmänner | 50,0 % | 46,5 % | 48,25 % |
| Japaner | 54,5 % | 54,5 % | 54,50 % |
| Azteken | 49,0 % | 49,5 % | 49,25 % |
| Kelten | 52,0 % | 51,5 % | 51,75 % |

Alle 1’200 Partien endeten vor der Testgrenze von 35 Minuten. Die mittlere Partie nach Spieldauer dauerte 6 Minuten und 13 Sekunden. Links gewann 53,25 %. Die KI wählte 1’515 Mal Opfergabe, 873 Mal Tempel und 12 Mal Tribut. In 28,33 % der einzelnen Spielerverläufe setzte sie die ultimative Kraft mindestens einmal ein.

## Paarungen

Die Zeile gibt das gespielte Volk an, die Spalte den Gegner. Werte in Prozent. Pro Paarung entsprechen acht Siege zehn Prozentpunkten.

| Volk | Griechen | Ägypter | Nordmänner | Japaner | Azteken | Kelten |
|---|---:|---:|---:|---:|---:|---:|
| Griechen | · | 52,5 | 53,75 | 58,75 | 18,75 | 60 |
| Ägypter | 47,5 | · | 51,25 | 35 | 63,75 | 40 |
| Nordmänner | 46,25 | 48,75 | · | 37,5 | 67,5 | 41,25 |
| Japaner | 41,25 | 65 | 62,5 | · | 38,75 | 65 |
| Azteken | 81,25 | 36,25 | 32,5 | 61,25 | · | 35 |
| Kelten | 40 | 60 | 58,75 | 35 | 65 | · |

## Vorgegebene Strategien

In einer getrennten Serie traten pro Paarung sechs vorgegebene Strategien je Seite in allen 36 Kombinationen mit Seitenwechsel an. Die Vorgaben betrafen unter anderem Schwertkämpfer, Kavallerie, Kreaturen, Götterkräfte und den Gunstweg. Die freie Eröffnungswahl der KI war dabei ausgeschaltet. Zwei von 1’080 Partien erreichten das Zeitlimit und zählen hier als je ein halber Sieg pro Seite.

Die Griechen erzielten 62,2 %, die Nordmänner 55,3 %, die Japaner 51,1 %, die Kelten 49,7 %, die Azteken 43,3 % und die Ägypter 38,3 %. Die Ergebnisse reagieren deutlich auf die Strategieauswahl. Als Nächstes lohnen sich gezielte Tests zu den griechischen Antworten auf die Azteken und zum Nutzen von Tribut.

## Fehlerprüfung

Mit `node test.cjs` lassen sich die integrierten Tests erneut ausführen. Darin werden unter anderem 300 Kombinationen aus Einheit und Stufe, 60 Aktivierungen, alle 18 legendären Kräfte, das Abfangen auf beiden Seiten, Portalgrenzen und die Gunstabrechnung geprüft.

Der zusätzliche Belastungstest umfasste 108 Szenarien mit allen 36 geordneten Völkerpaarungen einschliesslich gleicher Völker. Er prüfte 467’043 Einheitenzustände, darunter Positionen, Lebenspunkte und Schilde. Der Browserlauf prüfte 306 Menüansichten auf Überlauf und ungültige Zahlen. Start, Pause, Revanche und Linienwahl wurden bei 1920 × 1080, 1366 × 768 und 844 × 390 getestet. Diese Prüfungen ersetzen keinen Spieltest auf einem echten Touchgerät.
