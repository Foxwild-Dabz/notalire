/* =============================================================
   morceau.js — Apprendre le Prélude en do majeur de Bach
   -------------------------------------------------------------
   Le morceau est découpé en blocs de 4 mesures. Pour chaque bloc :
     1. Écouter     : l'appli joue, les notes et les touches s'allument
     2. Accords     : on trouve toutes les touches de la mesure, dans n'importe quel ordre
     3. Note à note : on joue les notes dans l'ordre
   Un bloc est « acquis » quand l'étape 3 est finie sans montrer
   les touches, avec 2 erreurs au plus.
   ============================================================= */
(function () {
  'use strict';

  const CLE_STOCKAGE = 'notalire.prelude';
  const PAR_BLOC = 4;
  const ERREURS_MAX = 2;
  const MESURES = Prelude.MESURES;
  const NB_BLOCS = Math.ceil(MESURES.length / PAR_BLOC);
  const NOM_MAIN = { g: 'main gauche', d: 'main droite' };
  const $ = (sel) => document.querySelector(sel);

  /* ---------------- Progression (sauvegardée sur l'iPad) ---------------- */
  function charger() {
    try {
      const s = JSON.parse(localStorage.getItem(CLE_STOCKAGE)) || {};
      return {
        bloc: Number.isInteger(s.bloc) && s.bloc >= 0 && s.bloc < NB_BLOCS ? s.bloc : 0,
        acquis: Array.isArray(s.acquis) ? s.acquis.filter((b) => b >= 0 && b < NB_BLOCS) : []
      };
    } catch (e) { return { bloc: 0, acquis: [] }; }
  }
  function sauver() {
    try { localStorage.setItem(CLE_STOCKAGE, JSON.stringify(progres)); } catch (e) { /* ignoré */ }
  }
  const progres = charger();

  const etat = {
    mode: 'ecouter',
    tempo: 40,          // noires par minute
    aide: true,         // montrer les touches à jouer
    mesure: 0,          // indice dans MESURES
    pas: 0,             // indice dans la séquence (étape 3)
    trouvees: new Set(),// numéros MIDI déjà trouvés (étape 2)
    erreurs: 0,
    enCours: false,     // écoute en cours
    fini: false,
    clavier: null,
    minuteries: []
  };

  const debutBloc = () => progres.bloc * PAR_BLOC;
  const finBloc = () => Math.min(debutBloc() + PAR_BLOC, MESURES.length) - 1;
  const nomNote = (n) => Portee.nom(n.note, Appli.reglages.notation);
  const texteErreurs = (n) => (n === 0 ? 'sans erreur' : n === 1 ? '1 erreur' : `${n} erreurs`);

  function plusTard(f, ms) { etat.minuteries.push(setTimeout(f, ms)); }
  function toutArreter() {
    etat.minuteries.forEach(clearTimeout);
    etat.minuteries = [];
    etat.enCours = false;
  }

  /* ---------------- Affichage ---------------- */
  function message(texte, classe) {
    const m = $('#morceau-message');
    m.className = 'message ' + (classe || '');
    m.textContent = texte;
  }

  // Clavier : toutes les notes du bloc, ou celles de la mesure sur petit écran
  function creerClavier() {
    const petit = window.innerWidth < 760;
    const liste = petit ? [MESURES[etat.mesure]] : MESURES.slice(debutBloc(), finBloc() + 1);
    const rangs = liste.flatMap((m) => m.sequence.map((n) => Portee.rang(n.note)));
    etat.clavier = Clavier.creer($('#morceau-clavier'), Math.min(...rangs), Math.max(...rangs), toucher);
  }

  // actifs : indices de la séquence joués en ce moment (étapes 1 et 3)
  function dessinerNotes(actifs) {
    const m = MESURES[etat.mesure];
    let colonnes;
    if (etat.mode === 'accords' || m.accordFinal && etat.mode === 'ecouter') {
      colonnes = [m.accord.map((n) => ({
        note: n.note, cle: n.cle,
        classe: etat.mode === 'accords' ? (etat.trouvees.has(n.midi) ? 'juste' : 'main-' + n.main)
          : (actifs.length ? 'main-' + n.main : '')
      }))];
    } else {
      colonnes = m.sequence.map((n, i) => [{
        note: n.note, cle: n.cle,
        classe: actifs.includes(i) ? 'main-' + n.main : (actifs.length && i < actifs[0] ? 'passee' : '')
      }]);
    }
    Portee.dessinerSysteme($('#systeme'), colonnes);
    $('#morceau-mesure').textContent = `Mesure ${etat.mesure + 1} sur ${MESURES.length}` +
      (m.repetition === 2 && etat.mode !== 'accords' ? ', motif à jouer 2 fois' : '');
  }

  function majReglages() {
    $('#bloc-nom').textContent = `Mesures ${debutBloc() + 1} à ${finBloc() + 1}` +
      (progres.acquis.includes(progres.bloc) ? ' ✓' : '');
    $('#bloc-precedent').disabled = progres.bloc === 0;
    $('#bloc-suivant').disabled = progres.bloc === NB_BLOCS - 1;
    $('#morceau-acquis').textContent = `${progres.acquis.length} / ${NB_BLOCS} ✓`;
    $('#morceau-acquis').setAttribute('aria-label', `${progres.acquis.length} blocs acquis sur ${NB_BLOCS}`);
    document.querySelectorAll('#choix-mode button').forEach((b) =>
      b.setAttribute('aria-checked', String(b.dataset.mode === etat.mode)));
    document.querySelectorAll('#choix-tempo button').forEach((b) =>
      b.setAttribute('aria-checked', String(Number(b.dataset.tempo) === etat.tempo)));
    $('#choix-tempo').hidden = etat.mode !== 'ecouter';
    const aide = $('#bouton-aide');
    aide.hidden = etat.mode === 'ecouter';
    aide.setAttribute('aria-pressed', String(etat.aide));
    aide.textContent = etat.aide ? 'Touches montrées' : 'Touches cachées';
    $('#morceau-action').textContent = etat.mode !== 'ecouter' ? 'Recommencer'
      : etat.enCours ? 'Arrêter' : 'Écouter';
  }

  /* ---------------- Départ d'une étape ---------------- */
  function recommencer() {
    toutArreter();
    Object.assign(etat, { mesure: debutBloc(), pas: 0, erreurs: 0, fini: false });
    etat.trouvees.clear();
    creerClavier();
    majReglages();
    if (etat.mode === 'ecouter') {
      dessinerNotes([]);
      message('Orange : main gauche. Bleu : main droite.');
    } else {
      proposer();
    }
  }

  // Affiche ce qu'il faut jouer (étapes 2 et 3). derniere = touche juste à laisser en vert
  function proposer(derniere) {
    const m = MESURES[etat.mesure];
    etat.clavier.effacer();
    if (etat.mode === 'accords') {
      dessinerNotes([]);
      for (const n of m.accord) {
        if (etat.trouvees.has(n.midi)) etat.clavier.marquer(n.midi, 'juste');
        else if (etat.aide) etat.clavier.marquer(n.midi, 'main-' + n.main);
      }
      const reste = m.accord.length - etat.trouvees.size;
      message(reste ? `Encore ${reste} touche${reste > 1 ? 's' : ''} à trouver.` : 'Accord complet !', reste ? '' : 'juste');
    } else {
      const n = m.sequence[etat.pas];
      dessinerNotes([etat.pas]);
      if (derniere) etat.clavier.marquer(derniere, 'juste');
      if (etat.aide) etat.clavier.marquer(n.midi, 'main-' + n.main);
      message(etat.aide ? `${nomNote(n)}, ${NOM_MAIN[n.main]}` : `Note ${etat.pas + 1}, ${NOM_MAIN[n.main]}`, 'main-' + n.main);
    }
  }

  function mesureSuivante() {
    etat.pas = 0;
    etat.trouvees.clear();
    if (etat.mesure === finBloc()) return terminer();
    etat.mesure++;
    if (window.innerWidth < 760) creerClavier();
    proposer();
  }

  function terminer() {
    etat.fini = true;
    etat.clavier.effacer();
    let texte = `Bloc terminé, ${texteErreurs(etat.erreurs)}.`;
    if (etat.mode === 'accords') {
      texte += ' Passe à « Note à note ».';
    } else if (etat.aide) {
      texte += ' Refais-le avec les touches cachées.';
    } else if (etat.erreurs <= ERREURS_MAX) {
      if (!progres.acquis.includes(progres.bloc)) progres.acquis.push(progres.bloc);
      sauver();
      texte += ' Bloc acquis !';
    } else {
      texte += ` Vise ${ERREURS_MAX} erreurs au plus.`;
    }
    message(texte, 'juste');
    majReglages();
  }

  /* ---------------- Réponse au clavier ---------------- */
  function toucher(midi) {
    Son.jouer(midi);
    if (etat.mode === 'ecouter' || etat.fini) return;
    const m = MESURES[etat.mesure];

    if (etat.mode === 'accords') {
      if (etat.trouvees.size === m.accord.length) return;   // accord déjà complet
      if (!m.accord.some((n) => n.midi === midi)) return erreur(midi);
      etat.trouvees.add(midi);
      proposer();
      if (etat.trouvees.size === m.accord.length) {
        plusTard(() => m.accord.forEach((n) => Son.jouer(n.midi)), 350);
        plusTard(mesureSuivante, 1700);
      }
      return;
    }

    if (etat.pas >= m.sequence.length) return;              // mesure déjà finie
    if (midi !== m.sequence[etat.pas].midi) return erreur(midi);
    etat.pas++;
    if (etat.pas < m.sequence.length) return proposer(midi);
    etat.clavier.effacer();
    etat.clavier.marquer(midi, 'juste');
    message('Mesure réussie !', 'juste');
    plusTard(mesureSuivante, 600);
  }

  // Après une erreur, la touche à jouer est toujours montrée
  function erreur(midi) {
    etat.erreurs++;
    const m = MESURES[etat.mesure];
    if (etat.mode === 'accords') {
      proposer();
      message('Cette touche n\'est pas dans l\'accord.', 'faux');
    } else {
      const n = m.sequence[etat.pas];
      proposer();
      etat.clavier.marquer(n.midi, 'main-' + n.main);
      const octave = (midi - n.midi) % 12 === 0;
      message(octave ? `Bon nom, mauvaise octave : c'est ce ${nomNote(n)}-là.` : `C'est ${nomNote(n)}, ${NOM_MAIN[n.main]}.`, 'faux');
    }
    etat.clavier.marquer(midi, 'faux');
  }

  /* ---------------- Écoute ---------------- */
  function ecouter() {
    toutArreter();
    etat.enCours = true;
    etat.mesure = debutBloc();
    majReglages();
    message('Orange : main gauche. Bleu : main droite.');
    const duree = 15000 / etat.tempo;   // une double croche, en ms

    let tour = 0, pas = 0;
    function suite() {
      const m = MESURES[etat.mesure];
      if (pas === 0 && tour === 0 && window.innerWidth < 760) creerClavier();
      etat.clavier.effacer();
      if (m.accordFinal) {
        dessinerNotes([0]);
        m.accord.forEach((n) => { Son.jouer(n.midi); etat.clavier.marquer(n.midi, 'main-' + n.main); });
        return plusTard(finEcoute, 2500);
      }
      const n = m.sequence[pas];
      dessinerNotes([pas]);
      Son.jouer(n.midi);
      etat.clavier.marquer(n.midi, 'main-' + n.main);
      pas++;
      if (pas === m.sequence.length) { pas = 0; tour++; }
      if (tour === m.repetition) {
        tour = 0;
        if (etat.mesure === finBloc()) return plusTard(finEcoute, duree * 2);
        etat.mesure++;
      }
      plusTard(suite, duree);
    }
    suite();
  }
  function finEcoute() {
    recommencer();
    message('À toi : passe à « Accords ».');
  }

  /* ---------------- Boutons ---------------- */
  $('#carte-prelude').addEventListener('click', () => {
    Son.deverrouiller();
    Appli.afficherEcran('ecran-morceau');   // d'abord afficher, pour que le clavier connaisse sa taille
    recommencer();
  });
  $('#morceau-retour').addEventListener('click', () => {
    toutArreter();
    Appli.afficherEcran('ecran-accueil');
  });
  function changerBloc(delta) {
    progres.bloc = Math.min(Math.max(progres.bloc + delta, 0), NB_BLOCS - 1);
    sauver();
    recommencer();
  }
  $('#bloc-precedent').addEventListener('click', () => changerBloc(-1));
  $('#bloc-suivant').addEventListener('click', () => changerBloc(1));
  document.querySelectorAll('#choix-mode button').forEach((b) =>
    b.addEventListener('click', () => { etat.mode = b.dataset.mode; recommencer(); }));
  document.querySelectorAll('#choix-tempo button').forEach((b) =>
    b.addEventListener('click', () => { etat.tempo = Number(b.dataset.tempo); recommencer(); }));
  $('#bouton-aide').addEventListener('click', () => { etat.aide = !etat.aide; recommencer(); });
  $('#morceau-action').addEventListener('click', () => {
    if (etat.mode === 'ecouter' && !etat.enCours) ecouter(); else recommencer();
  });
})();
