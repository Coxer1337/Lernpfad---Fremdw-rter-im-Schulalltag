/*
 * Lernpfad "Fremdwörter im Schulalltag"
 *
 * Aufbau: 18 Fachbereiche, in jedem vier Stationen, die ihre Aufgaben aus
 * js/data.js erzeugen. Jedes Kind arbeitet unter einem Decknamen; der Lernstand
 * liegt auf dem Server, zusätzlich lokal als Zwischenspeicher für den Fall,
 * dass die Verbindung fehlt.
 */

'use strict';

const SITZUNG_SCHLUESSEL = 'lernpfad-sitzung-v1';
const AUSGANG_SCHLUESSEL = 'lernpfad-ausgang-v2';
const STAND_SCHLUESSEL = 'lernpfad-stand-v2';

const FRAGEN_HOECHSTENS = 12;
const ANTWORTEN_PRO_FRAGE = 4;

const STATIONEN = [
  {
    nr: 1,
    titel: 'Entdecken',
    beschreibung: 'Blättere durch alle Wortkarten des Fachs. Jede Karte zeigt die Bedeutung und einen Beispielsatz.',
    art: 'karten'
  },
  {
    nr: 2,
    titel: 'Bedeutung treffen',
    beschreibung: 'Wähle zu jedem Begriff die richtige Bedeutung aus.',
    art: 'quiz'
  },
  {
    nr: 3,
    titel: 'Lückentext',
    beschreibung: 'Setze den passenden Begriff in den Satz ein.',
    art: 'quiz'
  },
  {
    nr: 4,
    titel: 'Begriff finden',
    beschreibung: 'Du liest die Erklärung – welcher Begriff ist gemeint?',
    art: 'quiz'
  }
];

/* ---------- Hilfsfunktionen ---------- */

function mische(liste) {
  const a = liste.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function el(tag, klasse, text) {
  const n = document.createElement(tag);
  if (klasse) n.className = klasse;
  if (text !== undefined) n.textContent = text;
  return n;
}

function sterne(quote) {
  if (quote >= 0.9) return 3;
  if (quote >= 0.75) return 2;
  if (quote >= 0.5) return 1;
  return 0;
}

function lies(schluessel, ersatz) {
  try {
    const roh = localStorage.getItem(schluessel);
    return roh ? JSON.parse(roh) : ersatz;
  } catch (e) {
    return ersatz;
  }
}

function schreib(schluessel, wert) {
  try {
    localStorage.setItem(schluessel, JSON.stringify(wert));
  } catch (e) {
    /* Privater Modus – die App läuft auch ohne lokalen Zwischenspeicher weiter. */
  }
}

/* Begriffe und Stationen werden je Fach geführt. Beide Schlüssel sind Text,
   damit sie sich unverändert speichern und mit dem Server abgleichen lassen. */
function kartenSchluessel(fach, wort) {
  return fach + '|' + wort;
}

function stationsSchluessel(fach, nr) {
  return fach + '|' + nr;
}

function fachZu(id) {
  return FAECHER.filter(function (f) { return f.id === id; })[0] || null;
}

function woerterVon(fach) {
  return WOERTER.filter(function (w) { return w.fach === fach; });
}

/* ---------- Zustand ---------- */

const leererStand = () => ({ gesehen: [], stationen: {} });

let sitzung = lies(SITZUNG_SCHLUESSEL, null);     // { deckname, code }
let stand = lies(STAND_SCHLUESSEL, leererStand());
let ausgang = lies(AUSGANG_SCHLUESSEL, { ereignisse: [], durchgaenge: [] });
let sendenLaeuft = false;
let aktuellesFach = null;

/* Führt den lokalen Stand mit dem Stand vom Server zusammen.
   Nötig, weil Ergebnisse noch in der Warteschlange liegen können, die der
   Server also noch nicht kennt – die dürfen nicht verloren gehen. */
function staendeZusammenfuehren(a, b) {
  const gesehen = a.gesehen.slice();
  b.gesehen.forEach(function (k) { if (gesehen.indexOf(k) === -1) gesehen.push(k); });

  const stationen = {};
  Object.keys(a.stationen).concat(Object.keys(b.stationen)).forEach(function (k) {
    const x = a.stationen[k] || {};
    const y = b.stationen[k] || {};
    stationen[k] = {
      abgeschlossen: !!(x.abgeschlossen || y.abgeschlossen),
      beste: Math.max(x.beste || 0, y.beste || 0),
      versuche: Math.max(x.versuche || 0, y.versuche || 0)
    };
  });
  return { gesehen: gesehen, stationen: stationen };
}

function stationErgebnis(fach, nr) {
  return stand.stationen[stationsSchluessel(fach, nr)] || null;
}

function karteGesehen(fach) {
  const liste = woerterVon(fach);
  let n = 0;
  liste.forEach(function (w) {
    if (stand.gesehen.indexOf(kartenSchluessel(fach, w.wort)) !== -1) n++;
  });
  return n;
}

function stationAbgeschlossen(fach, nr) {
  if (nr === 1) return karteGesehen(fach) >= woerterVon(fach).length;
  const e = stationErgebnis(fach, nr);
  return !!e && e.abgeschlossen;
}

function stationOffen(fach, nr) {
  return nr === 1 || stationAbgeschlossen(fach, nr - 1);
}

function stationenGeschafft(fach) {
  return STATIONEN.filter(function (s) { return stationAbgeschlossen(fach, s.nr); }).length;
}

/* ---------- Server ---------- */

async function api(pfad, daten) {
  const antwort = await fetch(pfad, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(daten)
  });
  let inhalt = {};
  try { inhalt = await antwort.json(); } catch (e) { /* leere Antwort */ }
  if (!antwort.ok) throw new Error(inhalt.fehler || 'Der Server hat nicht geantwortet.');
  return inhalt;
}

