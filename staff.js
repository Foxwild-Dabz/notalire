/* =============================================================
   staff.js — Les notes et la portée
   -------------------------------------------------------------
   Une note est un petit objet : { lettre, octave, alt }
     - lettre : 0 = do, 1 = ré, 2 = mi, 3 = fa, 4 = sol, 5 = la, 6 = si
     - octave : numérotation FRANÇAISE (do3 = do central = C4 en anglais)
     - alt    : 0 = naturel, 1 = dièse, -1 = bémol
   Ce fichier sait :
     - calculer où placer une note sur la portée (clé de sol ou de fa) ;
     - dessiner la portée, la clé et la note en SVG (aucune image externe).
   ============================================================= */
(function (global) {
  'use strict';

  const NOMS = {
    fr: ['do', 'ré', 'mi', 'fa', 'sol', 'la', 'si'],
    en: ['C', 'D', 'E', 'F', 'G', 'A', 'B']
  };
  // Nombre de demi-tons entre do et chaque note (pour le son)
  const DEMI_TONS = [0, 2, 4, 5, 7, 9, 11];

  // « Rang » d'une note = octave × 7 + lettre. Monter d'un rang = monter
  // d'une ligne à l'interligne suivant (ou l'inverse) sur la portée.
  function rang(note) { return note.octave * 7 + note.lettre; }

  function depuisRang(r, alt) {
    return { lettre: ((r % 7) + 7) % 7, octave: Math.floor(r / 7), alt: alt || 0 };
  }

  // Note posée sur la 1re ligne (celle du bas) pour chaque clé :
  //   clé de sol → mi3 (E4) ; clé de fa → sol1 (G2)
  const LIGNE_DU_BAS = {
    sol: 3 * 7 + 2, // mi3
    fa: 1 * 7 + 4   // sol1
  };

  /* Position verticale d'une note, en « demi-interlignes » depuis la ligne
     du bas : 0 = 1re ligne, 1 = 1er interligne, 2 = 2e ligne … 8 = 5e ligne.
     Pair = sur une ligne, impair = dans un interligne.
     Négatif = sous la portée, plus de 8 = au-dessus. */
  function position(note, cle) {
    return rang(note) - LIGNE_DU_BAS[cle];
  }

  /* Lignes supplémentaires nécessaires pour une position donnée.
     Ex. : do3 en clé de sol → position -2 → une ligne à -2. */
  function lignesSupplementaires(pos) {
    const lignes = [];
    for (let p = -2; p >= pos; p -= 2) lignes.push(p);
    for (let p = 10; p <= pos; p += 2) lignes.push(p);
    return lignes;
  }

  // Numéro MIDI de la note (60 = do central), utilisé par audio.js
  function midi(note) {
    return 12 * (note.octave + 2) + DEMI_TONS[note.lettre] + (note.alt || 0);
  }

  /* Nom affiché d'une note.
     En notation anglaise, l'octave est décalée de +1 (do3 = C4). */
  function nom(note, notation, avecOctave) {
    notation = notation || 'fr';
    let n = NOMS[notation][note.lettre];
    if (note.alt === 1) n += '♯';
    if (note.alt === -1) n += '♭';
    if (avecOctave) n += notation === 'fr' ? note.octave : note.octave + 1;
    return n;
  }

  // Lit un texte comme « do3 » ou « sol4 » et renvoie la note
  function lire(texte) {
    const m = /^(do|ré|re|mi|fa|sol|la|si)(-?\d)$/.exec(texte);
    if (!m) throw new Error('Note illisible : ' + texte);
    const l = m[1] === 're' ? 'ré' : m[1];
    return { lettre: NOMS.fr.indexOf(l), octave: Number(m[2]), alt: 0 };
  }

  /* ---------------------- Dessin SVG ---------------------- */

  const G = 14;          // écart entre deux lignes (en unités SVG)
  const Y0 = 122;        // hauteur de la ligne du bas
  const LARGEUR = 300;
  const HAUTEUR = 180;
  const X_NOTE = 190;    // position horizontale de la note

  // Hauteur (y) d'une position. On monte de G/2 par position.
  function y(pos, y0) { return (y0 === undefined ? Y0 : y0) - pos * G / 2; }

  // Tracés des clés, dessinés à la main. Unité = 1 interligne.
  // Clé de sol : l'origine (0,0) est la 2e ligne (la ligne du sol).
  const TRACE_CLE_SOL =
    'M 0.3 0.45 C -0.35 0.5, -0.5 -0.45, 0.05 -0.6 ' +
    'C 0.8 -0.75, 1.05 0.5, 0.25 0.9 ' +
    'C -0.8 1.3, -1.35 0, -0.75 -0.9 ' +
    'C -0.2 -1.7, 0.75 -2.3, 0.7 -3.5 ' +
    'C 0.65 -4.6, -0.15 -4.5, -0.15 -3.4 ' +
    'L 0.45 1.9 ' +
    'C 0.55 2.6, -0.2 2.85, -0.55 2.35';
  // Clé de fa : l'origine est la 4e ligne (la ligne du fa).
  const TRACE_CLE_FA =
    'M 0 0 C -0.1 -1.2, 1.7 -1.35, 1.75 0.1 C 1.8 1.4, 0.8 2.3, -0.55 2.9';

  function svgCle(cle, y0) {
    if (cle === 'sol') {
      return `<g class="cle" transform="translate(42 ${y(2, y0)}) scale(${G})">
        <path d="${TRACE_CLE_SOL}" fill="none" stroke="currentColor" stroke-width="0.2" stroke-linecap="round"/>
      </g>`;
    }
    return `<g class="cle" transform="translate(32 ${y(6, y0)}) scale(${G})">
      <circle cx="0.12" cy="0" r="0.32" fill="currentColor"/>
      <path d="${TRACE_CLE_FA}" fill="none" stroke="currentColor" stroke-width="0.22" stroke-linecap="round"/>
      <circle cx="2.35" cy="-0.5" r="0.16" fill="currentColor"/>
      <circle cx="2.35" cy="0.5" r="0.16" fill="currentColor"/>
    </g>`;
  }

  // Dièse et bémol dessinés en traits (unité = 1 interligne)
  function svgAlteration(alt, x, yNote) {
    if (alt === 1) {
      return `<g transform="translate(${x} ${yNote}) scale(${G})" stroke="currentColor" stroke-linecap="butt">
        <line x1="-0.22" y1="-1.3" x2="-0.22" y2="1.4" stroke-width="0.09"/>
        <line x1="0.22" y1="-1.4" x2="0.22" y2="1.3" stroke-width="0.09"/>
        <line x1="-0.5" y1="-0.25" x2="0.5" y2="-0.55" stroke-width="0.24"/>
        <line x1="-0.5" y1="0.55" x2="0.5" y2="0.25" stroke-width="0.24"/>
      </g>`;
    }
    if (alt === -1) {
      return `<g transform="translate(${x} ${yNote}) scale(${G})" fill="none" stroke="currentColor">
        <line x1="-0.3" y1="-2" x2="-0.3" y2="0.55" stroke-width="0.1"/>
        <path d="M -0.3 0.55 C 0.7 0, 0.6 -0.75, -0.3 -0.2" stroke-width="0.16"/>
      </g>`;
    }
    return '';
  }

  /* Dessine la portée complète dans l'élément <svg> donné.
     etat : '' (normal), 'juste' ou 'faux' → change la couleur de la note. */
  function dessiner(svg, cle, note, etat) {
    svg.setAttribute('viewBox', `0 0 ${LARGEUR} ${HAUTEUR}`);
    let h = '';
    // Les 5 lignes de la portée
    for (let i = 0; i < 5; i++) {
      h += `<line class="ligne" x1="8" x2="${LARGEUR - 8}" y1="${y(i * 2)}" y2="${y(i * 2)}"/>`;
    }
    // Barre verticale au début
    h += `<line class="ligne" x1="8" x2="8" y1="${y(8)}" y2="${y(0)}"/>`;
    h += svgCle(cle);

    if (note) {
      const pos = position(note, cle);
      const yn = y(pos);
      h += `<g class="note ${etat || ''}">`;
      for (const p of lignesSupplementaires(pos)) {
        h += `<line class="ligne-sup" x1="${X_NOTE - G * 1.15}" x2="${X_NOTE + G * 1.15}" y1="${y(p)}" y2="${y(p)}"/>`;
      }
      h += svgAlteration(note.alt, X_NOTE - G * 1.9, yn);
      h += `<ellipse cx="${X_NOTE}" cy="${yn}" rx="${G * 0.68}" ry="${G * 0.47}"
               transform="rotate(-20 ${X_NOTE} ${yn})" fill="currentColor"/>`;
      h += '</g>';
    }
    svg.innerHTML = h;
  }

  /* Dessine le système du piano : clé de sol en haut, clé de fa en bas.
     colonnes : liste de colonnes, chacune étant une liste de notes
                { note, cle, classe, duree } jouées ensemble.
     duree (facultative, en temps) : dessine blanche, noire, croche…
     Une altération n'est écrite qu'une fois par mesure, comme sur une partition. */
  // Queue, crochet et point d'une note, selon sa durée
  function svgDuree(duree, x, yNote, pos) {
    let h = '';
    if (duree < 4) {
      const xq = x + G * 0.62, haut = yNote - G * 3.3;
      h += `<line x1="${xq}" x2="${xq}" y1="${yNote - 2}" y2="${haut}" stroke="currentColor" stroke-width="1.8"/>`;
      if (duree < 1) {
        h += `<path d="M ${xq} ${haut} c 1 9, 12 11, 7 24" fill="none" stroke="currentColor" stroke-width="2.6"/>`;
      }
    }
    if (duree === 1.5) {   // le point se place toujours dans un interligne
      h += `<circle cx="${x + G * 1.25}" cy="${yNote - (pos % 2 === 0 ? G / 2 : 0)}" r="2.4" fill="currentColor"/>`;
    }
    return h;
  }

  const Y_SOL = 100, Y_FA = 230, HAUTEUR_SYSTEME = 275;
  function dessinerSysteme(svg, colonnes) {
    const pas = colonnes.length > 8 ? 38 : 48;
    const largeur = Math.max(300, 120 + colonnes.length * pas);
    const x0 = colonnes.length === 1 ? 190 : 118;
    svg.setAttribute('viewBox', `0 0 ${largeur} ${HAUTEUR_SYSTEME}`);
    let h = '';
    for (const y0 of [Y_SOL, Y_FA]) {
      for (let i = 0; i < 5; i++) {
        h += `<line class="ligne" x1="8" x2="${largeur - 8}" y1="${y(i * 2, y0)}" y2="${y(i * 2, y0)}"/>`;
      }
    }
    for (const x of [8, largeur - 8]) {
      h += `<line class="ligne" x1="${x}" x2="${x}" y1="${y(8, Y_SOL)}" y2="${Y_FA}"/>`;
    }
    h += svgCle('sol', Y_SOL) + svgCle('fa', Y_FA);

    const dejaAlterees = new Set();
    colonnes.forEach((colonne, i) => {
      const x = x0 + i * pas;
      let precedente = null;   // pour décaler deux notes voisines qui se toucheraient
      for (const n of colonne) {
        const y0 = n.cle === 'sol' ? Y_SOL : Y_FA;
        const pos = position(n.note, n.cle);
        const voisine = precedente && precedente.cle === n.cle && !precedente.decalee &&
          pos - precedente.pos === 1;
        const xn = voisine ? x + G * 1.3 : x;
        precedente = { cle: n.cle, pos, decalee: voisine };
        const yn = y(pos, y0);
        h += `<g class="note ${n.classe || ''}">`;
        for (const p of lignesSupplementaires(pos)) {
          h += `<line class="ligne-sup" x1="${xn - G * 1.15}" x2="${xn + G * 1.15}" y1="${y(p, y0)}" y2="${y(p, y0)}"/>`;
        }
        const id = rang(n.note) + ':' + n.note.alt;
        if (n.note.alt && !dejaAlterees.has(id)) h += svgAlteration(n.note.alt, x - G * 1.6, yn);
        dejaAlterees.add(id);
        const creuse = n.duree >= 2;   // blanche ou ronde
        h += `<ellipse cx="${xn}" cy="${yn}" rx="${G * (creuse ? 0.6 : 0.68)}" ry="${G * (creuse ? 0.4 : 0.47)}"
                 transform="rotate(-20 ${xn} ${yn})" ${creuse ? 'fill="none" stroke="currentColor" stroke-width="2.4"' : 'fill="currentColor"'}/>`;
        if (n.duree) h += svgDuree(n.duree, xn, yn, pos);
        h += '</g>';
      }
    });
    svg.innerHTML = h;
  }

  const Portee = {
    NOMS, rang, depuisRang, position, lignesSupplementaires,
    midi, nom, lire, dessiner, dessinerSysteme
  };

  // Disponible dans le navigateur (window.Portee) et dans Node (tests)
  if (typeof module !== 'undefined' && module.exports) module.exports = Portee;
  else global.Portee = Portee;
})(typeof window !== 'undefined' ? window : this);
