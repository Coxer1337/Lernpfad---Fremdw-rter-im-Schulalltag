/*
 * Wortschatz des Lernpfads "Fremdwörter im Schulalltag"
 * Zielgruppe: Sekundarstufe 1 (10–14 Jahre)
 *
 * Ein Eintrag besteht aus:
 *   wort              Das Fremdwort
 *   bedeutung         Erklärung in einfacher Sprache
 *   deutsch           Deutsches Ersatzwort (Station 5)
 *   herkunft.sprache  Herkunftssprache (Station 3)
 *   herkunft.ursprung Das Wort in der Ursprungssprache
 *   herkunft.ursprungBedeutung  Was das Ursprungswort wörtlich heißt
 *   beispiel          Beispielsatz, "___" steht an der Stelle des Wortes (Station 4)
 *   kategorie         Themenbereich im Schulalltag
 */

const SPRACHEN = ['Latein', 'Griechisch', 'Französisch', 'Englisch', 'Italienisch'];

const WOERTER = [
  {
    wort: 'Aula',
    bedeutung: 'Der große Saal einer Schule für Feiern und Versammlungen',
    deutsch: 'Festsaal',
    herkunft: { sprache: 'Latein', ursprung: 'aula', ursprungBedeutung: 'Hof, Halle' },
    beispiel: 'Die Zeugnisverteilung findet in der ___ statt.',
    kategorie: 'Schulgebäude'
  },
  {
    wort: 'Mensa',
    bedeutung: 'Der Raum, in dem es in der Schule Mittagessen gibt',
    deutsch: 'Speisesaal',
    herkunft: { sprache: 'Latein', ursprung: 'mensa', ursprungBedeutung: 'Tisch' },
    beispiel: 'In der großen Pause essen wir in der ___.',
    kategorie: 'Schulgebäude'
  },
  {
    wort: 'Sekretariat',
    bedeutung: 'Das Büro der Schule, in dem die Verwaltung erledigt wird',
    deutsch: 'Schulbüro',
    herkunft: { sprache: 'Latein', ursprung: 'secretarius', ursprungBedeutung: 'Geheimschreiber' },
    beispiel: 'Krankmeldungen gibst du im ___ ab.',
    kategorie: 'Schulgebäude'
  },
  {
    wort: 'Garderobe',
    bedeutung: 'Der Platz, an dem Jacken und Taschen aufbewahrt werden',
    deutsch: 'Kleiderablage',
    herkunft: { sprache: 'Französisch', ursprung: 'garde-robe', ursprungBedeutung: 'Kleider-Bewahrung' },
    beispiel: 'Hängt eure Jacken bitte an der ___ auf.',
    kategorie: 'Schulgebäude'
  },
  {
    wort: 'Bibliothek',
    bedeutung: 'Eine Sammlung von Büchern, die man ausleihen kann',
    deutsch: 'Bücherei',
    herkunft: { sprache: 'Griechisch', ursprung: 'bibliothēkē', ursprungBedeutung: 'Bücher-Behälter' },
    beispiel: 'Für das Referat leihe ich mir Bücher in der ___ aus.',
    kategorie: 'Schulgebäude'
  },
  {
    wort: 'Referat',
    bedeutung: 'Ein kurzer Vortrag vor der Klasse über ein bestimmtes Thema',
    deutsch: 'Vortrag',
    herkunft: { sprache: 'Latein', ursprung: 'referre', ursprungBedeutung: 'zurücktragen, berichten' },
    beispiel: 'Nächste Woche halte ich mein ___ über Vulkane.',
    kategorie: 'Unterricht'
  },
  {
    wort: 'Präsentation',
    bedeutung: 'Das Vorstellen von Ergebnissen, oft mit Folien oder Plakat',
    deutsch: 'Vorführung',
    herkunft: { sprache: 'Latein', ursprung: 'praesentare', ursprungBedeutung: 'vor Augen stellen' },
    beispiel: 'Für meine ___ habe ich zehn Folien gestaltet.',
    kategorie: 'Unterricht'
  },
  {
    wort: 'Projekt',
    bedeutung: 'Eine größere Aufgabe, an der man über längere Zeit arbeitet',
    deutsch: 'Vorhaben',
    herkunft: { sprache: 'Latein', ursprung: 'proiectum', ursprungBedeutung: 'das Vorausgeworfene' },
    beispiel: 'Unsere Klasse arbeitet an einem ___ zum Thema Wasser.',
    kategorie: 'Unterricht'
  },
  {
    wort: 'Experiment',
    bedeutung: 'Ein Versuch, mit dem man etwas herausfinden will',
    deutsch: 'Versuch',
    herkunft: { sprache: 'Latein', ursprung: 'experimentum', ursprungBedeutung: 'Erfahrung, Probe' },
    beispiel: 'Im Chemieunterricht machen wir heute ein ___.',
    kategorie: 'Unterricht'
  },
  {
    wort: 'Exkursion',
    bedeutung: 'Ein Ausflug, bei dem man etwas lernt',
    deutsch: 'Lehrausflug',
    herkunft: { sprache: 'Latein', ursprung: 'excursio', ursprungBedeutung: 'das Hinauslaufen' },
    beispiel: 'Die ___ führt uns ins Naturkundemuseum.',
    kategorie: 'Unterricht'
  },
  {
    wort: 'Diktat',
    bedeutung: 'Ein Text, den die Lehrkraft vorliest und den man aufschreibt',
    deutsch: 'Ansage',
    herkunft: { sprache: 'Latein', ursprung: 'dictare', ursprungBedeutung: 'wiederholt sagen' },
    beispiel: 'Im ___ hatte ich nur zwei Fehler.',
    kategorie: 'Unterricht'
  },
  {
    wort: 'Thema',
    bedeutung: 'Das, worum es in einem Text oder Gespräch geht',
    deutsch: 'Gegenstand',
    herkunft: { sprache: 'Griechisch', ursprung: 'thema', ursprungBedeutung: 'das Aufgestellte' },
    beispiel: 'Das ___ der Stunde ist der Wasserkreislauf.',
    kategorie: 'Unterricht'
  },
  {
    wort: 'Material',
    bedeutung: 'Die Sachen, mit denen man arbeitet',
    deutsch: 'Arbeitsstoff',
    herkunft: { sprache: 'Latein', ursprung: 'materia', ursprungBedeutung: 'Stoff, Bauholz' },
    beispiel: 'Bringt für den Kunstunterricht euer ___ mit.',
    kategorie: 'Unterricht'
  },
  {
    wort: 'Konferenz',
    bedeutung: 'Eine Besprechung, bei der Lehrkräfte gemeinsam beraten',
    deutsch: 'Besprechung',
    herkunft: { sprache: 'Latein', ursprung: 'conferre', ursprungBedeutung: 'zusammentragen' },
    beispiel: 'Am Dienstag entfällt der Nachmittag wegen der ___.',
    kategorie: 'Organisation'
  },
  {
    wort: 'Termin',
    bedeutung: 'Ein festgelegter Zeitpunkt für etwas',
    deutsch: 'Zeitpunkt',
    herkunft: { sprache: 'Latein', ursprung: 'terminus', ursprungBedeutung: 'Grenze, Endpunkt' },
    beispiel: 'Der ___ für die Abgabe ist Freitag.',
    kategorie: 'Organisation'
  },
  {
    wort: 'Organisation',
    bedeutung: 'Das Planen und Einteilen, damit etwas gut abläuft',
    deutsch: 'Planung',
    herkunft: { sprache: 'Griechisch', ursprung: 'organon', ursprungBedeutung: 'Werkzeug' },
    beispiel: 'Die ___ des Schulfests übernimmt die 8b.',
    kategorie: 'Organisation'
  },
  {
    wort: 'Semester',
    bedeutung: 'Ein Schul- oder Studienhalbjahr',
    deutsch: 'Halbjahr',
    herkunft: { sprache: 'Latein', ursprung: 'semestris', ursprungBedeutung: 'sechsmonatig' },
    beispiel: 'Im zweiten ___ kommt ein neues Fach dazu.',
    kategorie: 'Organisation'
  },
  {
    wort: 'Pause',
    bedeutung: 'Die Zeit zwischen zwei Unterrichtsstunden zum Erholen',
    deutsch: 'Unterbrechung',
    herkunft: { sprache: 'Griechisch', ursprung: 'pausis', ursprungBedeutung: 'das Aufhören' },
    beispiel: 'In der großen ___ gehen wir auf den Schulhof.',
    kategorie: 'Organisation'
  },
  {
    wort: 'Diskussion',
    bedeutung: 'Ein Gespräch, in dem verschiedene Meinungen ausgetauscht werden',
    deutsch: 'Streitgespräch',
    herkunft: { sprache: 'Latein', ursprung: 'discutere', ursprungBedeutung: 'zerschlagen, untersuchen' },
    beispiel: 'Nach dem Film gab es eine lange ___ in der Klasse.',
    kategorie: 'Miteinander'
  },
  {
    wort: 'Argument',
    bedeutung: 'Ein Grund, mit dem man seine Meinung stützt',
    deutsch: 'Begründung',
    herkunft: { sprache: 'Latein', ursprung: 'argumentum', ursprungBedeutung: 'Beweis, Darlegung' },
    beispiel: 'Nenne mir ein gutes ___ für deinen Vorschlag.',
    kategorie: 'Miteinander'
  },
  {
    wort: 'Kompromiss',
    bedeutung: 'Eine Lösung, bei der beide Seiten etwas nachgeben',
    deutsch: 'Einigung',
    herkunft: { sprache: 'Latein', ursprung: 'compromissum', ursprungBedeutung: 'gegenseitiges Versprechen' },
    beispiel: 'Wir haben einen ___ gefunden: erst Fußball, dann Basketball.',
    kategorie: 'Miteinander'
  },
  {
    wort: 'Konflikt',
    bedeutung: 'Ein Streit zwischen Menschen mit gegensätzlichen Interessen',
    deutsch: 'Streit',
    herkunft: { sprache: 'Latein', ursprung: 'confligere', ursprungBedeutung: 'zusammenstoßen' },
    beispiel: 'Die Streitschlichter helfen bei einem ___ auf dem Pausenhof.',
    kategorie: 'Miteinander'
  },
  {
    wort: 'Respekt',
    bedeutung: 'Achtung und Rücksicht gegenüber anderen',
    deutsch: 'Achtung',
    herkunft: { sprache: 'Latein', ursprung: 'respectus', ursprungBedeutung: 'das Zurückschauen' },
    beispiel: 'In unserer Klasse gehen wir mit ___ miteinander um.',
    kategorie: 'Miteinander'
  },
  {
    wort: 'Kritik',
    bedeutung: 'Eine Rückmeldung, die sagt, was gut und was weniger gut ist',
    deutsch: 'Beurteilung',
    herkunft: { sprache: 'Griechisch', ursprung: 'kritikē', ursprungBedeutung: 'Kunst des Beurteilens' },
    beispiel: 'Sachliche ___ hilft mir, mein Referat zu verbessern.',
    kategorie: 'Miteinander'
  },
  {
    wort: 'Motivation',
    bedeutung: 'Die Lust und der Antrieb, etwas zu tun',
    deutsch: 'Antrieb',
    herkunft: { sprache: 'Latein', ursprung: 'movere', ursprungBedeutung: 'bewegen' },
    beispiel: 'Vor den Ferien fehlt mir manchmal die ___.',
    kategorie: 'Lernen'
  },
  {
    wort: 'Konzentration',
    bedeutung: 'Das Sammeln der Aufmerksamkeit auf eine Sache',
    deutsch: 'Sammlung',
    herkunft: { sprache: 'Latein', ursprung: 'concentrare', ursprungBedeutung: 'in einem Mittelpunkt sammeln' },
    beispiel: 'Für die Arbeit brauche ich volle ___.',
    kategorie: 'Lernen'
  },
  {
    wort: 'Analyse',
    bedeutung: 'Das genaue Untersuchen einer Sache in ihren Einzelteilen',
    deutsch: 'Untersuchung',
    herkunft: { sprache: 'Griechisch', ursprung: 'analysis', ursprungBedeutung: 'Auflösung' },
    beispiel: 'Die ___ des Gedichts machen wir gemeinsam.',
    kategorie: 'Lernen'
  },
  {
    wort: 'Definition',
    bedeutung: 'Eine genaue Erklärung, was ein Begriff bedeutet',
    deutsch: 'Begriffsbestimmung',
    herkunft: { sprache: 'Latein', ursprung: 'definire', ursprungBedeutung: 'abgrenzen' },
    beispiel: 'Schreibt die ___ des Begriffs in euer Heft.',
    kategorie: 'Lernen'
  },
  {
    wort: 'Zitat',
    bedeutung: 'Eine wörtlich übernommene Stelle aus einem Text',
    deutsch: 'Wortlaut',
    herkunft: { sprache: 'Latein', ursprung: 'citare', ursprungBedeutung: 'herbeirufen' },
    beispiel: 'Setze das ___ in Anführungszeichen und nenne die Quelle.',
    kategorie: 'Lernen'
  },
  {
    wort: 'Tablet',
    bedeutung: 'Ein flacher Computer, den man mit dem Finger bedient',
    deutsch: 'Flachrechner',
    herkunft: { sprache: 'Englisch', ursprung: 'tablet', ursprungBedeutung: 'Täfelchen' },
    beispiel: 'Für die Recherche nehmen wir das ___ aus dem Medienkoffer.',
    kategorie: 'Medien'
  },
  {
    wort: 'Computer',
    bedeutung: 'Ein Gerät, das Daten verarbeitet',
    deutsch: 'Rechner',
    herkunft: { sprache: 'Englisch', ursprung: 'to compute', ursprungBedeutung: 'rechnen' },
    beispiel: 'Im Informatikraum steht für jeden ein ___.',
    kategorie: 'Medien'
  },
  {
    wort: 'Information',
    bedeutung: 'Eine Nachricht oder Auskunft über etwas',
    deutsch: 'Auskunft',
    herkunft: { sprache: 'Latein', ursprung: 'informare', ursprungBedeutung: 'eine Form geben' },
    beispiel: 'Diese ___ habe ich auf der Schulhomepage gefunden.',
    kategorie: 'Medien'
  },
  {
    wort: 'Lexikon',
    bedeutung: 'Ein Nachschlagewerk mit Erklärungen zu vielen Begriffen',
    deutsch: 'Nachschlagewerk',
    herkunft: { sprache: 'Griechisch', ursprung: 'lexikon', ursprungBedeutung: 'Wörterbuch' },
    beispiel: 'Schlag den Begriff im ___ nach.',
    kategorie: 'Medien'
  },
  {
    wort: 'Galerie',
    bedeutung: 'Eine Ausstellung von Bildern oder eine Reihe von Bildern',
    deutsch: 'Bilderschau',
    herkunft: { sprache: 'Italienisch', ursprung: 'galleria', ursprungBedeutung: 'Säulengang' },
    beispiel: 'Unsere Kunstwerke hängen in der ___ im Erdgeschoss.',
    kategorie: 'Medien'
  },
  {
    wort: 'Balkon',
    bedeutung: 'Eine vorstehende Plattform an einem Gebäude',
    deutsch: 'Austritt',
    herkunft: { sprache: 'Italienisch', ursprung: 'balcone', ursprungBedeutung: 'Gerüst, Vorbau' },
    beispiel: 'Vom ___ des Musiksaals sieht man den ganzen Schulhof.',
    kategorie: 'Schulgebäude'
  }
  ,
  {
    wort: 'Etui',
    bedeutung: 'Eine kleine Hülle für Stifte und Schreibsachen',
    deutsch: 'Federmäppchen',
    herkunft: { sprache: 'Französisch', ursprung: 'étui', ursprungBedeutung: 'Futteral, Hülle' },
    beispiel: 'Mein ___ mit den Buntstiften liegt noch zu Hause.',
    kategorie: 'Schulsachen'
  },
  {
    wort: 'Büro',
    bedeutung: 'Ein Raum, in dem Schreibarbeit erledigt wird',
    deutsch: 'Amtszimmer',
    herkunft: { sprache: 'Französisch', ursprung: 'bureau', ursprungBedeutung: 'Schreibtisch mit Tuchbezug' },
    beispiel: 'Der Hausmeister hat sein ___ neben der Turnhalle.',
    kategorie: 'Schulgebäude'
  },
  {
    wort: 'Plakat',
    bedeutung: 'Ein großes Blatt mit Bildern und Text zum Aufhängen',
    deutsch: 'Anschlag',
    herkunft: { sprache: 'Französisch', ursprung: 'placard', ursprungBedeutung: 'Anschlag, Aushang' },
    beispiel: 'Für unser Referat gestalten wir ein großes ___.',
    kategorie: 'Unterricht'
  },
  {
    wort: 'Chance',
    bedeutung: 'Eine günstige Gelegenheit, dass etwas gelingt',
    deutsch: 'Gelegenheit',
    herkunft: { sprache: 'Französisch', ursprung: 'chance', ursprungBedeutung: 'Fall der Würfel, Glücksfall' },
    beispiel: 'Du bekommst noch eine ___, die Aufgabe zu verbessern.',
    kategorie: 'Lernen'
  },
  {
    wort: 'Team',
    bedeutung: 'Eine Gruppe, die gemeinsam an etwas arbeitet',
    deutsch: 'Mannschaft',
    herkunft: { sprache: 'Englisch', ursprung: 'team', ursprungBedeutung: 'Gespann, Zugtiere' },
    beispiel: 'Wir lösen die Aufgabe im ___ zu viert.',
    kategorie: 'Miteinander'
  },
  {
    wort: 'Training',
    bedeutung: 'Regelmäßiges Üben, um besser zu werden',
    deutsch: 'Übung',
    herkunft: { sprache: 'Englisch', ursprung: 'to train', ursprungBedeutung: 'schulen, üben' },
    beispiel: 'Das ___ für den Schulsporttag ist am Donnerstag.',
    kategorie: 'Lernen'
  },
  {
    wort: 'Quiz',
    bedeutung: 'Ein Spiel aus Fragen, die man beantworten muss',
    deutsch: 'Ratespiel',
    herkunft: { sprache: 'Englisch', ursprung: 'quiz', ursprungBedeutung: 'Scherzfrage, Prüfungsfrage' },
    beispiel: 'Zum Stundenende machen wir ein kurzes ___.',
    kategorie: 'Lernen'
  },
  {
    wort: 'Mathematik',
    bedeutung: 'Das Schulfach, in dem man mit Zahlen und Formen arbeitet',
    deutsch: 'Rechenkunde',
    herkunft: { sprache: 'Griechisch', ursprung: 'mathēma', ursprungBedeutung: 'das Gelernte' },
    beispiel: 'In ___ schreiben wir morgen eine Arbeit.',
    kategorie: 'Schulfächer'
  },
  {
    wort: 'Physik',
    bedeutung: 'Das Schulfach, das die Gesetze der Natur untersucht',
    deutsch: 'Naturlehre',
    herkunft: { sprache: 'Griechisch', ursprung: 'physis', ursprungBedeutung: 'Natur' },
    beispiel: 'In ___ haben wir heute Magnete untersucht.',
    kategorie: 'Schulfächer'
  },
  {
    wort: 'Biologie',
    bedeutung: 'Das Schulfach, in dem es um Lebewesen geht',
    deutsch: 'Lebenskunde',
    herkunft: { sprache: 'Griechisch', ursprung: 'bios + logos', ursprungBedeutung: 'Leben + Lehre' },
    beispiel: 'In ___ zeichnen wir den Aufbau einer Blüte.',
    kategorie: 'Schulfächer'
  },
  {
    wort: 'Grammatik',
    bedeutung: 'Die Regeln, nach denen eine Sprache gebaut ist',
    deutsch: 'Sprachlehre',
    herkunft: { sprache: 'Griechisch', ursprung: 'grammatikē', ursprungBedeutung: 'Kunst des Schreibens' },
    beispiel: 'Die ___ der Zeitformen üben wir mit einer Tabelle.',
    kategorie: 'Schulfächer'
  },
  {
    wort: 'Alphabet',
    bedeutung: 'Die Reihe aller Buchstaben in fester Ordnung',
    deutsch: 'Abc',
    herkunft: { sprache: 'Griechisch', ursprung: 'alpha + bēta', ursprungBedeutung: 'die ersten beiden Buchstaben' },
    beispiel: 'Ordnet die Wörter nach dem ___.',
    kategorie: 'Unterricht'
  },
  {
    wort: 'Konzert',
    bedeutung: 'Eine Veranstaltung, bei der Musik aufgeführt wird',
    deutsch: 'Musikaufführung',
    herkunft: { sprache: 'Italienisch', ursprung: 'concerto', ursprungBedeutung: 'Zusammenklang, Wettstreit' },
    beispiel: 'Der Chor probt für das ___ vor den Ferien.',
    kategorie: 'Organisation'
  }
];