function merkeEreignis(ereignis) {
  ausgang.ereignisse.push(ereignis);
  schreib(AUSGANG_SCHLUESSEL, ausgang);
  abschicken();
}

function merkeDurchgang(durchgang) {
  ausgang.durchgaenge.push(durchgang);
  schreib(AUSGANG_SCHLUESSEL, ausgang);
  abschicken();
}

/* Schickt alles Gemerkte zum Server. Klappt das nicht, bleibt es liegen
   und wird beim nächsten Versuch mitgeschickt. */
async function abschicken() {
  if (sendenLaeuft || !sitzung) return;
  if (!ausgang.ereignisse.length && !ausgang.durchgaenge.length) return;

  sendenLaeuft = true;
  const paket = { ereignisse: ausgang.ereignisse.slice(0, 200), durchgaenge: ausgang.durchgaenge.slice(0, 20) };

  try {
    const antwort = await api('/api/ereignis', {
      code: sitzung.code,
      ereignisse: paket.ereignisse,
      durchgaenge: paket.durchgaenge
    });
    ausgang.ereignisse = ausgang.ereignisse.slice(paket.ereignisse.length);
    ausgang.durchgaenge = ausgang.durchgaenge.slice(paket.durchgaenge.length);
    schreib(AUSGANG_SCHLUESSEL, ausgang);
    if (antwort.stand) {
      stand = staendeZusammenfuehren(stand, antwort.stand);
      schreib(STAND_SCHLUESSEL, stand);
    }
    verbindungAnzeigen(true);
  } catch (fehler) {
    verbindungAnzeigen(false);
    return;
  } finally {
    sendenLaeuft = false;
  }

  // Während des Sendens kann Neues dazugekommen sein – dann gleich weiter.
  if (ausgang.ereignisse.length || ausgang.durchgaenge.length) await abschicken();
}

window.addEventListener('online', abschicken);
setInterval(abschicken, 30000);

/* ---------- Aufgaben erzeugen ---------- */

function optionenAus(richtig, pool, anzahl) {
  const andere = [];
  pool.forEach(function (x) {
    if (x !== richtig && andere.indexOf(x) === -1) andere.push(x);
  });
  const falsche = mische(andere).slice(0, Math.max(0, anzahl - 1));
  return mische(falsche.concat([richtig]));
}

function baueFragen(fach, nr) {
  const pool = woerterVon(fach);
  const auswahl = mische(pool).slice(0, Math.min(FRAGEN_HOECHSTENS, pool.length));
  const anzahl = Math.min(ANTWORTEN_PRO_FRAGE, pool.length);

  return auswahl.map(function (w) {
    if (nr === 2) {
      return {
        aufgabe: 'Was bedeutet dieser Begriff?',
        reiz: w.wort,
        optionen: optionenAus(w.bedeutung, pool.map(function (x) { return x.bedeutung; }), anzahl),
        richtig: w.bedeutung,
        erklaerung: w.wort + ': ' + w.bedeutung,
        wort: w
      };
    }
    if (nr === 3) {
      return {
        aufgabe: 'Welcher Begriff passt in die Lücke?',
        reiz: w.beispiel,
        istSatz: true,
        optionen: optionenAus(w.kurz, pool.map(function (x) { return x.kurz; }), anzahl),
        richtig: w.kurz,
        erklaerung: w.beispiel.replace('___', w.kurz) + ' – ' + w.wort + ' bedeutet: ' + w.bedeutung,
        wort: w
      };
    }
    return {
      aufgabe: 'Welcher Begriff ist gemeint?',
      reiz: w.bedeutung,
      istErklaerung: true,
      optionen: optionenAus(w.wort, pool.map(function (x) { return x.wort; }), anzahl),
      richtig: w.wort,
      erklaerung: w.wort + ': ' + w.bedeutung,
      wort: w
    };
  });
}

