/* Procedural UI, power and voice audio. No external or copyrighted samples. */
(function (global) {
  const STORAGE_KEY = "cerebro-sound-enabled";

  const FEMALE_HINTS = [
    "samantha",
    "moira",
    "karen",
    "tessa",
    "serena",
    "fiona",
    "siri",
    "google uk english female",
    "microsoft hazel",
    "microsoft libby",
    "microsoft sonia",
    "microsoft susan",
    "microsoft zira",
    "samantha",
    "victoria",
    "karen",
    "moira",
    "tessa",
    "serena",
    "libby",
    "sonia",
    "susan",
    "hazel",
    "zira",
    "kate",
    "fiona",
    "martha",
    "female",
  ];

  const MALE_HINTS = /\b(male|david|daniel|george|thomas|fred|james|daniel|mark|ryan)\b/;

  let ctx = null;
  let master = null;
  let sfxBus = null;
  let noiseBuf = null;
  let enabled = readEnabled();
  let active = [];
  let hoverAt = 0;
  let chosenVoice = null;

  function readEnabled() {
    try {
      const v = localStorage.getItem(STORAGE_KEY);
      if (v === "0") return false;
      if (v === "1") return true;
    } catch (err) { /* storage blocked */ }
    return true;
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
    } catch (err) { /* storage blocked */ }
  }

  function AudioCtor() {
    return global.AudioContext || global.webkitAudioContext;
  }

  function unlock() {
    try {
      const Ctor = AudioCtor();
      if (!Ctor) return null;
      if (!ctx) {
        ctx = new Ctor();
        master = ctx.createGain();
        master.gain.value = 1;
        master.connect(ctx.destination);
        sfxBus = ctx.createGain();
        sfxBus.gain.value = 1;
        sfxBus.connect(master);
        const n = Math.max(1, Math.floor(ctx.sampleRate * 2));
        noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === "suspended" || ctx.state === "interrupted") {
        const p = ctx.resume();
        if (p && p.catch) p.catch(function () {});
      }
      preloadVoices();
      return ctx;
    } catch (err) {
      return null;
    }
  }

  function isUnlocked() {
    return !!(ctx && ctx.state === "running");
  }

  function needsUnlock() {
    if (!AudioCtor()) return false;
    return !ctx || ctx.state === "suspended" || ctx.state === "interrupted";
  }

  function warmSpeech() {
    if (!global.speechSynthesis) return;
    try {
      preloadVoices();
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0.01;
      u.rate = 1;
      u.pitch = 1;
      if (chosenVoice) u.voice = chosenVoice;
      global.speechSynthesis.speak(u);
    } catch (err) { /* ignore */ }
  }

  let gestureArmed = false;
  function armGestureUnlock() {
    if (gestureArmed) return;
    gestureArmed = true;
    const evts = ["pointerup", "touchend", "click", "keydown"];
    const once = function () {
      unlock();
      warmSpeech();
      evts.forEach(function (t) { document.removeEventListener(t, once, true); });
      if (global.CerebroPwa && global.CerebroPwa.onAudioUnlocked) {
        global.CerebroPwa.onAudioUnlocked();
      }
      const hint = document.getElementById("sound-hint");
      if (hint) hint.hidden = true;
    };
    evts.forEach(function (t) {
      document.addEventListener(t, once, { capture: true, passive: true });
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") unlock();
    });
  }
  armGestureUnlock();

  function track(node) {
    active.push(node);
    try {
      node.onended = function () {
        const i = active.indexOf(node);
        if (i >= 0) active.splice(i, 1);
      };
    } catch (err) { /* ignore */ }
    return node;
  }

  function stopSfx() {
    if (!ctx) return;
    const t = ctx.currentTime;
    active.slice().forEach(function (node) {
      try { if (node.stop) node.stop(t); } catch (err) { /* already stopped */ }
      try { node.disconnect(); } catch (err) { /* already disconnected */ }
    });
    active = [];
    if (sfxBus) {
      try {
        sfxBus.gain.cancelScheduledValues(t);
        sfxBus.gain.setValueAtTime(1, t);
      } catch (err) { /* ignore */ }
    }
  }

  function cancelVoice() {
    try {
      if (global.speechSynthesis) global.speechSynthesis.cancel();
    } catch (err) { /* ignore */ }
    unduck();
  }

  function duck() {
    if (!ctx || !sfxBus) return;
    const t = ctx.currentTime;
    try {
      sfxBus.gain.cancelScheduledValues(t);
      sfxBus.gain.setValueAtTime(sfxBus.gain.value, t);
      sfxBus.gain.linearRampToValueAtTime(0.32, t + 0.08);
    } catch (err) { /* ignore */ }
  }

  function unduck() {
    if (!ctx || !sfxBus) return;
    const t = ctx.currentTime;
    try {
      sfxBus.gain.cancelScheduledValues(t);
      sfxBus.gain.setValueAtTime(sfxBus.gain.value, t);
      sfxBus.gain.linearRampToValueAtTime(1, t + 0.18);
    } catch (err) { /* ignore */ }
  }

  function osc(dest, opt) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    o.type = opt.type || "sine";
    const t0 = opt.start;
    const dur = opt.dur;
    o.frequency.setValueAtTime(Math.max(20, opt.freq), t0);
    if (opt.endFreq) {
      o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.endFreq), t0 + dur);
    }
    if (opt.detune) o.detune.value = opt.detune;
    const g = ctx.createGain();
    const a = opt.attack != null ? opt.attack : 0.01;
    const peak = opt.gain != null ? opt.gain : 0.1;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + Math.max(0.004, a));
    const rel = opt.release != null ? opt.release : 0.08;
    const holdEnd = t0 + Math.max(a, dur - rel);
    g.gain.setValueAtTime(Math.max(0.0002, peak), holdEnd);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
    track(o);
  }

  function noise(dest, opt) {
    if (!ctx || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = opt.type || "bandpass";
    const t0 = opt.start;
    const dur = opt.dur;
    filter.frequency.setValueAtTime(Math.max(40, opt.freq || 1200), t0);
    if (opt.endFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, opt.endFreq), t0 + dur);
    }
    if (opt.q) filter.Q.value = opt.q;
    const g = ctx.createGain();
    const a = opt.attack != null ? opt.attack : 0.01;
    const peak = opt.gain != null ? opt.gain : 0.08;
    const rel = opt.release != null ? opt.release : 0.1;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + Math.max(0.004, a));
    const holdEnd = t0 + Math.max(a, dur - rel);
    g.gain.setValueAtTime(Math.max(0.0002, peak), holdEnd);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
    track(src);
  }

  /* ---------- UI ---------- */
  function hover() {
    if (!enabled) return;
    const now = performance.now();
    if (now - hoverAt < 90) return;
    hoverAt = now;
    if (!unlock()) return;
    try {
      const t = ctx.currentTime;
      osc(master, { type: "sine", freq: 1840, endFreq: 2400, start: t, dur: 0.045, attack: 0.002, release: 0.03, gain: 0.04 });
      osc(master, { type: "triangle", freq: 920, start: t, dur: 0.03, attack: 0.001, release: 0.02, gain: 0.016 });
    } catch (err) { /* ignore */ }
  }

  function click() {
    if (!enabled) return;
    if (!unlock()) return;
    try {
      const t = ctx.currentTime;
      osc(master, { type: "sine", freq: 420, endFreq: 220, start: t, dur: 0.09, attack: 0.003, release: 0.06, gain: 0.08 });
      osc(master, { type: "triangle", freq: 880, endFreq: 1320, start: t + 0.04, dur: 0.12, attack: 0.004, release: 0.08, gain: 0.05 });
    } catch (err) { /* ignore */ }
  }

  /* ---------- power SFX ---------- */
  const sfx = {
    "optic-beam": function (t) {
      noise(sfxBus, { type: "bandpass", freq: 500, endFreq: 4200, q: 4, start: t, dur: 1.15, attack: 0.05, release: 0.25, gain: 0.1 });
      osc(sfxBus, { type: "sawtooth", freq: 200, endFreq: 90, start: t, dur: 1.15, attack: 0.04, release: 0.3, gain: 0.05 });
      osc(sfxBus, { type: "sine", freq: 1600, endFreq: 2600, start: t + 0.28, dur: 0.35, attack: 0.02, release: 0.15, gain: 0.07 });
    },
    "psi-rings": function (t) {
      for (let i = 0; i < 6; i++) {
        const st = t + i * 0.32;
        osc(sfxBus, { type: "sine", freq: 220, start: st, dur: 0.55, attack: 0.05, release: 0.3, gain: 0.06 });
        osc(sfxBus, { type: "sine", freq: 330, start: st, dur: 0.55, attack: 0.05, release: 0.3, gain: 0.045 });
        osc(sfxBus, { type: "sine", freq: 880, start: st + 0.04, dur: 0.12, attack: 0.01, release: 0.08, gain: 0.03 });
      }
    },
    "psi-phoenix": function (t) {
      sfx["psi-rings"](t);
      osc(sfxBus, { type: "triangle", freq: 160, endFreq: 520, start: t, dur: 2.1, attack: 0.2, release: 0.6, gain: 0.045 });
      noise(sfxBus, { type: "highpass", freq: 1800, start: t, dur: 2.1, attack: 0.15, release: 0.5, gain: 0.03 });
    },
    storm: function (t) {
      noise(sfxBus, { type: "highpass", freq: 400, endFreq: 900, start: t, dur: 2.0, attack: 0.12, release: 0.4, gain: 0.045 });
      [0, 0.08, 0.2, 0.36, 0.52, 0.8, 1.1].forEach(function (off) {
        noise(sfxBus, { type: "bandpass", freq: 2200, q: 7, start: t + off, dur: 0.1, attack: 0.002, release: 0.07, gain: 0.16 });
        osc(sfxBus, { type: "square", freq: 70, endFreq: 40, start: t + off, dur: 0.08, attack: 0.001, release: 0.06, gain: 0.04 });
      });
    },
    "claw-slash": function (t) {
      [0, 0.14].forEach(function (off) {
        noise(sfxBus, { type: "bandpass", freq: 3200, endFreq: 500, q: 2.5, start: t + off, dur: 0.22, attack: 0.005, release: 0.12, gain: 0.12 });
        osc(sfxBus, { type: "triangle", freq: 1400, endFreq: 380, start: t + off, dur: 0.18, attack: 0.003, release: 0.1, gain: 0.05 });
      });
    },
    "claw-heavy": function (t) {
      osc(sfxBus, { type: "sine", freq: 80, endFreq: 36, start: t, dur: 0.9, attack: 0.01, release: 0.4, gain: 0.1 });
      [0, 0.16, 0.32].forEach(function (off) {
        noise(sfxBus, { type: "bandpass", freq: 1800, endFreq: 350, q: 2, start: t + off, dur: 0.24, attack: 0.004, release: 0.14, gain: 0.14 });
        osc(sfxBus, { type: "sawtooth", freq: 240, endFreq: 90, start: t + off, dur: 0.16, attack: 0.002, release: 0.1, gain: 0.04 });
      });
    },
    agility: function (t) {
      [520, 780, 640, 900, 720, 1080].forEach(function (f, i) {
        osc(sfxBus, { type: "sine", freq: f, endFreq: f * 1.12, start: t + i * 0.14, dur: 0.12, attack: 0.005, release: 0.07, gain: 0.055 });
      });
      noise(sfxBus, { type: "bandpass", freq: 1400, endFreq: 800, start: t, dur: 1.7, attack: 0.05, release: 0.4, gain: 0.03 });
    },
    absorb: function (t) {
      noise(sfxBus, { type: "bandpass", freq: 2800, endFreq: 180, q: 3, start: t, dur: 1.7, attack: 0.08, release: 0.35, gain: 0.1 });
      osc(sfxBus, { type: "sine", freq: 720, endFreq: 90, start: t, dur: 1.7, attack: 0.1, release: 0.4, gain: 0.07 });
      osc(sfxBus, { type: "triangle", freq: 1440, endFreq: 160, start: t + 0.05, dur: 1.5, attack: 0.08, release: 0.4, gain: 0.03 });
    },
    cards: function (t) {
      osc(sfxBus, { type: "sawtooth", freq: 180, endFreq: 1400, start: t, dur: 0.48, attack: 0.04, release: 0.08, gain: 0.05 });
      noise(sfxBus, { type: "bandpass", freq: 2400, endFreq: 3600, q: 6, start: t, dur: 0.5, attack: 0.05, release: 0.1, gain: 0.05 });
      [0.42, 0.58, 0.74, 0.92, 1.12, 1.34, 1.58].forEach(function (off, i) {
        noise(sfxBus, { type: "bandpass", freq: 1800 + i * 120, q: 4, start: t + off, dur: 0.09, attack: 0.002, release: 0.05, gain: 0.1 });
        osc(sfxBus, { type: "square", freq: 1500 - i * 80, endFreq: 700, start: t + off, dur: 0.08, attack: 0.001, release: 0.05, gain: 0.035 });
      });
    },
    bamf: function (t) {
      noise(sfxBus, { type: "lowpass", freq: 320, start: t, dur: 0.32, attack: 0.005, release: 0.2, gain: 0.16 });
      noise(sfxBus, { type: "bandpass", freq: 900, q: 3, start: t + 0.02, dur: 0.12, attack: 0.002, release: 0.08, gain: 0.1 });
      osc(sfxBus, { type: "sine", freq: 180, endFreq: 70, start: t, dur: 0.45, attack: 0.005, release: 0.3, gain: 0.09 });
      osc(sfxBus, { type: "triangle", freq: 420, endFreq: 160, start: t + 0.04, dur: 0.3, attack: 0.01, release: 0.2, gain: 0.04 });
    },
    phase: function (t) {
      osc(sfxBus, { type: "sine", freq: 440, start: t, dur: 1.55, attack: 0.08, release: 0.4, gain: 0.05 });
      osc(sfxBus, { type: "sine", freq: 448, start: t, dur: 1.55, attack: 0.08, release: 0.4, gain: 0.05 });
      osc(sfxBus, { type: "sine", freq: 660, start: t + 0.1, dur: 1.4, attack: 0.1, release: 0.4, gain: 0.03 });
      osc(sfxBus, { type: "sine", freq: 668, start: t + 0.1, dur: 1.4, attack: 0.1, release: 0.4, gain: 0.03 });
      noise(sfxBus, { type: "highpass", freq: 1200, start: t, dur: 1.5, attack: 0.1, release: 0.4, gain: 0.025 });
    },
    frost: function (t) {
      noise(sfxBus, { type: "highpass", freq: 3500, start: t, dur: 2.0, attack: 0.15, release: 0.5, gain: 0.04 });
      for (let i = 0; i < 16; i++) {
        const f = 2400 + (i * 317) % 4200;
        osc(sfxBus, { type: "sine", freq: f, endFreq: f * 1.06, start: t + i * 0.1, dur: 0.16, attack: 0.005, release: 0.1, gain: 0.03 });
      }
    },
    fireworks: function (t) {
      [0, 0.28, 0.54, 0.82].forEach(function (off, i) {
        noise(sfxBus, { type: "bandpass", freq: 1600 + i * 200, q: 1.8, start: t + off, dur: 0.28, attack: 0.004, release: 0.18, gain: 0.13 });
        osc(sfxBus, { type: "sine", freq: 340 - i * 20, endFreq: 70, start: t + off, dur: 0.4, attack: 0.005, release: 0.25, gain: 0.08 });
        osc(sfxBus, { type: "triangle", freq: 1800, endFreq: 900, start: t + off + 0.02, dur: 0.16, attack: 0.002, release: 0.1, gain: 0.03 });
      });
    },
    magnetic: function (t) {
      osc(sfxBus, { type: "sine", freq: 55, start: t, dur: 2.2, attack: 0.15, release: 0.5, gain: 0.12 });
      osc(sfxBus, { type: "sine", freq: 57.5, start: t, dur: 2.2, attack: 0.15, release: 0.5, gain: 0.1 });
      osc(sfxBus, { type: "triangle", freq: 220, endFreq: 196, start: t + 0.1, dur: 2.0, attack: 0.2, release: 0.5, gain: 0.03 });
      for (let i = 0; i < 8; i++) {
        osc(sfxBus, { type: "sine", freq: 740 + i * 40, start: t + 0.15 + i * 0.22, dur: 0.08, attack: 0.005, release: 0.05, gain: 0.025 });
      }
    },
    shimmer: function (t) {
      osc(sfxBus, { type: "sine", freq: 300, endFreq: 520, start: t, dur: 1.7, attack: 0.12, release: 0.4, gain: 0.05 });
      osc(sfxBus, { type: "sine", freq: 520, endFreq: 300, start: t, dur: 1.7, attack: 0.12, release: 0.4, gain: 0.05 });
      osc(sfxBus, { type: "triangle", freq: 700, endFreq: 860, start: t + 0.1, dur: 1.5, attack: 0.15, release: 0.4, gain: 0.025 });
      noise(sfxBus, { type: "bandpass", freq: 2000, q: 1.2, start: t, dur: 1.7, attack: 0.15, release: 0.4, gain: 0.03 });
    },
    ancient: function (t) {
      osc(sfxBus, { type: "sine", freq: 45, start: t, dur: 2.0, attack: 0.2, release: 0.6, gain: 0.13 });
      noise(sfxBus, { type: "lowpass", freq: 180, start: t, dur: 2.0, attack: 0.2, release: 0.5, gain: 0.04 });
      [0.2, 0.7, 1.2].forEach(function (off) {
        osc(sfxBus, { type: "triangle", freq: 180, start: t + off, dur: 0.35, attack: 0.02, release: 0.2, gain: 0.06 });
        osc(sfxBus, { type: "sine", freq: 270, start: t + off, dur: 0.35, attack: 0.02, release: 0.2, gain: 0.04 });
      });
    },
    impact: function (t) {
      osc(sfxBus, { type: "sine", freq: 140, endFreq: 32, start: t, dur: 0.5, attack: 0.004, release: 0.35, gain: 0.22 });
      noise(sfxBus, { type: "lowpass", freq: 500, endFreq: 160, start: t, dur: 0.28, attack: 0.003, release: 0.18, gain: 0.16 });
      noise(sfxBus, { type: "bandpass", freq: 1200, q: 1.5, start: t + 0.04, dur: 0.18, attack: 0.005, release: 0.12, gain: 0.06 });
    },
    helix: function (t) {
      osc(sfxBus, { type: "sine", freq: 98, start: t, dur: 2.3, attack: 0.2, release: 0.5, gain: 0.06 });
      for (let i = 0; i < 16; i++) {
        const f = i % 2 === 0 ? 196 : 233;
        osc(sfxBus, { type: "sine", freq: f, start: t + 0.08 + i * 0.13, dur: 0.14, attack: 0.01, release: 0.08, gain: 0.045 });
      }
    },
    "scan-grid": function (t) {
      noise(sfxBus, { type: "bandpass", freq: 300, endFreq: 2800, q: 5, start: t, dur: 1.95, attack: 0.08, release: 0.25, gain: 0.06 });
      for (let i = 0; i < 9; i++) {
        osc(sfxBus, { type: "square", freq: 1200, start: t + i * 0.2, dur: 0.04, attack: 0.002, release: 0.025, gain: 0.03 });
      }
    },
    "diamond-psi": function (t) {
      [0, 0.28, 0.6].forEach(function (off, i) {
        const f = 880 * (i === 2 ? 1.25 : 1);
        osc(sfxBus, { type: "sine", freq: f, start: t + off, dur: 0.55, attack: 0.005, release: 0.4, gain: 0.07 });
        osc(sfxBus, { type: "sine", freq: f * 2, start: t + off, dur: 0.4, attack: 0.005, release: 0.3, gain: 0.03 });
      });
      for (let i = 0; i < 4; i++) {
        osc(sfxBus, { type: "sine", freq: 330, start: t + 0.15 + i * 0.35, dur: 0.4, attack: 0.04, release: 0.25, gain: 0.035 });
      }
    },
    coils: function (t) {
      noise(sfxBus, { type: "bandpass", freq: 800, q: 1.4, start: t, dur: 2.15, attack: 0.12, release: 0.5, gain: 0.055 });
      osc(sfxBus, { type: "sine", freq: 50, start: t, dur: 2.15, attack: 0.2, release: 0.5, gain: 0.08 });
      [0, 0.16, 0.32, 0.5].forEach(function (off, i) {
        osc(sfxBus, { type: "triangle", freq: 240, endFreq: 100, start: t + off, dur: 0.45, attack: 0.01, release: 0.3, gain: 0.06 - i * 0.01 });
      });
    },
    generic: function (t) {
      osc(sfxBus, { type: "sine", freq: 520, endFreq: 780, start: t, dur: 0.7, attack: 0.04, release: 0.3, gain: 0.07 });
      noise(sfxBus, { type: "bandpass", freq: 1400, start: t, dur: 0.9, attack: 0.05, release: 0.3, gain: 0.03 });
      osc(sfxBus, { type: "sine", freq: 260, start: t + 0.15, dur: 1.1, attack: 0.1, release: 0.4, gain: 0.04 });
    },
  };

  function playPower(name) {
    stopSfx();
    if (!enabled) return;
    if (!unlock()) return;
    try {
      const fn = sfx[name] || sfx.generic;
      fn(ctx.currentTime);
    } catch (err) { /* never throw into the UI */ }
  }

  /* ---------- voice ---------- */
  function pickVoice(voices) {
    const list = voices || [];
    if (!list.length) return null;
    let best = null;
    let bestScore = -999;
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      const name = String(v.name || "").toLowerCase();
      const lang = String(v.lang || "").toLowerCase();
      let score = 0;
      if (lang.indexOf("en") === 0) score += 10;
      if (lang.indexOf("en-gb") === 0 || lang.indexOf("en-ie") === 0) score += 20;
      for (let h = 0; h < FEMALE_HINTS.length; h++) {
        if (name.indexOf(FEMALE_HINTS[h]) !== -1) {
          score += 30;
          break;
        }
      }
      if (name.indexOf("female") !== -1) score += 15;
      if (v.localService) score += 2;
      if (MALE_HINTS.test(name) && name.indexOf("female") === -1) score -= 20;
      if (score > bestScore) {
        bestScore = score;
        best = v;
      }
    }
    return best;
  }

  function preloadVoices() {
    const synth = global.speechSynthesis;
    if (!synth) return;
    const collect = function () {
      try {
        const voices = synth.getVoices() || [];
        if (voices.length) chosenVoice = pickVoice(voices);
      } catch (err) { /* ignore */ }
    };
    collect();
    try {
      if (typeof synth.addEventListener === "function") {
        synth.addEventListener("voiceschanged", collect);
      } else {
        synth.onvoiceschanged = collect;
      }
    } catch (err) { /* ignore */ }
  }

  function speakName(codename) {
    if (!enabled) return;
    cancelVoice();
    const synth = global.speechSynthesis;
    if (!synth || typeof global.SpeechSynthesisUtterance === "undefined") return;
    try {
      preloadVoices();
      const label = String(codename || "Unknown").replace(/[.]+$/g, "");
      const utter = new SpeechSynthesisUtterance("Accessing file. " + label + ".");
      utter.rate = 0.92;
      utter.pitch = 0.85;
      utter.volume = 1;
      if (chosenVoice) {
        utter.voice = chosenVoice;
        if (chosenVoice.lang) utter.lang = chosenVoice.lang;
      } else {
        utter.lang = "en-GB";
      }
      utter.onstart = function () { duck(); };
      utter.onend = function () { unduck(); };
      utter.onerror = function () { unduck(); };
      duck();
      synth.speak(utter);
    } catch (err) {
      unduck();
    }
  }


  function speak(text) {
    if (!enabled) return;
    cancelVoice();
    const synth = global.speechSynthesis;
    if (!synth || typeof global.SpeechSynthesisUtterance === "undefined") return;
    try {
      preloadVoices();
      const utter = new SpeechSynthesisUtterance(String(text || ""));
      utter.rate = 0.92;
      utter.pitch = 0.85;
      utter.volume = 1;
      if (chosenVoice) {
        utter.voice = chosenVoice;
        if (chosenVoice.lang) utter.lang = chosenVoice.lang;
      } else {
        utter.lang = "en-GB";
      }
      utter.onstart = function () { duck(); };
      utter.onend = function () { unduck(); };
      utter.onerror = function () { unduck(); };
      duck();
      synth.speak(utter);
    } catch (err) { unduck(); }
  }

  function setEnabled(on) {
    enabled = !!on;
    persist();
    if (!enabled) {
      cancelVoice();
      stopSfx();
    }
    return enabled;
  }

  const cues = {
    siren: function (t) {
      for (var i = 0; i < 4; i++) {
        var st = t + i * 0.42;
        osc(master, { type: "sawtooth", freq: 680, endFreq: 980, start: st, dur: 0.22, attack: 0.02, release: 0.06, gain: 0.06 });
        osc(master, { type: "sawtooth", freq: 980, endFreq: 680, start: st + 0.2, dur: 0.22, attack: 0.02, release: 0.06, gain: 0.06 });
      }
    },
    "danger-shot": function (t) {
      osc(master, { type: "square", freq: 880, endFreq: 320, start: t, dur: 0.09, attack: 0.002, release: 0.06, gain: 0.05 });
      noise(master, { type: "bandpass", freq: 1800, q: 3, start: t, dur: 0.08, attack: 0.002, release: 0.05, gain: 0.05 });
    },
    "danger-hit": function (t) {
      noise(master, { type: "bandpass", freq: 1400, q: 2, start: t, dur: 0.12, attack: 0.002, release: 0.08, gain: 0.08 });
      osc(master, { type: "triangle", freq: 420, endFreq: 160, start: t, dur: 0.12, attack: 0.002, release: 0.08, gain: 0.04 });
    },
    "danger-explode": function (t) {
      noise(master, { type: "lowpass", freq: 700, endFreq: 180, start: t, dur: 0.28, attack: 0.003, release: 0.18, gain: 0.12 });
      osc(master, { type: "sine", freq: 140, endFreq: 45, start: t, dur: 0.28, attack: 0.003, release: 0.2, gain: 0.08 });
    },
    "danger-hurt": function (t) {
      osc(master, { type: "sawtooth", freq: 200, endFreq: 70, start: t, dur: 0.22, attack: 0.003, release: 0.16, gain: 0.07 });
      noise(master, { type: "bandpass", freq: 400, start: t, dur: 0.18, attack: 0.003, release: 0.12, gain: 0.06 });
    },
    "danger-wave": function (t) {
      osc(master, { type: "sine", freq: 520, endFreq: 880, start: t, dur: 0.28, attack: 0.02, release: 0.12, gain: 0.05 });
      osc(master, { type: "sine", freq: 260, endFreq: 440, start: t + 0.04, dur: 0.24, attack: 0.02, release: 0.1, gain: 0.03 });
    },
    "danger-over": function (t) {
      osc(master, { type: "sine", freq: 330, endFreq: 110, start: t, dur: 0.7, attack: 0.02, release: 0.4, gain: 0.07 });
      osc(master, { type: "triangle", freq: 196, endFreq: 80, start: t + 0.08, dur: 0.7, attack: 0.02, release: 0.4, gain: 0.04 });
    },
    "scan-ping": function (t) {
      osc(master, { type: "sine", freq: 980, endFreq: 1960, start: t, dur: 0.35, attack: 0.005, release: 0.28, gain: 0.06 });
      osc(master, { type: "sine", freq: 1960, endFreq: 2920, start: t + 0.06, dur: 0.28, attack: 0.005, release: 0.2, gain: 0.03 });
    },
    "unlock-glitch": function (t) {
      for (var i = 0; i < 8; i++) {
        noise(master, { type: "bandpass", freq: 800 + i * 200, q: 4, start: t + i * 0.06, dur: 0.07, attack: 0.002, release: 0.04, gain: 0.07 });
        osc(master, { type: "square", freq: 200 + (i % 3) * 140, start: t + i * 0.06, dur: 0.05, attack: 0.001, release: 0.03, gain: 0.03 });
      }
      osc(master, { type: "sine", freq: 220, endFreq: 880, start: t + 0.5, dur: 0.4, attack: 0.02, release: 0.2, gain: 0.06 });
    },
    "quiz-tick": function (t) {
      osc(master, { type: "sine", freq: 660, start: t, dur: 0.08, attack: 0.003, release: 0.05, gain: 0.04 });
    },
    "team-drop": function (t) {
      osc(master, { type: "triangle", freq: 440, endFreq: 660, start: t, dur: 0.12, attack: 0.004, release: 0.08, gain: 0.045 });
    },
    "match-lock": function (t) {
      osc(master, { type: "sine", freq: 400, endFreq: 800, start: t, dur: 0.35, attack: 0.02, release: 0.15, gain: 0.05 });
      osc(master, { type: "sine", freq: 500, endFreq: 1000, start: t + 0.08, dur: 0.3, attack: 0.02, release: 0.15, gain: 0.03 });
    },
    "denied": function (t) {
      osc(master, { type: "square", freq: 180, endFreq: 90, start: t, dur: 0.28, attack: 0.005, release: 0.18, gain: 0.07 });
      noise(master, { type: "bandpass", freq: 400, q: 2, start: t, dur: 0.22, attack: 0.004, release: 0.16, gain: 0.06 });
    },
    "login-ok": function (t) {
      osc(master, { type: "sine", freq: 520, endFreq: 780, start: t, dur: 0.22, attack: 0.01, release: 0.14, gain: 0.05 });
      osc(master, { type: "sine", freq: 780, endFreq: 1040, start: t + 0.12, dur: 0.28, attack: 0.01, release: 0.18, gain: 0.045 });
    },
    "weaponx": function (t) {
      noise(master, { type: "highpass", freq: 1800, q: 0.8, start: t, dur: 0.55, attack: 0.01, release: 0.3, gain: 0.07 });
      osc(master, { type: "sawtooth", freq: 80, endFreq: 40, start: t, dur: 0.4, attack: 0.01, release: 0.25, gain: 0.04 });
      for (var i = 0; i < 6; i++) {
        osc(master, { type: "sine", freq: 70, start: t + 0.4 + i * 0.55, dur: 0.18, attack: 0.01, release: 0.12, gain: 0.07 });
        osc(master, { type: "sine", freq: 110, start: t + 0.48 + i * 0.55, dur: 0.1, attack: 0.005, release: 0.07, gain: 0.03 });
      }
    },
    "firstclass": function (t) {
      for (var i = 0; i < 14; i++) {
        osc(master, { type: "square", freq: 1400 + (i % 4) * 80, start: t + i * 0.07, dur: 0.035, attack: 0.001, release: 0.02, gain: 0.03 });
      }
      osc(master, { type: "sine", freq: 880, start: t + 1.05, dur: 0.25, attack: 0.002, release: 0.2, gain: 0.05 });
    },
    "remyrogue": function (t) {
      for (var i = 0; i < 8; i++) {
        osc(master, { type: "triangle", freq: 420 + i * 90, endFreq: 280 + i * 40, start: t + i * 0.07, dur: 0.1, attack: 0.002, release: 0.07, gain: 0.04 });
        noise(master, { type: "bandpass", freq: 2000, q: 4, start: t + i * 0.07, dur: 0.05, attack: 0.001, release: 0.03, gain: 0.03 });
      }
      osc(master, { type: "sine", freq: 300, endFreq: 900, start: t + 0.6, dur: 0.4, attack: 0.02, release: 0.2, gain: 0.05 });
    },
    "oldfriends": function (t) {
      for (var i = 0; i < 5; i++) {
        osc(master, { type: "triangle", freq: 220 - i * 12, start: t + i * 0.28, dur: 0.12, attack: 0.002, release: 0.08, gain: 0.05 });
        noise(master, { type: "lowpass", freq: 600, q: 1, start: t + i * 0.28, dur: 0.08, attack: 0.001, release: 0.05, gain: 0.03 });
      }
    },
    "sentinel-takeover": function (t) {
      noise(master, { type: "bandpass", freq: 900, q: 2, start: t, dur: 0.5, attack: 0.01, release: 0.3, gain: 0.08 });
      for (var i = 0; i < 5; i++) {
        osc(master, { type: "sawtooth", freq: 240 + i * 40, endFreq: 140, start: t + 0.1 + i * 0.18, dur: 0.16, attack: 0.005, release: 0.08, gain: 0.05 });
      }
      osc(master, { type: "square", freq: 880, endFreq: 220, start: t + 0.9, dur: 0.5, attack: 0.02, release: 0.25, gain: 0.05 });
    },
    "hellfire": function (t) {
      noise(master, { type: "lowpass", freq: 400, q: 0.8, start: t, dur: 1.4, attack: 0.08, release: 0.6, gain: 0.05 });
      osc(master, { type: "sine", freq: 110, endFreq: 80, start: t, dur: 1.2, attack: 0.1, release: 0.5, gain: 0.04 });
      osc(master, { type: "sine", freq: 660, start: t + 0.3, dur: 0.6, attack: 0.05, release: 0.4, gain: 0.03 });
    },
    "hex-chaos": function (t) {
      noise(sfxBus, { type: "bandpass", freq: 900, endFreq: 2400, q: 2, start: t, dur: 1.6, attack: 0.08, release: 0.5, gain: 0.06 });
      osc(sfxBus, { type: "sine", freq: 196, endFreq: 392, start: t, dur: 0.9, attack: 0.05, release: 0.4, gain: 0.05 });
      osc(sfxBus, { type: "triangle", freq: 311, endFreq: 247, start: t + 0.08, dur: 1.1, attack: 0.06, release: 0.5, gain: 0.04 });
      osc(sfxBus, { type: "sine", freq: 523, endFreq: 784, start: t + 0.2, dur: 0.7, attack: 0.04, release: 0.35, gain: 0.035 });
      [0.35, 0.55, 0.78, 1.05].forEach(function (off, i) {
        osc(sfxBus, { type: "sine", freq: 880 - i * 70, endFreq: 440, start: t + off, dur: 0.18, attack: 0.01, release: 0.12, gain: 0.04 });
      });
    },
    "hex-bolt": function (t) {
      osc(sfxBus, { type: "sine", freq: 520, endFreq: 880, start: t, dur: 0.16, attack: 0.005, release: 0.1, gain: 0.05 });
      osc(sfxBus, { type: "triangle", freq: 260, endFreq: 140, start: t, dur: 0.18, attack: 0.004, release: 0.1, gain: 0.04 });
      noise(sfxBus, { type: "bandpass", freq: 2000, q: 5, start: t, dur: 0.1, attack: 0.002, release: 0.07, gain: 0.04 });
    },
    "hex-fix": function (t) {
      osc(sfxBus, { type: "sine", freq: 392, endFreq: 784, start: t, dur: 0.28, attack: 0.01, release: 0.18, gain: 0.05 });
      osc(sfxBus, { type: "sine", freq: 588, endFreq: 1174, start: t + 0.04, dur: 0.22, attack: 0.01, release: 0.14, gain: 0.03 });
    },
    "hex-hurt": function (t) {
      noise(sfxBus, { type: "lowpass", freq: 500, start: t, dur: 0.28, attack: 0.005, release: 0.18, gain: 0.1 });
      osc(sfxBus, { type: "sawtooth", freq: 140, endFreq: 50, start: t, dur: 0.3, attack: 0.005, release: 0.2, gain: 0.05 });
    },
    "hex-era-50": function (t) {
      [261, 329, 392, 523].forEach(function (f, i) {
        osc(master, { type: "triangle", freq: f, start: t + i * 0.22, dur: 0.28, attack: 0.02, release: 0.16, gain: 0.04 });
      });
      osc(master, { type: "sine", freq: 130, start: t, dur: 1.1, attack: 0.05, release: 0.4, gain: 0.03 });
    },
    "hex-era-60": function (t) {
      [262, 330, 392, 330, 392, 523].forEach(function (f, i) {
        osc(master, { type: "square", freq: f, start: t + i * 0.16, dur: 0.14, attack: 0.01, release: 0.08, gain: 0.025 });
      });
      osc(master, { type: "sine", freq: 98, start: t, dur: 1.1, attack: 0.04, release: 0.4, gain: 0.03 });
    },
    "hex-era-70": function (t) {
      [174, 220, 261, 220].forEach(function (f, i) {
        osc(master, { type: "sawtooth", freq: f, start: t + i * 0.28, dur: 0.3, attack: 0.03, release: 0.16, gain: 0.03 });
      });
      noise(master, { type: "lowpass", freq: 600, start: t, dur: 1.2, attack: 0.08, release: 0.4, gain: 0.02 });
    },
    "hex-era-80": function (t) {
      [523, 659, 784, 1046, 784, 659].forEach(function (f, i) {
        osc(master, { type: "square", freq: f, start: t + i * 0.12, dur: 0.12, attack: 0.005, release: 0.07, gain: 0.025 });
      });
      osc(master, { type: "sine", freq: 196, endFreq: 98, start: t, dur: 1.0, attack: 0.04, release: 0.4, gain: 0.03 });
    },
    "hex-era-90": function (t) {
      [0, 0.3, 0.45, 0.75].forEach(function (off) {
        noise(master, { type: "bandpass", freq: 200, q: 1.2, start: t + off, dur: 0.08, attack: 0.002, release: 0.05, gain: 0.05 });
      });
      [329, 392, 494].forEach(function (f, i) {
        osc(master, { type: "triangle", freq: f, start: t + 0.1 + i * 0.22, dur: 0.2, attack: 0.01, release: 0.12, gain: 0.035 });
      });
    },
    "hex-era-now": function (t) {
      osc(master, { type: "sine", freq: 55, endFreq: 40, start: t, dur: 1.4, attack: 0.08, release: 0.6, gain: 0.05 });
      noise(master, { type: "highpass", freq: 1800, start: t, dur: 0.8, attack: 0.04, release: 0.4, gain: 0.04 });
      osc(master, { type: "sine", freq: 440, endFreq: 880, start: t + 0.3, dur: 0.7, attack: 0.05, release: 0.4, gain: 0.04 });
      osc(master, { type: "sine", freq: 659, start: t + 0.7, dur: 0.5, attack: 0.04, release: 0.3, gain: 0.03 });
    }
  };

  function playCue(name) {
    if (!enabled) return;
    if (!unlock()) return;
    try {
      var fn = cues[name];
      if (fn) fn(ctx.currentTime);
    } catch (err) { /* never throw into the UI */ }
  }

  preloadVoices();

  global.CerebroAudio = {
    unlock: unlock,
    isUnlocked: isUnlocked,
    needsUnlock: needsUnlock,
    warmSpeech: warmSpeech,
    getContext: function () { return unlock(); },
    isEnabled: function () { return enabled; },
    setEnabled: setEnabled,
    hover: hover,
    click: click,
    playPower: playPower,
    speakName: speakName,
    speak: speak,
    cancelVoice: cancelVoice,
    stopSfx: stopSfx,
    stopAll: function () {
      cancelVoice();
      stopSfx();
    },
    getVoiceName: function () {
      return chosenVoice ? chosenVoice.name : null;
    },
    pickVoice: pickVoice,
    playCue: playCue,
  };
})(window);
