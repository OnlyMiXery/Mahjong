# Mahjong Solitär – online zu zweit

## Ordnerstruktur
```
mahjong/
  server.py            Server (Räume, Regeln, Bots, Chat, Bestenliste)
  game.py              Spiellogik (Brett, freie Steine, Mischen)
  test_game.py         Logiktests:  python test_game.py
  schriften_holen.py   lädt die Theme-Schriften einmalig herunter
  requirements.txt     Pakete für den Online-Server
  static/
    index.html         Seitengerüst
    css/style.css      Aussehen (alle Themes)
    js/i18n.js         Texte Deutsch/Englisch
    js/themes.js       Kachel-Grafiken und Hintergründe
    js/sound.js        Ton-Effekte
    js/music.js        Hintergrundmusik
    js/game.js         Bedienung, Chat, Anleitung, App
    socket.io.min.js   (hast du schon – bleibt wie sie ist)
    fonts/             entsteht durch schriften_holen.py
    icons/             App-Icons
    manifest.webmanifest, sw.js   für die App-Installation (PWA)
    impressum.html, datenschutz.html, legal.css   Vorlagen (ausgeblendet)
```

## Lokal starten
```
python -m pip install flask flask-socketio simple-websocket
python schriften_holen.py        (einmalig, braucht Internet)
python server.py dev
```
Dann http://localhost:5000 öffnen. Die Bestenliste landet lokal in `scores.db`.

## Online (Render)
- Start Command: `gunicorn -w 1 --threads 100 -b 0.0.0.0:$PORT server:app`
- Alle Dateien und Ordner bei GitHub hochladen (inkl. `static/fonts`, `static/icons`, `static/css`, `static/js`).

### Dauerhafte Bestenliste (kostenlos mit Neon)
1. Auf neon.com kostenlos registrieren, ein Projekt anlegen.
2. Im Neon-Dashboard „Connect“ → Verbindungsadresse kopieren (beginnt mit `postgresql://`).
3. Bei Render im Web Service → „Environment“ → Variable `DATABASE_URL` mit dieser Adresse anlegen → speichern.
4. Render startet neu. Im Log steht dann „Bestenliste: Postgres-Datenbank“.
Ohne `DATABASE_URL` nutzt der Server die Datei `scores.db` (auf Render gelöscht beim Einschlafen).

## Einstellungen
- Werte wie Strafpunkte, Zeitbonus, Speed-Faktor, Bot-Tempo, Chat-Länge: oben in `server.py`.
- Impressum/Datenschutz anzeigen: Vorlagen ausfüllen, dann in `static/js/game.js` `SHOW_LEGAL = true`.
- Nach Änderungen an `server.py` UND `static/js/game.js`: `VERSION` bzw. `CLIENT_VERSION` gemeinsam erhöhen,
  in `static/sw.js` die Zahl in `CACHE` erhöhen (damit installierte Apps die neue Version laden).

## Test-Checkliste für echte Handys
- [ ] Zwei Handys über **mobile Daten** (WLAN aus) im selben Raum: Steine antippen, Punkte laufen bei beiden mit
- [ ] Geteilt: Stein wegschnappen („Zu spät – weggeschnappt!“), Speicher-Paar zwischen beiden Spielern, grüner Pfeil
- [ ] VS: beide Bretter sichtbar, Gegner-Brett aktualisiert sich live
- [ ] Koop mit Zeitlimit komplett lösen → Zeitbonus im Ergebnis
- [ ] Zeit ablaufen lassen → Spiel endet, Eintrag in der Bestenliste
- [ ] Handy sperren (20 s) und entsperren → automatisch wieder im Spiel
- [ ] Verlassen, dann mit Code + gleichem Namen zurückkehren
- [ ] Bot hinzufügen (Leicht/Mittel/Schwer) und allein gegen ihn spielen
- [ ] Chat und Emotes, rotes Zähler-Abzeichen bei neuen Nachrichten
- [ ] Name mit PIN schützen, auf zweitem Gerät mit falschem PIN versuchen
- [ ] Hoch- und Querformat, alle 5 Themes, Musik Sanft/Schneller, Ton aus/an
- [ ] Sprache Deutsch/English umschalten
- [ ] Android/Chrome: „Als App installieren“, App vom Startbildschirm starten
- [ ] iPhone/Safari: Teilen → „Zum Home-Bildschirm“