/* ---------- Oberfläche: Grundgerüst ---------- */

const buehne = document.getElementById('inhalt');
const heimKnopf = document.getElementById('heim');
const nameFeld = document.getElementById('deckname');
const codeKnopf = document.getElementById('codezeigen');
const verbindungFeld = document.getElementById('verbindung');

function leeren() {
  buehne.innerHTML = '';
}

function verbindungAnzeigen(verbunden) {
  const offen = ausgang.ereignisse.length + ausgang.durchgaenge.length;
  if (verbunden || offen === 0) {
    verbindungFeld.hidden = true;
    return;
  }
  verbindungFeld.hidden = false;
  verbindungFeld.textContent = 'Offline – ' + offen + ' Ergebnis' + (offen === 1 ? '' : 'se') +
    ' werden später gespeichert';
}

function kopfzeileAktualisieren() {
  const angemeldet = !!sitzung;
  nameFeld.hidden = !angemeldet;
  codeKnopf.hidden = !angemeldet;
  if (angemeldet) nameFeld.textContent = sitzung.deckname;
}

/* ---------- Anmeldung ---------- */

function zeigeAnmeldung() {
  leeren();
  heimKnopf.hidden = true;
  kopfzeileAktualisieren();

  const box = el('section', 'intro');
  box.appendChild(el('h1', null, 'Fremdwörter im Schulalltag'));
  box.appendChild(el('p', 'intro__text',
    'Hier lernst du ' + WOERTER.length + ' Fachbegriffe kennen, die dir in der Schule jeden Tag begegnen – ' +
    'von Deutsch über Mathematik bis zu den Wörtern in Arbeitsaufträgen. ' +
    'Du bekommst dafür einen Decknamen; deinen richtigen Namen braucht niemand.'));

  const wahl = el('div', 'anmeldung');

  const neuKarte = el('article', 'anmeldung__karte');
  neuKarte.appendChild(el('h2', null, 'Zum ersten Mal hier?'));
  neuKarte.appendChild(el('p', null, 'Du bekommst sofort einen Decknamen und einen Code zum Merken.'));
  const neuKnopf = el('button', 'knopf', 'Decknamen bekommen');
  neuKnopf.type = 'button';
  neuKnopf.addEventListener('click', function () { neuAnmelden(neuKnopf); });
  neuKarte.appendChild(neuKnopf);
  wahl.appendChild(neuKarte);

  const altKarte = el('article', 'anmeldung__karte');
  altKarte.appendChild(el('h2', null, 'Schon einen Code?'));
  altKarte.appendChild(el('p', null, 'Gib ihn hier ein, dann geht es dort weiter, wo du aufgehört hast.'));

  const form = el('form', 'anmeldung__form');
  const feld = el('input', 'anmeldung__feld');
  feld.type = 'text';
  feld.placeholder = 'ABCD-1234';
  feld.setAttribute('aria-label', 'Dein Code');
  feld.autocomplete = 'off';
  feld.spellcheck = false;
  feld.maxLength = 12;
  const abKnopf = el('button', 'knopf', 'Weiter');
  abKnopf.type = 'submit';
  form.appendChild(feld);
  form.appendChild(abKnopf);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    mitCodeAnmelden(feld.value, abKnopf);
  });
  altKarte.appendChild(form);
  wahl.appendChild(altKarte);

  box.appendChild(wahl);

  const meldung = el('p', 'meldung');
  meldung.id = 'anmeldemeldung';
  meldung.hidden = true;
  box.appendChild(meldung);

  buehne.appendChild(box);
}

function anmeldeFehler(text) {
  const m = document.getElementById('anmeldemeldung');
  if (!m) return;
  m.hidden = false;
  m.className = 'meldung meldung--fehler';
  m.textContent = text;
}

