/*
 * POST /api/statistik   { passwort }
 *
 * Auswertung für die Lehrkraft. Liefert nur Decknamen und Zahlen –
 * aus der Antwort lässt sich nicht ablesen, welches Kind dahintersteht.
 */

const { json, koerper, nurPost, gleich } = require('./_http.js');
const { sql, schemaSicherstellen } = require('./_db.js');

const STATIONSNAMEN = {
  1: 'Entdecken',
  2: 'Bedeutung treffen',
  3: 'Lückentext',
  4: 'Begriff finden'
};

module.exports = async function (req, res) {
  if (nurPost(req, res)) return;

  const erwartet = process.env.LEHRKRAFT_CODE;
  if (!erwartet) {
    return json(res, 500, { fehler: 'Auf dem Server fehlt die Umgebungsvariable LEHRKRAFT_CODE.' });
  }

  try {
    const daten = await koerper(req);
    if (!gleich(String(daten.passwort || ''), erwartet)) {
      return json(res, 401, { fehler: 'Falsches Passwort.' });
    }

    await schemaSicherstellen();
    const db = sql();

    const [ueberblick] = await db`
      SELECT
        (SELECT COUNT(*) FROM teilnehmer)                                  AS kinder,
        (SELECT COUNT(*) FROM ereignisse WHERE art = 'antwort')            AS antworten,
        (SELECT COUNT(*) FROM ereignisse WHERE art = 'antwort' AND richtig) AS richtige,
        (SELECT COUNT(*) FROM durchgaenge)                                 AS durchgaenge`;

    const faecher = await db`
      SELECT fach,
             COUNT(*) FILTER (WHERE art = 'antwort')               AS antworten,
             COUNT(*) FILTER (WHERE art = 'antwort' AND richtig)   AS richtige,
             COUNT(*) FILTER (WHERE art = 'karte')                 AS karten,
             COUNT(DISTINCT teilnehmer_id)                         AS kinder
      FROM ereignisse
      WHERE fach IS NOT NULL
      GROUP BY fach
      ORDER BY fach`;

    const woerter = await db`
      SELECT fach, wort,
             COUNT(*)                        AS antworten,
             COUNT(*) FILTER (WHERE richtig) AS richtige,
             COUNT(DISTINCT teilnehmer_id)   AS kinder
      FROM ereignisse
      WHERE art = 'antwort'
      GROUP BY fach, wort
      ORDER BY (COUNT(*) FILTER (WHERE richtig))::numeric / COUNT(*) ASC, COUNT(*) DESC`;

    const stationen = await db`
      SELECT station,
             COUNT(*)                        AS antworten,
             COUNT(*) FILTER (WHERE richtig) AS richtige,
             COUNT(DISTINCT teilnehmer_id)   AS kinder
      FROM ereignisse
      WHERE art = 'antwort'
      GROUP BY station
      ORDER BY station`;

    const kinder = await db`
      SELECT t.deckname,
             t.erstellt,
             COUNT(*) FILTER (WHERE e.art = 'karte')                   AS karten,
             COUNT(*) FILTER (WHERE e.art = 'antwort')                 AS antworten,
             COUNT(*) FILTER (WHERE e.art = 'antwort' AND e.richtig)   AS richtige,
             COUNT(DISTINCT e.station) FILTER (WHERE e.art = 'antwort') AS stationen,
             MAX(e.tag)                                                AS zuletzt
      FROM teilnehmer t
      LEFT JOIN ereignisse e ON e.teilnehmer_id = t.id
      GROUP BY t.id, t.deckname, t.erstellt
      ORDER BY t.deckname`;

    const verlauf = await db`
      SELECT tag,
             COUNT(*)                        AS antworten,
             COUNT(*) FILTER (WHERE richtig) AS richtige,
             COUNT(DISTINCT teilnehmer_id)   AS kinder
      FROM ereignisse
      WHERE art = 'antwort'
      GROUP BY tag
      ORDER BY tag`;

    const zahl = function (x) { return Number(x) || 0; };

    return json(res, 200, {
      ueberblick: {
        kinder: zahl(ueberblick.kinder),
        antworten: zahl(ueberblick.antworten),
        richtige: zahl(ueberblick.richtige),
        durchgaenge: zahl(ueberblick.durchgaenge)
      },
      faecher: faecher.map(function (z) {
        return {
          fach: z.fach,
          antworten: zahl(z.antworten),
          richtige: zahl(z.richtige),
          karten: zahl(z.karten),
          kinder: zahl(z.kinder)
        };
      }),
      woerter: woerter.map(function (z) {
        return { fach: z.fach, wort: z.wort, antworten: zahl(z.antworten), richtige: zahl(z.richtige), kinder: zahl(z.kinder) };
      }),
      stationen: stationen.map(function (z) {
        return {
          station: zahl(z.station),
          name: STATIONSNAMEN[zahl(z.station)] || ('Station ' + z.station),
          antworten: zahl(z.antworten),
          richtige: zahl(z.richtige),
          kinder: zahl(z.kinder)
        };
      }),
      kinder: kinder.map(function (z) {
        return {
          deckname: z.deckname,
          karten: zahl(z.karten),
          antworten: zahl(z.antworten),
          richtige: zahl(z.richtige),
          stationen: zahl(z.stationen),
          zuletzt: z.zuletzt ? String(z.zuletzt).slice(0, 10) : null
        };
      }),
      verlauf: verlauf.map(function (z) {
        return {
          tag: String(z.tag).slice(0, 10),
          antworten: zahl(z.antworten),
          richtige: zahl(z.richtige),
          kinder: zahl(z.kinder)
        };
      })
    });
  } catch (fehler) {
    console.error('statistik:', fehler);
    return json(res, 500, { fehler: 'Die Auswertung konnte nicht geladen werden.' });
  }
};
