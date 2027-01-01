# Reise

Reiseplaner für zwei: Ziel wählen, durch Orte wischen, Tagesplan mit Karte erstellen lassen. Dazu Packliste, Kosten und Statistik.

**App öffnen:** https://benediktcohaupt.github.io/reise/

## Auf dem iPhone installieren
Safari → App öffnen → Share → „Add to Home Screen“.

## So geht es
1. **Reise anlegen:** Ziel, Datum, Begleitung, Interessen, Unterkunft (freiwillig).
2. **Entdecken:** nach rechts wischen = merken, nach links = nein. Antippen zeigt Details. Am PC gehen die Pfeiltasten.
3. **Runder Knopf:** verteilt alles Gemerkte auf die Tage. Gemeinsame Treffer kommen zuerst.
4. **Plan:** am Griff verschieben, über ⋯ Uhrzeit, Dauer oder Tag ändern.
5. **Optionen → Für unterwegs speichern:** Fotos und Karte ohne Netz.

## Zu zweit: Abgleich einrichten (je Handy einmal)
Ohne Schlüssel speichert die App nur auf dem Gerät.
1. Privates Repository `reise-daten` anlegen.
2. Schlüssel erstellen: https://github.com/settings/personal-access-tokens/new
   - Repository access: **Only select repositories** → `reise-daten`
   - Permissions → **Contents: Read and write**, mit Ablaufdatum
3. In der App: Optionen → Abgleich zwischen Geräten → Schlüssel einfügen → **Verbinden**.
4. Auf dem zweiten Handy dasselbe mit einem zweiten Schlüssel, danach auswählen, wem das Gerät gehört.

## Woher die Orte kommen
Wikipedia und Wikivoyage (CC BY-SA 4.0), OpenStreetMap über Overpass (ODbL), Fotos von Wikimedia Commons. Ortssuche: Open-Meteo/GeoNames und Nominatim. Karte: OpenFreeMap, OpenMapTiles, MapLibre GL JS (BSD-3).
Freie Quellen haben keine Sterne. „Sehr bekannt“ richtet sich nach Verweisen in Wikipedia, Reiseführer und Foto. Echte Sterne: eigener Google-Schlüssel unter Optionen → Google-Sterne.

## Dateien
- `index.html` Aufbau und Gestaltung, `app.js` Oberfläche, `ui.js` Bausteine, `orte.js` Quellen, `plan.js` Planer, `karte.js` Karte, `sync.js` Abgleich
- `sw.js` startet aus dem gespeicherten Stand. Bei jeder Änderung `APP` hochzählen, sonst kommt sie nie an.
- `test/plan.test.js` prüft den Planer: `node test/plan.test.js`