async function neuAnmelden(knopf) {
  knopf.disabled = true;
  knopf.textContent = 'Einen Moment …';
  try {
    const antwort = await api('/api/sitzung', {});
    sitzungUebernehmen(antwort);
    zeigeWillkommen();
  } catch (fehler) {
    knopf.disabled = false;
    knopf.textContent = 'Decknamen bekommen';
    anmeldeFehler(fehler.message);
  }
}

async function mitCodeAnmelden(code, knopf) {
  if (!code.trim()) return anmeldeFehler('Bitte gib deinen Code ein.');
  knopf.disabled = true;
  try {
    const antwort = await api('/api/sitzung', { code: code });
    // Nur zusammenführen, wenn auf diesem Gerät dasselbe Kind weitermacht.
    sitzungUebernehmen(antwort, !!sitzung && sitzung.code === antwort.code);
    zeigeFaecher();
  } catch (fehler) {
    knopf.disabled = false;
    anmeldeFehler(fehler.message);
  }
}

function sitzungUebernehmen(antwort, zusammenfuehren) {
  const vomServer = antwort.stand || leererStand();
  sitzung = { deckname: antwort.deckname, code: antwort.code };
  stand = zusammenfuehren ? staendeZusammenfuehren(stand, vomServer) : vomServer;
  schreib(SITZUNG_SCHLUESSEL, sitzung);
  schreib(STAND_SCHLUESSEL, stand);
  kopfzeileAktualisieren();
}

function zeigeWillkommen() {
  leeren();
  heimKnopf.hidden = true;
  kopfzeileAktualisieren();

  const box = el('section', 'ergebnis');
  box.appendChild(el('h2', null, 'Das bist ab jetzt du:'));
  box.appendChild(el('p', 'willkommen__name', sitzung.deckname));
  box.appendChild(el('p', 'willkommen__text',
    'Unter diesem Namen siehst du deinen Fortschritt. Deine Lehrkraft sieht nur den Decknamen, nicht deinen echten Namen.'));

  box.appendChild(el('p', 'willkommen__codelabel', 'Dein Code zum Merken:'));
  box.appendChild(el('p', 'willkommen__code', sitzung.code));
  box.appendChild(el('p', 'willkommen__text',
    'Schreib ihn dir auf. Mit dem Code kommst du auch von einem anderen Gerät – zum Beispiel von zuhause – wieder zu deinem Lernstand.'));

  const knopf = el('button', 'knopf', 'Los geht’s');
  knopf.type = 'button';
  knopf.addEventListener('click', zeigeFaecher);
  box.appendChild(knopf);
  buehne.appendChild(box);
}

function zeigeCode() {
  leeren();
  heimKnopf.hidden = false;
  const box = el('section', 'ergebnis');
  box.appendChild(el('h2', null, sitzung.deckname));
  box.appendChild(el('p', 'willkommen__codelabel', 'Dein Code:'));
  box.appendChild(el('p', 'willkommen__code', sitzung.code));
  box.appendChild(el('p', 'willkommen__text',
    'Mit diesem Code kommst du auf jedem Gerät zu deinem Lernstand zurück.'));

  const navi = el('div', 'navi');
  const abmelden = el('button', 'knopf knopf--leise', 'Auf diesem Gerät abmelden');
  abmelden.type = 'button';
  abmelden.addEventListener('click', function () {
    if (!window.confirm('Abmelden? Ohne deinen Code kommst du nicht mehr an deinen Lernstand.')) return;
    sitzung = null;
    stand = leererStand();
    schreib(SITZUNG_SCHLUESSEL, null);
    schreib(STAND_SCHLUESSEL, stand);
    zeigeAnmeldung();
  });
  const zurueck = el('button', 'knopf', 'Zurück zu den Fächern');
  zurueck.type = 'button';
  zurueck.addEventListener('click', zeigeFaecher);
  navi.appendChild(abmelden);
  navi.appendChild(zurueck);
  box.appendChild(navi);
  buehne.appendChild(box);
}

/* ---------- Fächerwahl ---------- */

