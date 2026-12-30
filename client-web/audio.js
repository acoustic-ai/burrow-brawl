// Burrow Brawl — 10-Track Procedural EDM Jukebox & Layered HQ SFX Engine
// 10 distinct EDM songs with real-time sidechain compression, supersaws, acid/sub bass,
// arps, build-ups, drops, clutch-time tempo boost (+8 BPM), and live song switching!

export const EDM_TRACKS = [
  {
    id: 0, name: 'Neon Burrow', genre: 'Future Bass', bpm: 128,
    leadWave: 'sawtooth', bassWave: 'sawtooth', brightness: 3400, acidQ: 3.2,
    chords: [
      { root: 41, notes: [53, 56, 60, 63] }, { root: 37, notes: [49, 53, 56, 60] },
      { root: 44, notes: [56, 60, 63, 67] }, { root: 39, notes: [51, 55, 58, 63] }
    ],
    leadA: [72, 0, 75, 0, 77, 0, 75, 72, 70, 0, 72, 0, 68, 0, 0, 0],
    leadB: [77, 0, 75, 72, 75, 0, 79, 0, 80, 0, 79, 77, 75, 0, 72, 0],
    bassPat: [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1],
    kickPat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
  },
  {
    id: 1, name: 'Granite Drop', genre: 'Big-Room Electro', bpm: 130,
    leadWave: 'square', bassWave: 'sawtooth', brightness: 3900, acidQ: 4.5,
    chords: [
      { root: 43, notes: [55, 58, 62, 67] }, { root: 39, notes: [51, 55, 58, 63] },
      { root: 46, notes: [58, 62, 65, 70] }, { root: 41, notes: [53, 57, 60, 65] }
    ],
    leadA: [74, 74, 0, 79, 0, 77, 74, 0, 70, 0, 74, 0, 77, 0, 74, 0],
    leadB: [79, 0, 77, 0, 74, 0, 70, 74, 77, 0, 81, 0, 79, 0, 0, 0],
    bassPat: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1],
    kickPat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0]
  },
  {
    id: 2, name: 'Magma Pulse', genre: 'Acid Tech-House', bpm: 134,
    leadWave: 'sawtooth', bassWave: 'square', brightness: 2900, acidQ: 8.5,
    chords: [
      { root: 38, notes: [50, 53, 57, 62] }, { root: 38, notes: [50, 53, 57, 60] },
      { root: 41, notes: [53, 57, 60, 65] }, { root: 40, notes: [52, 55, 58, 64] }
    ],
    leadA: [69, 0, 72, 69, 0, 74, 0, 69, 77, 0, 74, 0, 72, 0, 69, 0],
    leadB: [74, 0, 77, 0, 81, 77, 0, 74, 72, 0, 74, 0, 76, 0, 74, 0],
    bassPat: [1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0],
    kickPat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
  },
  {
    id: 3, name: 'Skyline Rush', genre: 'Progressive EDM', bpm: 126,
    leadWave: 'sawtooth', bassWave: 'sawtooth', brightness: 3600, acidQ: 2.5,
    chords: [
      { root: 36, notes: [48, 51, 55, 60] }, { root: 44, notes: [56, 60, 63, 67] },
      { root: 39, notes: [51, 55, 58, 63] }, { root: 46, notes: [58, 62, 65, 70] }
    ],
    leadA: [72, 0, 0, 75, 0, 79, 0, 75, 74, 0, 75, 74, 72, 0, 67, 0],
    leadB: [75, 0, 79, 0, 82, 0, 79, 0, 77, 75, 74, 0, 75, 0, 72, 0],
    bassPat: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1],
    kickPat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
  },
  {
    id: 4, name: 'Cyber Cavern', genre: 'Melodic DnB', bpm: 144,
    leadWave: 'triangle', bassWave: 'sawtooth', brightness: 3100, acidQ: 4.0,
    chords: [
      { root: 45, notes: [57, 60, 64, 67] }, { root: 41, notes: [53, 57, 60, 64] },
      { root: 36, notes: [48, 52, 55, 60] }, { root: 43, notes: [55, 59, 62, 67] }
    ],
    leadA: [81, 0, 79, 76, 0, 72, 76, 0, 79, 0, 81, 0, 84, 0, 79, 0],
    leadB: [76, 0, 79, 0, 81, 79, 76, 72, 74, 0, 76, 0, 79, 0, 0, 0],
    bassPat: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0],
    kickPat: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0]
  },
  {
    id: 5, name: 'Solar Drift', genre: 'Tropical Electro', bpm: 122,
    leadWave: 'triangle', bassWave: 'sine', brightness: 2600, acidQ: 2.0,
    chords: [
      { root: 40, notes: [52, 55, 59, 64] }, { root: 36, notes: [48, 52, 55, 59] },
      { root: 43, notes: [55, 59, 62, 66] }, { root: 38, notes: [50, 54, 57, 62] }
    ],
    leadA: [76, 0, 79, 0, 83, 0, 79, 76, 74, 0, 76, 0, 71, 0, 74, 0],
    leadB: [79, 0, 76, 0, 74, 71, 74, 0, 76, 0, 79, 83, 81, 0, 79, 0],
    bassPat: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 1],
    kickPat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
  },
  {
    id: 6, name: 'Subterranean', genre: 'Bass House', bpm: 130,
    leadWave: 'sawtooth', bassWave: 'square', brightness: 2700, acidQ: 7.0,
    chords: [
      { root: 37, notes: [49, 52, 56, 61] }, { root: 45, notes: [57, 61, 64, 68] },
      { root: 40, notes: [52, 56, 59, 64] }, { root: 44, notes: [56, 59, 63, 68] }
    ],
    leadA: [73, 0, 73, 76, 0, 73, 71, 0, 68, 0, 71, 0, 73, 0, 76, 0],
    leadB: [80, 0, 76, 0, 73, 0, 71, 73, 76, 73, 71, 0, 68, 0, 0, 0],
    bassPat: [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0],
    kickPat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
  },
  {
    id: 7, name: 'Crystal Spire', genre: 'Uplifting Trance', bpm: 136,
    leadWave: 'sawtooth', bassWave: 'sawtooth', brightness: 4300, acidQ: 3.0,
    chords: [
      { root: 47, notes: [59, 62, 66, 71] }, { root: 43, notes: [55, 59, 62, 66] },
      { root: 38, notes: [50, 54, 57, 62] }, { root: 45, notes: [57, 61, 64, 69] }
    ],
    leadA: [78, 83, 81, 78, 74, 78, 81, 0, 79, 83, 86, 83, 81, 0, 78, 0],
    leadB: [86, 0, 83, 81, 78, 0, 74, 78, 81, 83, 85, 0, 83, 0, 0, 0],
    bassPat: [0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
    kickPat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
  },
  {
    id: 8, name: 'Volt Canyon', genre: 'Hyper-Electro', bpm: 135,
    leadWave: 'square', bassWave: 'sawtooth', brightness: 4000, acidQ: 5.5,
    chords: [
      { root: 42, notes: [54, 57, 61, 66] }, { root: 38, notes: [50, 54, 57, 62] },
      { root: 45, notes: [57, 61, 64, 69] }, { root: 40, notes: [52, 56, 59, 64] }
    ],
    leadA: [78, 0, 81, 0, 85, 81, 0, 78, 76, 78, 81, 0, 78, 0, 73, 0],
    leadB: [85, 0, 83, 81, 78, 0, 81, 83, 85, 0, 88, 0, 85, 0, 81, 0],
    bassPat: [1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0],
    kickPat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1]
  },
  {
    id: 9, name: 'Final Bounce', genre: 'Festival Bounce', bpm: 138,
    leadWave: 'sawtooth', bassWave: 'square', brightness: 4200, acidQ: 4.8,
    chords: [
      { root: 39, notes: [51, 54, 58, 63] }, { root: 47, notes: [59, 63, 66, 70] },
      { root: 42, notes: [54, 58, 61, 66] }, { root: 44, notes: [56, 60, 63, 68] }
    ],
    leadA: [75, 0, 78, 75, 82, 0, 78, 0, 75, 78, 80, 0, 78, 0, 75, 0],
    leadB: [82, 0, 80, 78, 75, 0, 78, 82, 87, 0, 85, 82, 80, 0, 78, 0],
    bassPat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0],
    kickPat: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
  }
];

