/*
 * Datenbankzugriff (Neon Postgres).
 *
 * Gespeichert wird bewusst wenig:
 *   - ein Deckname und ein Merkcode je Kind, kein Klarname, keine E-Mail, keine IP
 *   - je Antwort: Station, Wort, richtig/falsch und das Datum (kein Uhrzeit-Stempel)
 * Damit lässt sich formativ auswerten, ohne nachvollziehen zu können,
 * wer wann am Gerät saß.
 */

const { neon } = require('@neondatabase/serverless');

let verbindung = null;
let schemaVersprechen = null;

// Je nachdem, wie die Neon-Integration bei Vercel eingerichtet wurde, heisst die
// Verbindungszeichenfolge anders. Die gepoolten Varianten zuerst: Serverless-
// Funktionen bauen staendig neue Verbindungen auf, der Pooler faengt das ab.
const URL_NAMEN = [
  'DATABASE_URL',
  'POSTGRES_URL',
  'DATABASE_URL_UNPOOLED',
  'POSTGRES_URL_NON_POOLING'
];

function verbindungsUrl() {
  for (let i = 0; i < URL_NAMEN.length; i++) {
    const wert = process.env[URL_NAMEN[i]];
    if (wert) return wert;
  }
  return null;
}

function sql() {
  if (!verbindung) {
    const url = verbindungsUrl();
    if (!url) throw new Error('Keine Datenbank-Verbindung gesetzt (' + URL_NAMEN.join(' oder ') + ').');
    verbindung = neon(url);
  }
  return verbindung;
}

async function schemaSicherstellen() {
  if (!schemaVersprechen) {
    schemaVersprechen = (async function () {
      const db = sql();
      await db`
        CREATE TABLE IF NOT EXISTS teilnehmer (
          id        serial PRIMARY KEY,
          code      text UNIQUE NOT NULL,
          deckname  text UNIQUE NOT NULL,
          erstellt  date NOT NULL DEFAULT CURRENT_DATE
        )`;
      await db`
        CREATE TABLE IF NOT EXISTS ereignisse (
          id            bigserial PRIMARY KEY,
          teilnehmer_id integer NOT NULL REFERENCES teilnehmer(id) ON DELETE CASCADE,
          art           text    NOT NULL CHECK (art IN ('karte', 'antwort')),
          station       integer NOT NULL,
          wort          text    NOT NULL,
          richtig       boolean,
          tag           date    NOT NULL DEFAULT CURRENT_DATE
        )`;
      await db`
        CREATE TABLE IF NOT EXISTS durchgaenge (
          id            bigserial PRIMARY KEY,
          teilnehmer_id integer NOT NULL REFERENCES teilnehmer(id) ON DELETE CASCADE,
          station       integer NOT NULL,
          richtig       integer NOT NULL,
          gesamt        integer NOT NULL,
          tag           date    NOT NULL DEFAULT CURRENT_DATE
        )`;
      // Nachträglich ergänzt: das Fach, zu dem ein Begriff gehört. Als ALTER,
      // damit bereits bestehende Tabellen ohne Datenverlust mitziehen.
      await db`ALTER TABLE ereignisse  ADD COLUMN IF NOT EXISTS fach text`;
      await db`ALTER TABLE durchgaenge ADD COLUMN IF NOT EXISTS fach text`;
      await db`CREATE INDEX IF NOT EXISTS ereignisse_teilnehmer ON ereignisse (teilnehmer_id)`;
      await db`CREATE INDEX IF NOT EXISTS ereignisse_fach ON ereignisse (fach)`;
      await db`CREATE INDEX IF NOT EXISTS ereignisse_wort ON ereignisse (wort)`;
      await db`CREATE INDEX IF NOT EXISTS durchgaenge_teilnehmer ON durchgaenge (teilnehmer_id)`;
    })().catch(function (fehler) {
      schemaVersprechen = null; // beim nächsten Aufruf erneut versuchen
      throw fehler;
    });
  }
  return schemaVersprechen;
}

async function teilnehmerZuCode(code) {
  const db = sql();
  const zeilen = await db`SELECT id, code, deckname FROM teilnehmer WHERE code = ${code}`;
  return zeilen[0] || null;
}

/* Baut den Lernstand eines Kindes aus den gespeicherten Ereignissen. */
async function standLesen(teilnehmerId) {
  const db = sql();
  const karten = await db`
    SELECT DISTINCT fach, wort FROM ereignisse
    WHERE teilnehmer_id = ${teilnehmerId} AND art = 'karte'`;
  const stationen = await db`
    SELECT fach, station,
           MAX(richtig::numeric / NULLIF(gesamt, 0)) AS beste,
           COUNT(*) AS versuche
    FROM durchgaenge
    WHERE teilnehmer_id = ${teilnehmerId}
    GROUP BY fach, station`;

  // Die Schlüssel "fach|wort" und "fach|station" versteht die App direkt.
  const stand = {
    gesehen: karten.map(function (z) { return (z.fach || '') + '|' + z.wort; }),
    stationen: {}
  };
  stationen.forEach(function (z) {
    stand.stationen[(z.fach || '') + '|' + z.station] = {
      abgeschlossen: true,
      beste: Number(z.beste) || 0,
      versuche: Number(z.versuche)
    };
  });
  return stand;
}

module.exports = { sql, verbindungsUrl, schemaSicherstellen, teilnehmerZuCode, standLesen };