function zeigeFaecher() {
  if (!sitzung) return zeigeAnmeldung();
  aktuellesFach = null;
  leeren();
  heimKnopf.hidden = true;
  kopfzeileAktualisieren();

  const fertig = FAECHER.filter(function (f) { return stationenGeschafft(f.id) === STATIONEN.length; }).length;

  const kopf = el('section', 'intro');
  kopf.appendChild(el('h1', null, 'Deine Lernpfade'));
  kopf.appendChild(el('p', 'intro__text',
    'Such dir ein Fach aus. In jedem Fach wartet derselbe Weg: Karten ansehen, ' +
    'Bedeutungen treffen, Lücken füllen, Begriffe finden. Du kannst jederzeit wechseln.'));

  const balken = el('div', 'fortschritt');
  const wert = el('div', 'fortschritt__wert');
  wert.style.width = Math.round((fertig / FAECHER.length) * 100) + '%';
  balken.appendChild(wert);
  kopf.appendChild(balken);
  kopf.appendChild(el('p', 'fortschritt__text',
    fertig + ' von ' + FAECHER.length + ' Fächern ganz geschafft'));
  buehne.appendChild(kopf);

  let letzterBereich = null;
  let liste = null;

  FAECHER.forEach(function (f) {
    if (f.bereich !== letzterBereich) {
      letzterBereich = f.bereich;
      buehne.appendChild(el('h2', 'bereich', f.bereich));
      liste = el('ul', 'faecher');
      buehne.appendChild(liste);
    }

    const gesamt = woerterVon(f.id).length;
    const geschafft = stationenGeschafft(f.id);
    const karten = karteGesehen(f.id);
    const ganz = geschafft === STATIONEN.length;

    const li = el('li', 'fach' + (ganz ? ' fach--fertig' : ''));
    const knopf = el('button', 'fach__knopf');
    knopf.type = 'button';

    const zeile = el('div', 'fach__kopf');
    zeile.appendChild(el('span', 'fach__name', f.kurz));
    zeile.appendChild(el('span', 'fach__zahl', gesamt + ' Begriffe'));
    knopf.appendChild(zeile);

    const punkte = el('div', 'fach__punkte');
    STATIONEN.forEach(function (s) {
      punkte.appendChild(el('span',
        'punkt' + (stationAbgeschlossen(f.id, s.nr) ? ' punkt--voll' : ''),
        String(s.nr)));
    });
    knopf.appendChild(punkte);

    let meta;
    if (ganz) meta = 'Alle vier Stationen geschafft';
    else if (geschafft > 0) meta = geschafft + ' von ' + STATIONEN.length + ' Stationen geschafft';
    else if (karten > 0) meta = karten + ' von ' + gesamt + ' Karten angesehen';
    else meta = 'Noch nicht begonnen';
    knopf.appendChild(el('p', 'fach__meta', meta));

    knopf.addEventListener('click', function () { zeigeUebersicht(f.id); });
    li.appendChild(knopf);
    liste.appendChild(li);
  });

  verbindungAnzeigen(ausgang.ereignisse.length + ausgang.durchgaenge.length === 0);
}

/* ---------- Stationen eines Fachs ---------- */

function zeigeUebersicht(fachId) {
  if (!sitzung) return zeigeAnmeldung();
  const f = fachZu(fachId);
  if (!f) return zeigeFaecher();

  aktuellesFach = fachId;
  leeren();
  heimKnopf.hidden = false;
  kopfzeileAktualisieren();

  const gesamt = woerterVon(fachId).length;
  const fertig = stationenGeschafft(fachId);

  const kopf = el('section', 'intro');
  kopf.appendChild(el('p', 'intro__ober', f.bereich));
  kopf.appendChild(el('h1', null, f.name));
  kopf.appendChild(el('p', 'intro__text',
    gesamt + ' Begriffe in vier Stationen. Jede Station stellt sich jedes Mal neu zusammen – ' +
    'wiederholen lohnt sich also.'));

  const balken = el('div', 'fortschritt');
  const wert = el('div', 'fortschritt__wert');
  wert.style.width = Math.round((fertig / STATIONEN.length) * 100) + '%';
  balken.appendChild(wert);
  kopf.appendChild(balken);
  kopf.appendChild(el('p', 'fortschritt__text', fertig + ' von ' + STATIONEN.length + ' Stationen geschafft'));
  buehne.appendChild(kopf);

  const pfad = el('ol', 'pfad');
  STATIONEN.forEach(function (s) {
    const offen = stationOffen(fachId, s.nr);
    const fert = stationAbgeschlossen(fachId, s.nr);
    const erg = stationErgebnis(fachId, s.nr);

    const li = el('li', 'station' + (offen ? '' : ' station--zu') + (fert ? ' station--fertig' : ''));
    li.appendChild(el('span', 'station__nr', fert ? '✓' : String(s.nr)));

    const text = el('div', 'station__text');
    text.appendChild(el('h2', 'station__titel', s.titel));
    text.appendChild(el('p', 'station__kurz', s.beschreibung));

    if (s.nr === 1) {
      const gesehen = karteGesehen(fachId);
      if (gesehen > 0) {
        text.appendChild(el('p', 'station__meta', gesehen + ' von ' + gesamt + ' Karten angesehen'));
      }
    }
    if (erg && erg.beste !== undefined) {
      const anz = sterne(erg.beste);
      text.appendChild(el('p', 'station__meta',
        '★'.repeat(anz) + '☆'.repeat(3 - anz) + '  bestes Ergebnis: ' + Math.round(erg.beste * 100) + ' %'));
    }
    li.appendChild(text);

    const knopf = el('button', 'knopf knopf--klein', fert ? 'Nochmal üben' : (s.nr === 1 ? 'Karten ansehen' : 'Station starten'));
    knopf.type = 'button';
    if (!offen) {
      knopf.disabled = true;
      knopf.textContent = 'Erst Station ' + (s.nr - 1) + ' abschliessen';
    } else {
      knopf.addEventListener('click', function () { starteStation(fachId, s.nr); });
    }
    li.appendChild(knopf);
    pfad.appendChild(li);
  });
  buehne.appendChild(pfad);

  if (fertig === STATIONEN.length) {
    const ziel = el('section', 'ziel');
    ziel.appendChild(el('h2', null, f.kurz + ' geschafft!'));
    ziel.appendChild(el('p', null,
      'Du hast alle vier Stationen dieses Fachs abgeschlossen. Du kannst jede Station beliebig oft ' +
      'wiederholen – die Aufgaben werden jedes Mal neu zusammengestellt.'));
    buehne.appendChild(ziel);
  }

  const zurueck = el('button', 'knopf knopf--leise', '← Andere Fächer');
  zurueck.type = 'button';
  zurueck.addEventListener('click', zeigeFaecher);
  buehne.appendChild(zurueck);

  verbindungAnzeigen(ausgang.ereignisse.length + ausgang.durchgaenge.length === 0);
}