export function createBurrowAudio() {
  let ctx = null, master = null, compressor = null, musicGain = null, sidechainGain = null, sfxGain = null;
  let delayNode = null, noiseBuf = null;
  let sfxMuted = false, musicMuted = false, musicPlaying = false;
  let intensity = 'normal', trackIdx = 0, stepIdx = 0, nextNoteTime = 0, schedulerId = null, stairStepPitch = 0;

  const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function ensureContext() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();

        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -14; compressor.knee.value = 18; compressor.ratio.value = 6;
        compressor.attack.value = 0.004; compressor.release.value = 0.14;

        master = ctx.createGain(); master.gain.value = 0.85;
        musicGain = ctx.createGain(); musicGain.gain.value = musicMuted ? 0 : 0.42;
        sidechainGain = ctx.createGain(); sidechainGain.gain.value = 1.0;
        sfxGain = ctx.createGain(); sfxGain.gain.value = sfxMuted ? 0 : 0.85;

        delayNode = ctx.createDelay(0.6); delayNode.delayTime.value = 0.34;
        const delayFilter = ctx.createBiquadFilter(); delayFilter.type = 'lowpass'; delayFilter.frequency.value = 2800;
        const delayFeedback = ctx.createGain(); delayFeedback.gain.value = 0.28;
        const delayWet = ctx.createGain(); delayWet.gain.value = 0.23;

        delayNode.connect(delayFilter); delayFilter.connect(delayFeedback); delayFeedback.connect(delayNode);
        delayFilter.connect(delayWet); delayWet.connect(sidechainGain);

        sidechainGain.connect(musicGain); musicGain.connect(compressor);
        sfxGain.connect(compressor); compressor.connect(master); master.connect(ctx.destination);

        const len = ctx.sampleRate * 2;
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch (_) { return null; }
  }

  function playKick(t, duck = true) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(46, t + 0.08);
    o.frequency.exponentialRampToValueAtTime(34, t + 0.22);
    g.gain.setValueAtTime(0.92, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    o.connect(g).connect(musicGain); o.start(t); o.stop(t + 0.27);

    const ck = ctx.createOscillator(), cg = ctx.createGain();
    ck.type = 'triangle'; ck.frequency.setValueAtTime(1400, t); ck.frequency.exponentialRampToValueAtTime(180, t + 0.018);
    cg.gain.setValueAtTime(0.26, t); cg.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
    ck.connect(cg).connect(musicGain); ck.start(t); ck.stop(t + 0.022);

    if (duck) {
      sidechainGain.gain.cancelScheduledValues(t);
      sidechainGain.gain.setValueAtTime(0.24, t);
      sidechainGain.gain.linearRampToValueAtTime(1.0, t + 0.20);
    }
  }

  function playClap(t, vol = 0.36) {
    for (let k = 0; k < 3; k++) {
      const st = t + k * 0.011, src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1650; bp.Q.value = 1.1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol * (k === 2 ? 1 : 0.65), st);
      g.gain.exponentialRampToValueAtTime(0.001, st + (k === 2 ? 0.14 : 0.03));
      src.connect(bp).connect(g).connect(musicGain); src.start(st); src.stop(st + 0.16);
    }
  }

  function playHat(t, open = false, vol = 0.14) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7800;
    const g = ctx.createGain(), dur = open ? 0.12 : 0.036;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(hp).connect(g).connect(musicGain); src.start(t); src.stop(t + dur + 0.01);
  }

  function playBass(t, midi, dur, tr) {
    const hz = midiToHz(midi), o = ctx.createOscillator(), sub = ctx.createOscillator();
    o.type = tr.bassWave; o.frequency.setValueAtTime(hz, t);
    sub.type = 'sine'; sub.frequency.setValueAtTime(hz * 0.5, t);
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.Q.value = tr.acidQ;
    flt.frequency.setValueAtTime(1250, t); flt.frequency.exponentialRampToValueAtTime(180, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.30, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(flt); sub.connect(flt); flt.connect(g).connect(sidechainGain);
    o.start(t); sub.start(t); o.stop(t + dur + 0.02); sub.stop(t + dur + 0.02);
  }

  function playSupersawChord(t, notes, dur, brightness) {
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
    flt.frequency.setValueAtTime(brightness, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(420, brightness * 0.45), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.10, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    flt.connect(g).connect(sidechainGain);
    for (const m of notes) {
      const hz = midiToHz(m);
      for (const det of [-9, 9]) {
        const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz, t); o.detune.value = det;
        o.connect(flt); o.start(t); o.stop(t + dur + 0.02);
      }
    }
  }

  function playLeadPluck(t, midi, dur, vol, wave) {
    const hz = midiToHz(midi), o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
    o1.type = wave; o1.frequency.setValueAtTime(hz, t); o1.detune.value = -6;
    o2.type = wave === 'square' ? 'sawtooth' : 'square'; o2.frequency.setValueAtTime(hz, t); o2.detune.value = 6;
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.Q.value = 2.4;
    flt.frequency.setValueAtTime(4200, t); flt.frequency.exponentialRampToValueAtTime(680, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o1.connect(flt); o2.connect(flt); flt.connect(g); g.connect(sidechainGain); g.connect(delayNode);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
  }

  function scheduleStep(idx, t) {
    const tr = EDM_TRACKS[trackIdx % EDM_TRACKS.length];
    const s = idx % 16, bar = Math.floor(idx / 16) % 16;
    const chord = tr.chords[bar % tr.chords.length];
    const isLobby = intensity === 'lobby', isClutch = intensity === 'clutch';
    const isBuild = !isLobby && bar >= 4 && bar <= 7;
    const isDrop = !isLobby && (bar >= 8 || isClutch);

    if (!isLobby) {
      if (isBuild && bar === 7) {
        if (s % 2 === 0 || s >= 12) playClap(t, 0.28 + (s / 16) * 0.25);
        if (tr.kickPat[s] && s < 12) playKick(t, true);
      } else if (tr.kickPat[s]) {
        playKick(t, true);
      }
      if (!(isBuild && bar === 7) && (s === 4 || s === 12)) playClap(t, isDrop ? 0.39 : 0.25);
      if (s % 4 === 2) playHat(t, isDrop, isDrop ? 0.15 : 0.09);
      else if (isDrop && s % 2 === 1) playHat(t, false, 0.055);
    }

    if (tr.bassPat[s] && !(isBuild && bar === 7 && s >= 12)) {
      const oct = (s === 6 || s === 14) ? 12 : 0;
      playBass(t, chord.root + oct, isDrop ? 0.15 : 0.12, tr);
    }
    if (s === 0 || (isDrop && (s === 6 || s === 12))) {
      const bright = isLobby ? 850 : isDrop ? tr.brightness : tr.brightness * 0.52;
      playSupersawChord(t, chord.notes, isDrop ? 0.36 : 0.55, bright);
    }
    if (isLobby || !isDrop) {
      if (s % 2 === 0) playLeadPluck(t, chord.notes[(s / 2) % chord.notes.length] + 12, 0.13, isLobby ? 0.08 : 0.11, tr.leadWave);
    }
    if (isDrop) {
      const note = (bar % 2 === 0 ? tr.leadA : tr.leadB)[s];
      if (note > 0) playLeadPluck(t, note + (isClutch ? 12 : 0), 0.22, 0.17, tr.leadWave);
    }
  }

  function runScheduler() {
    if (!ctx || !musicPlaying) return;
    const tr = EDM_TRACKS[trackIdx % EDM_TRACKS.length];
    const bpm = intensity === 'clutch' ? tr.bpm + 8 : intensity === 'lobby' ? Math.max(108, tr.bpm - 10) : tr.bpm;
    const stepDur = 60 / bpm / 4;
    while (nextNoteTime < ctx.currentTime + 0.14) {
      if (!musicMuted) scheduleStep(stepIdx, nextNoteTime);
      nextNoteTime += stepDur;
      stepIdx = (stepIdx + 1) % 256;
    }
  }

  function sfxTone(f0, f1, dur, type = 'sine', vol = 0.15, echo = false, off = 0) {
    const c = ensureContext(); if (!c || sfxMuted) return;
    const t = c.currentTime + off, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(sfxGain); if (echo) g.connect(delayNode);
    o.start(t); o.stop(t + dur + 0.01);
  }
  function sfxNoise(dur, vol = 0.20, fType = 'lowpass', f0 = 1100, f1 = 120, off = 0) {
    const c = ensureContext(); if (!c || sfxMuted || !noiseBuf) return;
    const t = c.currentTime + off, src = c.createBufferSource(); src.buffer = noiseBuf;
    const flt = c.createBiquadFilter(); flt.type = fType; flt.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt).connect(g).connect(sfxGain); src.start(t); src.stop(t + dur + 0.02);
  }

  return {
    unlock: ensureContext,
    getTracks: () => EDM_TRACKS.map(t => ({ id: t.id, name: t.name, genre: t.genre, bpm: t.bpm })),
    getTrackIndex: () => trackIdx,
    getCurrentTrack: () => EDM_TRACKS[trackIdx % EDM_TRACKS.length],
    setTrack(idx) {
      trackIdx = ((idx | 0) % EDM_TRACKS.length + EDM_TRACKS.length) % EDM_TRACKS.length;
      stepIdx = 0;
      return EDM_TRACKS[trackIdx];
    },
    nextTrack() { return this.setTrack(trackIdx + 1); },
    startMusic(mode = 'normal') {
      const c = ensureContext(); if (!c) return;
      intensity = mode;
      if (musicPlaying) return;
      musicPlaying = true; stepIdx = 0; nextNoteTime = c.currentTime + 0.05;
      schedulerId = setInterval(runScheduler, 25);
    },
    stopMusic() { musicPlaying = false; if (schedulerId) { clearInterval(schedulerId); schedulerId = null; } },
    setIntensity(mode) { intensity = mode; },
    toggleMusic() {
      musicMuted = !musicMuted;
      const c = ensureContext();
      if (c && musicGain) musicGain.gain.setTargetAtTime(musicMuted ? 0 : 0.42, c.currentTime, 0.03);
      if (!musicMuted && !musicPlaying) this.startMusic(intensity);
      return musicMuted;
    },
    toggleSfx() {
      sfxMuted = !sfxMuted;
      const c = ensureContext();
      if (c && sfxGain) sfxGain.gain.setTargetAtTime(sfxMuted ? 0 : 0.85, c.currentTime, 0.03);
      return sfxMuted;
    },
    isMusicMuted: () => musicMuted,
    isSfxMuted: () => sfxMuted,
    suspend() {
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    },
    resume() {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },

    click: () => sfxTone(740, 1080, 0.045, 'triangle', 0.11),
    dig: () => { sfxNoise(0.075, 0.14, 'bandpass', 1100, 420); sfxTone(145, 70, 0.06, 'sine', 0.12); },
    clink: () => { sfxTone(1480, 1120, 0.14, 'triangle', 0.18, true); sfxTone(2340, 1980, 0.11, 'sine', 0.14, true); sfxNoise(0.04, 0.11, 'highpass', 3600, 2200); },
    stair: () => { const b = 330 + (stairStepPitch++ % 8) * 32; sfxTone(b, b * 1.18, 0.065, 'triangle', 0.12); sfxNoise(0.028, 0.07, 'bandpass', 1800, 900); },
    beep: (f = 780) => { sfxTone(f, f * 1.02, 0.07, 'sine', 0.14, true); sfxTone(f * 2, f * 2, 0.035, 'triangle', 0.06); },
    boom: (rockShattered = false) => {
      sfxTone(125, 26, 0.44, 'sine', 0.46); sfxTone(88, 22, 0.36, 'sawtooth', 0.18);
      sfxNoise(0.46, 0.32, 'lowpass', 920, 90); sfxNoise(0.22, 0.16, 'bandpass', 2400, 500, 0.03);
      if (rockShattered) { sfxTone(1240, 620, 0.16, 'triangle', 0.14, true, 0.02); sfxTone(1860, 980, 0.18, 'sine', 0.12, true, 0.05); }
    },
    launch: () => { sfxTone(165, 55, 0.14, 'sine', 0.30); sfxTone(340, 960, 0.24, 'triangle', 0.14, true); sfxNoise(0.16, 0.14, 'bandpass', 1600, 480); },
    freeze: () => { [1046, 1318, 1568, 2093].forEach((hz, i) => sfxTone(hz, hz * 1.04, 0.22, 'sine', 0.11, true, i * 0.035)); sfxNoise(0.32, 0.15, 'highpass', 4200, 1400); },
    spring: () => { sfxTone(190, 880, 0.22, 'sine', 0.22); sfxTone(380, 1180, 0.18, 'triangle', 0.11); },
    exit: (p) => { if (p) { sfxTone(698, 698, 0.11, 'triangle', 0.13, true, 0); sfxTone(830, 830, 0.15, 'triangle', 0.13, true, 0.045); } else sfxTone(392, 311, 0.14, 'sawtooth', 0.08); },
    reveal: () => { [440, 554, 659, 880].forEach((hz, i) => sfxTone(hz, hz * 1.02, 0.24, 'sawtooth', 0.08, true, i * 0.03)); },
    fanfare: (won) => { (won ? [523, 659, 784, 1046] : [415, 370, 311, 261]).forEach((hz, i) => sfxTone(hz, hz, 0.28, 'triangle', 0.16, true, i * 0.09)); },
    unlockPro: () => { [523, 659, 784, 1046, 1318].forEach((hz, i) => sfxTone(hz, hz * 1.01, 0.25, 'triangle', 0.15, true, i * 0.06)); },
    drill: () => { sfxTone(150, 95, 0.11, 'sawtooth', 0.14); sfxTone(620, 420, 0.07, 'square', 0.08, false, 0.02); },
    bridge: () => { sfxTone(220, 440, 0.10, 'triangle', 0.14); sfxTone(880, 1320, 0.12, 'square', 0.09, true, 0.05); },
    vortex: () => { sfxTone(740, 140, 0.28, 'sawtooth', 0.16, true); sfxTone(320, 980, 0.22, 'sine', 0.13, true, 0.04); },
    turbo: () => { [440, 587, 784, 1174].forEach((hz, i) => sfxTone(hz, hz * 1.12, 0.16, 'triangle', 0.12, true, i * 0.035)); }
  };
}
