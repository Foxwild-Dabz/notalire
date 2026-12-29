/* =============================================================
   prelude.js — Les notes du Prélude en do majeur (BWV 846) de Bach
   -------------------------------------------------------------
   Œuvre du domaine public. Octaves françaises : do3 = do central.
   Mesures 1 à 32 : 5 notes, jouées dans l'ordre 1 2 3 4 5 3 4 5,
   deux fois par mesure. Main gauche : notes 1 et 2 ; main droite : le reste.
   Mesures 33 et 34 : 16 notes écrites en entier. Mesure 35 : accord final.
   ============================================================= */
(function (global) {
  'use strict';
  const P = typeof module !== 'undefined' && module.exports ? require('./staff.js') : global.Portee;

  const TEXTE = [
    'do3 mi3 sol3 do4 mi4',      // 1
    'do3 ré3 la3 ré4 fa4',
    'si2 ré3 sol3 ré4 fa4',
    'do3 mi3 sol3 do4 mi4',
    'do3 mi3 la3 mi4 la4',       // 5
    'do3 ré3 fa#3 la3 ré4',
    'si2 ré3 sol3 ré4 sol4',
    'si2 do3 mi3 sol3 do4',
    'la2 do3 mi3 sol3 do4',      // 9
    'ré2 la2 ré3 fa#3 do4',
    'sol2 si2 ré3 sol3 si3',
    'sol2 sib2 mi3 sol3 do#4',
    'fa2 la2 ré3 la3 ré4',       // 13
    'fa2 lab2 ré3 fa3 si3',
    'mi2 sol2 do3 sol3 do4',
    'mi2 fa2 la2 do3 fa3',
    'ré2 fa2 la2 do3 fa3',       // 17
    'sol1 ré2 sol2 si2 fa3',
    'do2 mi2 sol2 do3 mi3',
    'do2 sol2 sib2 do3 mi3',
    'fa1 fa2 la2 do3 mi3',       // 21
    'fa#1 do2 la2 do3 mib3',
    'lab1 fa2 si2 do3 ré3',
    'sol1 fa2 sol2 si2 ré3',
    'sol1 mi2 sol2 do3 mi3',     // 25
    'sol1 ré2 sol2 do3 fa3',
    'sol1 ré2 sol2 si2 fa3',
    'sol1 mib2 la2 do3 fa#3',
    'sol1 mi2 sol2 do3 sol3',    // 29
    'sol1 ré2 sol2 do3 fa3',
    'sol1 ré2 sol2 si2 fa3',
    'do1 do2 sol2 sib2 mi3',
    'do1 do2 fa2 la2 do3 fa3 do3 la2 do3 la2 fa2 la2 fa2 ré2 fa2 ré2',   // 33
    'do1 si1 sol3 si3 ré4 fa4 ré4 si3 ré4 si3 sol3 si3 ré3 fa3 mi3 ré3', // 34
    'do1 do2 mi3 sol3 do4'       // 35
  ];

  function lire(t) {
    const m = /^(\D+?)([#b]?)(\d)$/.exec(t);
    const n = P.lire(m[1] + m[3]);
    n.alt = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
    return n;
  }

  /* Une mesure = { sequence, accord, repetition }
     - sequence   : notes à jouer l'une après l'autre
     - accord     : les mêmes notes regroupées, sans doublon
     - repetition : nombre de fois où la séquence est jouée
     Chaque note porte sa main ('g' ou 'd') et sa portée (cle). */
  const MESURES = TEXTE.map((texte, i) => {
    const notes = texte.split(' ').map((t, k) => ({
      note: lire(t),
      midi: P.midi(lire(t)),
      main: k < 2 ? 'g' : 'd',
      // Mesure 33 : la main droite descend, tout est écrit en clé de fa
      cle: k < 2 || i === 32 ? 'fa' : 'sol'
    }));
    const motif = i < 32;
    return {
      sequence: motif ? [0, 1, 2, 3, 4, 2, 3, 4].map((k) => notes[k]) : notes,
      accord: motif ? notes : notes.slice(0, 6),
      repetition: motif ? 2 : 1,
      accordFinal: i === 34
    };
  });

  const Prelude = { MESURES };
  if (typeof module !== 'undefined' && module.exports) module.exports = Prelude;
  else global.Prelude = Prelude;
})(typeof window !== 'undefined' ? window : this);