function starteStation(fachId, nr) {
  aktuellesFach = fachId;
  heimKnopf.hidden = false;
  if (STATIONEN[nr - 1].art === 'karten') zeigeKarten(fachId);
  else starteQuiz(fachId, nr);
}

/* ---------- Station 1: Wortkarten ---------- */

function zeigeKarten(fachId) {
  const f = fachZu(fachId);
  const reihenfolge = woerterVon(fachId);
  let index = 0;

  function zeichne() {
    leeren();
    const w = reihenfolge[index];

    const kopf = el('div', 'stationkopf');
    kopf.appendChild(el('p', 'stationkopf__label', f.kurz + ' · Station 1 · Entdecken'));
    kopf.appendChild(el('p', 'stationkopf__zaehler', 'Karte ' + (index + 1) + ' von ' + reihenfolge.length));
    buehne.appendChild(kopf);

    const karte = el('article', 'karte');
    karte.appendChild(el('p', 'karte__kategorie', f.name));
    karte.appendChild(el('h2', 'karte__wort', w.wort));
    karte.appendChild(el('p', 'karte__bedeutung', w.bedeutung));

    const liste = el('dl', 'karte__details');
    liste.appendChild(el('dt', null, 'Beispiel'));
    liste.appendChild(el('dd', null, w.beispiel.replace('___', w.kurz)));
    karte.appendChild(liste);
    buehne.appendChild(karte);

    const navi = el('div', 'navi');
    const zurueck = el('button', 'knopf knopf--leise', '← Zurück');
    zurueck.type = 'button';
    zurueck.disabled = index === 0;
    zurueck.addEventListener('click', function () { if (index > 0) { index--; zeichne(); } });

    const weiter = el('button', 'knopf', index === reihenfolge.length - 1 ? 'Station abschliessen' : 'Weiter →');
    weiter.type = 'button';
    weiter.addEventListener('click', function () {
      if (index === reihenfolge.length - 1) zeigeKartenEnde(fachId);
      else { index++; zeichne(); }
    });

    navi.appendChild(zurueck);
    navi.appendChild(weiter);
    buehne.appendChild(navi);

    const leiste = el('div', 'fortschritt fortschritt--schmal');
    const wert = el('div', 'fortschritt__wert');
    wert.style.width = Math.round(((index + 1) / reihenfolge.length) * 100) + '%';
    leiste.appendChild(wert);
    buehne.appendChild(leiste);

    const schluessel = kartenSchluessel(fachId, w.wort);
    if (stand.gesehen.indexOf(schluessel) === -1) {
      stand.gesehen.push(schluessel);
      schreib(STAND_SCHLUESSEL, stand);
      merkeEreignis({ art: 'karte', fach: fachId, station: 1, wort: w.wort });
    }
  }

  zeichne();
}

