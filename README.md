# Lernpfad – Fremdwörter im Schulalltag

Eine interaktive Lern-Web-App für die **Sekundarstufe 1 (10–14 Jahre)** mit
Auswertung für die Lehrkraft. Die Kinder arbeiten von zuhause oder aus der
Schule an 272 Fachbegriffen, die ihnen im Schulalltag täglich begegnen – von
*Adjektiv* über *Quotient* und *Fotosynthese* bis *rekapitulieren*. Grundlage
ist die Wortliste der Lehrperson; Schweizer Schreibung mit „ss".

Läuft als Vercel-Projekt: statische Seiten plus vier Serverless-Funktionen,
Daten in einer Neon-Postgres-Datenbank.

## Ein Lernpfad pro Fach

Die Begriffe sind in **18 Fachbereiche** geteilt (Deutsch in vier Teilgebieten,
Fremdsprachen, Mathematik, NT, RZG in drei Teilgebieten, ERG, WAH, Gestalten
und TTG, Musik, Sport, M&I, Operatoren in Arbeitsaufträgen, Schulorganisation).
Die Kinder wählen ein Fach und durchlaufen dort vier Stationen, die nacheinander
freigeschaltet werden:

| # | Station | Was geübt wird |
|---|---------|----------------|
| 1 | **Entdecken** | Alle Wortkarten des Fachs ansehen: Bedeutung und Beispielsatz |
| 2 | **Bedeutung treffen** | Zu jedem Begriff die richtige Bedeutung wählen |
| 3 | **Lückentext** | Den passenden Begriff in einen Satz einsetzen |
| 4 | **Begriff finden** | Zu einer Erklärung den passenden Begriff wählen |

Die Stationen 2–4 stellen bei jedem Durchgang bis zu 12 Aufgaben neu zusammen –
Wörter und Antwortmöglichkeiten werden jedes Mal frisch gemischt, Wiederholen
bringt also andere Fragen. Die falschen Antwortmöglichkeiten stammen immer aus
demselben Fach, was die Aufgaben trennschärfer macht. Nach jeder Antwort folgt
eine Erklärung, am Ende eine Bewertung mit einem bis drei Sternen.

Es gibt bewusst keine Station „Sag es deutsch": Für Begriffe wie
*Plusquamperfekt*, *Algorithmus* oder *Fotosynthese* gibt es kein sinnvolles
deutsches Ersatzwort.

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
js/data.js        Wortschatz: 272 Begriffe in 18 Fächern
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
| `ereignisse` | je angesehener Karte / Antwort: Fach, Station, Wort, richtig/falsch, Datum |
| `durchgaenge` | je abgeschlossener Station: Fach, Station, richtig, gesamt, Datum |

Keine Klarnamen, keine E-Mail-Adressen, keine IP-Adressen, keine Uhrzeiten.

Fällt die Verbindung aus, lernt das Kind weiter: Die Ergebnisse bleiben im
Browser liegen und werden nachgeliefert, sobald der Server wieder erreichbar ist.

## Wortschatz erweitern

Neue Begriffe werden in `js/data.js` an das Array `WOERTER` angehängt. Ein
Eintrag braucht:

| Feld | Inhalt |
|---|---|
| `fach` | Kennung eines Eintrags aus `FAECHER` |
| `wort` | der Begriff, wie er auf der Karte steht |
| `kurz` | die Form, die in die Lücke passt – bei Doppelformen wie „Addition / addieren" nur ein Teil davon |
| `bedeutung` | die Erklärung |
| `beispiel` | ein Satz mit `___` an der Stelle von `kurz` |

Ein neues Fach kommt als Eintrag in `FAECHER` dazu (`id`, `name`, `kurz`,
`bereich`); `bereich` gruppiert die Kacheln in der Fächerwahl. Alle Stationen
erzeugen ihre Aufgaben automatisch aus diesen Daten.

Zwei Dinge, die der Lückentext braucht: Der Beispielsatz muss genau ein `___`
enthalten, und der gesuchte Begriff darf im Satz nicht noch einmal ausgeschrieben
vorkommen – sonst verrät der Satz die Lösung.
