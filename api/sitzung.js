/*
 * POST /api/sitzung
 *
 * Ohne Code:  legt ein neues Kind an und gibt Deckname + Merkcode zurück.
 * Mit Code:   meldet ein Kind auf einem weiteren Gerät wieder an und
 *             liefert seinen bisherigen Lernstand.
 */

const { json, koerper, nurPost } = require('./_http.js');
const { sql, schemaSicherstellen, teilnehmerZuCode, standLesen } = require('./_db.js');
const { deckname, merkcode, codeNormalisieren } = require('./_namen.js');

const LEERER_STAND = { gesehen: [], stationen: {} };

async function neuAnlegen() {
  const db = sql();
  // Bei Namens- oder Codekollision einfach neu würfeln.
  for (let versuch = 0; versuch < 25; versuch++) {
    const name = deckname();
    const code = merkcode();
    const zeilen = await db`
      INSERT INTO teilnehmer (code, deckname)
      VALUES (${code}, ${name})
      ON CONFLICT DO NOTHING
      RETURNING id, code, deckname`;
    if (zeilen.length) return zeilen[0];
  }
  return null;
}

module.exports = async function (req, res) {
  if (nurPost(req, res)) return;

  try {
    await schemaSicherstellen();
    const daten = await koerper(req);

    if (daten.code) {
      const code = codeNormalisieren(daten.code);
      if (!code) return json(res, 400, { fehler: 'Der Code sieht nicht richtig aus. Er besteht aus 8 Zeichen.' });

      const kind = await teilnehmerZuCode(code);
      if (!kind) return json(res, 404, { fehler: 'Diesen Code kennen wir nicht. Bitte noch einmal prüfen.' });

      return json(res, 200, {
        deckname: kind.deckname,
        code: kind.code,
        stand: await standLesen(kind.id)
      });
    }

    const kind = await neuAnlegen();
    if (!kind) return json(res, 503, { fehler: 'Es konnte gerade kein freier Deckname vergeben werden.' });

    return json(res, 201, { deckname: kind.deckname, code: kind.code, stand: LEERER_STAND });
  } catch (fehler) {
    console.error('sitzung:', fehler);
    return json(res, 500, { fehler: 'Die Verbindung zur Datenbank hat nicht geklappt.' });
  }
};