function zeigeKartenEnde(fachId) {
  const f = fachZu(fachId);
  leeren();
  const box = el('section', 'ergebnis');
  box.appendChild(el('h2', null, 'Alle Karten angesehen'));
  box.appendChild(el('p', null,
    'Du kennst jetzt alle ' + woerterVon(fachId).length + ' Begriffe aus ' + f.kurz +
    '. In Station 2 prüfst du, ob die Bedeutungen sitzen.'));
  const knopf = el('button', 'knopf', 'Weiter zu den Stationen');
  knopf.type = 'button';
  knopf.addEventListener('click', function () { zeigeUebersicht(fachId); });
  box.appendChild(knopf);
  buehne.appendChild(box);
}

/* ---------- Stationen 2–4: Quiz ---------- */

let aktivesQuiz = null;

function starteQuiz(fachId, nr) {
  aktivesQuiz = {
    fach: fachId,
    nr: nr,
    fragen: baueFragen(fachId, nr),
    index: 0,
    richtig: 0,
    beantwortet: false
  };
  zeichneFrage();
}

function zeichneFrage() {
  const q = aktivesQuiz;
  const frage = q.fragen[q.index];
  const s = STATIONEN[q.nr - 1];
  const f = fachZu(q.fach);
  leeren();

  const kopf = el('div', 'stationkopf');
  kopf.appendChild(el('p', 'stationkopf__label', f.kurz + ' · Station ' + s.nr + ' · ' + s.titel));
  kopf.appendChild(el('p', 'stationkopf__zaehler', 'Frage ' + (q.index + 1) + ' von ' + q.fragen.length));
  buehne.appendChild(kopf);

  const leiste = el('div', 'fortschritt fortschritt--schmal');
  const wert = el('div', 'fortschritt__wert');
  wert.style.width = Math.round((q.index / q.fragen.length) * 100) + '%';
  leiste.appendChild(wert);
  buehne.appendChild(leiste);

  const block = el('section', 'frage');
  block.appendChild(el('p', 'frage__aufgabe', frage.aufgabe));

  if (frage.istSatz) {
    const satz = el('p', 'frage__satz');
    const teile = frage.reiz.split('___');
    satz.appendChild(document.createTextNode(teile[0]));
    satz.appendChild(el('span', 'luecke', '          '));
    satz.appendChild(document.createTextNode(teile[1] || ''));
    block.appendChild(satz);
  } else if (frage.istErklaerung) {
    block.appendChild(el('p', 'frage__satz', frage.reiz));
  } else {
    block.appendChild(el('p', 'frage__wort', frage.reiz));
  }
  if (frage.hinweis) block.appendChild(el('p', 'frage__hinweis', frage.hinweis));
  buehne.appendChild(block);

  const antworten = el('div', 'antworten');
  frage.optionen.forEach(function (opt, i) {
    const knopf = el('button', 'antwort');
    knopf.type = 'button';
    knopf.appendChild(el('span', 'antwort__taste', String(i + 1)));
    knopf.appendChild(el('span', 'antwort__text', opt));
    knopf.dataset.wert = opt;
    knopf.addEventListener('click', function () { antworte(opt); });
    antworten.appendChild(knopf);
  });
  buehne.appendChild(antworten);

  const rueck = el('div', 'rueckmeldung');
  rueck.id = 'rueckmeldung';
  buehne.appendChild(rueck);

  q.beantwortet = false;
}

function antworte(wert) {
  const q = aktivesQuiz;
  if (q.beantwortet) return;
  q.beantwortet = true;

  const frage = q.fragen[q.index];
  const istRichtig = wert === frage.richtig;
  if (istRichtig) q.richtig++;

  merkeEreignis({
    art: 'antwort',
    fach: q.fach,
    station: q.nr,
    wort: frage.wort.wort,
    richtig: istRichtig
  });

  Array.prototype.forEach.call(document.querySelectorAll('.antwort'), function (k) {
    k.disabled = true;
    if (k.dataset.wert === frage.richtig) k.classList.add('antwort--richtig');
    else if (k.dataset.wert === wert) k.classList.add('antwort--falsch');
  });

  const rueck = document.getElementById('rueckmeldung');
  rueck.className = 'rueckmeldung rueckmeldung--' + (istRichtig ? 'gut' : 'schlecht');
  rueck.appendChild(el('p', 'rueckmeldung__urteil', istRichtig ? 'Richtig!' : 'Noch nicht ganz.'));
  rueck.appendChild(el('p', 'rueckmeldung__text', frage.erklaerung));

  const weiter = el('button', 'knopf', q.index === q.fragen.length - 1 ? 'Ergebnis ansehen' : 'Nächste Frage →');
  weiter.type = 'button';
  weiter.addEventListener('click', naechsteFrage);
  rueck.appendChild(weiter);
  weiter.focus();
}

