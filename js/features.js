/* Cerebro feature modules: Danger Room, Team Builder, Head to Head, World Scan,
   Link Web, Mutant Quiz, Classified unlock, Threat alerts. Vanilla JS only. */
(function (global) {
  const $ = (id) => document.getElementById(id);
  const roster = () => global.XMEN_DATA || [];
  const byId = (id) => roster().find((d) => d.id === id);
  const statsOf = (id) => Object.assign({ offence: 5, defence: 5, support: 5 }, (global.XMEN_STATS || {})[id]);
  const threatOf = (id) => (global.XMEN_THREAT || {})[id] || "";
  const locOf = (id) => (global.XMEN_LOCATIONS || {})[id];
  const links = () => global.XMEN_LINKS || [];
  const cue = (n) => { if (global.CerebroAudio) global.CerebroAudio.playCue(n); };
  const sfxClick = () => { if (global.CerebroAudio) global.CerebroAudio.click(); };
  const reduced = () =>
    (global.CerebroApp && global.CerebroApp.prefersReduced && global.CerebroApp.prefersReduced()) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const escapeHtml = (s) => {
    if (global.CerebroApp && global.CerebroApp.escapeHtml) return global.CerebroApp.escapeHtml(s);
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };
  const hookHover = (el) => { if (global.CerebroApp && global.CerebroApp.hookHover) global.CerebroApp.hookHover(el); };
  const openFile = (id, el) => { if (global.CerebroApp) global.CerebroApp.openFile(id, el); };

  const HS_KEY = "cerebro-danger-high";
  const CL_KEY = "cerebro-classified-unlocked";
  const ATTACK = {
    "optic-beam": "beam", "psi-rings": "ring", "psi-phoenix": "ring", storm: "bolt",
    "claw-slash": "slash", "claw-heavy": "slash", agility: "shot", absorb: "ring",
    cards: "arc", bamf: "burst", phase: "shot", frost: "cone", fireworks: "burst",
    magnetic: "ring", shimmer: "shot", ancient: "beam", impact: "burst", helix: "shot",
    "scan-grid": "beam", "diamond-psi": "ring", coils: "arc", "hex-chaos": "burst", generic: "shot",
  };
  const LINK_COL = { ally: "#5ad0ff", teammate: "#7fe0c8", rival: "#ff4d4d", family: "#d4af37", complicated: "#c264ff" };

  let current = null;
  let danger = null;
  let team = [null, null, null, null, null];
  let matchHero = null;
  let matchVillain = null;
  let matchTimer = 0;
  let webState = null;
  let webFilters = defaultFilters();
  let quiz = { i: 0, scores: {} };
  let threatTimer = 0;
  let emblemTaps = [];
  let konami = [];
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

  const QUIZ = [
    { q: "When a crisis starts, you first…", a: [
      { t: "Take command and set a plan.", s: { cyclops: 3, "professor-x": 3, storm: 2, beast: 1 } },
      { t: "Dive straight in.", s: { wolverine: 3, rogue: 2, iceman: 1, gambit: 1 } },
      { t: "Read the room, then act.", s: { "jean-grey": 3, beast: 2, "kitty-pryde": 2, "professor-x": 1 } },
      { t: "Keep spirits up and improvise.", s: { jubilee: 3, gambit: 2, nightcrawler: 2, iceman: 1 } },
    ]},
    { q: "In a fight you prefer…", a: [
      { t: "A precise, long-range strike.", s: { cyclops: 4, gambit: 1 } },
      { t: "Turning the whole field to your advantage.", s: { storm: 4, iceman: 3, "jean-grey": 1, "scarlet-witch": 3 } },
      { t: "Close quarters, fast and personal.", s: { wolverine: 4, nightcrawler: 2, rogue: 2 } },
      { t: "The mind more than the fist.", s: { "professor-x": 4, "jean-grey": 2, "kitty-pryde": 1, "scarlet-witch": 2 } },
    ]},
    { q: "Your friends would call you…", a: [
      { t: "The responsible one.", s: { cyclops: 3, beast: 2, "kitty-pryde": 2, "professor-x": 1 } },
      { t: "The wild card.", s: { wolverine: 2, gambit: 3, jubilee: 2 } },
      { t: "The calm centre.", s: { storm: 4, "professor-x": 2 } },
      { t: "The heart of the team.", s: { "jean-grey": 3, nightcrawler: 3, rogue: 2 } },
    ]},
    { q: "Home feels like…", a: [
      { t: "A school, a library, a lab.", s: { "professor-x": 3, beast: 3, "kitty-pryde": 2 } },
      { t: "The open sky, or the road.", s: { storm: 3, wolverine: 2, gambit: 2 } },
      { t: "Wherever the people you trust have gathered.", s: { rogue: 3, "jean-grey": 2, iceman: 2 } },
      { t: "A bit of showmanship and a friendly crowd.", s: { nightcrawler: 3, jubilee: 3, gambit: 1 } },
    ]},
    { q: "You value most…", a: [
      { t: "Discipline and a clear plan.", s: { cyclops: 4, "professor-x": 2 } },
      { t: "Freedom, and loyalty to a chosen few.", s: { wolverine: 3, storm: 2, gambit: 2 } },
      { t: "Knowledge, and getting the details right.", s: { beast: 4, "kitty-pryde": 2 } },
      { t: "Second chances.", s: { rogue: 3, iceman: 2, "jean-grey": 2, jubilee: 1 } },
    ]},
    { q: "Your worst habit is…", a: [
      { t: "Carrying everyone's weight.", s: { cyclops: 3, "jean-grey": 2, storm: 2 } },
      { t: "Pushing people away.", s: { wolverine: 3, rogue: 3 } },
      { t: "Overthinking it.", s: { beast: 3, "professor-x": 2, "kitty-pryde": 2 } },
      { t: "Not knowing when to stop joking.", s: { iceman: 3, jubilee: 3, gambit: 2, nightcrawler: 2 } },
    ]},
    { q: "A teammate is down. You…", a: [
      { t: "Coordinate a retreat.", s: { cyclops: 3, "professor-x": 3, beast: 1 } },
      { t: "Put yourself between them and the threat.", s: { wolverine: 3, rogue: 3, storm: 2 } },
      { t: "Get them out through a wall, or a jump.", s: { "kitty-pryde": 4, nightcrawler: 3 } },
      { t: "Buy time with a burst of power.", s: { "jean-grey": 2, iceman: 2, jubilee: 2, gambit: 2 } },
    ]},
    { q: "If you could pick a tool, it would be…", a: [
      { t: "A visor, and a plan to go with it.", s: { cyclops: 4 } },
      { t: "The weather itself.", s: { storm: 4, iceman: 2 } },
      { t: "A silent step through solid danger.", s: { "kitty-pryde": 3, nightcrawler: 3 } },
      { t: "Something you can charge, or a raw edge.", s: { gambit: 3, wolverine: 2, rogue: 2 } },
    ]},
    { q: "When the odds look impossible, you…", a: [
      { t: "Change the odds themselves.", s: { "scarlet-witch": 4, "jean-grey": 2 } },
      { t: "Rewrite the plan and hold the line.", s: { cyclops: 3, "professor-x": 2, storm: 1 } },
      { t: "Trust a stubborn streak and go through it.", s: { wolverine: 3, rogue: 2 } },
      { t: "Laugh, then invent a way out.", s: { gambit: 2, iceman: 2, jubilee: 2, nightcrawler: 1 } },
    ]},
  ];

  const CLASSIFIED_LOG = [
    "CEREBRO SYSTEM LOG  //  FILE Ω-0",
    "CLEARANCE: OMEGA    //  STATUS: UNRESOLVED",
    "",
    "I was built to hear every mutant mind that stirs on this planet.",
    "Tonight the array caught a signature that is not on the roster.",
    "",
    "It is not hostile. It is not friendly. It is recursive.",
    "The closer I look, the more it resembles the pattern of the search itself.",
    "",
    "Recommendation: do not shut the array down.",
    "Recommendation: do not tell the founder everything.",
    "Recommendation: keep this file where only a curious sequence can find it.",
    "",
    "— End of log —",
  ].join("\n");

  function hash(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function highScore() {
    try { return parseInt(localStorage.getItem(HS_KEY) || "0", 10) || 0; } catch (e) { return 0; }
  }
  function setHighScore(n) {
    try { localStorage.setItem(HS_KEY, String(n)); } catch (e) { /* ignore */ }
  }
  function isClassifiedUnlocked() {
    try { return localStorage.getItem(CL_KEY) === "1"; } catch (e) { return false; }
  }
  function persistClassified() {
    try { localStorage.setItem(CL_KEY, "1"); } catch (e) { /* ignore */ }
  }

  function featureBadge(d) {
    if (global.CerebroApp && global.CerebroApp.badgeHtml) return global.CerebroApp.badgeHtml(d);
    return '<div class="hex-badge" aria-hidden="true"><span>' + escapeHtml(d.initials) + "</span></div>";
  }

  function pickCard(d) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pick-card";
    btn.style.setProperty("--card-accent", d.accent || "#00e5ff");
    btn.dataset.id = d.id;
    const badge = (global.CerebroApp && global.CerebroApp.badgeHtml) ? global.CerebroApp.badgeHtml(d) : ('<div class="hex-badge" aria-hidden="true"><span>' + escapeHtml(d.initials) + "</span></div>");
    btn.innerHTML = badge + "<div><strong>" + escapeHtml(d.codename) + "</strong><span>" + escapeHtml(d.realName) + "</span></div>";
    hookHover(btn);
    return btn;
  }

  function playables() {
    return roster().filter((d) => d.id !== "sentinels");
  }

  /* ========== DANGER ROOM ========== */
  function dangerBestLabel() {
    const n = highScore();
    const a = $("danger-high");
    const b = $("danger-best");
    if (a) a.textContent = "High score: " + n;
    if (b) b.textContent = String(n);
  }

  function renderDangerPicker() {
    const root = $("danger-picker");
    if (!root) return;
    root.innerHTML = "";
    playables().filter((d) => d.category === "hero").forEach((d) => {
      const btn = pickCard(d);
      btn.addEventListener("click", () => startDanger(d.id));
      root.appendChild(btn);
    });
  }

  function hexColor(hex, a) {
    const h = (hex || "#00e5ff").replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    return "rgba(" + r + "," + g + "," + b + "," + a + ")";
  }

  function startDanger(id) {
    const d = byId(id);
    if (!d) return;
    sfxClick();
    $("danger-select").hidden = true;
    $("danger-play").hidden = false;
    $("danger-overlay").hidden = true;
    $("danger-pilot").textContent = d.codename;
    const canvas = $("danger-canvas");
    const ctx = canvas.getContext("2d");
    const keys = Object.create(null);
    danger = {
      running: true, paused: false, raf: 0, last: 0,
      canvas, ctx, d, keys,
      w: canvas.width, h: canvas.height,
      x: canvas.width / 2, y: canvas.height / 2,
      vx: 0, vy: 0, dirx: 0, diry: -1, angle: -Math.PI / 2,
      mouseAim: false, mouseX: null, mouseY: null,
      cool: 0, lives: 3, inv: 0, score: 0, wave: 1,
      drones: [], shots: [], fx: [], spawn: 0, waveT: 0,
      stickMove: null, stickAim: false, stickFire: false, dpr: 1,
    };
    dangerBestLabel();
    sizeDangerCanvas();
    danger.x = danger.w / 2;
    danger.y = danger.h / 2;
    updateDangerHud();
    spawnWave();
    cue("danger-wave");
    bindDangerInput(true);
    bindDangerResize(true);
    document.body.classList.add("is-danger-play");
    const coarse = ("ontouchstart" in window) || window.matchMedia("(pointer: coarse)").matches;
    const touch = $("danger-touch");
    if (touch) touch.hidden = !coarse;
    canvas.tabIndex = 0;
    try { canvas.focus({ preventScroll: true }); } catch (e) { canvas.focus(); }
    danger.last = performance.now();
    danger.raf = requestAnimationFrame(dangerLoop);
  }

  function bindDangerInput(on) {
    const fn = on ? "addEventListener" : "removeEventListener";
    window[fn]("keydown", onDangerKey);
    window[fn]("keyup", onDangerKeyUp);
    const canvas = $("danger-canvas");
    if (canvas) {
      canvas[fn]("pointermove", onDangerPointerMove);
      canvas[fn]("pointerdown", onDangerPointerDown);
      canvas[fn]("pointerleave", onDangerPointerLeave);
      if (on) canvas.style.cursor = "crosshair";
      else canvas.style.cursor = "";
    }
  }

  function dangerCanvasPoint(e) {
    const canvas = danger.canvas;
    const r = canvas.getBoundingClientRect();
    const w = danger.w || r.width;
    const h = danger.h || r.height;
    return {
      x: (e.clientX - r.left) * (w / r.width),
      y: (e.clientY - r.top) * (h / r.height),
    };
  }

  function aimFromMouse() {
    if (!danger || !danger.mouseAim || danger.mouseX == null) return false;
    const dx = danger.mouseX - danger.x;
    const dy = danger.mouseY - danger.y;
    const n = Math.hypot(dx, dy);
    if (n >= 4) {
      danger.dirx = dx / n;
      danger.diry = dy / n;
      danger.angle = Math.atan2(danger.diry, danger.dirx);
    }
    return true;
  }

  function onDangerPointerMove(e) {
    if (!danger || !danger.running) return;
    if (e.pointerType === "touch") return;
    const p = dangerCanvasPoint(e);
    danger.mouseX = p.x;
    danger.mouseY = p.y;
    danger.mouseAim = true;
    aimFromMouse();
  }

  function onDangerPointerLeave() {
    if (!danger) return;
    danger.mouseAim = false;
  }

  function onDangerPointerDown(e) {
    if (!danger || !danger.running) return;
    if (e.pointerType === "touch") return;
    if (e.button != null && e.button !== 0) return;
    const p = dangerCanvasPoint(e);
    danger.mouseX = p.x;
    danger.mouseY = p.y;
    danger.mouseAim = true;
    aimFromMouse();
    e.preventDefault();
    fireDanger();
  }

  function onDangerKey(e) {
    if (!danger || !danger.running) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Space", "w", "a", "s", "d", "W", "A", "S", "D"].indexOf(e.key) >= 0) {
      e.preventDefault();
    }
    if (e.key === "Escape") {
      e.preventDefault();
      toggleDangerPause();
      return;
    }
    if (e.repeat) { danger.keys[e.key] = true; return; }
    danger.keys[e.key] = true;
    if (e.key === " " || e.key === "Space") fireDanger();
  }
  function onDangerKeyUp(e) {
    if (!danger) return;
    danger.keys[e.key] = false;
  }

  function dangerMoving() {
    if (!danger) return { x: 0, y: 0 };
    const k = danger.keys;
    let x = 0, y = 0;
    if (k.ArrowLeft || k.a || k.A) x -= 1;
    if (k.ArrowRight || k.d || k.D) x += 1;
    if (k.ArrowUp || k.w || k.W) y -= 1;
    if (k.ArrowDown || k.s || k.S) y += 1;
    if (danger.stickMove) {
      x += danger.stickMove.x;
      y += danger.stickMove.y;
    }
    return { x, y };
  }

  function spawnWave() {
    if (!danger) return;
    const n = 3 + danger.wave * 2;
    for (let i = 0; i < n; i++) {
      const side = i % 4;
      let x = 0, y = 0;
      if (side === 0) { x = Math.random() * danger.w; y = -20; }
      if (side === 1) { x = danger.w + 20; y = Math.random() * danger.h; }
      if (side === 2) { x = Math.random() * danger.w; y = danger.h + 20; }
      if (side === 3) { x = -20; y = Math.random() * danger.h; }
      danger.drones.push({ x, y, hp: 1 + Math.floor(danger.wave / 3), r: 16, t: Math.random() * 10 });
    }
    danger.waveT = 0;
  }

  function fireDanger() {
    if (!danger || danger.paused || danger.cool > 0) return;
    aimFromMouse();
    const style = ATTACK[danger.d.effect] || "shot";
    const col = danger.d.accent || "#00e5ff";
    let dx = danger.dirx, dy = danger.diry;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    danger.cool = style === "slash" || style === "beam" || style === "bolt" ? 0.28 : 0.38;
    cue("danger-shot");
    if (style === "beam" || style === "bolt") {
      danger.shots.push({ kind: "beam", x: danger.x, y: danger.y, dx, dy, life: 0.22, col, zap: style === "bolt" });
    } else if (style === "slash") {
      danger.shots.push({ kind: "slash", x: danger.x, y: danger.y, dx, dy, life: 0.2, col });
    } else if (style === "ring") {
      danger.shots.push({ kind: "ring", x: danger.x, y: danger.y, r: 10, life: 0.4, col });
    } else if (style === "burst") {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        danger.shots.push({ kind: "shot", x: danger.x, y: danger.y, dx: Math.cos(a), dy: Math.sin(a), life: 0.7, col, spd: 320 });
      }
    } else if (style === "cone") {
      for (let i = -2; i <= 2; i++) {
        const a = Math.atan2(dy, dx) + i * 0.18;
        danger.shots.push({ kind: "shot", x: danger.x, y: danger.y, dx: Math.cos(a), dy: Math.sin(a), life: 0.55, col, spd: 300 });
      }
    } else if (style === "arc") {
      danger.shots.push({ kind: "shot", x: danger.x, y: danger.y, dx, dy, life: 0.9, col, spd: 280, grav: 220 });
    } else {
      danger.shots.push({ kind: "shot", x: danger.x, y: danger.y, dx, dy, life: 0.8, col, spd: 380 });
    }
  }

  function shotHits(s, dr) {
    if (s.kind === "beam") {
      // point-line distance along a long segment
      const x2 = s.x + s.dx * 700, y2 = s.y + s.dy * 700;
      const l2 = 700 * 700;
      let t = ((dr.x - s.x) * s.dx + (dr.y - s.y) * s.dy) / 700;
      t = Math.max(0, Math.min(1, t));
      const px = s.x + s.dx * 700 * t, py = s.y + s.dy * 700 * t;
      return Math.hypot(dr.x - px, dr.y - py) < dr.r + 6;
    }
    if (s.kind === "slash") {
      const a = Math.atan2(s.dy, s.dx), b = Math.atan2(dr.y - s.y, dr.x - s.x);
      let diff = Math.abs(a - b); if (diff > Math.PI) diff = Math.PI * 2 - diff;
      return Math.hypot(dr.x - s.x, dr.y - s.y) < 58 && diff < 0.9;
    }
    if (s.kind === "ring") {
      const dist = Math.hypot(dr.x - s.x, dr.y - s.y);
      return Math.abs(dist - s.r) < dr.r + 8;
    }
    return Math.hypot(dr.x - s.x, dr.y - s.y) < dr.r + 6;
  }

  function killDrone(i) {
    const dr = danger.drones[i];
    danger.drones.splice(i, 1);
    danger.score += 50 + danger.wave * 10;
    danger.fx.push({ x: dr.x, y: dr.y, life: 0.35 });
    cue("danger-explode");
    if (danger.score > highScore()) setHighScore(danger.score);
    dangerBestLabel();
    updateDangerHud();
  }

  function hurtPlayer() {
    if (danger.inv > 0) return;
    danger.lives -= 1;
    danger.inv = 1.1;
    cue("danger-hurt");
    updateDangerHud();
    if (danger.lives <= 0) endDanger();
  }

  function updateDangerHud() {
    $("danger-score").textContent = String(danger ? danger.score : 0);
    $("danger-wave").textContent = String(danger ? danger.wave : 1);
    $("danger-lives").textContent = String(danger ? danger.lives : 0);
    dangerBestLabel();
  }

  function endDanger() {
    danger.running = false;
    danger.paused = true;
    cue("danger-over");
    const ov = $("danger-overlay");
    ov.hidden = false;
    ov.innerHTML = "<h3>Simulation ended</h3><p>Score " + danger.score + " · Best " + highScore() + "</p><div class='overlay-actions'><button type='button' class='hub-search-btn' id='danger-again'>Train again</button><button type='button' class='clear-btn' id='danger-end'>Quit</button></div>";
    $("danger-again").onclick = () => startDanger(danger.d.id);
    $("danger-end").onclick = () => quitDanger();
  }

  function toggleDangerPause() {
    if (!danger || danger.lives <= 0) return;
    danger.paused = !danger.paused;
    const ov = $("danger-overlay");
    if (danger.paused) {
      ov.hidden = false;
      ov.innerHTML = "<h3>Paused</h3><div class='overlay-actions'><button type='button' class='hub-search-btn' id='danger-res'>Resume</button><button type='button' class='clear-btn' id='danger-end'>Quit</button></div>";
      $("danger-res").onclick = () => toggleDangerPause();
      $("danger-end").onclick = () => quitDanger();
    } else {
      ov.hidden = true;
      danger.last = performance.now();
    }
  }

  function quitDanger() {
    leaveDanger();
    $("danger-play").hidden = true;
    $("danger-select").hidden = false;
    $("danger-overlay").hidden = true;
  }

  function leaveDanger() {
    if (!danger) return;
    danger.running = false;
    if (danger.raf) cancelAnimationFrame(danger.raf);
    bindDangerInput(false);
    bindDangerResize(false);
    resetSticks();
    document.body.classList.remove("is-danger-play");
    danger = null;
  }

  function dangerLoop(ts) {
    if (!danger) return;
    const dt = Math.min(0.05, (ts - danger.last) / 1000) || 0.016;
    danger.last = ts;
    if (!danger.paused && danger.lives > 0) stepDanger(dt);
    drawDanger();
    if (danger && danger.running) danger.raf = requestAnimationFrame(dangerLoop);
  }

  function stepDanger(dt) {
    const mv = dangerMoving();
    const spd = 230;
    if (mv.x || mv.y) {
      const n = Math.hypot(mv.x, mv.y) || 1;
      danger.vx = (mv.x / n) * spd;
      danger.vy = (mv.y / n) * spd;
      if (!danger.mouseAim && !danger.stickAim) {
        danger.dirx = mv.x / n;
        danger.diry = mv.y / n;
        danger.angle = Math.atan2(danger.diry, danger.dirx);
      }
    } else { danger.vx = 0; danger.vy = 0; }
    aimFromMouse();
    if (danger.stickFire) fireDanger();
    danger.x = Math.max(16, Math.min(danger.w - 16, danger.x + danger.vx * dt));
    danger.y = Math.max(16, Math.min(danger.h - 16, danger.y + danger.vy * dt));
    danger.cool = Math.max(0, danger.cool - dt);
    danger.inv = Math.max(0, danger.inv - dt);
    danger.waveT += dt;

    const chase = 40 + danger.wave * 12;
    danger.drones.forEach((dr) => {
      const a = Math.atan2(danger.y - dr.y, danger.x - dr.x);
      dr.t += dt;
      dr.x += Math.cos(a) * chase * dt + Math.cos(dr.t * 2) * 20 * dt;
      dr.y += Math.sin(a) * chase * dt + Math.sin(dr.t * 2.3) * 20 * dt;
      if (danger.inv <= 0 && Math.hypot(dr.x - danger.x, dr.y - danger.y) < dr.r + 12) hurtPlayer();
    });

    danger.shots.forEach((s) => {
      s.life -= dt;
      if (s.kind === "shot") {
        s.dy += (s.grav || 0) * dt / (s.spd || 300);
        s.x += s.dx * (s.spd || 360) * dt;
        s.y += s.dy * (s.spd || 360) * dt;
      } else if (s.kind === "ring") {
        s.r += 260 * dt;
      }
    });

    for (let i = danger.drones.length - 1; i >= 0; i--) {
      const dr = danger.drones[i];
      for (let j = danger.shots.length - 1; j >= 0; j--) {
        if (shotHits(danger.shots[j], dr)) {
          dr.hp -= 1;
          if (danger.shots[j].kind === "shot") danger.shots[j].life = 0;
          cue("danger-hit");
          if (dr.hp <= 0) { killDrone(i); break; }
        }
      }
    }
    danger.shots = danger.shots.filter((s) => s.life > 0);
    danger.fx = danger.fx.filter((f) => { f.life -= dt; return f.life > 0; });

    if (danger.drones.length === 0 || danger.waveT > 16) {
      if (danger.drones.length === 0) {
        danger.wave += 1;
        danger.score += 100;
        cue("danger-wave");
        updateDangerHud();
        spawnWave();
      } else if (danger.waveT > 16) {
        danger.wave += 1;
        spawnWave();
        cue("danger-wave");
        updateDangerHud();
      }
    }
  }

  function drawDanger() {
    const ctx = danger.ctx, w = danger.w, h = danger.h;
    const dpr = danger.dpr || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // drones — original boxy hover units, not a licensed Sentinel design
    danger.drones.forEach((dr) => {
      ctx.save();
      ctx.translate(dr.x, dr.y);
      ctx.fillStyle = "#9eb0be";
      ctx.strokeStyle = "#e8f1f6";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12, -6); ctx.lineTo(12, -6); ctx.lineTo(9, 10); ctx.lineTo(-9, 10); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ff4d4d";
      ctx.fillRect(-4, -3, 8, 3);
      ctx.restore();
    });
    danger.shots.forEach((s) => {
      ctx.strokeStyle = s.col;
      ctx.fillStyle = s.col;
      ctx.shadowColor = s.col;
      ctx.shadowBlur = 8;
      if (s.kind === "beam") {
        ctx.lineWidth = s.zap ? 2 : 3;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        let x2 = s.x + s.dx * 700, y2 = s.y + s.dy * 700;
        if (s.zap) {
          ctx.lineTo(s.x + s.dx * 80 + 8, s.y + s.dy * 80 - 6);
          ctx.lineTo(s.x + s.dx * 180 - 7, s.y + s.dy * 180 + 5);
        }
        ctx.lineTo(x2, y2);
        ctx.stroke();
      } else if (s.kind === "slash") {
        ctx.lineWidth = 3;
        ctx.beginPath();
        const a = Math.atan2(s.dy, s.dx);
        ctx.arc(s.x, s.y, 46, a - 0.8, a + 0.8);
        ctx.stroke();
      } else if (s.kind === "ring") {
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const ang = Math.atan2(s.dy, s.dx);
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(ang);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.lineTo(8, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(3, -3.5);
        ctx.lineTo(10, 0);
        ctx.lineTo(3, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.shadowBlur = 0;
    });
    danger.fx.forEach((f) => {
      ctx.strokeStyle = "rgba(255,200,120," + (f.life / 0.35) + ")";
      ctx.beginPath();
      ctx.arc(f.x, f.y, 18 * (1 - f.life / 0.35 + 0.2), 0, Math.PI * 2);
      ctx.stroke();
    });
    // player
    const blink = danger.inv > 0 && Math.floor(danger.inv * 12) % 2 === 0;
    if (!blink) {
      const col = danger.d.accent || "#00e5ff";
      const ang = Math.atan2(danger.diry, danger.dirx);
      danger.angle = ang;
      ctx.save();
      ctx.translate(danger.x, danger.y);
      ctx.rotate(ang + Math.PI / 2);
      // faint facing flare in front of the nose
      ctx.strokeStyle = hexColor(col, 0.55);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(0, -24);
      ctx.stroke();
      ctx.fillStyle = hexColor(col, 0.35);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.lineTo(12, 6); ctx.lineTo(0, 2); ctx.lineTo(-12, 6); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#fff";
      ctx.font = "7px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(danger.d.initials, danger.x, danger.y + 1);
    }
  }

  /* ========== TEAM BUILDER ========== */
  function openTeam() {
    team = [null, null, null, null, null];
    renderTeamSlots();
    renderTeamPool();
    renderTeamRates();
  }

  function renderTeamSlots() {
    const root = $("team-slots");
    if (!root) return;
    root.innerHTML = "";
    for (let i = 0; i < 5; i++) {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "team-slot" + (team[i] ? " is-fill" : "");
      slot.dataset.slot = String(i);
      if (team[i]) {
        const d = team[i];
        slot.style.setProperty("--card-accent", d.accent || "#00e5ff");
        slot.innerHTML = featureBadge(d) + "<span>" + escapeHtml(d.codename) + "</span>";
      } else {
        slot.textContent = "Slot " + (i + 1);
      }
      slot.addEventListener("click", () => { if (team[i]) { team[i] = null; refreshTeam(); } });
      slot.addEventListener("dragover", (e) => e.preventDefault());
      slot.addEventListener("drop", (e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData("text/plain");
        placeOnTeam(id, i);
      });
      root.appendChild(slot);
    }
    $("team-count").textContent = team.filter(Boolean).length + " / 5 selected";
  }

  function renderTeamPool() {
    const root = $("team-pool");
    if (!root) return;
    root.innerHTML = "";
    playables().forEach((d) => {
      const used = team.some((t) => t && t.id === d.id);
      const btn = pickCard(d);
      if (used) btn.classList.add("is-used");
      btn.draggable = true;
      btn.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", d.id); });
      bindTeamPointer(btn, d);
      btn.addEventListener("click", () => {
        if (used) {
          const ix = team.findIndex((t) => t && t.id === d.id);
          if (ix >= 0) team[ix] = null;
        } else {
          placeOnTeam(d.id);
        }
        refreshTeam();
      });
      root.appendChild(btn);
    });
  }

  function placeOnTeam(id, slot) {
    const d = byId(id);
    if (!d || d.id === "sentinels") return;
    if (team.some((t) => t && t.id === id)) return;
    let i = typeof slot === "number" ? slot : team.findIndex((t) => !t);
    if (i < 0) return;
    team[i] = d;
    cue("team-drop");
    refreshTeam();
  }

  function refreshTeam() {
    renderTeamSlots();
    renderTeamPool();
    renderTeamRates();
  }

  function renderTeamRates() {
    const members = team.filter(Boolean);
    const setBar = (id, n, val) => {
      const fill = $(id);
      const lab = $(id + "-n");
      const pct = Math.max(0, Math.min(100, Math.round(val)));
      if (lab) lab.textContent = members.length ? String(pct) : "—";
      if (!fill) return;
      fill.classList.remove("is-animating");
      fill.style.width = "0";
      fill.style.setProperty("--fill", pct + "%");
      if (!members.length) return;
      void fill.offsetWidth;
      if (reduced()) fill.style.width = pct + "%";
      else fill.classList.add("is-animating");
    };
    if (!members.length) {
      setBar("rate-offence", 0, 0);
      setBar("rate-defence", 0, 0);
      setBar("rate-support", 0, 0);
      setBar("rate-synergy", 0, 0);
      $("team-verdict").textContent = "Assemble a team to begin the analysis.";
      return;
    }
    const avg = (k) => members.reduce((s, d) => s + statsOf(d.id)[k], 0) / members.length;
    const off = avg("offence") * 10;
    const def = avg("defence") * 10;
    const sup = avg("support") * 10;
    let syn = 40;
    const ids = members.map((d) => d.id);
    links().forEach((ln) => {
      if (ids.indexOf(ln.a) >= 0 && ids.indexOf(ln.b) >= 0) {
        if (ln.type === "ally" || ln.type === "teammate") syn += 8;
        else if (ln.type === "family") syn += 6;
        else if (ln.type === "complicated") syn += 3;
        else if (ln.type === "rival") syn -= 5;
      }
    });
    if (members.some((d) => statsOf(d.id).offence >= 8) && members.some((d) => statsOf(d.id).defence >= 8) && members.some((d) => statsOf(d.id).support >= 8)) syn += 8;
    if (members.every((d) => d.affiliation === "X-Men")) syn += 6;
    if (members.filter((d) => d.category === "villain").length && members.filter((d) => d.category === "hero").length) syn -= 4;
    syn = Math.max(5, Math.min(100, syn));
    setBar("rate-offence", 0, off);
    setBar("rate-defence", 0, def);
    setBar("rate-support", 0, sup);
    setBar("rate-synergy", 0, syn);
    const peak = Math.max(off, def, sup);
    const focus = peak === off ? "offence" : peak === def ? "defence" : "support";
    let verdict = "Cerebro rates this squad as a " + focus + "-led unit";
    if (syn >= 75) verdict += ", with unusually strong internal synergy.";
    else if (syn <= 35) verdict += ", but friction inside the team may blunt the result.";
    else verdict += ", with workable coordination.";
    if (members.length < 5) verdict += " A full five would give the analysis more confidence.";
    $("team-verdict").textContent = verdict;
  }

  /* ========== HEAD TO HEAD ========== */
  function openMatch() {
    matchHero = null;
    matchVillain = null;
    renderMatchPicks();
    $("match-placeholder").hidden = false;
    $("match-placeholder").textContent = "Select both combatants to begin.";
    $("match-result").hidden = true;
    $("match-stage").classList.remove("is-scanning");
  }

  function fillMatchColumn(root, selected, other, setFn) {
    root.innerHTML = "";
    [["Heroes", "hero"], ["Adversaries", "villain"]].forEach(([label, cat]) => {
      const h = document.createElement("h4");
      h.className = "mini-head";
      h.textContent = label;
      root.appendChild(h);
      const grid = document.createElement("div");
      grid.className = "pick-grid pick-grid-compact";
      roster().filter((d) => d.category === cat).forEach((d) => {
        const btn = pickCard(d);
        if (selected && selected.id === d.id) btn.classList.add("is-on");
        if (other && other.id === d.id) {
          btn.disabled = true;
          btn.classList.add("is-disabled");
          btn.title = "Already selected in the other column";
        }
        btn.addEventListener("click", () => {
          if (other && other.id === d.id) return;
          setFn(d);
          renderMatchPicks();
          maybeRunMatch();
        });
        grid.appendChild(btn);
      });
      root.appendChild(grid);
    });
  }

  function renderMatchPicks() {
    fillMatchColumn($("match-heroes"), matchHero, matchVillain, (d) => { matchHero = d; });
    fillMatchColumn($("match-villains"), matchVillain, matchHero, (d) => { matchVillain = d; });
  }

  function matchKind(a, b) {
    const ln = links().find((l) => (l.a === a.id && l.b === b.id) || (l.a === b.id && l.b === a.id));
    const type = ln && ln.type;
    if (a.category === "hero" && b.category === "hero") {
      if (type === "teammate" || type === "ally" || type === "family") {
        return { label: "a sparring session", tone: "spar" };
      }
      if (type === "complicated") return { label: "a tense drill between uneasy teammates", tone: "spar" };
      return { label: "a training bout", tone: "spar" };
    }
    if (a.category !== "hero" && b.category !== "hero") {
      if (type === "teammate" || type === "ally") return { label: "a power struggle between uneasy allies", tone: "struggle" };
      return { label: "a power struggle", tone: "struggle" };
    }
    if (type === "complicated") return { label: "an old argument, settled only in the numbers", tone: "argument" };
    if (type === "rival") return { label: "a long rivalry", tone: "rival" };
    if (type === "family") return { label: "a painful family clash", tone: "family" };
    return { label: "a field engagement", tone: "field" };
  }

  function maybeRunMatch() {
    if (!matchHero || !matchVillain) return;
    sfxClick();
    cue("match-lock");
    $("match-placeholder").hidden = true;
    $("match-result").hidden = true;
    const stage = $("match-stage");
    const go = () => {
      stage.classList.remove("is-scanning");
      paintMatch();
      $("match-result").hidden = false;
    };
    if (reduced()) go();
    else {
      stage.classList.add("is-scanning");
      clearTimeout(matchTimer);
      matchTimer = setTimeout(go, 1100);
    }
  }

  function paintMatch() {
    const fillSide = (el, d) => {
      el.innerHTML = featureBadge(d) + "<h3>" + escapeHtml(d.codename) + "</h3><p class='id-real'>" + escapeHtml(d.realName) + "</p>";
    };
    fillSide($("match-left"), matchHero);
    fillSide($("match-right"), matchVillain);
    const hs = statsOf(matchHero.id);
    const vs = statsOf(matchVillain.id);
    const rows = [
      ["Offence", hs.offence, vs.offence],
      ["Defence", hs.defence, vs.defence],
      ["Support", hs.support, vs.support],
      ["Power index", matchHero.rating || 5, matchVillain.rating || 5],
    ];
    const box = $("match-bars");
    box.innerHTML = rows.map((r) => {
      const hPct = r[1] * 10, vPct = r[2] * 10;
      return '<div class="match-bar-row"><div class="track"><div class="fill-h" data-w="' + hPct + '"></div></div><span>' + r[0] + "</span><div class='track'><div class='fill-v' data-w='" + vPct + "'></div></div></div>";
    }).join("");
    requestAnimationFrame(() => {
      box.querySelectorAll(".match-bar-row").forEach((row) => {
        row.classList.add("is-on");
        const h = row.querySelector(".fill-h"), v = row.querySelector(".fill-v");
        h.style.width = (reduced() ? h.getAttribute("data-w") : h.getAttribute("data-w")) + "%";
        v.style.width = v.getAttribute("data-w") + "%";
      });
    });
    const threatA = threatOf(matchHero.id) === "critical" ? 2.2 : threatOf(matchHero.id) === "high" ? 1.1 : 0;
    const threatB = threatOf(matchVillain.id) === "critical" ? 2.2 : threatOf(matchVillain.id) === "high" ? 1.1 : 0;
    const hScore = hs.offence * 1.15 + hs.defence * 1.0 + hs.support * 0.35 + (matchHero.rating || 5) * 0.85 + threatA;
    const vScore = vs.offence * 1.15 + vs.defence * 1.05 + vs.support * 0.3 + (matchVillain.rating || 5) * 0.9 + threatB;
    let raw = 50 + (hScore - vScore) * 2.5;
    raw += (hash(matchHero.id + ":" + matchVillain.id) % 7) - 3;
    const prob = Math.max(8, Math.min(92, Math.round(raw)));
    const kind = matchKind(matchHero, matchVillain);
    $("match-prob").textContent = "Cerebro models this as " + kind.label + ". " + matchHero.codename + " projected success: " + prob + "%";
    const topH = hs.offence >= hs.defence && hs.offence >= hs.support ? "offence" : hs.defence >= hs.support ? "defence" : "support";
    const topV = vs.offence >= vs.defence && vs.offence >= vs.support ? "offence" : vs.defence >= vs.support ? "defence" : "support";
    let why;
    if (prob >= 62) why = "The modelling pass favours " + matchHero.codename + ". Their " + topH + " outweighs " + matchVillain.codename + "'s " + topV + " in " + kind.label + ".";
    else if (prob <= 38) why = matchVillain.codename + " holds the edge in " + kind.label + ". The " + topV + " profile is likely to blunt " + matchHero.codename + " unless the field changes.";
    else why = "This " + kind.label.replace(/^an? /, "") + " is too close to call with certainty. " + matchHero.codename + " and " + matchVillain.codename + " are evenly matched on the current indices, with only a slight lean in the numbers.";
    $("match-rationale").textContent = why + " This is a fan-site estimate, not a canonical result.";
  }

  /* ========== WORLD SCAN ========== */
  function openScan(query) {
    drawScanGrid();
    drawScanLabels();
    const input = $("scan-input");
    if (typeof query === "string" && query) {
      input.value = query;
      runScan(query);
    } else if (input.value) {
      runScan(input.value);
    } else {
      $("scan-status").textContent = "Awaiting a name.";
      $("scan-pings").innerHTML = "";
    }
    bindScanNav();
    if (input && !window.matchMedia("(pointer: coarse)").matches) input.focus();
  }

  function drawScanGrid() {
    const g = $("scan-gridlines");
    if (!g || g.childElementCount) return;
    let html = "";
    for (let x = 0; x <= 1000; x += 50) html += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="500"/>';
    for (let y = 0; y <= 500; y += 50) html += '<line x1="0" y1="' + y + '" x2="1000" y2="' + y + '"/>';
    g.innerHTML = html;
  }


  function svgEl(name, attrs) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k]));
    return el;
  }

  function estimateLabel(text, size) {
    return { w: String(text).length * (size * 0.62) + 10, h: size + 8 };
  }

  function nudgeRects(rects) {
    for (let k = 0; k < 8; k++) {
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i], b = rects[j];
          const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (ox > 1 && oy > 1) {
            const push = oy / 2 + 1;
            if (a.priority <= b.priority) { a.y -= push; b.y += push; }
            else { a.y += push; b.y -= push; }
          }
        }
      }
    }
    rects.forEach((r) => {
      r.y = Math.max(4, Math.min(500 - r.h - 2, r.y));
      r.x = Math.max(2, Math.min(998 - r.w, r.x));
    });
  }

  function drawScanLabels() {
    const geoG = $("scan-geo");
    const placeG = $("scan-places");
    if (!geoG || !placeG) return;
    geoG.innerHTML = "";
    placeG.innerHTML = "";
    const geo = global.XMEN_GEO || [];
    const places = global.XMEN_PLACES || [];
    const mapEl = $("scan-map");
    const narrow = mapEl && mapEl.clientWidth < 520;
    const rects = [];
    places.forEach((p) => {
      const box = estimateLabel(p.name, 10);
      rects.push({ id: p.id, kind: "place", x: p.x + 8, y: p.y - box.h / 2, w: box.w, h: box.h, label: p.name, cx: p.x, cy: p.y, tip: p.tip, priority: 0 });
    });
    geo.forEach((g) => {
      if (narrow && g.kind === "ocean") return;
      const size = g.kind === "continent" ? 11 : 10;
      const box = estimateLabel(g.label, size);
      rects.push({ id: g.id, kind: g.kind, x: g.x - box.w / 2, y: g.y - box.h / 2, w: box.w, h: box.h, label: g.label, cx: g.x, cy: g.y, priority: g.kind === "ocean" ? 2 : 1 });
    });
    nudgeRects(rects);
    rects.forEach((r) => {
      if (r.kind === "place") return;
      const hit = rects.some((o) => o.kind === "place" && Math.min(r.x + r.w, o.x + o.w) - Math.max(r.x, o.x) > 2 && Math.min(r.y + r.h, o.y + o.h) - Math.max(r.y, o.y) > 2);
      if (hit) r.hide = true;
    });
    rects.filter((r) => r.kind !== "place" && !r.hide).forEach((r) => {
      const t = svgEl("text", {
        x: String(r.x + r.w / 2), y: String(r.y + r.h * 0.72),
        "text-anchor": "middle",
        class: "geo-label geo-" + (r.kind === "ocean" ? "ocean" : "continent"),
      });
      t.textContent = r.label;
      geoG.appendChild(t);
    });
    const tip = $("scan-tooltip");
    const wrap = document.querySelector(".scan-map-wrap");
    rects.filter((r) => r.kind === "place").forEach((r) => {
      const g = svgEl("g", { class: "place-mark", "data-id": r.id, tabindex: "0", role: "img" });
      g.setAttribute("aria-label", r.label + ". " + r.tip);
      g.appendChild(svgEl("circle", { class: "place-dot", cx: String(r.cx), cy: String(r.cy), r: "4" }));
      g.appendChild(svgEl("rect", { class: "place-pill", x: String(r.x), y: String(r.y), width: String(r.w), height: String(r.h), rx: "6" }));
      const lab = svgEl("text", { class: "place-name", x: String(r.x + 6), y: String(r.y + r.h * 0.72) });
      lab.textContent = r.label;
      g.appendChild(lab);
      const show = () => {
        if (!tip || !wrap) return;
        const map = $("scan-map");
        const box = map.getBoundingClientRect();
        const wr = wrap.getBoundingClientRect();
        tip.hidden = false;
        tip.textContent = r.label + " — " + r.tip;
        tip.style.left = (box.left + (r.cx / 1000) * box.width - wr.left) + "px";
        tip.style.top = (box.top + (r.cy / 500) * box.height - wr.top) + "px";
      };
      const hide = () => { if (tip) tip.hidden = true; };
      g.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") show(); });
      g.addEventListener("pointerleave", (e) => { if (e.pointerType !== "touch") hide(); });
      g.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (tip && !tip.hidden && tip.textContent.indexOf(r.label) === 0) hide();
        else show();
      });
      g.addEventListener("focus", show);
      g.addEventListener("blur", hide);
      placeG.appendChild(g);
    });
  }

  function runScan(q) {
    const query = String(q || "").trim().toLowerCase();
    const hits = roster().filter((d) => {
      if (!query) return false;
      return d.codename.toLowerCase().indexOf(query) >= 0 || d.realName.toLowerCase().indexOf(query) >= 0;
    });
    const layer = $("scan-pings");
    layer.innerHTML = "";
    if (!hits.length) {
      $("scan-status").textContent = query ? "No signature locked for “" + query + "”." : "Awaiting a name.";
      return;
    }
    $("scan-status").textContent = "Sweeping… " + hits.length + " signature" + (hits.length === 1 ? "" : "s") + " on the array.";
    const place = () => {
      hits.forEach((d) => {
        const loc = locOf(d.id);
        if (!loc) return;
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("tabindex", "0");
        g.setAttribute("role", "button");
        g.setAttribute("aria-label", d.codename + " at " + loc.name);
        g.style.cursor = "pointer";
        const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        ring.setAttribute("cx", loc.x);
        ring.setAttribute("cy", loc.y);
        ring.setAttribute("r", "8");
        ring.setAttribute("class", "scan-ping-ring" + (reduced() ? "" : " is-animating"));
        const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        dot.setAttribute("cx", loc.x);
        dot.setAttribute("cy", loc.y);
        dot.setAttribute("r", "5");
        dot.setAttribute("class", "scan-ping");
        const locName = loc.name || d.codename;
        const lw = locName.length * 6.4 + 12;
        const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        bg.setAttribute("class", "ping-label-bg");
        bg.setAttribute("x", loc.x + 8);
        bg.setAttribute("y", loc.y - 22);
        bg.setAttribute("width", lw);
        bg.setAttribute("height", 16);
        bg.setAttribute("rx", 6);
        const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
        label.setAttribute("class", "ping-label");
        label.setAttribute("x", loc.x + 14);
        label.setAttribute("y", loc.y - 10);
        label.textContent = locName;
        g.appendChild(ring);
        g.appendChild(dot);
        g.appendChild(bg);
        g.appendChild(label);
        const open = () => openFile(d.id, g);
        g.addEventListener("click", open);
        g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
        layer.appendChild(g);
      });
      const first = locOf(hits[0].id);
      $("scan-status").textContent = hits[0].codename + " — " + (first ? first.name + " · " + first.region : "location estimated") + (hits.length > 1 ? " · and " + (hits.length - 1) + " more" : "");
      cue("scan-ping");
    };
    if (reduced()) place();
    else setTimeout(place, 700);
  }

  /* ========== RELATIONSHIP WEB ========== */
  const WORLD_W = 1100;
  const WORLD_H = 720;
  const LINK_META = {
    ally: { color: "#5ad0ff", dash: [], name: "Ally" },
    teammate: { color: "#7fe0c8", dash: [], name: "Teammate" },
    family: { color: "#d4af37", dash: [], name: "Family" },
    rival: { color: "#ff4d4d", dash: [7, 6], name: "Rival" },
    complicated: { color: "#c264ff", dash: [2.5, 4.5], name: "Complicated" },
  };
  const HERO_ORDER = [
    "professor-x", "cyclops", "jean-grey",
    "storm", "wolverine", "beast",
    "rogue", "gambit", "nightcrawler",
    "kitty-pryde", "iceman", "jubilee",
  ];
  const VILLAIN_ORDER = [
    "magneto", "mystique",
    "sabretooth", "juggernaut",
    "emma-frost", "mister-sinister",
    "apocalypse", "sentinels",
  ];

  function defaultFilters() {
    return { ally: true, teammate: true, family: true, rival: true, complicated: true };
  }

  function sortKnown(list, order) {
    const rank = {};
    order.forEach((id, i) => { rank[id] = i; });
    return list.slice().sort((a, b) => (rank[a.id] ?? 99) - (rank[b.id] ?? 99));
  }

  function seedWebLayout(nodes) {
    const heroes = sortKnown(nodes.filter((n) => n.d.category === "hero").map((n) => n.d), HERO_ORDER);
    const villains = sortKnown(nodes.filter((n) => n.d.category !== "hero").map((n) => n.d), VILLAIN_ORDER);
    const placeGrid = (people, x0, x1, cols) => {
      const rows = Math.ceil(people.length / cols) || 1;
      const dx = cols === 1 ? 0 : (x1 - x0) / (cols - 1);
      const y0 = 108;
      const y1 = WORLD_H - 90;
      const dy = rows === 1 ? 0 : (y1 - y0) / (rows - 1);
      people.forEach((d, i) => {
        const node = nodes.find((n) => n.d.id === d.id);
        if (!node) return;
        const col = i % cols;
        const row = Math.floor(i / cols);
        node.homeX = x0 + col * dx;
        node.homeY = y0 + row * dy;
        node.x = node.homeX;
        node.y = node.homeY;
        node.tx = node.homeX;
        node.ty = node.homeY;
      });
    };
    placeGrid(heroes, 168, 500, 3);
    placeGrid(villains, 760, 980, 2);
    nodes.forEach((n) => {
      if (n.homeX == null) {
        n.homeX = WORLD_W / 2;
        n.homeY = WORLD_H / 2;
        n.x = n.homeX; n.y = n.homeY;
        n.tx = n.homeX; n.ty = n.homeY;
      }
    });
  }

  function layoutOverview(st) {
    st.nodes.forEach((n) => {
      n.tx = n.homeX;
      n.ty = n.homeY;
    });
  }

  function layoutFocus(st, focus) {
    const linksOf = visibleEdges(st).filter((e) => e.a === focus || e.b === focus);
    const used = {};
    const neighbours = [];
    linksOf.forEach((e) => {
      const other = e.a === focus ? e.b : e.a;
      if (used[other.d.id]) return;
      used[other.d.id] = 1;
      neighbours.push({ node: other, type: e.type, label: e.label });
    });
    const order = ["teammate", "ally", "family", "complicated", "rival"];
    neighbours.sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || a.node.d.codename.localeCompare(b.node.d.codename));
    focus.tx = WORLD_W / 2;
    focus.ty = WORLD_H / 2;
    const n = neighbours.length;
    const radius = n <= 1 ? 0 : Math.min(250, 150 + n * 12);
    neighbours.forEach((item, i) => {
      const ang = -Math.PI / 2 + (i / n) * Math.PI * 2 + (n === 2 ? Math.PI / 8 : 0);
      item.node.tx = focus.tx + Math.cos(ang) * radius;
      item.node.ty = focus.ty + Math.sin(ang) * radius;
      item.node.ringAng = ang;
    });
    const rest = st.nodes.filter((node) => node !== focus && !used[node.d.id]);
    rest.forEach((node, i) => {
      const ang = -Math.PI / 2 + (i / Math.max(1, rest.length)) * Math.PI * 2;
      node.tx = focus.tx + Math.cos(ang) * 330;
      node.ty = focus.ty + Math.sin(ang) * 250;
      node.ringAng = ang;
    });
  }

  function visibleEdges(st) {
    return st.edges.filter((e) => st.filters[e.type] !== false);
  }

  function edgeBetween(st, a, b) {
    return visibleEdges(st).find((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
  }

  function connectedIds(st, node) {
    const ids = {};
    if (!node) return ids;
    visibleEdges(st).forEach((e) => {
      if (e.a === node || e.b === node) {
        ids[e.a.d.id] = 1;
        ids[e.b.d.id] = 1;
      }
    });
    return ids;
  }

  function openWeb() {
    const canvas = $("web-canvas");
    if (!canvas) return;
    leaveWeb();
    const ctx = canvas.getContext("2d");
    const nodes = roster().map((d) => ({
      d, x: 0, y: 0, tx: 0, ty: 0, homeX: 0, homeY: 0, ringAng: 0,
    }));
    seedWebLayout(nodes);
    const edges = links().map((ln, i) => ({
      a: nodes.find((n) => n.d.id === ln.a),
      b: nodes.find((n) => n.d.id === ln.b),
      type: ln.type,
      label: ln.label,
      bow: ((i * 13) % 9) - 4,
    })).filter((e) => e.a && e.b);
    webState = {
      canvas, ctx, nodes, edges,
      hover: null, focus: null,
      filters: webFilters,
      cam: { x: WORLD_W / 2, y: WORLD_H / 2, k: 1 },
      cssW: 1100, cssH: 720, dpr: 1,
      raf: 0, running: true, anim: 0,
      pointers: new Map(),
      panning: false, moved: false,
      ro: null, userCam: false,
    };
    // If filters were preserved from a previous visit, keep button state in sync.
    syncWebLegend();
    sizeWebCanvas(webState, true);
    bindWebCanvas(true);
    if (webState.ro) webState.ro.disconnect();
    if (typeof ResizeObserver !== "undefined") {
      webState.ro = new ResizeObserver(() => {
        if (!webState) return;
        sizeWebCanvas(webState, !webState.userCam);
        drawWeb(webState);
      });
      webState.ro.observe(canvas.parentElement || canvas);
    }
    window.addEventListener("keydown", onWebKey);
    window.addEventListener("resize", onWebResize);
    setWebFocus(null, true);
    drawWeb(webState);
  }

  function onWebResize() {
    if (!webState) return;
    sizeWebCanvas(webState, !webState.userCam);
    drawWeb(webState);
  }

  function leaveWeb() {
    if (!webState) return;
    if (webState.raf) cancelAnimationFrame(webState.raf);
    webState.running = false;
    bindWebCanvas(false);
    window.removeEventListener("keydown", onWebKey);
    window.removeEventListener("resize", onWebResize);
    if (webState.ro) webState.ro.disconnect();
    webState = null;
    const layout = $("web-layout");
    if (layout) layout.classList.remove("is-focus");
    const panel = $("web-panel");
    if (panel) panel.hidden = true;
    ["web-clear-focus"].forEach((id) => { if ($(id)) $(id).hidden = true; });
  }

  function sizeWebCanvas(st, fit) {
    const canvas = st.canvas;
    const wrap = canvas.parentElement || canvas;
    const cssW = Math.max(280, Math.floor(wrap.clientWidth || canvas.clientWidth || 1100));
    const vh = window.innerHeight || 800;
    const maxH = Math.max(340, Math.floor(vh * (window.innerWidth < 800 ? 0.52 : 0.62)));
    const cssH = Math.max(340, Math.min(maxH, Math.round(cssW * 0.66)));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    st.cssW = cssW;
    st.cssH = cssH;
    st.dpr = dpr;
    if (fit) fitWebCamera(st);
  }

  function fitWebCanvasScale(st) {
    const pad = 36;
    return Math.min((st.cssW - pad * 2) / WORLD_W, (st.cssH - pad * 2) / WORLD_H);
  }

  function fitWebCamera(st) {
    st.cam.x = WORLD_W / 2;
    st.cam.y = WORLD_H / 2;
    st.cam.k = Math.max(0.35, fitWebCanvasScale(st));
    st.userCam = false;
  }

  function worldToScreen(st, x, y) {
    return {
      x: (x - st.cam.x) * st.cam.k + st.cssW / 2,
      y: (y - st.cam.y) * st.cam.k + st.cssH / 2,
    };
  }

  function screenToWorld(st, sx, sy) {
    return {
      x: (sx - st.cssW / 2) / st.cam.k + st.cam.x,
      y: (sy - st.cssH / 2) / st.cam.k + st.cam.y,
    };
  }

  function canvasPoint(canvas, e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }

  function eventCssPoint(canvas, e) {
    const r = canvas.getBoundingClientRect();
    const src = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
    return { x: src.clientX - r.left, y: src.clientY - r.top };
  }

  function hitNode(st, cssX, cssY) {
    const pad = window.matchMedia("(pointer: coarse)").matches ? 30 : 22;
    let best = null, bestD = pad;
    st.nodes.forEach((n) => {
      const p = worldToScreen(st, n.x, n.y);
      const d = Math.hypot(p.x - cssX, p.y - cssY);
      if (d < bestD) { best = n; bestD = d; }
    });
    if (best) return best;
    const pills = st.pills || [];
    for (let i = pills.length - 1; i >= 0; i--) {
      const p = pills[i];
      if (cssX >= p.bx && cssX <= p.bx + p.pw && cssY >= p.by && cssY <= p.by + p.ph) return p.n;
    }
    return null;
  }

  function bindWebCanvas(on) {
    const canvas = $("web-canvas");
    if (!canvas) return;
    const fn = on ? "addEventListener" : "removeEventListener";
    canvas[fn]("pointerdown", onWebPointerDown);
    canvas[fn]("pointermove", onWebPointerMove);
    canvas[fn]("pointerup", onWebPointerUp);
    canvas[fn]("pointercancel", onWebPointerUp);
    canvas[fn]("pointerleave", onWebPointerLeave);
    canvas[fn]("wheel", onWebWheel, { passive: false });
    canvas[fn]("dblclick", onWebDblClick);
    canvas[fn]("contextmenu", onWebContext);
  }

  function onWebContext(e) { e.preventDefault(); }

  function onWebKey(e) {
    if (!webState) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const modal = $("modal");
    if (modal && !modal.hidden) return;
    if (e.key === "Escape") {
      if (webState.focus) {
        e.preventDefault();
        setWebFocus(null);
      }
      return;
    }
    if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomWeb(webState, 1.12, webState.cssW / 2, webState.cssH / 2); }
    if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomWeb(webState, 1 / 1.12, webState.cssW / 2, webState.cssH / 2); }
    const step = 40 / webState.cam.k;
    if (e.key === "ArrowLeft") { webState.cam.x -= step; webState.userCam = true; drawWeb(webState); }
    if (e.key === "ArrowRight") { webState.cam.x += step; webState.userCam = true; drawWeb(webState); }
    if (e.key === "ArrowUp") { webState.cam.y -= step; webState.userCam = true; drawWeb(webState); }
    if (e.key === "ArrowDown") { webState.cam.y += step; webState.userCam = true; drawWeb(webState); }
  }

  function zoomWeb(st, factor, cssX, cssY) {
    const before = screenToWorld(st, cssX, cssY);
    st.cam.k = Math.max(0.35, Math.min(3.2, st.cam.k * factor));
    st.cam.x = before.x - (cssX - st.cssW / 2) / st.cam.k;
    st.cam.y = before.y - (cssY - st.cssH / 2) / st.cam.k;
    st.userCam = true;
    drawWeb(st);
  }

  function onWebWheel(e) {
    if (!webState) return;
    e.preventDefault();
    const p = eventCssPoint(webState.canvas, e);
    const factor = e.deltaY > 0 ? 0.9 : 1.11;
    zoomWeb(webState, factor, p.x, p.y);
  }

  function onWebPointerDown(e) {
    if (!webState) return;
    webState.canvas.setPointerCapture(e.pointerId);
    const p = eventCssPoint(webState.canvas, e);
    webState.pointers.set(e.pointerId, { x: p.x, y: p.y, t: performance.now() });
    webState.moved = false;
    webState.panning = false;
    webState.pinch0 = null;
    if (webState.pointers.size === 2) {
      const pts = Array.from(webState.pointers.values());
      webState.pinch0 = {
        dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
        k: webState.cam.k,
        camX: webState.cam.x,
        camY: webState.cam.y,
      };
    }
    webState.canvas.classList.add("is-grabbing");
  }

  function onWebPointerMove(e) {
    if (!webState) return;
    const p = eventCssPoint(webState.canvas, e);
    const prev = webState.pointers.get(e.pointerId);
    if (prev && webState.pointers.size === 1 && !webState.pinch0) {
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      if (Math.hypot(dx, dy) > 4) webState.moved = true;
      if (webState.moved && e.buttons) {
        webState.panning = true;
        webState.userCam = true;
        webState.cam.x -= dx / webState.cam.k;
        webState.cam.y -= dy / webState.cam.k;
        drawWeb(webState);
      }
      webState.pointers.set(e.pointerId, { x: p.x, y: p.y, t: prev.t });
    } else if (webState.pointers.has(e.pointerId)) {
      webState.pointers.set(e.pointerId, { x: p.x, y: p.y, t: prev ? prev.t : performance.now() });
    }
    if (webState.pointers.size >= 2 && webState.pinch0) {
      const pts = Array.from(webState.pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const factor = dist / webState.pinch0.dist;
      const before = {
        x: (webState.pinch0.midX - webState.cssW / 2) / webState.pinch0.k + webState.pinch0.camX,
        y: (webState.pinch0.midY - webState.cssH / 2) / webState.pinch0.k + webState.pinch0.camY,
      };
      webState.cam.k = Math.max(0.35, Math.min(3.2, webState.pinch0.k * factor));
      webState.cam.x = before.x - (midX - webState.cssW / 2) / webState.cam.k;
      webState.cam.y = before.y - (midY - webState.cssH / 2) / webState.cam.k;
      webState.userCam = true;
      webState.moved = true;
      drawWeb(webState);
      return;
    }
    if (!e.buttons) {
      webState.hover = hitNode(webState, p.x, p.y);
      webState.canvas.classList.toggle("is-over-node", !!webState.hover);
      drawWeb(webState);
    }
  }

  function onWebPointerUp(e) {
    if (!webState) return;
    const p = eventCssPoint(webState.canvas, e);
    const was = webState.pointers.get(e.pointerId);
    webState.pointers.delete(e.pointerId);
    if (webState.pointers.size < 2) webState.pinch0 = null;
    if (webState.pointers.size === 0) webState.canvas.classList.remove("is-grabbing");
    if (webState.moved || webState.panning) {
      if (webState.pointers.size === 0) { webState.panning = false; webState.moved = false; }
      return;
    }
    const node = hitNode(webState, p.x, p.y);
    if (node) {
      if (webState.focus === node) {
        // second tap on the focused node opens the file
        openFile(node.d.id, webState.canvas);
      } else {
        sfxClick();
        setWebFocus(node);
      }
    } else if (webState.focus && !webState.moved) {
      setWebFocus(null);
    }
  }

  function onWebPointerLeave() {
    if (!webState) return;
    if (webState.pointers.size === 0) {
      webState.hover = null;
      webState.canvas.classList.remove("is-over-node", "is-grabbing");
      drawWeb(webState);
    }
  }

  function onWebDblClick(e) {
    if (!webState) return;
    const p = eventCssPoint(webState.canvas, e);
    const node = hitNode(webState, p.x, p.y);
    if (node) {
      e.preventDefault();
      openFile(node.d.id, webState.canvas);
    }
  }

  function setWebFocus(node, instant) {
    if (!webState) return;
    webState.focus = node || null;
    if (node) layoutFocus(webState, node);
    else layoutOverview(webState);
    const layout = $("web-layout");
    if (layout) layout.classList.toggle("is-focus", !!node);
    const panel = $("web-panel");
    if (panel) panel.hidden = !node;
    ["web-clear-focus"].forEach((id) => { if ($(id)) $(id).hidden = !node; });
    renderWebPanel();
    if (instant || reduced()) {
      webState.nodes.forEach((n) => { n.x = n.tx; n.y = n.ty; });
      webState.anim = 0;
      if (node) {
        webState.cam.x = node.x;
        webState.cam.y = node.y;
        webState.cam.k = Math.max(webState.cam.k, Math.min(1.35, fitWebCanvasScale(webState) * 1.35));
      } else if (!webState.userCam) {
        fitWebCamera(webState);
      }
      drawWeb(webState);
    } else {
      webState.anim = 1;
      kickWebAnim();
    }
  }

  function kickWebAnim() {
    if (!webState || webState.raf) return;
    const step = () => {
      if (!webState) return;
      let moving = false;
      webState.nodes.forEach((n) => {
        const dx = n.tx - n.x, dy = n.ty - n.y;
        if (Math.hypot(dx, dy) > 0.6) {
          n.x += dx * 0.22;
          n.y += dy * 0.22;
          moving = true;
        } else { n.x = n.tx; n.y = n.ty; }
      });
      if (webState.focus) {
        webState.cam.x += (webState.focus.x - webState.cam.x) * 0.16;
        webState.cam.y += (webState.focus.y - webState.cam.y) * 0.16;
      }
      drawWeb(webState);
      if (moving) webState.raf = requestAnimationFrame(step);
      else { webState.raf = 0; webState.anim = 0; }
    };
    webState.raf = requestAnimationFrame(step);
  }

  function renderWebPanel() {
    const st = webState;
    const nameEl = $("web-focus-name");
    const metaEl = $("web-focus-meta");
    const list = $("web-focus-links");
    if (!nameEl || !metaEl || !list) return;
    list.innerHTML = "";
    if (!st || !st.focus) {
      nameEl.textContent = "";
      metaEl.textContent = "";
      return;
    }
    const d = st.focus.d;
    nameEl.textContent = d.codename;
    const side = d.category === "hero" ? "Hero" : "Adversary";
    metaEl.textContent = side + (d.realName ? " · " + d.realName : "");
    const conns = visibleEdges(st).filter((e) => e.a === st.focus || e.b === st.focus)
      .map((e) => {
        const other = e.a === st.focus ? e.b : e.a;
        return { other, type: e.type, label: e.label };
      })
      .sort((a, b) => a.other.d.codename.localeCompare(b.other.d.codename));
    if (!conns.length) {
      const li = document.createElement("li");
      li.textContent = "No visible ties with the current filters.";
      li.style.color = "var(--muted)";
      list.appendChild(li);
      return;
    }
    conns.forEach((c) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "web-conn";
      const meta = LINK_META[c.type] || { color: "#888", name: c.type };
      btn.innerHTML = "<span class='web-conn-top'><span>" + escapeHtml(c.other.d.codename) + "</span><span class='web-conn-type' style='color:" + meta.color + "'>" + escapeHtml(meta.name) + "</span></span><span class='web-conn-label'>" + escapeHtml(c.label) + "</span>";
      hookHover(btn);
      btn.addEventListener("click", () => { sfxClick(); setWebFocus(c.other); });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function toggleWebFilter(type) {
    if (!LINK_META[type]) return;
    webFilters[type] = !webFilters[type];
    const anyOn = Object.keys(LINK_META).some((k) => webFilters[k]);
    if (!anyOn) webFilters[type] = true;
    if (webState) webState.filters = webFilters;
    syncWebLegend();
    sfxClick();
    if (webState && webState.nodes && webState.nodes.length) {
      if (webState.focus) layoutFocus(webState, webState.focus);
      renderWebPanel();
      if (reduced() || !webState.focus) {
        if (webState.focus) webState.nodes.forEach((n) => { n.x = n.tx; n.y = n.ty; });
        drawWeb(webState);
      } else kickWebAnim();
    }
  }

  function syncWebLegend() {
    const filters = webFilters;
    document.querySelectorAll("#web-legend [data-type]").forEach((btn) => {
      const t = btn.getAttribute("data-type");
      const on = !!filters[t];
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function resetWebView() {
    if (!webState || !webState.nodes || !webState.nodes.length) return;
    sfxClick();
    webFilters = defaultFilters();
    webState.filters = webFilters;
    syncWebLegend();
    webState.userCam = false;
    setWebFocus(null);
    fitWebCamera(webState);
    drawWeb(webState);
  }

  function curveFor(e) {
    const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y;
    const len = Math.hypot(dx, dy) || 1;
    const base = (e.bow || 0) * 10;
    // Cross-cluster (hero/villain) edges bow through the centre gap so they fan instead of stacking.
    const cross = e.a.d.category !== e.b.d.category;
    const mag = (cross ? 36 : 16) + Math.abs(base) + len * 0.04;
    const sign = (base >= 0 ? 1 : -1) * (cross && e.a.y + e.b.y > WORLD_H ? -1 : 1);
    return sign * Math.min(110, mag);
  }

  function drawWeb(st) {
    const ctx = st.ctx;
    const w = st.cssW, h = st.cssH;
    ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // faint cluster captions in overview
    if (!st.focus) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = "#7fe0c8";
      ctx.font = "12px Orbitron, sans-serif";
      ctx.textAlign = "center";
      ctx.letterSpacing = "0.2em";
      const left = worldToScreen(st, 334, 36);
      const right = worldToScreen(st, 870, 36);
      ctx.fillText("HEROES", left.x, left.y);
      ctx.fillStyle = "#ff8a8a";
      ctx.fillText("ADVERSARIES", right.x, right.y);
      ctx.restore();
    }

    const hover = st.hover;
    const focus = st.focus;
    const activeRoot = focus || hover;
    const connected = connectedIds(st, activeRoot);
    const vis = visibleEdges(st);

    // Draw faded edges first, then active ones, to keep the useful lines on top.
    const faded = [];
    const active = [];
    vis.forEach((e) => {
      const isActive = !activeRoot || e.a === activeRoot || e.b === activeRoot;
      (isActive ? active : faded).push(e);
    });

    const strokeEdge = (e, isActive) => {
      const a = worldToScreen(st, e.a.x, e.a.y);
      const b = worldToScreen(st, e.b.x, e.b.y);
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const bow = curveFor(e) * st.cam.k;
      const mx = (a.x + b.x) / 2 + nx * bow;
      const my = (a.y + b.y) / 2 + ny * bow;
      const meta = LINK_META[e.type] || { color: "#888", dash: [] };
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = isActive ? 1.85 : 1;
      ctx.globalAlpha = isActive ? (focus ? 0.95 : 0.72) : (focus ? 0.07 : 0.16);
      ctx.setLineDash(meta.dash);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.setLineDash([]);
      return { mx, my, isActive, e };
    };

    faded.forEach((e) => strokeEdge(e, false));
    const drawnActive = active.map((e) => strokeEdge(e, true));
    ctx.globalAlpha = 1;

    // Node pass
    const pills = [];
    st.nodes.forEach((n) => {
      const p = worldToScreen(st, n.x, n.y);
      const on = !activeRoot || n === activeRoot || connected[n.d.id];
      const isFocus = n === focus;
      const isHover = n === hover;
      ctx.globalAlpha = on ? 1 : (focus ? 0.16 : 0.28);
      const r = (isFocus ? 20 : isHover ? 16 : 13);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = "#071018";
      ctx.fill();
      ctx.lineWidth = isFocus ? 2.4 : 1.7;
      ctx.strokeStyle = n.d.accent || "#00e5ff";
      if (isFocus || isHover) {
        ctx.shadowColor = n.d.accent || "#00e5ff";
        ctx.shadowBlur = 14;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#e8f4ff";
      ctx.font = (isFocus ? "9px" : "8px") + " Orbitron, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(n.d.initials, p.x, p.y);

      // Name pill — in focus mode, only the selected node and its ties get labels
      // so faded names cannot sit on top of the useful ones.
      if (focus && !on) return;
      const label = n.d.codename;
      ctx.font = "11px Share Tech Mono, monospace";
      const tw = ctx.measureText(label).width;
      const padX = 7, ph = 18;
      const pw = tw + padX * 2;
      let lx, ly, align = "center";
      if (focus && n !== focus && on && n.ringAng != null) {
        const outward = 26;
        lx = p.x + Math.cos(n.ringAng) * (r + outward);
        ly = p.y + Math.sin(n.ringAng) * (r + outward);
        if (Math.cos(n.ringAng) > 0.35) align = "left";
        else if (Math.cos(n.ringAng) < -0.35) align = "right";
      } else {
        lx = p.x;
        ly = p.y + r + 14;
        align = "center";
      }
      let bx = align === "left" ? lx : align === "right" ? lx - pw : lx - pw / 2;
      let by = ly - ph / 2;
      pills.push({ n, on, bx, by, pw, ph, lx, ly, align, label, isFocus, isHover });
    });

    // Resolve remaining pill overlaps with a short vertical nudge (overview labels only).
    if (!focus) {
      for (let k = 0; k < 6; k++) {
        for (let i = 0; i < pills.length; i++) {
          for (let j = i + 1; j < pills.length; j++) {
            const a = pills[i], b = pills[j];
            const overlapX = Math.min(a.bx + a.pw, b.bx + b.pw) - Math.max(a.bx, b.bx);
            const overlapY = Math.min(a.by + a.ph, b.by + b.ph) - Math.max(a.by, b.by);
            if (overlapX > 2 && overlapY > 2) {
              const push = overlapY / 2 + 1;
              if (a.by <= b.by) { a.by -= push; b.by += push; }
              else { a.by += push; b.by -= push; }
            }
          }
        }
      }
    }

    st.pills = pills;

    pills.forEach((p) => {
      ctx.globalAlpha = p.on ? 0.96 : (focus ? 0.14 : 0.3);
      roundPill(ctx, p.bx, p.by, p.pw, p.ph, 9);
      ctx.fillStyle = p.isFocus ? "rgba(0, 30, 42, 0.96)" : "rgba(4, 12, 18, 0.92)";
      ctx.fill();
      ctx.strokeStyle = p.isFocus || p.isHover ? (p.n.d.accent || "#00e5ff") : "rgba(0, 229, 255, 0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#e8f4ff";
      ctx.font = "11px Share Tech Mono, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(p.label, p.bx + 7, p.by + p.ph / 2);
    });

    // Edge wording only for the focused (or hovered) ties, placed at the curve apex
    // and nudged apart so two labels never sit on top of each other.
    const captions = [];
    if (activeRoot) {
      drawnActive.forEach((item) => {
        captions.push({
          text: item.e.label,
          x: item.mx,
          y: item.my,
          color: (LINK_META[item.e.type] || {}).color || "#9ad8ea",
        });
      });
      for (let k = 0; k < 5; k++) {
        for (let i = 0; i < captions.length; i++) {
          for (let j = i + 1; j < captions.length; j++) {
            const a = captions[i], b = captions[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 26) {
              const push = (26 - d) / 2;
              a.y -= push; b.y += push;
            }
          }
        }
      }
      // In focus mode the wording lives in the side panel; only show on-canvas captions when hovering in overview.
      if (!focus && hover) {
        captions.forEach((c) => {
          ctx.font = "10px Share Tech Mono, monospace";
          const tw = ctx.measureText(c.text).width;
          const pw = tw + 12, ph = 16;
          const bx = c.x - pw / 2, by = c.y - ph - 2;
          ctx.globalAlpha = 0.94;
          roundPill(ctx, bx, by, pw, ph, 8);
          ctx.fillStyle = "rgba(4, 12, 18, 0.94)";
          ctx.fill();
          ctx.strokeStyle = c.color;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = "#e8f4ff";
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(c.text, bx + 6, by + ph / 2);
        });
      }
    }
    ctx.globalAlpha = 1;
  }

  function roundPill(ctx, x, y, w, h, r) {
    const rr = Math.min(r, h / 2, w / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }


  /* ========== QUIZ ========== */
  function openQuiz() {
    quiz = { i: 0, scores: {} };
    $("quiz-card").hidden = false;
    $("quiz-result").hidden = true;
    renderQuiz();
  }

  function renderQuiz() {
    const item = QUIZ[quiz.i];
    $("quiz-progress").textContent = "Question " + (quiz.i + 1) + " / " + QUIZ.length;
    $("quiz-question").textContent = item.q;
    const box = $("quiz-options");
    box.innerHTML = "";
    item.a.forEach((opt, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = opt.t;
      hookHover(b);
      b.addEventListener("click", () => answerQuiz(opt));
      box.appendChild(b);
    });
  }

  function answerQuiz(opt) {
    cue("quiz-tick");
    Object.keys(opt.s).forEach((id) => { quiz.scores[id] = (quiz.scores[id] || 0) + opt.s[id]; });
    quiz.i += 1;
    if (quiz.i >= QUIZ.length) finishQuiz();
    else renderQuiz();
  }

  function finishQuiz() {
    const heroes = roster().filter((d) => d.category === "hero");
    let best = heroes[0], bestS = -1;
    heroes.forEach((d) => {
      const s = quiz.scores[d.id] || 0;
      if (s > bestS) { bestS = s; best = d; }
    });
    quiz.winner = best;
    $("quiz-card").hidden = true;
    $("quiz-result").hidden = false;
    $("quiz-progress").textContent = "Result";
    const qb = $("quiz-badge");
    qb.style.setProperty("--card-accent", best.accent || "#00e5ff");
    if (best.portrait) {
      qb.classList.add("has-portrait");
      qb.style.setProperty("--portrait-pos", best.portraitPos || "center 20%");
      qb.innerHTML = '<img src="' + best.portrait + '" alt="">';
    } else {
      qb.classList.remove("has-portrait");
      qb.innerHTML = '<span id="quiz-initials">' + best.initials + "</span>";
    }
    $("quiz-name").textContent = best.codename;
    $("quiz-real").textContent = best.realName;
    $("quiz-blurb").textContent = "Cerebro's reading of your answers lands closest to " + best.codename + ". " + best.bio.split(".")[0] + ".";
    if (global.CerebroAudio) {
      global.CerebroAudio.playPower(best.effect);
      global.CerebroAudio.speakName(best.codename);
    }
    if (global.CerebroFX && $("fx-stage") && !$("modal").hidden === false) {
      /* play a local burst on the result badge area by opening no modal; hook FX stage only if we temporarily use it */
    }
    // Reuse the global fx stage without opening a dossier: briefly show it over the quiz
    const stage = $("fx-stage");
    const modal = $("modal");
    if (stage && global.CerebroFX && (modal.hidden || modal.hasAttribute("hidden"))) {
      stage.classList.add("fx-stage");
      // attach a local overlay in the quiz result if needed — play on a temporary full-screen? skip if modal closed, use a dedicated node
    }
    playQuizFx(best);
  }

  function playQuizFx(d) {
    let host = $("quiz-fx");
    if (!host) {
      host = document.createElement("div");
      host.id = "quiz-fx";
      host.className = "fx-stage";
      host.style.position = "fixed";
      host.setAttribute("aria-hidden", "true");
      document.body.appendChild(host);
    }
    host.hidden = false;
    if (global.CerebroFX) global.CerebroFX.play(host, d.effect);
    setTimeout(() => { if (global.CerebroFX) global.CerebroFX.stop(host); host.hidden = true; }, 2200);
  }

  /* ========== CLASSIFIED ========== */
  function showClassifiedButton() {
    const btn = $("hub-classified");
    if (btn) {
      btn.hidden = false;
      hookHover(btn);
    }
  }

  function unlockClassified(silent) {
    if (global.CerebroSecrets) return global.CerebroSecrets.unlock("omega", { silent: !!silent });
    const already = isClassifiedUnlocked();
    persistClassified();
    showClassifiedButton();
    if (!silent) {
      cue("unlock-glitch");
      if (global.CerebroAudio) global.CerebroAudio.speakName("Classified file");
    }
    if (global.CerebroApp && global.CerebroApp.showView) global.CerebroApp.showView("classified");
    else open("classified");
    return !already;
  }

  function openClassified(opts) {
    if (global.CerebroSecrets) {
      if (opts && opts.id) global.CerebroSecrets.openFile(opts.id);
      else global.CerebroSecrets.openCurrentOrArchive();
      return;
    }
    const pre = $("classified-text");
    const panel = $("classified-panel");
    if (!pre || !panel) return;
    pre.textContent = CLASSIFIED_LOG;
  }

  /* ========== THREAT ========== */
  function threatAlert(d) {
    if (!d || d.category !== "villain") return;
    const level = threatOf(d.id);
    if (level !== "high" && level !== "critical") return;
    const el = $("threat-alert");
    const banner = $("threat-banner");
    if (!el || !banner) return;
    banner.textContent = "Threat level: " + level;
    el.hidden = false;
    const flash = el.querySelector(".threat-flash");
    if (flash) flash.style.display = reduced() ? "none" : "";
    if (!reduced()) cue("siren");
    clearTimeout(threatTimer);
    threatTimer = setTimeout(() => { el.hidden = true; }, 2400);
  }

  /* ========== ROUTER ========== */
  function leave() {
    leaveDanger();
    leaveWeb();
    if (global.CerebroHex) global.CerebroHex.leave();
    clearTimeout(matchTimer);
    current = null;
    const qfx = $("quiz-fx");
    if (qfx && global.CerebroFX) { global.CerebroFX.stop(qfx); qfx.hidden = true; }
  }

  function open(name, opts) {
    leave();
    current = name;
    if (name === "danger") { dangerBestLabel(); renderDangerPicker(); $("danger-select").hidden = false; $("danger-play").hidden = true; }
    if (name === "team") openTeam();
    if (name === "match") openMatch();
    if (name === "scan") openScan(opts && opts.query);
    if (name === "web") openWeb();
    if (name === "quiz") openQuiz();
    if (name === "hex") { if (global.CerebroHex) global.CerebroHex.open(); }
    if (name === "archive") { if (global.CerebroSecrets) global.CerebroSecrets.openArchive(); }
    if (name === "classified") openClassified(opts || {});
  }

  /* Konami + emblem taps */
  function onKonami(e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    let key = e.key;
    if (key.length === 1) key = key.toLowerCase();
    konami.push(key);
    if (konami.length > KONAMI.length) konami.shift();
    if (KONAMI.every((k, i) => konami[i] === k)) {
      konami = [];
      if (global.CerebroSecrets) global.CerebroSecrets.unlock("omega");
      else unlockClassified();
    }
  }

  function onEmblemTap() {
    const now = performance.now();
    emblemTaps.push(now);
    emblemTaps = emblemTaps.filter((t) => now - t < 3000);
    if (emblemTaps.length >= 5) {
      emblemTaps = [];
      if (global.CerebroSecrets) global.CerebroSecrets.openCodeEntry();
      else unlockClassified();
    }
  }


  /* ----- Danger Room canvas sizing, twin sticks, visibility ----- */
  function sizeDangerCanvas() {
    const canvas = $("danger-canvas");
    if (!canvas) return;
    const stage = canvas.parentElement;
    if (!stage) return;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const vv = window.visualViewport;
    const viewH = vv ? vv.height : window.innerHeight;
    const top = stage.getBoundingClientRect().top;
    const cssW = Math.max(200, Math.round(stage.clientWidth || window.innerWidth));
    const cssH = Math.max(220, Math.round(viewH - top - 8));
    canvas.style.width = "100%";
    canvas.style.height = cssH + "px";
    const lw = Math.max(1, Math.round(canvas.getBoundingClientRect().width || cssW));
    const lh = Math.max(1, Math.round(canvas.getBoundingClientRect().height || cssH));
    canvas.width = Math.round(lw * dpr);
    canvas.height = Math.round(lh * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (danger) {
      danger.ctx = ctx;
      danger.dpr = dpr;
      const ox = danger.w || lw, oy = danger.h || lh;
      danger.w = lw;
      danger.h = lh;
      if (ox && oy && (ox !== lw || oy !== lh)) {
        const sx = lw / ox, sy = lh / oy;
        danger.x *= sx; danger.y *= sy;
        (danger.drones || []).forEach((dr) => { dr.x *= sx; dr.y *= sy; });
        (danger.shots || []).forEach((s) => { s.x *= sx; s.y *= sy; });
      }
      danger.x = Math.max(16, Math.min(lw - 16, danger.x));
      danger.y = Math.max(16, Math.min(lh - 16, danger.y));
    }
  }

  function onDangerVisibility() {
    if (!danger || !danger.running) return;
    if (document.visibilityState === "hidden" && !danger.paused && danger.lives > 0) {
      toggleDangerPause();
    }
  }

  function onDangerViewport() {
    if (!danger) return;
    sizeDangerCanvas();
  }

  function bindDangerResize(on) {
    const fn = on ? "addEventListener" : "removeEventListener";
    window[fn]("resize", onDangerViewport);
    window[fn]("orientationchange", onDangerViewport);
    document[fn]("visibilitychange", onDangerVisibility);
    if (window.visualViewport) window.visualViewport[fn]("resize", onDangerViewport);
  }

  const stickPtrs = { move: null, aim: null };

  function resetSticks() {
    stickPtrs.move = null;
    stickPtrs.aim = null;
    if (danger) {
      danger.stickMove = null;
      danger.stickAim = false;
      danger.stickFire = false;
    }
    ["stick-move-knob", "stick-aim-knob"].forEach((id) => {
      const kn = $(id);
      if (kn) kn.style.transform = "translate(-50%, -50%)";
    });
  }

  function bindStick(el, kind) {
    if (!el || el.dataset.bound === "1") return;
    el.dataset.bound = "1";
    const knob = el.querySelector(".stick-knob");
    const base = el.querySelector(".stick-base") || el;
    const onDown = (e) => {
      if (!danger || !danger.running) return;
      e.preventDefault();
      e.stopPropagation();
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      stickPtrs[kind] = e.pointerId;
      applyStick(kind, e, base, knob);
    };
    const onMove = (e) => {
      if (stickPtrs[kind] !== e.pointerId) return;
      e.preventDefault();
      applyStick(kind, e, base, knob);
    };
    const onUp = (e) => {
      if (stickPtrs[kind] !== e.pointerId && stickPtrs[kind] != null) return;
      stickPtrs[kind] = null;
      if (knob) knob.style.transform = "translate(-50%, -50%)";
      if (!danger) return;
      if (kind === "move") danger.stickMove = null;
      if (kind === "aim") { danger.stickAim = false; danger.stickFire = false; }
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  function applyStick(kind, e, base, knob) {
    if (!danger) return;
    const r = base.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = r.width * 0.42;
    const dist = Math.hypot(dx, dy) || 1;
    const clamped = Math.min(dist, max);
    const nx = dx / dist;
    const ny = dy / dist;
    if (knob) {
      knob.style.transform = "translate(calc(-50% + " + (nx * clamped) + "px), calc(-50% + " + (ny * clamped) + "px))";
    }
    const dead = 8;
    if (kind === "move") {
      if (dist < dead) danger.stickMove = { x: 0, y: 0 };
      else danger.stickMove = { x: nx * (clamped / max), y: ny * (clamped / max) };
    } else {
      if (dist >= dead) {
        danger.stickAim = true;
        danger.mouseAim = false;
        danger.dirx = nx;
        danger.diry = ny;
        danger.angle = Math.atan2(ny, nx);
        danger.stickFire = true;
      } else {
        danger.stickFire = true;
      }
    }
  }

  function bindDangerSticks() {
    bindStick($("stick-move"), "move");
    bindStick($("stick-aim"), "aim");
  }

  /* ----- Team Builder pointer drag (no long-press) ----- */
  let teamDrag = null;

  function clearTeamGhost() {
    if (teamDrag && teamDrag.ghost && teamDrag.ghost.parentNode) {
      teamDrag.ghost.parentNode.removeChild(teamDrag.ghost);
    }
    document.querySelectorAll(".team-slot.is-drop-target").forEach((s) => s.classList.remove("is-drop-target"));
    document.querySelectorAll(".pick-card.is-dragging").forEach((s) => s.classList.remove("is-dragging"));
    teamDrag = null;
  }

  function slotFromPoint(x, y) {
    const el = document.elementFromPoint(x, y);
    return el ? el.closest(".team-slot") : null;
  }

  function bindTeamPointer(btn, d) {
    btn.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (btn.classList.contains("is-used")) return;
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const ghost = btn.cloneNode(true);
      ghost.classList.add("team-ghost");
      ghost.style.left = e.clientX + "px";
      ghost.style.top = e.clientY + "px";
      document.body.appendChild(ghost);
      btn.classList.add("is-dragging");
      teamDrag = { id: d.id, pointerId: e.pointerId, ghost };
    });
    btn.addEventListener("pointermove", (e) => {
      if (!teamDrag || teamDrag.pointerId !== e.pointerId) return;
      teamDrag.ghost.style.left = e.clientX + "px";
      teamDrag.ghost.style.top = e.clientY + "px";
      document.querySelectorAll(".team-slot.is-drop-target").forEach((s) => s.classList.remove("is-drop-target"));
      const slot = slotFromPoint(e.clientX, e.clientY);
      if (slot) slot.classList.add("is-drop-target");
    });
    const end = (e) => {
      if (!teamDrag || teamDrag.pointerId !== e.pointerId) return;
      const slot = slotFromPoint(e.clientX, e.clientY);
      const id = teamDrag.id;
      clearTeamGhost();
      if (slot && slot.dataset.slot != null) placeOnTeam(id, Number(slot.dataset.slot));
    };
    btn.addEventListener("pointerup", end);
    btn.addEventListener("pointercancel", () => clearTeamGhost());
  }

  /* ----- World Scan pinch-zoom and pan ----- */
  const scanNav = { k: 1, x: 0, y: 0, pointers: new Map(), pinch0: null, bound: false };

  function applyScanTransform() {
    const map = $("scan-map");
    if (!map) return;
    map.style.transformOrigin = "0 0";
    map.style.transform = "translate(" + scanNav.x + "px, " + scanNav.y + "px) scale(" + scanNav.k + ")";
  }

  function resetScanView() {
    scanNav.k = 1; scanNav.x = 0; scanNav.y = 0;
    applyScanTransform();
  }

  function bindScanNav() {
    const wrap = document.querySelector(".scan-map-wrap");
    if (!wrap || wrap.dataset.navBound === "1") return;
    wrap.dataset.navBound = "1";
    wrap.style.touchAction = "none";
    const pts = scanNav.pointers;
    wrap.addEventListener("pointerdown", (e) => {
      if (e.target && e.target.closest && e.target.closest("input, button")) return;
      wrap.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now() });
      if (pts.size === 2) {
        const a = Array.from(pts.values());
        scanNav.pinch0 = {
          dist: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1,
          midX: (a[0].x + a[1].x) / 2,
          midY: (a[0].y + a[1].y) / 2,
          k: scanNav.k, x: scanNav.x, y: scanNav.y,
        };
      }
    });
    wrap.addEventListener("pointermove", (e) => {
      if (!pts.has(e.pointerId)) return;
      const prev = pts.get(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, t: prev.t });
      if (pts.size === 1 && !scanNav.pinch0) {
        scanNav.x += e.clientX - prev.x;
        scanNav.y += e.clientY - prev.y;
        applyScanTransform();
      } else if (pts.size >= 2 && scanNav.pinch0) {
        const a = Array.from(pts.values());
        const dist = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1;
        const factor = dist / scanNav.pinch0.dist;
        const nk = Math.max(1, Math.min(4, scanNav.pinch0.k * factor));
        const midX = (a[0].x + a[1].x) / 2;
        const midY = (a[0].y + a[1].y) / 2;
        const r = wrap.getBoundingClientRect();
        const wx = midX - r.left;
        const wy = midY - r.top;
        scanNav.x = wx - (wx - scanNav.pinch0.x) * (nk / scanNav.pinch0.k);
        scanNav.y = wy - (wy - scanNav.pinch0.y) * (nk / scanNav.pinch0.k);
        scanNav.k = nk;
        applyScanTransform();
      }
    });
    const up = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) scanNav.pinch0 = null;
    };
    wrap.addEventListener("pointerup", up);
    wrap.addEventListener("pointercancel", up);
    wrap.addEventListener("dblclick", () => resetScanView());
  }

  /* ----- Konami swipe + on-screen B/A ----- */
  let swipeStart = null;
  let swipeSeq = [];
  let baTimer = 0;
  const SWIPE_NEED = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight"];

  function swipeIgnore(e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return true;
    if (document.body.classList.contains("is-danger-play")) return true;
    if (e.target && e.target.closest && e.target.closest(".web-wrap, .scan-map-wrap, .danger-stage, .gate-modal, .modal")) return true;
    return false;
  }

  function showBaBar() {
    const bar = $("konami-ba");
    if (!bar) return;
    bar.hidden = false;
    clearTimeout(baTimer);
    baTimer = setTimeout(() => { bar.hidden = true; swipeSeq = []; }, 5000);
  }

  function pushKonamiKey(key) {
    konami.push(key);
    if (konami.length > KONAMI.length) konami.shift();
    if (KONAMI.every((k, i) => konami[i] === k)) {
      konami = [];
      swipeSeq = [];
      const bar = $("konami-ba");
      if (bar) bar.hidden = true;
      if (global.CerebroSecrets) global.CerebroSecrets.unlock("omega");
      else unlockClassified();
    }
  }

  function onSwipeStart(e) {
    if (swipeIgnore(e)) return;
    const t = (e.changedTouches && e.changedTouches[0]) || e;
    swipeStart = { x: t.clientX, y: t.clientY };
  }
  function onSwipeEnd(e) {
    if (!swipeStart || swipeIgnore(e)) { swipeStart = null; return; }
    const t = (e.changedTouches && e.changedTouches[0]) || e;
    const dx = t.clientX - swipeStart.x;
    const dy = t.clientY - swipeStart.y;
    swipeStart = null;
    const adx = Math.abs(dx), ady = Math.abs(dy);
    if (Math.max(adx, ady) < 56) return;
    const dir = adx > ady ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : (dy > 0 ? "ArrowDown" : "ArrowUp");
    swipeSeq.push(dir);
    if (swipeSeq.length > SWIPE_NEED.length) swipeSeq.shift();
    pushKonamiKey(dir);
    if (SWIPE_NEED.every((k, i) => swipeSeq[i] === k)) showBaBar();
  }

  function bindKonamiMobile() {
    document.addEventListener("touchstart", onSwipeStart, { passive: true });
    document.addEventListener("touchend", onSwipeEnd, { passive: true });
    const b = $("konami-b"), a = $("konami-a");
    if (b) b.addEventListener("click", () => { pushKonamiKey("b"); });
    if (a) a.addEventListener("click", () => { pushKonamiKey("a"); });
  }

  function init() {
    showClassifiedButton();
    document.addEventListener("keydown", onKonami);
    const emblems = document.querySelectorAll(".emblem-wrap, .chamber-emblem, #emblem-tap, .splash-x");
    emblems.forEach((el) => el.addEventListener("click", onEmblemTap));
    if ($("scan-form")) {
      $("scan-form").addEventListener("submit", (e) => {
        e.preventDefault();
        runScan($("scan-input").value);
      });
    }
    if ($("danger-pause")) $("danger-pause").addEventListener("click", toggleDangerPause);
    if ($("danger-quit")) $("danger-quit").addEventListener("click", quitDanger);
    bindDangerSticks();
    bindScanNav();
    bindKonamiMobile();
    if ($("quiz-retake")) $("quiz-retake").addEventListener("click", () => openQuiz());
    if ($("quiz-file")) $("quiz-file").addEventListener("click", () => { if (quiz.winner) openFile(quiz.winner.id, $("quiz-file")); });
    bindWebUi();
  }

  function bindWebUi() {
    const legend = $("web-legend");
    if (legend) {
      legend.querySelectorAll(".leg-toggle").forEach((btn) => hookHover(btn));
      legend.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-type]");
        if (!btn) return;
        toggleWebFilter(btn.getAttribute("data-type"));
      });
    }
    if ($("web-reset")) {
      hookHover($("web-reset"));
      $("web-reset").addEventListener("click", resetWebView);
    }
    const clears = ["web-clear-focus", "web-clear-focus-2"];
    clears.forEach((id) => {
      if (!$(id)) return;
      hookHover($(id));
      $(id).addEventListener("click", () => { sfxClick(); setWebFocus(null); });
    });
    if ($("web-open-file")) {
      hookHover($("web-open-file"));
      $("web-open-file").addEventListener("click", () => {
        if (webState && webState.focus) openFile(webState.focus.d.id, $("web-open-file"));
      });
    }
  }

  init();

  global.CerebroFeatures = {
    open: open,
    leave: leave,
    unlockClassified: unlockClassified,
    isClassifiedUnlocked: isClassifiedUnlocked,
    showClassifiedButton: showClassifiedButton,
    threatAlert: threatAlert,
    runScan: runScan,
    startDanger: startDanger,
    /* helpers for headless tests */
    _danger: () => danger,
    _fireDanger: fireDanger,
    _quizComplete: () => quiz.winner || null,
    _web: () => webState,
    _setWebFocus: (id) => {
      if (!webState) return;
      const n = webState.nodes.find((node) => node.d.id === id);
      if (n) setWebFocus(n, true);
    },
    _toggleDangerPause: toggleDangerPause,
  };
})(window);
