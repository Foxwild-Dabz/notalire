/* =============================================================
   app.js — Logique de l'application
   -------------------------------------------------------------
   Étape 1 : exercice « Nommer la note ».
   Une question = une note sur une portée. On touche son nom.
   Correction immédiate, son de la note, puis question suivante.
   ============================================================= */
(function () {
  'use strict';

  /* ---------------- Réglages (sauvegardés sur l'iPad) ---------------- */
  const CLE_STOCKAGE = 'notalire.reglages';
  const REGLAGES_DEFAUT = {
    cle: 'sol',            // 'sol', 'fa' ou 'les2'
    notation: 'fr',        // 'fr' (do ré mi) ou 'en' (C D E)
    plages: {              // notes les plus basse et la plus haute, par clé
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

  /* ---------------- Petits outils ---------------- */
  const $ = (sel) => document.querySelector(sel);
  const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];

  const MSG_JUSTE = ['Juste !', 'Bravo !', 'Exact !', 'Bien vu !', 'Oui !'];

  function afficherEcran(id) {
    document.querySelectorAll('.ecran').forEach((e) => e.classList.toggle('actif', e.id === id));
  }

  /* ---------------- Choix des questions ---------------- */

  // Liste de toutes les questions possibles selon les réglages
  function construireListe() {
    const cles = reglages.cle === 'les2' ? ['sol', 'fa'] : [reglages.cle];
    const liste = [];
    for (const cle of cles) {
      const [min, max] = reglages.plages[cle].map((t) => Portee.rang(Portee.lire(t)));
      for (let r = min; r <= max; r++) {
        liste.push({ cle, note: Portee.depuisRang(r) });
      }
    }
    return liste;
  }

  // Identifiant d'une hauteur de note (indépendant de la clé)
  const idNote = (n) => Portee.rang(n) + ':' + n.alt;

  /* Répétition intelligente : chaque note a un « poids ».
     Plus le poids est fort, plus la note a de chances d'être tirée.
     Raté → le poids monte ; juste → il redescend. */
  const poids = {};
  const poidsDe = (q) => poids[q.cle + idNote(q.note)] || 1;

  function ajusterPoids(q, juste, tempsMs) {
    const k = q.cle + idNote(q.note);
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
    liste: [],
    question: null,
    debut: 0,          // moment où la question est apparue
    verrou: false,     // empêche de répondre pendant la correction
    justes: 0,
    total: 0,
    serie: 0
  };

  function demarrerExercice() {
    etat.liste = construireListe();
    etat.question = null;
    etat.justes = etat.total = etat.serie = 0;
    creerBoutonsNoms();
    majScore();
    afficherEcran('ecran-exercice');
    questionSuivante();
  }

  function creerBoutonsNoms() {
    const zone = $('#reponses');
    zone.innerHTML = '';
    Portee.NOMS[reglages.notation].forEach((nom, lettre) => {
      const b = document.createElement('button');
      b.textContent = nom;
      b.dataset.lettre = lettre;
      b.addEventListener('click', () => repondre(lettre, b));
      zone.appendChild(b);
    });
  }

  function questionSuivante() {
    etat.question = tirerQuestion(etat.question);
    Portee.dessiner($('#portee'), etat.question.cle, etat.question.note, '');
    document.querySelectorAll('#reponses button').forEach((b) => b.classList.remove('juste', 'faux'));
    const msg = $('#message');
    msg.className = 'message';
    msg.innerHTML = '&nbsp;';
    etat.debut = performance.now();
    etat.verrou = false;
  }

  function repondre(lettre, bouton) {
    if (etat.verrou) return;
    etat.verrou = true;

    const q = etat.question;
    const temps = performance.now() - etat.debut;
    const juste = lettre === q.note.lettre;

    Son.jouer(Portee.midi(q.note));
    etat.total++;
    ajusterPoids(q, juste, temps);

    const msg = $('#message');
    if (juste) {
      etat.justes++;
      etat.serie++;
      bouton.classList.add('juste');
      msg.className = 'message juste';
      msg.textContent = auHasard(MSG_JUSTE);
      Portee.dessiner($('#portee'), q.cle, q.note, 'juste');
    } else {
      etat.serie = 0;
      bouton.classList.add('faux');
      // On montre la bonne réponse
      const bon = document.querySelector(`#reponses button[data-lettre="${q.note.lettre}"]`);
      if (bon) bon.classList.add('juste');
      msg.className = 'message faux';
      msg.textContent = `C'était ${Portee.nom(q.note, reglages.notation)}.`;
      Portee.dessiner($('#portee'), q.cle, q.note, 'faux');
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
      demarrerExercice();
    });
  });

  $('#bouton-retour').addEventListener('click', () => afficherEcran('ecran-accueil'));

  // iOS n'autorise le son qu'après un premier toucher
  ['touchend', 'click'].forEach((ev) =>
    document.addEventListener(ev, Son.deverrouiller, { once: true }));

  majChoixCle();

  /* ---------------- Hors ligne (service worker) ---------------- */
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => { /* pas grave : l'appli marche quand même */ });
  }
})();
