# Arbeitsprotokoll

## Auftrag
Reiseplaner nach Vorbild eines Instagram-Reels: Reise anlegen, Orte wischen, Tagesplan mit Karte. Für zwei Personen auf je eigenem Handy. Dazu Packliste, Kosten und Statistik, offline nutzbar. Freie Quellen, Google-Sterne nachrüstbar.

**Messlatte** (Annahme, Frage blieb offen)
- In unter 3 Minuten von der leeren App zum Plan
- Kurze Wege pro Tag, nichts doppelt, alles verschiebbar
- Keine erfundenen Orte, Bewertungen oder Öffnungszeiten
- Auf keinen Fall: Stimmen oder Pläne verlieren

## Entscheidungen
- Kein Ersatz für Sterne: statt Bewertung eine Bekanntheit aus Wikipedia, Reiseführer und Foto. Beim Ort führt ein Link zu Google Maps.
- Wegzeiten sind aus der Luftlinie geschätzt und so beschriftet. Die echte Route öffnet Google Maps.
- An- und Abreisetag bleiben zuerst frei und bekommen höchstens 2 Orte.
- Der Plan speichert nur Reihenfolge, Dauer und feste Uhrzeiten; alle anderen Zeiten rechnet die App.
- Keine Namen im Code, weil das Repository öffentlich ist.
- Referrer „strict-origin“ statt „no-referrer“: Nominatim verlangt eine Herkunftsangabe.
- Mehrere Dateien statt einer, der Planer lässt sich so einzeln testen.

- Inseln füllen einen ganzen Tag und zählen mit Überfahrt statt Autofahrt.
- OpenStreetMap lädt oft langsam: Die Karten der anderen Quellen erscheinen vorher, der Rest kommt dazu.
- Beim ersten Verbinden gilt der Stand auf dem Server, danach fragt die App, wem das Gerät gehört.

## Getan (01.01.2027)
- Erste Fassung, mit echten Daten für Phuket im Browser durchgespielt
- Unabhängige Zweitmeinung: 11 Funde, alle behoben, u. a. verlorene Stimme beim Abgleich, Plan nach Datumsänderung weg, Ort doppelt im Plan

## Rechts-Check (01.01.2027)
Technischer Check, keine Rechtsberatung. Stufe A, privat: nur eigener Haushalt, `noindex` gesetzt. Beim ersten Öffnen keine fremde Anfrage, keine Statistik, keine Cookies. Wird die App geteilt, braucht sie Name, Anschrift und Datenschutzerklärung.

## Offen
- Google-Sterne nur mit nachgestellter Antwort gebaut, kein echter Schlüssel vorhanden
- Karte nur mit nachgebauten Kacheln gerendert, OpenStreetMap-Abfrage nur mit nachgestellter Antwort: Beide Dienste waren in der Bauumgebung nicht erreichbar oder nicht darstellbar
- Abgleich nur mit nachgestelltem GitHub getestet
- Nicht auf einem echten iPhone und nicht mit WebKit getestet
