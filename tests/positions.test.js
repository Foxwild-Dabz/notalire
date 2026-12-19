/* Vérifie la position des notes sur la portée, pour les deux clés.
   Lancer avec : node tests/positions.test.js
   Rappel des positions : 0 = 1re ligne (en bas), 8 = 5e ligne (en haut),
   pair = sur une ligne, impair = dans un interligne. */
const P = require('../staff.js');
let erreurs = 0;
function verifier(texte, cle, posAttendue, lignesAttendues) {
  const n = P.lire(texte);
  const pos = P.position(n, cle);
  const lignes = P.lignesSupplementaires(pos);
  const ok = pos === posAttendue && JSON.stringify(lignes) === JSON.stringify(lignesAttendues);
  if (!ok) erreurs++;
  console.log(`${ok ? 'OK  ' : 'FAUX'} clé de ${cle.padEnd(3)} ${texte.padEnd(5)} → position ${pos} (attendu ${posAttendue}), lignes sup. ${JSON.stringify(lignes)}`);
}

// Clé de sol : lignes mi3 sol3 si3 ré4 fa4 ; do3 = 1 ligne sup. en dessous
verifier('do3', 'sol', -2, [-2]);
verifier('ré3', 'sol', -1, []);
verifier('mi3', 'sol', 0, []);
verifier('sol3', 'sol', 2, []);     // la ligne de la clé de sol
verifier('si3', 'sol', 4, []);
verifier('ré4', 'sol', 6, []);
verifier('fa4', 'sol', 8, []);
verifier('sol4', 'sol', 9, []);
verifier('la4', 'sol', 10, [10]);
verifier('do5', 'sol', 12, [10, 12]);
verifier('la2', 'sol', -4, [-2, -4]);

// Clé de fa : lignes sol1 si1 ré2 fa2 la2 ; do3 = 1 ligne sup. au-dessus
verifier('sol1', 'fa', 0, []);
verifier('si1', 'fa', 2, []);
verifier('ré2', 'fa', 4, []);
verifier('fa2', 'fa', 6, []);       // la ligne de la clé de fa
verifier('la2', 'fa', 8, []);
verifier('si2', 'fa', 9, []);
verifier('do3', 'fa', 10, [10]);
verifier('fa1', 'fa', -1, []);
verifier('mi1', 'fa', -2, [-2]);
verifier('do1', 'fa', -4, [-2, -4]);

// Son : do3 doit être le MIDI 60 (do central), la3 = 69 (440 Hz)
const midiDo = P.midi(P.lire('do3'));
const midiLa = P.midi(P.lire('la3'));
if (midiDo !== 60 || midiLa !== 69) erreurs++;
console.log(`${midiDo === 60 && midiLa === 69 ? 'OK  ' : 'FAUX'} MIDI do3=${midiDo} (60), la3=${midiLa} (69)`);

// Noms
const n = P.lire('do3');
console.log(`Noms : ${P.nom(n, 'fr', true)} / ${P.nom(n, 'en', true)}`);
if (P.nom(n, 'en', true) !== 'C4') erreurs++;

console.log(erreurs ? `\n${erreurs} erreur(s) !` : '\nToutes les positions sont justes.');
process.exit(erreurs ? 1 : 0);
