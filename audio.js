/* =============================================================
   audio.js — Son de piano synthétisé (Web Audio API)
   -------------------------------------------------------------
   Pas de fichier son : on additionne quelques ondes (harmoniques)
   avec une attaque rapide et une extinction progressive, plus un
   petit « toc » de marteau. Ça ne remplace pas un vrai piano, mais
   ça suffit pour associer chaque note à sa hauteur.
   ============================================================= */
const Son = (() => {
  'use strict';
  let ctx = null;
  let sortie = null;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // Sur iPhone/iPad récents : jouer même si le bouton silencieux est activé
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignoré */ }
    ctx = new AC();
    // Compresseur : évite que le son sature quand plusieurs notes se chevauchent
    const comp = ctx.createDynamicsCompressor();
    sortie = ctx.createGain();
    sortie.gain.value = 0.8;
    sortie.connect(comp);
    comp.connect(ctx.destination);
  }

  // À appeler lors d'un premier toucher : iOS bloque le son avant un geste.
  function deverrouiller() {
    init();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    // Un son vide d'un échantillon « réveille » l'audio sur iOS
    const b = ctx.createBuffer(1, 1, 22050);
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start(0);
  }

  // Joue la note correspondant au numéro MIDI (60 = do central)
  function jouer(numMidi) {
    init();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();

    const f = 440 * Math.pow(2, (numMidi - 69) / 12);
    const t = ctx.currentTime + 0.01;
    // Les notes aiguës s'éteignent plus vite, comme sur un vrai piano
    const duree = Math.max(0.8, 2.4 - (numMidi - 40) * 0.03);

    // Filtre qui « assombrit » le son au fil du temps
    const filtre = ctx.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.setValueAtTime(Math.min(f * 10, 12000), t);
    filtre.frequency.exponentialRampToValueAtTime(Math.max(f * 2, 300), t + duree);
    filtre.connect(sortie);

    // Harmoniques : [rang, volume, vitesse d'extinction]
    const harmoniques = [[1, 0.55, 1], [2, 0.3, 1.5], [3, 0.14, 2], [4, 0.08, 2.5], [5, 0.04, 3]];
    for (const [n, vol, vitesse] of harmoniques) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      // Légère inharmonicité : les harmoniques d'une corde sont un peu « hautes »
      osc.frequency.value = f * n * (1 + 0.0004 * n * n);
      const fin = t + duree / vitesse;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol * 0.5, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0008, fin);
      osc.connect(g);
      g.connect(filtre);
      osc.start(t);
      osc.stop(fin + 0.05);
    }

    // Petit bruit d'attaque (le marteau qui frappe la corde)
    const nb = Math.floor(ctx.sampleRate * 0.03);
    const buf = ctx.createBuffer(1, nb, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < nb; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / nb);
    const bruit = ctx.createBufferSource();
    const gb = ctx.createGain();
    const fb = ctx.createBiquadFilter();
    fb.type = 'bandpass';
    fb.frequency.value = Math.min(f * 4, 5000);
    gb.gain.value = 0.05;
    bruit.buffer = buf;
    bruit.connect(fb);
    fb.connect(gb);
    gb.connect(sortie);
    bruit.start(t);
  }

  return { deverrouiller, jouer };
})();
