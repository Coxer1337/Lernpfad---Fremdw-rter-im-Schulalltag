/*
 * Auswertung für die Lehrkraft.
 *
 * Zeigt, woran die Klasse als Ganzes hängt (welche Wörter, welche Station)
 * und wie weit die einzelnen Decknamen gekommen sind – als Grundlage für
 * formative Rückmeldung, nicht zur Benotung.
 */

'use strict';

const PASSWORT_SCHLUESSEL = 'lernpfad-lehrkraft';

const buehne = document.getElementById('inhalt');
const neuladenKnopf = document.getElementById('neuladen');

function el(tag, klasse, text) {
  const n = document.createElement(tag);
  if (klasse) n.className = klasse;
  if (text !== undefined) n.textContent = text;
  return n;
}

function prozent(teil, ganzes) {
  if (!ganzes) return '–';
  return Math.round((teil / ganzes) * 100) + ' %';
}

function quote(teil, ganzes) {
  return ganzes ? teil / ganzes : 0;
}

function leeren() { buehne.innerHTML = ''; }

/* Fachkennungen aus js/data.js in lesbare Namen übersetzen. */
function fachName(id) {
  const f = (typeof FAECHER !== 'undefined' ? FAECHER : []).filter(function (x) { return x.id === id; })[0];
  return f ? f.name : (id || 'ohne Fach');
}

function begriffeImFach(id) {
  if (typeof WOERTER === 'undefined') return 0;
  return WOERTER.filter(function (w) { return w.fach === id; }).length;
}

function begriffeGesamt() {
  return typeof WOERTER === 'undefined' ? 0 : WOERTER.length;
}

/* ---------- Anmeldung ---------- */

function zeigeAnmeldung(fehlertext) {
  leeren();
  neuladenKnopf.hidden = true;

  const box = el('section', 'intro');
  box.appendChild(el('h1', null, 'Auswertung'));
  box.appendChild(el('p', 'intro__text', 'Bitte das Lehrkraft-Passwort eingeben.'));

  const form = el('form', 'anmeldung__form');
  const feld = el('input', 'anmeldung__feld');
  feld.type = 'password';
  feld.setAttribute('aria-label', 'Passwort');
  feld.autocomplete = 'current-password';
  const knopf = el('button', 'knopf', 'Anzeigen');
  knopf.type = 'submit';
  form.appendChild(feld);
  form.appendChild(knopf);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    laden(feld.value);
  });
  box.appendChild(form);

  if (fehlertext) {
    const m = el('p', 'meldung meldung--fehler', fehlertext);
    box.appendChild(m);
  }
  buehne.appendChild(box);
  feld.focus();
}

/* ---------- Daten holen ---------- */

async function laden(passwort) {
  leeren();
  buehne.appendChild(el('p', 'meldung', 'Daten werden geladen …'));
  try {
    const antwort = await fetch('/api/statistik', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passwort: passwort })
    });
    const daten = await antwort.json();
    if (!antwort.ok) throw new Error(daten.fehler || 'Die Auswertung ist nicht verfügbar.');
    sessionStorage.setItem(PASSWORT_SCHLUESSEL, passwort);
    zeichne(daten);
  } catch (fehler) {
    sessionStorage.removeItem(PASSWORT_SCHLUESSEL);
    zeigeAnmeldung(fehler.message);
  }
}

/* ---------- Darstellung ---------- */

function kennzahl(wert, beschriftung) {
  const k = el('div', 'kennzahl');
  k.appendChild(el('p', 'kennzahl__wert', wert));
  k.appendChild(el('p', 'kennzahl__text', beschriftung));
  return k;
}

