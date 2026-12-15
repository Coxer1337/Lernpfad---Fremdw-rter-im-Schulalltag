# Lernpfad – Fremdwörter im Schulalltag

Eine interaktive Lern-Web-App für die **Sekundarstufe 1 (10–14 Jahre)** mit
Auswertung für die Lehrkraft. Die Kinder arbeiten von zuhause oder aus der
Schule an 48 Fremdwörtern, die ihnen im Schulalltag täglich begegnen – von
*Aula* bis *Zitat*.

Läuft als Vercel-Projekt: statische Seiten plus vier Serverless-Funktionen,
Daten in einer Neon-Postgres-Datenbank.

## Der Lernpfad

Vier Stationen, die nacheinander freigeschaltet werden:

| # | Station | Was geübt wird |
|---|---------|----------------|
| 1 | **Entdecken** | Alle 48 Wortkarten ansehen: Bedeutung, Herkunft, deutsches Ersatzwort, Beispielsatz |
| 2 | **Bedeutung treffen** | Zu jedem Fremdwort die richtige Bedeutung wählen |
| 3 | **Lückentext** | Das passende Fremdwort in einen Satz einsetzen |
| 4 | **Sag es deutsch** | Für ein Fremdwort das deutsche Ersatzwort finden |

Die Stationen 2–4 stellen bei jedem Durchgang 12 Aufgaben neu zusammen, geben
nach jeder Antwort eine Erklärung und bewerten mit einem bis drei Sternen.

## Decknamen statt Klarnamen

Beim ersten Start erzeugt der Server einen Decknamen aus Farbe und Tier
(*Grüner Dachs*, *Blaue Eule*, … – 722 Kombinationen) und einen achtstelligen
Merkcode. Mit dem Code meldet sich ein Kind auf jedem weiteren Gerät wieder an
und arbeitet an seinem Lernstand weiter.

**Es gibt keine Stelle, an der Deckname und Klarname zusammengeführt werden.**
Nicht in der Datenbank, nicht in der Auswertung. Nur das Kind selbst weiß,
welcher Deckname seiner ist.

Was das für die Auswertung bedeutet: Du siehst sehr genau, **woran die Klasse
hängt** – und für jeden Decknamen, wie weit er gekommen ist. Du siehst nicht,
wer das ist. Wenn ein Kind dir seinen Decknamen nennt, kannst du es gezielt
begleiten; erzwingen lässt sich das nicht.

Drei Dinge, die du dabei wissen solltest:

- Bei sehr kleinen Gruppen kann sich ein Deckname aus dem Zusammenhang erraten
  lassen (wer am Montag als Einziger geübt hat). Darum speichert die App
  bewusst nur das **Datum**, keine Uhrzeiten, und keine IP-Adressen.
- Wer den Code eines anderen Kindes bekommt, sieht dessen Lernstand. Für einen
  Übungspfad ist das vertretbar; für Prüfungsleistungen wäre es das nicht.
- Die Daten taugen für **formatives** Argumentieren – „diese sechs Wörter
  sitzen noch nicht" –, nicht für Noten. Wer wie oft übt, hängt auch vom
  Gerät und der Unterstützung zuhause ab.

## Auswertung

Unter `/lehrkraft` (passwortgeschützt) zeigt das Dashboard:

- **Überblick:** angemeldete Kinder, Antworten gesamt, Trefferquote
- **Nach Station:** wo die Klasse sicher ist und wo nicht
- **Nach Wort:** sortiert nach Trefferquote, die schwierigsten Wörter oben –
  die Grundlage für die nächste Unterrichtsstunde
- **Nach Deckname:** angesehene Karten, bearbeitete Stationen, Trefferquote,
  zuletzt aktiv
- **Verlauf nach Tag**

## Einrichten

### 1. Datenbank

In Vercel: **Storage → Create Database → Neon**. Vercel legt dabei
`DATABASE_URL` als Umgebungsvariable an. Die Tabellen erzeugt die App beim
ersten Aufruf selbst, es ist keine Migration nötig.

### 2. Umgebungsvariablen

| Variable | Bedeutung |
|---|---|
| `DATABASE_URL` | Verbindung zu Neon (setzt Vercel beim Anlegen selbst) |
| `LEHRKRAFT_CODE` | Passwort für `/lehrkraft` – selbst wählen |

Vorlage: siehe `.env.example`.

### 3. Veröffentlichen

```bash
npm install -g vercel
vercel
```

Oder das Repository in Vercel importieren – es braucht keinen Build-Schritt.

### Datenbank prüfen

Ob die Verbindung steht und alle Abfragen laufen, prüft:

```bash
node scripts/datenbank-pruefen.js
```

Das Skript legt die Tabellen an, schreibt ein Testkind mit ein paar
Ereignissen, liest Lernstand und Auswertung und löscht das Testkind wieder.
Es liest `DATABASE_URL` aus der Umgebung oder aus `.env.local`.

### Lokal ausprobieren

```bash
npm install
vercel dev
```

Dafür müssen `DATABASE_URL` und `LEHRKRAFT_CODE` in einer `.env.local` stehen.

## Aufbau

```
index.html        Lern-App für die Kinder
lehrkraft.html    Auswertung
css/style.css     Gestaltung (hell und dunkel)
css/lehrkraft.css Ergänzungen für die Auswertung
js/data.js        Wortschatz: 48 Fremdwörter
js/app.js         Lernlogik, Stationen, Anmeldung, Nachliefern bei Offline-Betrieb
js/lehrkraft.js   Dashboard
api/sitzung.js    Deckname vergeben / mit Code anmelden
api/ereignis.js   Antworten und Durchgänge speichern
api/statistik.js  Auswertung (Passwort nötig)
api/_db.js        Datenbankverbindung und Schema
api/_namen.js     Decknamen und Merkcodes
api/_http.js      geteilte Helfer
scripts/
  datenbank-pruefen.js   Selbsttest gegen die Datenbank
```

## Was gespeichert wird

| Tabelle | Inhalt |
|---|---|
| `teilnehmer` | Deckname, Merkcode, Datum der Anmeldung |
| `ereignisse` | je angesehener Karte / Antwort: Station, Wort, richtig/falsch, Datum |
| `durchgaenge` | je abgeschlossener Station: richtig, gesamt, Datum |

Keine Klarnamen, keine E-Mail-Adressen, keine IP-Adressen, keine Uhrzeiten.

Fällt die Verbindung aus, lernt das Kind weiter: Die Ergebnisse bleiben im
Browser liegen und werden nachgeliefert, sobald der Server wieder erreichbar ist.

## Wortschatz erweitern

Neue Wörter werden in `js/data.js` an das Array `WOERTER` angehängt. Ein Eintrag
braucht: `wort`, `bedeutung`, `deutsch`, `herkunft` (`sprache`, `ursprung`,
`ursprungBedeutung`), `beispiel` (mit `___` an der Stelle des Wortes) und
`kategorie`. Alle Stationen erzeugen ihre Aufgaben automatisch aus diesen Daten.
