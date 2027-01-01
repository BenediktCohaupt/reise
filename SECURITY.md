# Sicherheit

Statische Web-App ohne eigenen Server.

| Dienst | Wofür | Grenze |
|---|---|---|
| en/de.wikipedia.org | Orte, Texte | je 4 pro Sekunde |
| en/de.wikivoyage.org | Empfehlungen | je 3 pro Sekunde |
| commons.wikimedia.org | Fotos, Urheber | 3 pro Sekunde |
| overpass-api.de | OpenStreetMap-Orte | 1 je 10 Sekunden |
| nominatim.openstreetmap.org | Unterkunft, eigene Orte (nur auf Knopfdruck) | 1 je 1,2 Sekunden |
| geocoding-api.open-meteo.com | Reiseziel | 4 pro Sekunde |
| tiles.openfreemap.org | Karte | Vorladen 12 pro Sekunde, höchstens 420 Kacheln |
| api.github.com | Abgleich, nur mit Schlüssel | 5 pro Sekunde |
| places.googleapis.com | Sterne, nur mit Schlüssel | 2 pro Sekunde, 400 im Monat je Gerät |

- **Überlast:** bei 429, 503 und 504 höchstens 2 bis 3 Wiederholungen mit wachsender Pause.
- **Eingaben:** Speicher, Abgleich, Sicherungen und alle Ortsdaten laufen durch `cleanS` und `cleanOrt` (bekannte Felder, begrenzte Längen und Zahlen). Fremde Texte werden mit `esc` maskiert, Bilder kommen nur von Wikimedia (`okImg`), Links nur mit http(s) (`okUrl`). Die Content-Security-Policy sperrt alles andere.
- **Schlüssel:** keine im Code. GitHub- und Google-Schlüssel gibt der Nutzer ein; sie bleiben im Speicher des Geräts und stehen weder in Sicherung noch Abgleich.
- **Datenschutz:** An die Dienste gehen Reiseziel, Suchbegriffe und die Adresse der App, nie Namen, Datum oder Kosten. Beim ersten Öffnen gibt es keine fremde Anfrage.
- **Google:** Bewertungen liegen nur im Arbeitsspeicher und erscheinen nie auf der Karte.
- **Gemeinsamer Speicher:** Alle Apps unter `benediktcohaupt.github.io` teilen sich Speicher und Caches. Diese App nutzt nur `reise.*` und `reise-app-*`.