function tabelle(kopfzeilen, zeilen) {
  const t = el('table', 'tabelle');
  const thead = el('thead');
  const kopfReihe = el('tr');
  kopfzeilen.forEach(function (k) {
    const th = el('th', k.rechts ? 'rechts' : null, k.text);
    kopfReihe.appendChild(th);
  });
  thead.appendChild(kopfReihe);
  t.appendChild(thead);

  const tbody = el('tbody');
  zeilen.forEach(function (zellen) {
    const tr = el('tr');
    zellen.forEach(function (z) {
      const td = el('td', z.klasse || null);
      if (z.knoten) td.appendChild(z.knoten);
      else td.textContent = z.text;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  t.appendChild(tbody);
  return t;
}

function balken(anteil, ton) {
  const huelle = el('div', 'balken');
  const wert = el('div', 'balken__wert' + (ton ? ' balken__wert--' + ton : ''));
  wert.style.width = Math.round(anteil * 100) + '%';
  huelle.appendChild(wert);
  return huelle;
}

function abschnitt(titel, hinweis) {
  const s = el('section', 'abschnitt');
  s.appendChild(el('h2', 'abschnitt__titel', titel));
  if (hinweis) s.appendChild(el('p', 'abschnitt__hinweis', hinweis));
  return s;
}

function zeichne(daten) {
  leeren();
  neuladenKnopf.hidden = false;

  const u = daten.ueberblick;

  /* Überblick */
  const kennzahlen = el('div', 'kennzahlen');
  kennzahlen.appendChild(kennzahl(String(u.kinder), u.kinder === 1 ? 'Kind angemeldet' : 'Kinder angemeldet'));
  kennzahlen.appendChild(kennzahl(String(u.antworten), 'Antworten insgesamt'));
  kennzahlen.appendChild(kennzahl(prozent(u.richtige, u.antworten), 'davon richtig'));
  kennzahlen.appendChild(kennzahl(String(u.durchgaenge), 'abgeschlossene Durchgänge'));
  buehne.appendChild(kennzahlen);

  if (!u.antworten) {
    const leer = abschnitt('Noch keine Daten');
    leer.appendChild(el('p', 'abschnitt__hinweis',
      'Sobald die Kinder die ersten Aufgaben bearbeitet haben, erscheint hier die Auswertung.'));
    buehne.appendChild(leer);
    return;
  }

  /* Stationen */
  const stat = abschnitt('Nach Station', 'Wo die Klasse sicher ist und wo nicht.');
  stat.appendChild(tabelle(
    [{ text: 'Station' }, { text: 'Kinder', rechts: true }, { text: 'Antworten', rechts: true }, { text: 'richtig', rechts: true }, { text: '' }],
    daten.stationen.map(function (s) {
      const q = quote(s.richtige, s.antworten);
      return [
        { text: s.station + ' · ' + s.name },
        { text: String(s.kinder), klasse: 'rechts' },
        { text: String(s.antworten), klasse: 'rechts' },
        { text: prozent(s.richtige, s.antworten), klasse: 'rechts' },
        { knoten: balken(q, q < 0.6 ? 'schwach' : (q < 0.8 ? 'mittel' : 'stark')), klasse: 'balkenzelle' }
      ];
    })
  ));
  buehne.appendChild(stat);

  /* Fächer */
  if (daten.faecher && daten.faecher.length) {
    const nachQuote = daten.faecher.slice().sort(function (a, b) {
      return quote(a.richtige, a.antworten) - quote(b.richtige, b.antworten);
    });
    const fachAbschnitt = abschnitt('Nach Fach',
      'Sortiert nach Trefferquote – oben das Fach, das der Klasse am meisten Mühe macht. ' +
      '«Karten» zählt, wie viele der Begriffe insgesamt schon angesehen wurden.');
    fachAbschnitt.appendChild(tabelle(
      [{ text: 'Fach' }, { text: 'Kinder', rechts: true }, { text: 'Karten', rechts: true },
       { text: 'Antworten', rechts: true }, { text: 'richtig', rechts: true }, { text: '' }],
      nachQuote.map(function (f) {
        const q = quote(f.richtige, f.antworten);
        const moeglich = begriffeImFach(f.fach) * Math.max(1, f.kinder);
        return [
          { text: fachName(f.fach) },
          { text: String(f.kinder), klasse: 'rechts' },
          { text: f.karten + (moeglich ? ' / ' + moeglich : ''), klasse: 'rechts' },
          { text: String(f.antworten), klasse: 'rechts' },
          { text: prozent(f.richtige, f.antworten), klasse: 'rechts' },
          { knoten: balken(q, q < 0.6 ? 'schwach' : (q < 0.8 ? 'mittel' : 'stark')), klasse: 'balkenzelle' }
        ];
      })
    ));
    buehne.appendChild(fachAbschnitt);
  }

  /* Wörter: die schwierigsten zuerst */
  const schwierig = daten.woerter.filter(function (w) { return w.antworten >= 3; });
  const wortAbschnitt = abschnitt('Nach Wort',
    'Sortiert nach Trefferquote – oben die Wörter, die der Klasse am meisten Mühe machen. ' +
    'Gezeigt werden nur Wörter mit mindestens drei Antworten.');
  wortAbschnitt.appendChild(tabelle(
    [{ text: 'Begriff' }, { text: 'Fach' }, { text: 'Kinder', rechts: true }, { text: 'Antworten', rechts: true }, { text: 'richtig', rechts: true }, { text: '' }],
    schwierig.map(function (w) {
      const q = quote(w.richtige, w.antworten);
      return [
        { text: w.wort },
        { text: fachName(w.fach), klasse: 'leise' },
        { text: String(w.kinder), klasse: 'rechts' },
        { text: String(w.antworten), klasse: 'rechts' },
        { text: prozent(w.richtige, w.antworten), klasse: 'rechts' },
        { knoten: balken(q, q < 0.6 ? 'schwach' : (q < 0.8 ? 'mittel' : 'stark')), klasse: 'balkenzelle' }
      ];
    })
  ));
  if (!schwierig.length) {
    wortAbschnitt.appendChild(el('p', 'abschnitt__hinweis', 'Dafür liegen noch zu wenige Antworten vor.'));
  }
  buehne.appendChild(wortAbschnitt);

  /* Kinder */
  const kinderAbschnitt = abschnitt('Nach Deckname',
    'Wie weit die Einzelnen gekommen sind. Welches Kind hinter einem Decknamen steht, ist nicht gespeichert.');
  kinderAbschnitt.appendChild(tabelle(
    [{ text: 'Deckname' }, { text: 'Karten', rechts: true }, { text: 'Stationen', rechts: true },
     { text: 'Antworten', rechts: true }, { text: 'richtig', rechts: true }, { text: 'zuletzt aktiv' }],
    daten.kinder.map(function (k) {
      return [
        { text: k.deckname },
        { text: k.karten + ' / ' + begriffeGesamt(), klasse: 'rechts' },
        { text: k.stationen + ' / 3', klasse: 'rechts' },
        { text: String(k.antworten), klasse: 'rechts' },
        { text: prozent(k.richtige, k.antworten), klasse: 'rechts' },
        { text: k.zuletzt || '–' }
      ];
    })
  ));
  buehne.appendChild(kinderAbschnitt);

  /* Verlauf */
  if (daten.verlauf.length > 1) {
    const verlauf = abschnitt('Verlauf nach Tag', 'Nur das Datum wird gespeichert, keine Uhrzeiten.');
    verlauf.appendChild(tabelle(
      [{ text: 'Tag' }, { text: 'Kinder', rechts: true }, { text: 'Antworten', rechts: true }, { text: 'richtig', rechts: true }],
      daten.verlauf.map(function (t) {
        return [
          { text: t.tag },
          { text: String(t.kinder), klasse: 'rechts' },
          { text: String(t.antworten), klasse: 'rechts' },
          { text: prozent(t.richtige, t.antworten), klasse: 'rechts' }
        ];
      })
    ));
    buehne.appendChild(verlauf);
  }
}

/* ---------- Start ---------- */

neuladenKnopf.addEventListener('click', function () {
  const p = sessionStorage.getItem(PASSWORT_SCHLUESSEL);
  if (p) laden(p);
  else zeigeAnmeldung();
});

const gemerkt = sessionStorage.getItem(PASSWORT_SCHLUESSEL);
if (gemerkt) laden(gemerkt);
else zeigeAnmeldung();
