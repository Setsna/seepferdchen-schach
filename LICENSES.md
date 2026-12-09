# Lizenzen und Quellen

Alle fremden Dateien liegen lokal im Repository. Die App lädt nichts von fremden Servern.

## chess.js 1.4.0 – `vendor/chess.js`

- Quelle: npm-Paket `chess.js` 1.4.0 (https://github.com/jhlywa/chess.js), Datei `dist/esm/chess.js`
- Lizenz: **BSD-2-Clause**, Copyright (c) 2025, Jeff Hlywa – vollständiger Text in `vendor/chess.js.LICENSE.txt`
- Änderung: nur die letzte Zeile `//# sourceMappingURL=chess.js.map` entfernt (die Map-Datei wird nicht mitgeliefert).

## Schachfiguren – `img/pieces/*.svg`

- Quelle: Wikimedia Commons, Dateien `Chess_klt45.svg`, `Chess_kdt45.svg`, `Chess_qlt45.svg`, `Chess_qdt45.svg`, `Chess_rlt45.svg`, `Chess_rdt45.svg`, `Chess_blt45.svg`, `Chess_bdt45.svg`, `Chess_nlt45.svg`, `Chess_ndt45.svg`, `Chess_plt45.svg`, `Chess_pdt45.svg` (z. B. https://commons.wikimedia.org/wiki/File:Chess_klt45.svg)
- Autor: Cburnett (Colin M.L. Burnett), https://commons.wikimedia.org/wiki/User:Cburnett
- Die Dateien stehen dort wahlweise unter GFDL 1.2+, CC BY-SA 3.0, BSD (3-clause) oder GPL 2+. Gewählt: **BSD-3-Clause**.
- Änderung: nur umbenannt (`wK.svg`, `bQ.svg` …), Inhalt unverändert.

```
Copyright (c) 2006, Colin M.L. Burnett (Cburnett)
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice,
   this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.
3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
POSSIBILITY OF SUCH DAMAGE.
```

## Schrift Andika – `fonts/andika-*.woff2`

- Quelle: SIL International (https://software.sil.org/andika/), Dateien übernommen aus dem Lernlagune-Projekt
- Lizenz: **SIL Open Font License 1.1** – vollständiger Text in `fonts/OFL-Andika.txt`

## Rätsel – `data/puzzles.json`

- Rätsel mit `"source": "eigen"`: für dieses Projekt erstellt.
- Rätsel mit `"source": "lichess:<PuzzleId>"`: aus der Lichess-Rätseldatenbank (https://database.lichess.org/, Stand 01.12.2026). Lizenz laut Quelle: **Creative Commons CC0** („Database exports are released under the Creative Commons CC0 license.“). Das jeweilige Rätsel ist unter https://lichess.org/training/<PuzzleId> zu finden.
- Änderungen: Stellung nach dem ersten (Gegner-)Zug übernommen, Tipp-Texte automatisch aus dem ersten Lösungszug erzeugt.

## Eigener Code

Alle übrigen Dateien (HTML, CSS, JS, Tests) sind für dieses Projekt geschrieben.
