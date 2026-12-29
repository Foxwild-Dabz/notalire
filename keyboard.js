/* =============================================================
   keyboard.js — Clavier de piano tactile, dessiné en SVG
   -------------------------------------------------------------
   Le clavier se redessine à la taille de son conteneur.
   Chaque touche porte son numéro MIDI (60 = do central).
   Si les touches blanches feraient moins de 44 px de large
   (30 px sur un téléphone couché),
   le clavier est coupé en deux rangées (aigus en haut, graves en bas,
   comme sur la portée : plus c'est haut, plus c'est aigu).
   ============================================================= */
const Clavier = (() => {
  'use strict';

  // Largeur minimale d'une touche blanche (px). Téléphone couché : on accepte
  // plus étroit, car deux rangées seraient trop basses.
  const largeurMin = () => (window.innerHeight <= 520 ? 30 : 44);
  // Y a-t-il une touche noire juste après cette note blanche ?
  // do ré mi fa sol la si
  const NOIRE_APRES = [true, true, false, true, true, true, false];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* Un clavier simple, d'une seule rangée, de rangMin à rangMax
     (rangs des touches blanches, voir staff.js). */
  function rangee(conteneur, rangMin, rangMax, etats, auToucher, observateurs) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.classList.add('clavier-svg');
    conteneur.appendChild(svg);

    function dessiner() {
      const w = conteneur.clientWidth || 600;
      const h = conteneur.clientHeight || 160;
      const nb = rangMax - rangMin + 1;
      const W = w / nb;                 // largeur d'une touche blanche
      const BW = W * 0.6, BH = h * 0.62; // touche noire
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      svg.setAttribute('width', w);
      svg.setAttribute('height', h);

      let blanches = '', noires = '';
      for (let i = 0; i < nb; i++) {
        const note = Portee.depuisRang(rangMin + i);
        const m = Portee.midi(note);
        blanches += `<rect class="touche blanche ${etats[m] || ''}" data-midi="${m}"
          x="${i * W + 1}" y="0" width="${W - 2}" height="${h - 1}" rx="6"/>`;
        // Petit repère sous le do central
        if (m === 60) {
          blanches += `<rect class="repere" x="${i * W + W / 2 - 7}" y="${h - 18}" width="14" height="6" rx="3"/>`;
        }
        if (NOIRE_APRES[note.lettre] && i < nb - 1) {
          noires += `<rect class="touche noire ${etats[m + 1] || ''}" data-midi="${m + 1}"
            x="${(i + 1) * W - BW / 2}" y="0" width="${BW}" height="${BH}" rx="4"/>`;
        }
      }
      // Les noires sont dessinées après : elles passent au-dessus
      svg.innerHTML = blanches + noires;
    }

    if (auToucher) {
      svg.addEventListener('pointerdown', (e) => {
        const t = e.target.closest('[data-midi]');
        if (t) { e.preventDefault(); auToucher(Number(t.dataset.midi)); }
      });
    }
    const obs = new ResizeObserver(dessiner);
    obs.observe(conteneur);
    observateurs.push(obs);
    dessiner();
    return dessiner;
  }

  /* Crée un clavier qui couvre au moins les notes de rangMin à rangMax.
     - Octaves complètes (do → si) et au moins 2 octaves si la place le permet.
     - Sinon : juste la plage demandée, plus une touche de chaque côté.
     - Sinon encore : deux rangées.
     Renvoie un objet pour colorer des touches. */
  function creer(conteneur, rangMin, rangMax, auToucher) {
    // On efface l'ancien clavier (et on arrête de surveiller sa taille)
    (conteneur._observateurs || []).forEach((o) => o.disconnect());
    const observateurs = conteneur._observateurs = [];
    conteneur.innerHTML = '';
    conteneur.classList.remove('deux-rangees');
    const largeur = conteneur.clientWidth || window.innerWidth - 48;

    let debut = Math.floor(rangMin / 7) * 7;      // do de l'octave la plus basse
    let fin = Math.floor(rangMax / 7) * 7 + 6;     // si de l'octave la plus haute
    if (fin - debut + 1 < 14) fin = debut + 13;    // au moins 2 octaves
    if (largeur / (fin - debut + 1) < largeurMin()) {
      debut = rangMin - 1;
      fin = rangMax + 1;
    }

    const etats = {};                // { midi: 'cible' | 'juste' | 'faux' }
    const redessins = [];
    if (largeur / (fin - debut + 1) >= largeurMin()) {
      redessins.push(rangee(conteneur, debut, fin, etats, auToucher, observateurs));
    } else {
      // Deux rangées : on coupe au milieu, sur un do si possible
      let milieu = Math.floor((debut + fin) / 2);
      const doProche = Math.round(milieu / 7) * 7;
      if (doProche > debut + 3 && doProche < fin - 3) milieu = doProche - 1;
      conteneur.classList.add('deux-rangees');
      for (const [a, b] of [[milieu + 1, fin], [debut, milieu]]) {   // aigus d'abord
        const div = document.createElement('div');
        div.className = 'rangee';
        conteneur.appendChild(div);
        redessins.push(rangee(div, a, b, etats, auToucher, observateurs));
      }
    }

    const redessiner = () => redessins.forEach((f) => f());
    return {
      marquer(midi, etat) { etats[midi] = etat; redessiner(); },
      effacer() { for (const k in etats) delete etats[k]; redessiner(); }
    };
  }

  return { creer };
})();
