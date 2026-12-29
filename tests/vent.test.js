/* Vérifie le refrain de « Vive le vent » (numéros MIDI, 60 = do central).
   Lancer avec : node tests/vent.test.js */
const { MESURES } = require('../vent.js');
let erreurs = 0;
function verifier(ok, texte) { if (!ok) { erreurs++; console.log('FAUX ' + texte); } }

verifier(MESURES.length === 16, '16 mesures attendues');
MESURES.forEach((m, i) => {
  verifier(m.sequence.reduce((s, n) => s + n.duree, 0) === 4, `mesure ${i + 1} : 4 temps`);
  verifier(m.sequence.every((n) => n.midi >= 60 && n.midi <= 67), `mesure ${i + 1} : entre do3 et sol3`);
  verifier(m.accord.length === 3, `mesure ${i + 1} : accord de 3 notes`);
});
const melodie = (a, b) => MESURES.slice(a, b).map((m) => m.sequence.map((n) => n.midi).join(' ')).join(' | ');
verifier(melodie(0, 6) === melodie(8, 14), 'les deux phrases commencent pareil');
verifier(melodie(6, 8) === '64 62 62 64 | 62 67', 'mesures 7 et 8');
verifier(melodie(14, 16) === '67 67 65 62 | 60', 'mesures 15 et 16');

console.log(erreurs ? `\n${erreurs} erreur(s) !` : '« Vive le vent » est juste.');
process.exit(erreurs ? 1 : 0);
