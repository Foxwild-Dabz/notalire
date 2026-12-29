/* =============================================================
   app.js — Logique de l'application
   -------------------------------------------------------------
   Trois exercices, même principe : une question, une réponse,
   une correction immédiate (avec le son de la note), en boucle.
     1. Nommer la note   : portée  → boutons de noms
     2. Trouver la touche: portée  → clavier
     3. Nommer la touche : clavier → boutons de noms
   ============================================================= */
(function () {
  'use strict';

  /* ---------------- Réglages (sauvegardés sur l'iPad) ---------------- */
  const CLE_STOCKAGE = 'notalire.reglages';
  const REGLAGES_DEFAUT = {
    cle: 'sol',            // 'sol', 'fa' ou 'les2'
    notation: 'fr',        // 'fr' (do ré mi) ou 'en' (C D E)
    plages: {              // note la plus basse et la plus haute, par clé
      sol: ['do3', 'sol4'],
      fa: ['fa1', 'do3']
    }
  };

  function chargerReglages() {
    try {
      const r = JSON.parse(localStorage.getItem(CLE_STOCKAGE));
      return Object.assign({}, REGLAGES_DEFAUT, r || {});
    } catch (e) {
      return Object.assign({}, REGLAGES_DEFAUT);
    }
  }
  function sauverReglages() {
    try { localStorage.setItem(CLE_STOCKAGE, JSON.stringify(reglages)); } catch (e) { /* ignoré */ }
  }
  const reglages = chargerReglages();

  /* ---------------- Les exercices ---------------- */
  const EXERCICES = {
    'nommer-note':    { titre: 'Nommer la note',    question: 'portee',  reponse: 'noms' },
    'trouver-touche': { titre: 'Trouver la touche', question: 'portee',  reponse: 'clavier' },
    'nommer-touche':  { titre: 'Nommer la touche',  question: 'clavier', reponse: 'noms' }
  };

  /* ---------------- Petits outils ---------------- */
  const $ = (sel) => document.querySelector(sel);
  const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];
  const MSG_JUSTE = ['Juste !', 'Bravo !', 'Exact !', 'Bien vu !', 'Oui !'];

  function afficherEcran(id) {
    document.querySelectorAll('.ecran').forEach((e) => e.classList.toggle('actif', e.id === id));
    orienter(id, true);
  }

  /* Sur téléphone Android : accueil en portrait, exercices en paysage.
     Si le navigateur refuse, on passe en plein écran (possible seulement
     juste après un toucher), où la rotation est permise.
     Ailleurs (iPad, iPhone, ordinateur), rien ne change. */
  async function orienter(id, apresToucher) {
    const o = screen.orientation;
    if (Math.min(screen.width, screen.height) >= 600 || !o || !o.lock) return;
    const sens = id === 'ecran-accueil' ? 'portrait' : 'landscape';
    try { await o.lock(sens); return; } catch (e) { /* refusé : on essaie en plein écran */ }
    if (!apresToucher || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    try {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await o.lock(sens);
    } catch (e) {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => { /* ignoré */ });
    }
  }

  // Clés utilisées selon le réglage
  const clesActives = () => (reglages.cle === 'les2' ? ['sol', 'fa'] : [reglages.cle]);

  // Rangs (voir staff.js) de la note la plus basse et la plus haute d'une clé
  const bornes = (cle) => reglages.plages[cle].map((t) => Portee.rang(Portee.lire(t)));

  /* ---------------- Choix des questions ---------------- */

  // Liste de toutes les questions possibles selon l'exercice et les réglages
  function construireListe(exo) {
    const liste = [];
    const dejaVu = new Set();
    for (const cle of clesActives()) {
      const [min, max] = bornes(cle);
      for (let r = min; r <= max; r++) {
        if (exo.question === 'clavier') {
          // Sans portée, la clé ne compte pas : une seule fois chaque note
          if (dejaVu.has(r)) continue;
          dejaVu.add(r);
          liste.push({ cle: 'clavier', note: Portee.depuisRang(r) });
        } else {
          liste.push({ cle, note: Portee.depuisRang(r) });
        }
      }
    }
    return liste;
  }

  // Identifiant d'une hauteur de note (indépendant de la clé)
  const idNote = (n) => Portee.rang(n) + ':' + n.alt;

  /* Répétition intelligente : chaque question a un « poids ».
     Plus le poids est fort, plus elle a de chances d'être tirée.
     Raté → le poids monte ; juste → il redescend. */
  const poids = {};
  const clePoids = (q) => etat.exoId + '|' + q.cle + '|' + idNote(q.note);
  const poidsDe = (q) => poids[clePoids(q)] || 1;

  function ajusterPoids(q, juste, tempsMs) {
    const k = clePoids(q);
    let p = poids[k] || 1;
    if (!juste) p = Math.min(p + 2, 9);
    else if (tempsMs > 4000) p = Math.max(p * 0.85, 1);   // juste mais lent
    else p = Math.max(p * 0.6, 1);
    poids[k] = p;
  }

  // Tire une question, jamais la même note deux fois de suite
  function tirerQuestion(precedente) {
    let candidates = etat.liste;
    if (precedente && candidates.length > 1) {
      candidates = candidates.filter((q) => idNote(q.note) !== idNote(precedente.note));
    }
    const total = candidates.reduce((s, q) => s + poidsDe(q), 0);
    let x = Math.random() * total;
    for (const q of candidates) {
      x -= poidsDe(q);
      if (x <= 0) return q;
    }
    return candidates[candidates.length - 1];
  }

  /* ---------------- Déroulé d'un exercice ---------------- */
  const etat = {
    exoId: '',
    exo: null,
    liste: [],
    question: null,
    clavier: null,     // le clavier affiché (exercices 2 et 3)
    debut: 0,          // moment où la question est apparue
    verrou: false,     // empêche de répondre pendant la correction
    justes: 0,
    total: 0,
    serie: 0
  };

  function demarrerExercice(exoId) {
    const exo = EXERCICES[exoId];
    Object.assign(etat, { exoId, exo, question: null, clavier: null, justes: 0, total: 0, serie: 0 });
    etat.liste = construireListe(exo);

    $('#titre-exercice').textContent = exo.titre;
    const ecran = $('#ecran-exercice');
    ecran.classList.toggle('avec-portee', exo.question === 'portee');
    ecran.classList.toggle('avec-noms', exo.reponse === 'noms');
    ecran.classList.toggle('reponse-clavier', exo.reponse === 'clavier');
    ecran.classList.toggle('question-clavier', exo.question === 'clavier');
    afficherEcran('ecran-exercice');   // d'abord afficher, pour que le clavier connaisse sa taille

    if (exo.reponse === 'noms') creerBoutonsNoms();
    $('#clavier-question').innerHTML = '';
    $('#clavier-reponse').innerHTML = '';
    if (exo.question === 'clavier' || exo.reponse === 'clavier') creerClavier();

    majScore();
    questionSuivante();
  }

  // Le clavier couvre toutes les notes possibles
  function creerClavier() {
    const exo = etat.exo;
    const rangs = etat.liste.map((q) => Portee.rang(q.note));
    const zone = exo.question === 'clavier' ? $('#clavier-question') : $('#clavier-reponse');
    const auToucher = exo.reponse === 'clavier' ? (m) => repondre(m) : null;
    etat.clavier = Clavier.creer(zone, Math.min(...rangs), Math.max(...rangs), auToucher);
  }

  function creerBoutonsNoms() {
    const zone = $('#reponses');
    zone.innerHTML = '';
    Portee.NOMS[reglages.notation].forEach((nom, lettre) => {
      const b = document.createElement('button');
      b.textContent = nom;
      b.dataset.lettre = lettre;
      b.addEventListener('click', () => repondre(lettre));
      zone.appendChild(b);
    });
  }

  function questionSuivante() {
    const q = etat.question = tirerQuestion(etat.question);
    if (etat.exo.question === 'portee') Portee.dessiner($('#portee'), q.cle, q.note, '');
    if (etat.clavier) {
      etat.clavier.effacer();
      if (etat.exo.question === 'clavier') etat.clavier.marquer(Portee.midi(q.note), 'cible');
    }
    document.querySelectorAll('#reponses button').forEach((b) => b.classList.remove('juste', 'faux'));
    const msg = $('#message');
    msg.className = 'message';
    msg.innerHTML = '&nbsp;';
    etat.debut = performance.now();
    etat.verrou = false;
  }

  /* choix = une lettre (0 à 6) pour les boutons de noms,
             un numéro MIDI pour le clavier */
  function repondre(choix) {
    if (etat.verrou) return;
    etat.verrou = true;

    const q = etat.question;
    const exo = etat.exo;
    const midiJuste = Portee.midi(q.note);
    const temps = performance.now() - etat.debut;
    const juste = exo.reponse === 'clavier' ? choix === midiJuste : choix === q.note.lettre;

    Son.jouer(midiJuste);
    etat.total++;
    ajusterPoids(q, juste, temps);
    if (juste) { etat.justes++; etat.serie++; } else { etat.serie = 0; }

    // Couleurs : la bonne réponse en vert, l'erreur éventuelle en rouge
    if (exo.reponse === 'noms') {
      const bouton = (l) => document.querySelector(`#reponses button[data-lettre="${l}"]`);
      bouton(q.note.lettre).classList.add('juste');
      if (!juste) bouton(choix).classList.add('faux');
    } else {
      etat.clavier.marquer(midiJuste, 'juste');
      if (!juste) etat.clavier.marquer(choix, 'faux');
    }
    if (exo.question === 'portee') Portee.dessiner($('#portee'), q.cle, q.note, juste ? 'juste' : 'faux');
    if (exo.question === 'clavier') etat.clavier.marquer(midiJuste, juste ? 'juste' : 'faux');

    // Message
    const msg = $('#message');
    msg.className = 'message ' + (juste ? 'juste' : 'faux');
    const nom = Portee.nom(q.note, reglages.notation);
    if (juste) {
      msg.textContent = auHasard(MSG_JUSTE);
    } else if (exo.reponse === 'clavier' && (choix - midiJuste) % 12 === 0) {
      msg.textContent = `Bon nom, mauvaise octave : c'était ce ${nom}-là.`;
    } else if (exo.reponse === 'clavier') {
      msg.textContent = `C'était ce ${nom}-là.`;
    } else {
      msg.textContent = `C'était ${nom}.`;
    }

    majScore();
    // Juste : on enchaîne vite. Faux : la bonne réponse reste 1 seconde.
    setTimeout(questionSuivante, juste ? 450 : 1000);
  }

  function majScore() {
    $('#score').textContent = `${etat.justes} / ${etat.total}`;
    $('#serie').textContent = etat.serie >= 3 ? `série de ${etat.serie}` : '';
  }

  /* ---------------- Accueil ---------------- */
  function majChoixCle() {
    document.querySelectorAll('#choix-cle button').forEach((b) => {
      b.setAttribute('aria-checked', String(b.dataset.cle === reglages.cle));
    });
  }

  document.querySelectorAll('#choix-cle button').forEach((b) => {
    b.addEventListener('click', () => {
      reglages.cle = b.dataset.cle;
      sauverReglages();
      majChoixCle();
    });
  });

  document.querySelectorAll('.carte[data-exercice]').forEach((c) => {
    c.addEventListener('click', () => {
      Son.deverrouiller();
      demarrerExercice(c.dataset.exercice);
    });
  });

  $('#bouton-retour').addEventListener('click', () => afficherEcran('ecran-accueil'));

  // iOS n'autorise le son qu'après un premier toucher
  ['touchend', 'click'].forEach((ev) =>
    document.addEventListener(ev, Son.deverrouiller, { once: true }));

  // Utilisé par morceau.js
  window.Appli = { afficherEcran, reglages };

  majChoixCle();

  /* ---------------- Rotation de l'écran ---------------- */
  orienter('ecran-accueil', false);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) orienter(document.querySelector('.ecran.actif').id, false);
  });

  // Après une rotation, le clavier est refait à la nouvelle taille
  let attente;
  window.addEventListener('resize', () => {
    clearTimeout(attente);
    attente = setTimeout(() => {
      if (!etat.clavier || !$('#ecran-exercice').classList.contains('actif')) return;
      creerClavier();
      if (etat.exo.question === 'clavier') etat.clavier.marquer(Portee.midi(etat.question.note), 'cible');
    }, 150);
  });

  /* ---------------- Hors ligne (service worker) ---------------- */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { /* pas grave : l'appli marche quand même */ });
  }
})();