function naechsteFrage() {
  const q = aktivesQuiz;
  if (q.index === q.fragen.length - 1) zeigeQuizErgebnis();
  else { q.index++; zeichneFrage(); }
}

function zeigeQuizErgebnis() {
  const q = aktivesQuiz;
  const f = fachZu(q.fach);
  const quote = q.richtig / q.fragen.length;
  const anz = sterne(quote);
  const schluessel = stationsSchluessel(q.fach, q.nr);
  const alt = stand.stationen[schluessel] || {};

  stand.stationen[schluessel] = {
    abgeschlossen: true,
    beste: Math.max(alt.beste || 0, quote),
    versuche: (alt.versuche || 0) + 1
  };
  schreib(STAND_SCHLUESSEL, stand);
  merkeDurchgang({ fach: q.fach, station: q.nr, richtig: q.richtig, gesamt: q.fragen.length });

  leeren();
  const box = el('section', 'ergebnis');
  box.appendChild(el('h2', null, 'Station ' + q.nr + ' geschafft'));
  box.appendChild(el('p', 'ergebnis__ober', f.name));
  box.appendChild(el('p', 'ergebnis__sterne', '★'.repeat(anz) + '☆'.repeat(3 - anz)));
  box.appendChild(el('p', 'ergebnis__zahl', q.richtig + ' von ' + q.fragen.length + ' richtig'));

  let rat;
  if (quote >= 0.9) rat = 'Sehr stark. Du kannst direkt zur nächsten Station weitergehen.';
  else if (quote >= 0.75) rat = 'Gut gemacht. Ein zweiter Durchgang mit neuen Begriffen festigt das noch.';
  else rat = 'Sieh dir die Wortkarten in Station 1 noch einmal an und versuche es dann erneut.';
  box.appendChild(el('p', 'ergebnis__rat', rat));

  const navi = el('div', 'navi');
  const nochmal = el('button', 'knopf knopf--leise', 'Nochmal üben');
  nochmal.type = 'button';
  nochmal.addEventListener('click', function () { starteQuiz(q.fach, q.nr); });
  navi.appendChild(nochmal);

  const naechste = STATIONEN[q.nr];
  if (naechste) {
    const weiter = el('button', 'knopf', 'Station ' + naechste.nr + ': ' + naechste.titel + ' →');
    weiter.type = 'button';
    weiter.addEventListener('click', function () { starteStation(q.fach, naechste.nr); });
    navi.appendChild(weiter);
  } else {
    const weiter = el('button', 'knopf', 'Zu den Stationen');
    weiter.type = 'button';
    weiter.addEventListener('click', function () { zeigeUebersicht(q.fach); });
    navi.appendChild(weiter);
  }
  box.appendChild(navi);

  const raus = el('button', 'knopf knopf--leise', '← Andere Fächer');
  raus.type = 'button';
  raus.addEventListener('click', zeigeFaecher);
  box.appendChild(raus);

  buehne.appendChild(box);
}

/* ---------- Tastatur ---------- */

document.addEventListener('keydown', function (e) {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target && e.target.tagName === 'INPUT') return;
  const knoepfe = document.querySelectorAll('.antwort');
  if (/^[1-9]$/.test(e.key) && knoepfe.length) {
    const k = knoepfe[Number(e.key) - 1];
    if (k && !k.disabled) { k.click(); e.preventDefault(); }
  }
});

/* ---------- Start ---------- */

heimKnopf.addEventListener('click', function () {
  if (aktuellesFach) zeigeUebersicht(aktuellesFach);
  else zeigeFaecher();
});
codeKnopf.addEventListener('click', zeigeCode);

async function starten() {
  kopfzeileAktualisieren();
  if (!sitzung) return zeigeAnmeldung();

  zeigeFaecher();
  // Lernstand vom Server nachladen, falls das Kind auf mehreren Geräten übt.
  try {
    const antwort = await api('/api/sitzung', { code: sitzung.code });
    sitzungUebernehmen(antwort, true);
    await abschicken();
    zeigeFaecher();
  } catch (fehler) {
    verbindungAnzeigen(false);
  }
}

starten();
