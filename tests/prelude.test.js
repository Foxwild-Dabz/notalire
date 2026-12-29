/* Vérifie les notes du Prélude BWV 846 (numéros MIDI, 60 = do central).
   Lancer avec : node tests/prelude.test.js
   Valeurs contrôlées avec l'édition Humdrum de Craig Sapp (bach-wtc). */
const { MESURES } = require('../prelude.js');
const ATTENDU = [
  '60 64 67 72 76',
  '60 62 69 74 77',
  '59 62 67 74 77',
  '60 64 67 72 76',
  '60 64 69 76 81',
  '60 62 66 69 74',
  '59 62 67 74 79',
  '59 60 64 67 72',
  '57 60 64 67 72',
  '50 57 62 66 72',
  '55 59 62 67 71',
  '55 58 64 67 73',
  '53 57 62 69 74',
  '53 56 62 65 71',
  '52 55 60 67 72',
  '52 53 57 60 65',
  '50 53 57 60 65',
  '43 50 55 59 65',
  '48 52 55 60 64',
  '48 55 58 60 64',
  '41 53 57 60 64',
  '42 48 57 60 63',
  '44 53 59 60 62',
  '43 53 55 59 62',
  '43 52 55 60 64',
  '43 50 55 60 65',
  '43 50 55 59 65',
  '43 51 57 60 66',
  '43 52 55 60 67',
  '43 50 55 60 65',
  '43 50 55 59 65',
  '36 48 55 58 64',
  '36 48 53 57 60 65',
  '36 47 67 71 74 77',
  '36 48 64 67 72'
];
let erreurs = 0;
function verifier(ok, texte) { if (!ok) { erreurs++; console.log('FAUX ' + texte); } }

verifier(MESURES.length === 35, `35 mesures attendues, ${MESURES.length} trouvées`);
MESURES.forEach((m, i) => {
  verifier(m.accord.map((n) => n.midi).join(' ') === ATTENDU[i], `mesure ${i + 1} : notes`);
  // Mesures 1 à 34 : 16 doubles croches
  if (i < 34) verifier(m.sequence.length * m.repetition === 16, `mesure ${i + 1} : durée`);
});
const fin = (i) => MESURES[i].sequence.slice(6).map((n) => n.midi).join(' ');
verifier(fin(32) === '60 57 60 57 53 57 53 50 53 50', 'mesure 33 : fin');
verifier(fin(33) === '74 71 74 71 67 71 62 65 64 62', 'mesure 34 : fin');

console.log(erreurs ? `\n${erreurs} erreur(s) !` : 'Le prélude est juste.');
process.exit(erreurs ? 1 : 0);
