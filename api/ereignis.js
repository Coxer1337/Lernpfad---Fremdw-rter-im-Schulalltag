/*
 * POST /api/ereignis
 *
 * Nimmt die Ereignisse eines Kindes entgegen – einzeln oder als Paket,
 * damit die App auch nach einer Unterbrechung nachliefern kann.
 *
 * { code, ereignisse: [ {art:'karte', fach, station, wort} |
 *                       {art:'antwort', fach, station, wort, richtig} ],
 *   durchgaenge: [ {fach, station, richtig, gesamt} ] }
 */

const { json, koerper, nurPost } = require('./_http.js');
const { sql, schemaSicherstellen, teilnehmerZuCode, standLesen } = require('./_db.js');
const { codeNormalisieren } = require('./_namen.js');

const MAX_PRO_ANFRAGE = 200;
const STATIONEN = [1, 2, 3, 4];

/* Das Fach kommt als Kennung aus js/data.js (Kleinbuchstaben, Ziffern, Bindestrich). */
function sauberesFach(wert) {
  if (typeof wert !== 'string') return null;
  if (!/^[a-z0-9-]{1,60}$/.test(wert)) return null;
  return wert;
}

function sauberesEreignis(e) {
  if (!e || (e.art !== 'karte' && e.art !== 'antwort')) return null;
  if (STATIONEN.indexOf(Number(e.station)) === -1) return null;
  if (typeof e.wort !== 'string' || !e.wort || e.wort.length > 60) return null;
  const fach = sauberesFach(e.fach);
  if (!fach) return null;
  return {
    art: e.art,
    fach: fach,
    station: Number(e.station),
    wort: e.wort,
    richtig: e.art === 'antwort' ? !!e.richtig : null
  };
}

function saubererDurchgang(d) {
  if (!d) return null;
  const station = Number(d.station);
  const gesamt = Number(d.gesamt);
  const richtig = Number(d.richtig);
  const fach = sauberesFach(d && d.fach);
  if (!fach) return null;
  if (STATIONEN.indexOf(station) === -1) return null;
  if (!Number.isInteger(gesamt) || gesamt < 1 || gesamt > 100) return null;
  if (!Number.isInteger(richtig) || richtig < 0 || richtig > gesamt) return null;
  return { fach: fach, station: station, richtig: richtig, gesamt: gesamt };
}

module.exports = async function (req, res) {
  if (nurPost(req, res)) return;

  try {
    await schemaSicherstellen();
    const daten = await koerper(req);

    const code = codeNormalisieren(daten.code);
    if (!code) return json(res, 400, { fehler: 'Kein gültiger Code.' });

    const kind = await teilnehmerZuCode(code);
    if (!kind) return json(res, 404, { fehler: 'Diesen Code kennen wir nicht.' });

    const ereignisse = (Array.isArray(daten.ereignisse) ? daten.ereignisse : [])
      .slice(0, MAX_PRO_ANFRAGE).map(sauberesEreignis).filter(Boolean);
    const durchgaenge = (Array.isArray(daten.durchgaenge) ? daten.durchgaenge : [])
      .slice(0, 20).map(saubererDurchgang).filter(Boolean);

    const db = sql();

    for (const e of ereignisse) {
      if (e.art === 'karte') {
        // Eine Karte zählt einmal, auch wenn sie mehrfach angesehen wird.
        await db`
          INSERT INTO ereignisse (teilnehmer_id, art, fach, station, wort, richtig)
          SELECT ${kind.id}, 'karte', ${e.fach}, ${e.station}, ${e.wort}, NULL
          WHERE NOT EXISTS (
            SELECT 1 FROM ereignisse
            WHERE teilnehmer_id = ${kind.id} AND art = 'karte'
              AND fach = ${e.fach} AND wort = ${e.wort}
          )`;
      } else {
        await db`
          INSERT INTO ereignisse (teilnehmer_id, art, fach, station, wort, richtig)
          VALUES (${kind.id}, 'antwort', ${e.fach}, ${e.station}, ${e.wort}, ${e.richtig})`;
      }
    }

    for (const d of durchgaenge) {
      await db`
        INSERT INTO durchgaenge (teilnehmer_id, fach, station, richtig, gesamt)
        VALUES (${kind.id}, ${d.fach}, ${d.station}, ${d.richtig}, ${d.gesamt})`;
    }

    return json(res, 200, {
      gespeichert: ereignisse.length + durchgaenge.length,
      stand: await standLesen(kind.id)
    });
  } catch (fehler) {
    console.error('ereignis:', fehler);
    return json(res, 500, { fehler: 'Speichern hat nicht geklappt.' });
  }
};
