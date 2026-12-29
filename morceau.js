/* =============================================================
   morceau.js — Apprendre un morceau, par blocs de 4 mesures
   -------------------------------------------------------------
   Un morceau propose plusieurs étapes, parmi :
     - ecouter : l'appli joue, les notes et les touches s'allument
     - accords : trouver les touches de l'accord, dans n'importe quel ordre
     - notes   : jouer la mélodie note par note, dans l'ordre
     - mains   : comme « notes », avec l'accord en plus sur la 1re note
   Un bloc est « acquis » quand la dernière étape est finie sans
   montrer les touches, avec 2 erreurs au plus.
   Pour ajouter un morceau : un fichier de notes, et une entrée ci-dessous.
   ============================================================= */
(function () {
  'use strict';

  const MORCEAUX = {
    prelude: {
      titre: 'Prélude de Bach',
      mesures: Prelude.MESURES,
      etapes: { ecouter: 'Écouter', accords: 'Accords', notes: 'Note à note' },
      temps: { lent: 40, normal: 66 },   // noires par minute
      clavierParMesure: true             // trop étendu pour un petit écran
    },
    vent: {
      titre: 'Vive le vent',
      mesures: ViveLeVent.MESURES,
      etapes: { ecouter: 'Écouter', notes: 'Droite', accords: 'Gauche', mains: 'Ensemble' },
      temps: { lent: 80, normal: 144 }
    }
  };
  const PAR_BLOC = 4;
  const ERREURS_MAX = 2;
  const NOM_MAIN = { g: 'main gauche', d: 'main droite' };
  const $ = (sel) => document.querySelector(sel);

  let morceauId = '', morceau = null, MESURES = [], NB_BLOCS = 0, progres = null;

  /* ---------------- Progression (sauvegardée sur l'iPad) ---------------- */
  const cleStockage = () => 'notalire.' + morceauId;
  function charger() {
    try {
      const s = JSON.parse(localStorage.getItem(cleStockage())) || {};
      return {
        bloc: Number.isInteger(s.bloc) && s.bloc >= 0 && s.bloc < NB_BLOCS ? s.bloc : 0,
        acquis: Array.isArray(s.acquis) ? s.acquis.filter((b) => b >= 0 && b < NB_BLOCS) : []
      };
    } catch (e) { return { bloc: 0, acquis: [] }; }
  }
  function sauver() {
    try { localStorage.setItem(cleStockage(), JSON.stringify(progres)); } catch (e) { /* ignoré */ }
  }

  const etat = {
    mode: 'ecouter',
    vitesse: 'lent',
    aide: true,         // montrer les touches à jouer
    mesure: 0,          // indice dans MESURES
    pas: 0,             // indice dans les pas de la mesure
    trouvees: new Set(),// numéros MIDI déjà trouvés dans le pas en cours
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
  const petitEcran = () => morceau.clavierParMesure && window.innerWidth < 760;

  /* Une mesure se joue en « pas » : chaque pas est une liste de notes
     à jouer ensemble. Tout l'exercice repose sur cette liste. */
  function pasDe(m) {
    const ecouter = etat.mode === 'ecouter';
    if (etat.mode === 'accords' || (ecouter && m.accordFinal)) return [m.accord];
    const pas = m.sequence.map((n) => [n]);
    if (etat.mode === 'mains' || (ecouter && morceau.etapes.mains)) pas[0] = [...m.accord, ...pas[0]];
    return pas;
  }
  const pasActuel = () => pasDe(MESURES[etat.mesure])[etat.pas];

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
    const liste = petitEcran() ? [MESURES[etat.mesure]] : MESURES.slice(debutBloc(), finBloc() + 1);
    const rangs = liste.flatMap((m) => pasDe(m).flat().map((n) => Portee.rang(n.note)));
    etat.clavier = Clavier.creer($('#morceau-clavier'), Math.min(...rangs), Math.max(...rangs), toucher);
  }

  // actif : indice du pas en cours, ou -1
  function dessinerNotes(actif) {
    const m = MESURES[etat.mesure];
    Portee.dessinerSysteme($('#systeme'), pasDe(m).map((pas, i) => pas.map((n) => ({
      note: n.note, cle: n.cle, duree: n.duree,
      classe: i < actif ? 'passee' : i > actif || actif < 0 ? ''
        : etat.trouvees.has(n.midi) ? 'juste' : 'main-' + n.main
    }))));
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
      b.setAttribute('aria-checked', String(b.dataset.vitesse === etat.vitesse)));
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
      dessinerNotes(-1);
      message('Orange : main gauche. Bleu : main droite.');
    } else {
      proposer();
    }
  }

  // Affiche ce qu'il faut jouer. derniere = touche juste à laisser en vert
  function proposer(derniere) {
    const pas = pasActuel();
    etat.clavier.effacer();
    dessinerNotes(etat.pas);
    if (derniere) etat.clavier.marquer(derniere, 'juste');
    for (const n of pas) {
      if (etat.trouvees.has(n.midi)) etat.clavier.marquer(n.midi, 'juste');
      else if (etat.aide) etat.clavier.marquer(n.midi, 'main-' + n.main);
    }
    const reste = pas.length - etat.trouvees.size;
    if (pas.length > 1) {
      message(reste ? `Encore ${reste} touche${reste > 1 ? 's' : ''} à jouer.` : 'Accord complet !', reste ? '' : 'juste');
    } else {
      const n = pas[0];
      const rangNote = `Note ${etat.pas + 1} sur ${pasDe(MESURES[etat.mesure]).length}`;
      message(etat.aide ? `${rangNote} : ${nomNote(n)}, ${NOM_MAIN[n.main]}` : `${rangNote}, ${NOM_MAIN[n.main]}`, 'main-' + n.main);
    }
  }

  function mesureSuivante() {
    etat.pas = 0;
    etat.trouvees.clear();
    if (etat.mesure === finBloc()) return terminer();
    etat.mesure++;
    if (petitEcran()) creerClavier();
    proposer();
  }

  function terminer() {
    etat.fini = true;
    etat.clavier.effacer();
    let texte = `Bloc terminé, ${texteErreurs(etat.erreurs)}.`;
    const modes = Object.keys(morceau.etapes);
    const suivant = modes[modes.indexOf(etat.mode) + 1];
    if (suivant) {
      texte += ` Passe à « ${morceau.etapes[suivant]} ».`;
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
    const pas = pasActuel();
    if (!pas || etat.trouvees.size === pas.length) return;   // mesure déjà finie
    if (!pas.some((n) => n.midi === midi)) return erreur(midi);

    etat.trouvees.add(midi);
    if (etat.trouvees.size < pas.length) return proposer();

    // Le pas est complet
    if (etat.mode === 'accords') {
      proposer();
      plusTard(() => pas.forEach((n) => Son.jouer(n.midi)), 350);
      plusTard(mesureSuivante, 1700);
    } else if (etat.pas < pasDe(MESURES[etat.mesure]).length - 1) {
      etat.pas++;
      etat.trouvees.clear();
      proposer(midi);
    } else {
      proposer();
      message('Mesure réussie !', 'juste');
      plusTard(mesureSuivante, 600);
    }
  }

  // Après une erreur sur une note seule, la touche à jouer est montrée
  function erreur(midi) {
    etat.erreurs++;
    const pas = pasActuel();
    proposer();
    if (pas.length > 1) {
      message('Cette touche n\'est pas à jouer ici.', 'faux');
    } else {
      const n = pas[0];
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
    const temps = 60000 / morceau.temps[etat.vitesse];   // une noire, en ms

    let tour = 0, i = 0;
    function suite() {
      const m = MESURES[etat.mesure];
      if (i === 0 && tour === 0 && petitEcran()) creerClavier();
      const pas = pasDe(m)[i];
      etat.clavier.effacer();
      dessinerNotes(i);
      pas.forEach((n) => { Son.jouer(n.midi); etat.clavier.marquer(n.midi, 'main-' + n.main); });
      if (m.accordFinal) return plusTard(finEcoute, 2500);
      // Sans durée indiquée, c'est une double croche (le prélude)
      const duree = temps * (pas[pas.length - 1].duree || 0.25);
      i++;
      if (i === pasDe(m).length) { i = 0; tour++; }
      if (tour === m.repetition) {
        tour = 0;
        if (etat.mesure === finBloc()) return plusTard(finEcoute, duree + 300);
        etat.mesure++;
      }
      plusTard(suite, duree);
    }
    suite();
  }
  function finEcoute() {
    recommencer();
    message(`À toi : passe à « ${Object.values(morceau.etapes)[1]} ».`);
  }

  /* ---------------- Boutons ---------------- */
  function ouvrir(id) {
    toutArreter();
    morceauId = id;
    morceau = MORCEAUX[id];
    MESURES = morceau.mesures;
    NB_BLOCS = Math.ceil(MESURES.length / PAR_BLOC);
    progres = charger();
    etat.mode = 'ecouter';
    $('#morceau-titre').textContent = morceau.titre;
    const zone = $('#choix-mode');
    zone.innerHTML = '';
    for (const [mode, nom] of Object.entries(morceau.etapes)) {
      const b = document.createElement('button');
      b.dataset.mode = mode;
      b.setAttribute('role', 'radio');
      b.textContent = nom;
      b.addEventListener('click', () => { etat.mode = mode; recommencer(); });
      zone.appendChild(b);
    }
    Appli.afficherEcran('ecran-morceau');   // d'abord afficher, pour que le clavier connaisse sa taille
    recommencer();
  }
  document.querySelectorAll('.carte[data-morceau]').forEach((c) =>
    c.addEventListener('click', () => { Son.deverrouiller(); ouvrir(c.dataset.morceau); }));
  // Après une rotation, le clavier est refait à la nouvelle taille
  let attente;
  window.addEventListener('resize', () => {
    clearTimeout(attente);
    attente = setTimeout(() => {
      if (!morceau || !$('#ecran-morceau').classList.contains('actif')) return;
      creerClavier();
      if (etat.mode !== 'ecouter' && !etat.fini) proposer();
    }, 150);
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
  document.querySelectorAll('#choix-tempo button').forEach((b) =>
    b.addEventListener('click', () => { etat.vitesse = b.dataset.vitesse; recommencer(); }));
  $('#bouton-aide').addEventListener('click', () => { etat.aide = !etat.aide; recommencer(); });
  $('#morceau-action').addEventListener('click', () => {
    if (etat.mode === 'ecouter' && !etat.enCours) ecouter(); else recommencer();
  });
})();
