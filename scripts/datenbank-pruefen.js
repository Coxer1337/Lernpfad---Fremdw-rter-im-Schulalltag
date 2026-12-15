#!/usr/bin/env node
/*
 * Prüft die Verbindung zur Datenbank und spielt einmal den ganzen Weg durch:
 * Tabellen anlegen, Testkind anlegen, Ereignisse schreiben, Auswertung lesen,
 * Testkind wieder löschen.
 *
 * Aufruf:  node scripts/datenbank-pruefen.js
 * Erwartet DATABASE_URL in der Umgebung oder in .env.local
 */

'use strict';

const fs = require('fs');
const path = require('path');

/* .env.local einlesen, falls vorhanden */
const envDatei = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envDatei)) {
  fs.readFileSync(envDatei, 'utf8').split('\n').forEach(function (zeile) {
    const treffer = zeile.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (treffer && !process.env[treffer[1]]) {
      process.env[treffer[1]] = treffer[2].replace(/^["']|["']$/g, '');
    }
  });
}

const { sql, verbindungsUrl, schemaSicherstellen, teilnehmerZuCode, standLesen } = require('../api/_db.js');

if (!verbindungsUrl()) {
  console.error('✗ DATABASE_URL fehlt. Trag sie in .env.local ein oder setze sie in der Umgebung.');
  process.exit(1);
}
const { deckname, merkcode } = require('../api/_namen.js');

let fehler = 0;

function pruefe(bedingung, text, zusatz) {
  if (bedingung) {
    console.log('  ✓ ' + text + (zusatz ? '  (' + zusatz + ')' : ''));
  } else {
    console.log('  ✗ ' + text + (zusatz ? '  (' + zusatz + ')' : ''));
    fehler++;
  }
}

async function main() {
  const db = sql();

  console.log('\nVerbindung');
  const [version] = await db`SELECT version()`;
  pruefe(true, 'Datenbank erreichbar', String(version.version).split(',')[0]);

  console.log('\nTabellen');
  await schemaSicherstellen();
  const tabellen = await db`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name IN ('teilnehmer','ereignisse','durchgaenge')
    ORDER BY table_name`;
  const namen = tabellen.map(function (t) { return t.table_name; });
  ['durchgaenge', 'ereignisse', 'teilnehmer'].forEach(function (t) {
    pruefe(namen.indexOf(t) !== -1, 'Tabelle ' + t + ' vorhanden');
  });

  console.log('\nTestkind anlegen');
  const code = merkcode();
  const name = 'PRÜFUNG ' + deckname() + ' ' + Date.now();
  const [kind] = await db`
    INSERT INTO teilnehmer (code, deckname) VALUES (${code}, ${name})
    RETURNING id, code, deckname`;
  pruefe(!!kind && !!kind.id, 'angelegt', kind.deckname);

  const gefunden = await teilnehmerZuCode(code);
  pruefe(!!gefunden && gefunden.id === kind.id, 'über den Code wiedergefunden');

  console.log('\nSpalten für das Fach');
  const spalten = await db`
    SELECT table_name, column_name FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'fach'
      AND table_name IN ('ereignisse','durchgaenge')`;
  pruefe(spalten.length === 2, 'Spalte fach in ereignisse und durchgaenge vorhanden',
    spalten.map(function (z) { return z.table_name; }).sort().join(', '));

  console.log('\nEreignisse schreiben');
  const FACH = 'mathematik';
  for (const wort of ['Summe', 'Quotient', 'Radius']) {
    await db`INSERT INTO ereignisse (teilnehmer_id, art, fach, station, wort, richtig)
             VALUES (${kind.id}, 'karte', ${FACH}, 1, ${wort}, NULL)`;
  }
  await db`INSERT INTO ereignisse (teilnehmer_id, art, fach, station, wort, richtig)
           VALUES (${kind.id}, 'antwort', ${FACH}, 2, 'Summe', true)`;
  await db`INSERT INTO ereignisse (teilnehmer_id, art, fach, station, wort, richtig)
           VALUES (${kind.id}, 'antwort', ${FACH}, 2, 'Quotient', false)`;
  await db`INSERT INTO durchgaenge (teilnehmer_id, fach, station, richtig, gesamt)
           VALUES (${kind.id}, ${FACH}, 2, 9, 12)`;
  pruefe(true, '3 Karten, 2 Antworten, 1 Durchgang geschrieben');

  console.log('\nLernstand lesen');
  const stand = await standLesen(kind.id);
  const stationsschluessel = FACH + '|2';
  pruefe(stand.gesehen.length === 3, 'angesehene Karten', stand.gesehen.join(', '));
  pruefe(stand.gesehen.every(function (k) { return k.indexOf(FACH + '|') === 0; }),
    'Karten tragen ihr Fach im Schlüssel');
  pruefe(!!stand.stationen[stationsschluessel], 'Station 2 des Fachs als abgeschlossen vermerkt',
    stationsschluessel);
  pruefe(Math.abs((stand.stationen[stationsschluessel] || {}).beste - 0.75) < 0.0001,
    'bestes Ergebnis 75 %', String((stand.stationen[stationsschluessel] || {}).beste));

  console.log('\nAuswertungs-Abfragen');
  const woerter = await db`
    SELECT fach, wort, COUNT(*) AS antworten, COUNT(*) FILTER (WHERE richtig) AS richtige
    FROM ereignisse WHERE art = 'antwort' AND teilnehmer_id = ${kind.id}
    GROUP BY fach, wort
    ORDER BY (COUNT(*) FILTER (WHERE richtig))::numeric / COUNT(*) ASC`;
  pruefe(woerter.length === 2, 'Auswertung nach Wort läuft');
  pruefe(woerter[0] && woerter[0].wort === 'Quotient', 'schwierigstes Wort steht oben',
    woerter.map(function (w) { return w.wort; }).join(' vor '));

  const faecher = await db`
    SELECT fach, COUNT(*) FILTER (WHERE art = 'antwort') AS antworten
    FROM ereignisse WHERE teilnehmer_id = ${kind.id} AND fach IS NOT NULL
    GROUP BY fach`;
  pruefe(faecher.length === 1 && faecher[0].fach === FACH, 'Auswertung nach Fach läuft',
    faecher.map(function (z) { return z.fach + ': ' + z.antworten; }).join(', '));

  const [uebersicht] = await db`
    SELECT COUNT(DISTINCT teilnehmer_id) AS kinder, COUNT(*) AS antworten
    FROM ereignisse WHERE art = 'antwort'`;
  pruefe(Number(uebersicht.antworten) >= 2, 'Überblicks-Abfrage läuft',
    uebersicht.kinder + ' Kinder, ' + uebersicht.antworten + ' Antworten');

  console.log('\nAufräumen');
  await db`DELETE FROM teilnehmer WHERE id = ${kind.id}`;
  const rest = await db`SELECT COUNT(*) AS anzahl FROM ereignisse WHERE teilnehmer_id = ${kind.id}`;
  pruefe(Number(rest[0].anzahl) === 0, 'Testkind und seine Ereignisse gelöscht');

  console.log('');
  if (fehler) {
    console.log('✗ ' + fehler + ' Prüfung(en) fehlgeschlagen.\n');
    process.exit(1);
  }
  console.log('✓ Alles in Ordnung. Die Datenbank ist bereit.\n');
}

main().catch(function (e) {
  console.error('\n✗ Abbruch:', e.message);
  if (/password|authentication|ENOTFOUND|ECONNREFUSED/i.test(e.message)) {
    console.error('  Sieht nach einer falschen oder abgelaufenen DATABASE_URL aus.');
  }
  process.exit(1);
});
