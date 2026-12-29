/* =============================================================
   vent.js — Le refrain de « Vive le vent » (Jingle Bells)
   -------------------------------------------------------------
   Mélodie traditionnelle du domaine public, en do majeur, sans paroles.
   Main droite : 5 notes voisines, de do3 à sol3 (un doigt par touche).
   Main gauche : un accord par mesure, choisi parmi trois.
   Écriture : note:durée, en temps (1 = noire, 2 = blanche, 0.5 = croche).
   ============================================================= */
(function (global) {
  'use strict';
  const P = typeof module !== 'undefined' && module.exports ? require('./staff.js') : global.Portee;

  const ACCORDS = {
    do: 'do2 mi2 sol2',
    fa: 'do2 fa2 la2',
    sol7: 'si1 fa2 sol2'
  };
  const TEXTE = [
    ['do', 'mi3:1 mi3:1 mi3:2'],                      // 1
    ['do', 'mi3:1 mi3:1 mi3:2'],
    ['do', 'mi3:1 sol3:1 do3:1.5 ré3:0.5'],
    ['do', 'mi3:4'],
    ['fa', 'fa3:1 fa3:1 fa3:1.5 fa3:0.5'],            // 5
    ['do', 'fa3:1 mi3:1 mi3:1 mi3:0.5 mi3:0.5'],
    ['sol7', 'mi3:1 ré3:1 ré3:1 mi3:1'],
    ['sol7', 'ré3:2 sol3:2'],
    ['do', 'mi3:1 mi3:1 mi3:2'],                      // 9
    ['do', 'mi3:1 mi3:1 mi3:2'],
    ['do', 'mi3:1 sol3:1 do3:1.5 ré3:0.5'],
    ['do', 'mi3:4'],
    ['fa', 'fa3:1 fa3:1 fa3:1.5 fa3:0.5'],            // 13
    ['do', 'fa3:1 mi3:1 mi3:1 mi3:0.5 mi3:0.5'],
    ['sol7', 'sol3:1 sol3:1 fa3:1 ré3:1'],
    ['do', 'do3:4']
  ];

  function creer(texte, main, cle, duree) {
    const note = P.lire(texte);
    return { note, midi: P.midi(note), main, cle, duree };
  }

  const MESURES = TEXTE.map(([accord, melodie]) => ({
    sequence: melodie.split(' ').map((t) => {
      const [nom, duree] = t.split(':');
      return creer(nom, 'd', 'sol', Number(duree));
    }),
    accord: ACCORDS[accord].split(' ').map((t) => creer(t, 'g', 'fa', 4)),
    repetition: 1,
    accordFinal: false
  }));

  const ViveLeVent = { MESURES };
  if (typeof module !== 'undefined' && module.exports) module.exports = ViveLeVent;
  else global.ViveLeVent = ViveLeVent;
})(typeof window !== 'undefined' ? window : this);
