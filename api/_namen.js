/*
 * Erzeugt Decknamen und Merkcodes.
 *
 * Ziel: Die Lehrkraft sieht nur den Decknamen. Es gibt keine Tabelle,
 * die Deckname und Klarname verbindet – auch nicht in der Datenbank.
 * Nur das Kind selbst kennt den Zusammenhang.
 */

// Adjektivstamm; die Endung richtet sich nach dem Geschlecht des Tiers.
// "unveraendert: true" fuer Adjektive ohne Beugung (rosa, lila).
const FARBEN = [
  { stamm: 'Blau' }, { stamm: 'Grün' }, { stamm: 'Rot' }, { stamm: 'Gelb' },
  { stamm: 'Violett' }, { stamm: 'Silbern' }, { stamm: 'Golden' }, { stamm: 'Türkis' },
  { stamm: 'Orange' }, { stamm: 'Braun' }, { stamm: 'Grau' }, { stamm: 'Weiß' },
  { stamm: 'Schwarz' }, { stamm: 'Smaragdgrün' }, { stamm: 'Kupfern' },
  { stamm: 'Purpurn' }, { stamm: 'Bernsteinfarben' },
  { stamm: 'rosa', unveraendert: true }, { stamm: 'lila', unveraendert: true }
];

const ENDUNG = { m: 'er', w: 'e', s: 'es' };

function gebeugt(farbe, geschlecht) {
  if (farbe.unveraendert) return farbe.stamm.charAt(0).toUpperCase() + farbe.stamm.slice(1);
  // Stämme auf -e (orange) verlieren das e vor der Endung: oranger, orange, oranges
  const endung = farbe.stamm.slice(-1) === 'e'
    ? { m: 'r', w: '', s: 's' }[geschlecht]
    : ENDUNG[geschlecht];
  return farbe.stamm + endung;
}

// geschlecht: 'm' = der, 'w' = die, 's' = das (nimmt die -es/-e Form wie 'w')
const TIERE = [
  { name: 'Dachs', g: 'm' }, { name: 'Luchs', g: 'm' }, { name: 'Fuchs', g: 'm' },
  { name: 'Biber', g: 'm' }, { name: 'Igel', g: 'm' }, { name: 'Marder', g: 'm' },
  { name: 'Waschbär', g: 'm' }, { name: 'Steinbock', g: 'm' }, { name: 'Falke', g: 'm' },
  { name: 'Seehund', g: 'm' }, { name: 'Delfin', g: 'm' }, { name: 'Pinguin', g: 'm' },
  { name: 'Kolibri', g: 'm' }, { name: 'Tukan', g: 'm' }, { name: 'Hirsch', g: 'm' },
  { name: 'Wolf', g: 'm' }, { name: 'Panda', g: 'm' }, { name: 'Koala', g: 'm' },
  { name: 'Eule', g: 'w' }, { name: 'Elster', g: 'w' }, { name: 'Robbe', g: 'w' },
  { name: 'Schildkröte', g: 'w' }, { name: 'Libelle', g: 'w' }, { name: 'Natter', g: 'w' },
  { name: 'Gämse', g: 'w' }, { name: 'Möwe', g: 'w' }, { name: 'Schwalbe', g: 'w' },
  { name: 'Eidechse', g: 'w' }, { name: 'Fledermaus', g: 'w' }, { name: 'Hummel', g: 'w' },
  { name: 'Qualle', g: 'w' }, { name: 'Krähe', g: 'w' },
  { name: 'Eichhörnchen', g: 's' }, { name: 'Murmeltier', g: 's' },
  { name: 'Nashorn', g: 's' }, { name: 'Faultier', g: 's' },
  { name: 'Wiesel', g: 's' }, { name: 'Zebra', g: 's' }
];

// Zeichen ohne 0/O und 1/I/L – die werden beim Abschreiben zu oft verwechselt.
const CODE_ZEICHEN = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

function zufall(max) {
  return Math.floor(Math.random() * max);
}

function deckname() {
  const tier = TIERE[zufall(TIERE.length)];
  const farbe = FARBEN[zufall(FARBEN.length)];
  return gebeugt(farbe, tier.g) + ' ' + tier.name;
}

function merkcode() {
  let code = '';
  for (let i = 0; i < 8; i++) {
    if (i === 4) code += '-';
    code += CODE_ZEICHEN[zufall(CODE_ZEICHEN.length)];
  }
  return code;
}

function codeNormalisieren(roh) {
  if (typeof roh !== 'string') return '';
  const sauber = roh.toUpperCase().replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0').replace(/[IL]/g, '1');
  // 0 und 1 kommen im Alphabet nicht vor – nach dem Ersetzen also ungültig.
  if (sauber.length !== 8 || /[01]/.test(sauber)) return '';
  return sauber.slice(0, 4) + '-' + sauber.slice(4);
}

const MOEGLICHE_NAMEN = FARBEN.length * TIERE.length;

module.exports = { deckname, merkcode, codeNormalisieren, MOEGLICHE_NAMEN };
