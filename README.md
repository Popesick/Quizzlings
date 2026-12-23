# Quizzlings

Spielen: `quizzlings.html` doppelklicken. Diese Datei enthält alles.

Entwickeln (ES-Module brauchen einen Webserver): `python3 -m http.server 8437`, dann http://localhost:8437 öffnen.

- `node tools/make-levels.js <Vorlage.json> <lemmings.bin>` baut `data/levels.json`: Leveldaten aus der Vorlage, pixelgenaue Karten und Fallhöhen aus dem ROM (`tools/import-rom.js`)
- `node tools/import-music.js <Musikvorlage.json>` packt die Noten in `data/music.json` und vergleicht jede mit der Vorlage
- `tools/patches.js` enthält die Handanpassungen an Karten und Leveln sowie die Tipps, `tools/adjust.json` die ermittelten Zuschläge (Skills, Ziele, fertige Brückenstücke)
- `node tools/solve.js <Level> <ms> <Datei>` und `node tools/evolve.js <Level> <ms> <Datei>` suchen Lösungen, `tools/crowd.js` sucht Regeln für die ganze Gruppe, `tools/bridge.js` stellt Brückenstücke bereit, `tools/solve-all.sh` verteilt das auf mehrere Prozesse
- `node tools/solutions.js [Ordner …]` spielt gefundene Lösungen nach und behält die beste je Level in `tools/solutions.json`
- `node tools/test.js` spielt alle Lösungen durch und prüft die Regeln; `node tools/test.js 7` zeigt den Ablauf von Level 7
- `node tools/bundle.js` baut `quizzlings.html` neu
- `node tools/pwa.js` baut App-Symbole und `sw.js` (Offline-Betrieb) neu; `npm run build` erledigt beides. Nach jeder Änderung nötig, sonst behalten installierte Apps den alten Stand

## Eigene Figuren

`spritesheet/` enthält die Vorlage (8 × 8 Felder), eine beschriftete Fassung und einen Text für Bild-KIs. `node tools/spritesheet.js` erzeugt die Bilder neu aus dem Spielcode.
Im Spiel wählt und lädt man Figuren unter „Optionen“. `node tools/figures.js <Name>` (`pubquizmaster`, `assistentin`, `azubi`, `woody`, `rocky`) baut die mitgelieferten Sets aus den Standbildern in `spritesheet/<Name>-vorlage.png`. Für neue Figuren gibt es die unbewegte Vorlage `spritesheet/vorlage-16-posen.png` und den Text `spritesheet/chatgpt-prompt.txt`. Fest eingebaut wird es, indem die PNG-Datei nach `data/sprites/` kommt und in `data/sprites/index.json` steht: `[{ "name": "Frösche", "src": "data/sprites/froesche.png" }]`. Danach neu bündeln.

Level 1 bis 123 stammen aus der Vorlage, 124 bis 138 sind die „Claude Bonus-Level“ (`tools/classic.js`).

## Als App

Über HTTPS ausgeliefert lässt sich das Spiel installieren und läuft danach ohne Internet. Auf localhost ist der Offline-Speicher aus, damit Änderungen sofort sichtbar sind; `http://localhost:8437/?sw=1` schaltet ihn zum Testen ein.
