/* Kleine Helfer, die alle API-Funktionen teilen. */

function json(res, status, daten) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(daten));
}

function koerper(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise(function (fertig) {
    let roh = '';
    req.on('data', function (stueck) {
      roh += stueck;
      if (roh.length > 100000) req.destroy(); // Schutz vor übergroßen Anfragen
    });
    req.on('end', function () {
      try { fertig(roh ? JSON.parse(roh) : {}); } catch (e) { fertig({}); }
    });
    req.on('error', function () { fertig({}); });
  });
}

function nurPost(req, res) {
  if (req.method === 'POST') return false;
  json(res, 405, { fehler: 'Nur POST erlaubt.' });
  return true;
}

/* Vergleich ohne frühen Abbruch, damit die Laufzeit nichts über das Passwort verrät. */
function gleich(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let unterschied = 0;
  for (let i = 0; i < a.length; i++) unterschied |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return unterschied === 0;
}

module.exports = { json, koerper, nurPost, gleich };
