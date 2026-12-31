/* ==========================================================================
   Yanne Diario — Efectos de Sonido para Recordatorios y Sombrero
   (Sin reproductor de música)
   ========================================================================== */

const RNAudio = (() => {
  let ctx = null;
  let masterOut = null;
  let loopTimer = null;
  let autoStopTimer = null;

  const MELODY_CATALOG = [
    { id: 'hedwig', label: '🦉 Melodía de Hedwig' },
    { id: 'hogwarts', label: '🏰 Campanas de Hogwarts' },
    { id: 'patronus', label: '🦌 Arpa Expecto Patronum' },
    { id: 'chime', label: '✨ Destello Mágico Suave' },
    { id: 'doom', label: '⚡ Pulso Latveria (DOOM)' },
    { id: 'silent', label: '🔕 Solo vibración / visual' }
  ];

  function getMaster() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctx = new AudioCtx();
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.85, ctx.currentTime);
        gain.connect(ctx.destination);
        masterOut = gain;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return { ctx, masterOut };
  }

  function playNote(freq, startTime, duration, type = 'triangle', gainVal = 0.45) {
    const { ctx: audio, masterOut: out } = getMaster();
    if (!audio || !out) return;

    const osc = audio.createOscillator();
    const osc2 = audio.createOscillator();
    const gain = audio.createGain();
    const subGain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);
    subGain.gain.setValueAtTime(0.2, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainVal, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    osc2.connect(subGain);
    subGain.connect(gain);
    gain.connect(out);

    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration + 0.04);
    osc2.stop(startTime + duration + 0.04);
  }

  function getSequence(name) {
    switch (name) {
      case 'hogwarts':
        return {
          wave: 'triangle',
          lenMs: 3800,
          notes: [
            [392.0, 0.0, 0.4], [523.25, 0.42, 0.4], [659.25, 0.84, 0.4],
            [587.33, 1.28, 0.35], [523.25, 1.65, 0.5], [783.99, 2.2, 0.65], [659.25, 2.9, 0.75]
          ]
        };
      case 'patronus':
        return {
          wave: 'sine',
          lenMs: 3200,
          notes: [
            [523.25, 0.0, 0.3], [659.25, 0.22, 0.3], [783.99, 0.44, 0.3],
            [1046.5, 0.66, 0.5], [987.77, 1.2, 0.32], [880.0, 1.55, 0.4], [1174.66, 2.0, 0.85]
          ]
        };
      case 'chime':
        return {
          wave: 'sine',
          lenMs: 2400,
          notes: [
            [587.33, 0.0, 0.32], [783.99, 0.24, 0.35], [1046.5, 0.52, 0.7], [1174.66, 1.25, 0.8]
          ]
        };
      case 'doom':
        return {
          wave: 'sawtooth',
          lenMs: 2200,
          notes: [
            [110.0, 0.0, 0.55], [110.0, 0.62, 0.45], [82.41, 1.15, 0.9]
          ]
        };
      case 'silent':
        return { wave: 'sine', lenMs: 1000, notes: [] };
      case 'hedwig':
      default:
        return {
          wave: 'triangle',
          lenMs: 3900,
          notes: [
            [493.88, 0.0, 0.34], [659.25, 0.35, 0.5], [783.99, 0.88, 0.25],
            [739.99, 1.16, 0.34], [659.25, 1.52, 0.58], [987.77, 2.12, 0.34],
            [880.0, 2.5, 0.6], [739.99, 3.12, 0.7]
          ]
        };
    }
  }

  function playPattern(soundName = 'hedwig') {
    if (soundName === 'silent') return 1000;
    const { ctx: audio } = getMaster();
    if (!audio) return 3500;
    const now = audio.currentTime + 0.04;
    const seq = getSequence(soundName);
    seq.notes.forEach(([f, off, dur]) => playNote(f, now + off, dur, seq.wave, soundName === 'doom' ? 0.22 : 0.45));
    return seq.lenMs;
  }

  function startReminderLoop(soundName = 'hedwig') {
    stopLoop();
    if (soundName === 'silent') return;
    const ms = playPattern(soundName);
    loopTimer = setInterval(() => playPattern(soundName), ms + 400);
    autoStopTimer = setTimeout(() => stopLoop(), 45000);
  }

  function stopLoop() {
    if (loopTimer) { clearInterval(loopTimer); loopTimer = null; }
    if (autoStopTimer) { clearTimeout(autoStopTimer); autoStopTimer = null; }
  }

  return {
    MELODY_CATALOG,
    playPattern,
    startReminderLoop,
    stopLoop
  };
})();
