/* Hex Broadcast — original sitcom-era runner. No licensed themes, logos or likenesses. */
(function (global) {
  const HIGH_KEY = "cerebro-hex-high";
  const ERAS = [
    { id: "parlour", year: "1953", title: "The Parlour Hour", sub: "Live from a very polite living room.", cue: "hex-era-50", sky: "#1c1c1c", ground: "#2a2a2a", accent: "#e8e8e8", grain: true },
    { id: "colourtest", year: "1966", title: "Colour Test", sub: "The first warm wash of pigment hits the set.", cue: "hex-era-60", sky: "#6aa7c9", ground: "#c4a574", accent: "#f4e2b0", grain: false },
    { id: "familynight", year: "1974", title: "Family Night", sub: "Warm lamps, louder jokes, a sofa that has seen things.", cue: "hex-era-70", sky: "#d4894a", ground: "#6b3f24", accent: "#f0c27a", grain: false },
    { id: "primetime", year: "1986", title: "Prime Time", sub: "Pastels, soft focus, a laugh just off camera.", cue: "hex-era-80", sky: "#6b4c9a", ground: "#3ec1c9", accent: "#ff8ad4", grain: false },
    { id: "lateslot", year: "1998", title: "The Late Slot", sub: "Sharper cuts, and a little more honesty than the network wanted.", cue: "hex-era-90", sky: "#1a3358", ground: "#243044", accent: "#7ec8ff", grain: false },
    { id: "signalbreak", year: "Now", title: "The Signal Breaks", sub: "The set walls thin. The hex shows through.", cue: "hex-era-now", sky: "#1a0508", ground: "#3a0a12", accent: "#e3262f", grain: true },
  ];
  const ERA_LEN = 22;

  function $(id) { return document.getElementById(id); }
  function cue(name) { if (global.CerebroAudio) global.CerebroAudio.playCue(name); }
  function reduced() { return !!(global.CerebroApp && global.CerebroApp.prefersReduced && global.CerebroApp.prefersReduced()); }

  function highScore() {
    try { return parseInt(localStorage.getItem(HIGH_KEY) || "0", 10) || 0; } catch (e) { return 0; }
  }
  function saveHigh(n) {
    const best = Math.max(n, highScore());
    try { localStorage.setItem(HIGH_KEY, String(best)); } catch (e) { /* ignore */ }
    return best;
  }
  function paintHigh() {
    const n = highScore();
    if ($("hex-high")) $("hex-high").textContent = "Best: " + n;
    if ($("hex-best")) $("hex-best").textContent = String(n);
  }

  let game = null;
  let stickPtr = null;

  function open() {
    paintHigh();
    $("hex-intro").hidden = false;
    $("hex-play").hidden = true;
    hideOverlay();
    hideCard();
  }

  function leave() {
    stopLoop();
    document.body.classList.remove("is-hex-play");
    bindInput(false);
    game = null;
    hideOverlay();
    hideCard();
  }

  function start() {
    if (game) stopLoop();
    hideOverlay();
    hideCard();
    cue("login-ok");
    $("hex-intro").hidden = true;
    $("hex-play").hidden = false;
    const canvas = $("hex-canvas");
    const ctx = canvas.getContext("2d");
    game = {
      running: true, paused: false, carding: true, raf: 0, last: 0,
      canvas, ctx, keys: Object.create(null),
      w: 960, h: 540, dpr: 1,
      x: 120, y: 270, vy: 0, stickY: 0, fireHeld: false,
      cool: 0, inv: 0, lives: 3, score: 0,
      era: 0, eraT: 0, scroll: 0,
      shots: [], glitches: [], hazards: [], spawnG: 0, spawnH: 0,
      fixed: 0,
    };
    sizeCanvas();
    game.x = game.w * 0.18;
    game.y = game.h * 0.55;
    document.body.classList.add("is-hex-play");
    bindInput(true);
    const coarse = ("ontouchstart" in window) || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    const touch = $("hex-touch");
    if (touch) touch.hidden = !coarse;
    updateHud();
    applyEraClass();
    showTitleCard();
    game.last = performance.now();
    game.raf = requestAnimationFrame(loop);
  }

  function stopLoop() {
    if (game && game.raf) cancelAnimationFrame(game.raf);
    if (game) game.running = false;
  }

  function sizeCanvas() {
    const canvas = $("hex-canvas");
    if (!canvas || !game) return;
    const stage = canvas.parentElement;
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const vv = window.visualViewport;
    const viewH = vv ? vv.height : window.innerHeight;
    const top = stage.getBoundingClientRect().top;
    const cssW = Math.max(200, Math.round(stage.clientWidth || 960));
    const cssH = Math.max(220, Math.round(viewH - top - 8));
    canvas.style.width = "100%";
    canvas.style.height = cssH + "px";
    const lw = Math.max(1, Math.round(canvas.getBoundingClientRect().width || cssW));
    const lh = Math.max(1, Math.round(canvas.getBoundingClientRect().height || cssH));
    canvas.width = Math.round(lw * dpr);
    canvas.height = Math.round(lh * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    game.ctx = ctx;
    game.dpr = dpr;
    game.w = lw;
    game.h = lh;
    game.x = Math.max(24, Math.min(lw * 0.4, game.x));
    game.y = Math.max(24, Math.min(lh - 24, game.y));
  }

  function applyEraClass() {
    const stage = document.querySelector(".hex-stage");
    if (!stage || !game) return;
    ERAS.forEach((e) => stage.classList.remove("era-" + e.id));
    stage.classList.add("era-" + ERAS[game.era].id);
  }

  function showTitleCard() {
    const era = ERAS[game.era];
    const card = $("hex-titlecard");
    $("hex-card-year").textContent = era.year;
    $("hex-card-title").textContent = era.title;
    $("hex-card-sub").textContent = era.sub;
    card.hidden = false;
    game.carding = true;
    cue(era.cue);
    const hold = reduced() ? 700 : 2200;
    clearTimeout(showTitleCard._t);
    showTitleCard._t = setTimeout(() => {
      if (!game) return;
      hideCard();
      game.carding = false;
      game.last = performance.now();
    }, hold);
  }
  function hideCard() {
    const card = $("hex-titlecard");
    if (card) card.hidden = true;
  }

  function hideOverlay() {
    const ov = $("hex-overlay");
    if (ov) { ov.hidden = true; ov.innerHTML = ""; }
  }

  function togglePause() {
    if (!game || !game.running || game.lives <= 0) return;
    if (game.carding) return;
    game.paused = !game.paused;
    const ov = $("hex-overlay");
    if (game.paused) {
      ov.hidden = false;
      ov.innerHTML = "<h3>Paused</h3><p>The broadcast holds on a still frame.</p><div class='overlay-actions'><button type='button' class='hub-search-btn' id='hex-res'>Resume</button><button type='button' class='clear-btn' id='hex-end'>Quit</button></div>";
      $("hex-res").onclick = () => togglePause();
      $("hex-end").onclick = () => quitToIntro();
    } else {
      hideOverlay();
      game.last = performance.now();
    }
  }

  function quitToIntro() {
    stopLoop();
    document.body.classList.remove("is-hex-play");
    bindInput(false);
    game = null;
    hideOverlay();
    hideCard();
    $("hex-play").hidden = true;
    $("hex-intro").hidden = false;
    paintHigh();
  }

  function updateHud() {
    if (!game) return;
    $("hex-era-label").textContent = ERAS[game.era].title;
    $("hex-score").textContent = String(game.score);
    $("hex-lives").textContent = String(game.lives);
    const pct = Math.max(0, Math.min(100, (game.eraT / ERA_LEN) * 100));
    $("hex-progress-fill").style.width = pct + "%";
    paintHigh();
  }

  function loop(ts) {
    if (!game || !game.running) return;
    const dt = Math.min(0.05, (ts - game.last) / 1000) || 0.016;
    game.last = ts;
    if (!game.paused && !game.carding && game.lives > 0) step(dt);
    draw();
    if (game && game.running) game.raf = requestAnimationFrame(loop);
  }

  function step(dt) {
    const k = game.keys;
    let dy = 0;
    if (k.ArrowUp || k.w || k.W) dy -= 1;
    if (k.ArrowDown || k.s || k.S) dy += 1;
    if (k.ArrowLeft || k.a || k.A) game.x -= 180 * dt;
    if (k.ArrowRight || k.d || k.D) game.x += 180 * dt;
    dy += game.stickY;
    game.y += dy * 260 * dt;
    game.x = Math.max(28, Math.min(game.w * 0.45, game.x));
    game.y = Math.max(28, Math.min(game.h - 28, game.y));
    game.cool = Math.max(0, game.cool - dt);
    game.inv = Math.max(0, game.inv - dt);
    if (game.fireHeld) fire();

    const speed = 140 + game.era * 28;
    game.scroll += speed * dt;
    game.eraT += dt;

    game.spawnG -= dt;
    game.spawnH -= dt;
    const gRate = Math.max(0.55, 1.15 - game.era * 0.08);
    const hRate = Math.max(0.9, 1.8 - game.era * 0.12);
    if (game.spawnG <= 0) {
      game.glitches.push({
        x: game.w + 20, y: 40 + Math.random() * (game.h - 80),
        r: 16 + Math.random() * 8, hp: 1, t: Math.random() * 10,
      });
      game.spawnG = gRate;
    }
    if (game.spawnH <= 0) {
      game.hazards.push({
        x: game.w + 20, y: 30 + Math.random() * (game.h - 60),
        r: 10 + Math.random() * 6, t: Math.random() * 8,
      });
      game.spawnH = hRate;
    }

    game.shots.forEach((s) => {
      s.x += s.dx * dt;
      s.y += s.dy * dt;
      s.life -= dt;
    });
    game.glitches.forEach((g) => {
      g.x -= speed * dt;
      g.t += dt;
      g.y += Math.sin(g.t * 2.2) * 18 * dt;
    });
    game.hazards.forEach((h) => {
      h.x -= (speed + 30) * dt;
      h.t += dt;
      h.y += Math.sin(h.t * 3) * 22 * dt;
    });

    for (let i = game.glitches.length - 1; i >= 0; i--) {
      const g = game.glitches[i];
      for (let j = game.shots.length - 1; j >= 0; j--) {
        const s = game.shots[j];
        if (Math.hypot(s.x - g.x, s.y - g.y) < g.r + 8) {
          game.shots.splice(j, 1);
          game.glitches.splice(i, 1);
          game.score += 50 + game.era * 10;
          game.fixed += 1;
          cue("hex-fix");
          break;
        }
      }
    }
    game.shots = game.shots.filter((s) => s.life > 0 && s.x < game.w + 40);
    game.glitches = game.glitches.filter((g) => g.x > -40);
    game.hazards = game.hazards.filter((h) => h.x > -40);

    if (game.inv <= 0) {
      for (let i = 0; i < game.hazards.length; i++) {
        const h = game.hazards[i];
        if (Math.hypot(h.x - game.x, h.y - game.y) < h.r + 14) { hurt(); break; }
      }
    }

    if (game.eraT >= ERA_LEN) nextEra();
    updateHud();
  }

  function fire() {
    if (!game || game.paused || game.carding || game.cool > 0) return;
    game.cool = 0.28;
    game.shots.push({ x: game.x + 16, y: game.y, dx: 520, dy: 0, life: 0.9 });
    cue("hex-bolt");
  }

  function hurt() {
    game.lives -= 1;
    game.inv = 1.1;
    cue("hex-hurt");
    if (game.lives <= 0) endGame(false);
    updateHud();
  }

  function nextEra() {
    if (game.era >= ERAS.length - 1) { endGame(true); return; }
    game.era += 1;
    game.eraT = 0;
    game.glitches = [];
    game.hazards = [];
    game.shots = [];
    game.score += 150;
    applyEraClass();
    updateHud();
    showTitleCard();
  }

  function endGame(won) {
    saveHigh(game.score);
    game.paused = true;
    const ov = $("hex-overlay");
    ov.hidden = false;
    const head = won ? "Broadcast complete" : "Signal lost";
    const line = won
      ? "You held the picture through every decade. Score " + game.score + "."
      : "The tears got through. Score " + game.score + " · Best " + highScore() + ".";
    ov.innerHTML = "<h3>" + head + "</h3><p>" + line + "</p><div class='overlay-actions'><button type='button' class='hub-search-btn' id='hex-again'>Tune in again</button><button type='button' class='clear-btn' id='hex-end'>Quit</button></div>";
    $("hex-again").onclick = () => start();
    $("hex-end").onclick = () => quitToIntro();
    paintHigh();
  }

  function draw() {
    if (!game) return;
    const ctx = game.ctx, w = game.w, h = game.h;
    const era = ERAS[game.era];
    ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = era.sky;
    ctx.fillRect(0, 0, w, h);
    // horizon houses / set wall silhouettes
    const groundY = h * 0.72;
    ctx.fillStyle = era.ground;
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.strokeStyle = era.accent;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    const off = game.scroll % 160;
    for (let x = -off; x < w + 40; x += 160) {
      ctx.beginPath();
      ctx.rect(x + 20, groundY - 50, 70, 50);
      ctx.moveTo(x + 20, groundY - 50);
      ctx.lineTo(x + 55, groundY - 78);
      ctx.lineTo(x + 90, groundY - 50);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (era.grain && !reduced()) {
      ctx.globalAlpha = 0.08;
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      ctx.globalAlpha = 1;
    }

    // glitches — hexagonal tears
    game.glitches.forEach((g) => {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(g.t * 0.4);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * g.r, py = Math.sin(a) * g.r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = era.accent;
      ctx.fillStyle = "rgba(227,38,47,0.25)";
      ctx.lineWidth = 2;
      ctx.shadowColor = "#e3262f";
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // hazards — static blocks
    game.hazards.forEach((hz) => {
      ctx.save();
      ctx.translate(hz.x, hz.y);
      ctx.fillStyle = "rgba(200,200,200,0.7)";
      ctx.fillRect(-hz.r, -hz.r, hz.r * 2, hz.r * 2);
      ctx.fillStyle = "#111";
      for (let i = 0; i < 4; i++) ctx.fillRect(-hz.r + i * 5, -hz.r, 2, hz.r * 2);
      ctx.restore();
    });

    // shots — hex bolts
    game.shots.forEach((s) => {
      ctx.beginPath();
      ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#e3262f";
      ctx.shadowColor = "#e3262f";
      ctx.shadowBlur = 10;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(s.x - 12, s.y);
      ctx.lineTo(s.x, s.y);
      ctx.strokeStyle = "rgba(255,180,180,0.8)";
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // player — abstract witch silhouette, not a likeness
    ctx.save();
    ctx.translate(game.x, game.y);
    if (game.inv > 0 && Math.floor(game.inv * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#e3262f";
    ctx.shadowColor = "rgba(227,38,47,0.8)";
    ctx.shadowBlur = 12;
    // cape
    ctx.beginPath();
    ctx.moveTo(-4, 2);
    ctx.quadraticCurveTo(-22, 18, -10, 32);
    ctx.lineTo(8, 12);
    ctx.closePath();
    ctx.fill();
    // body
    ctx.beginPath();
    ctx.ellipse(0, 8, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    // head
    ctx.fillStyle = "#f3d6c4";
    ctx.beginPath();
    ctx.arc(0, -10, 8, 0, Math.PI * 2);
    ctx.fill();
    // crown chevron
    ctx.fillStyle = "#9b1020";
    ctx.beginPath();
    ctx.moveTo(-8, -16);
    ctx.lineTo(0, -24);
    ctx.lineTo(8, -16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function onKey(e) {
    if (!game || !game.running) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Space", "w", "a", "s", "d", "W", "A", "S", "D"].indexOf(e.key) >= 0) {
      e.preventDefault();
    }
    if (e.key === "Escape") { e.preventDefault(); togglePause(); return; }
    if (e.key === " " || e.key === "Space") { e.preventDefault(); fire(); }
    game.keys[e.key] = true;
  }
  function onKeyUp(e) { if (game) game.keys[e.key] = false; }

  function onVis() {
    if (!game || !game.running) return;
    if (document.visibilityState === "hidden" && !game.paused && game.lives > 0 && !game.carding) togglePause();
  }
  function onResize() { if (game) sizeCanvas(); }

  function bindInput(on) {
    const fn = on ? "addEventListener" : "removeEventListener";
    window[fn]("keydown", onKey);
    window[fn]("keyup", onKeyUp);
    window[fn]("resize", onResize);
    window[fn]("orientationchange", onResize);
    document[fn]("visibilitychange", onVis);
    if (window.visualViewport) window.visualViewport[fn]("resize", onResize);
  }

  function bindStick() {
    const el = $("hex-stick-move");
    if (!el || el.dataset.bound === "1") return;
    el.dataset.bound = "1";
    const knob = $("hex-move-knob");
    const base = el.querySelector(".stick-base") || el;
    const apply = (e) => {
      if (!game) return;
      const r = base.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy;
      const max = r.width * 0.42;
      const dist = Math.hypot(dx, dy) || 1;
      const clamped = Math.min(dist, max);
      const nx = dx / dist, ny = dy / dist;
      if (knob) knob.style.transform = "translate(calc(-50% + " + (nx * clamped) + "px), calc(-50% + " + (ny * clamped) + "px))";
      game.stickY = dist < 8 ? 0 : ny * (clamped / max);
    };
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      stickPtr = e.pointerId;
      apply(e);
    });
    el.addEventListener("pointermove", (e) => { if (stickPtr === e.pointerId) { e.preventDefault(); apply(e); } });
    const up = (e) => {
      if (stickPtr !== e.pointerId && stickPtr != null) return;
      stickPtr = null;
      if (knob) knob.style.transform = "translate(-50%, -50%)";
      if (game) game.stickY = 0;
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    const fireBtn = $("hex-fire");
    if (fireBtn && !fireBtn.dataset.bound) {
      fireBtn.dataset.bound = "1";
      fireBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); if (game) { game.fireHeld = true; fire(); } });
      fireBtn.addEventListener("pointerup", () => { if (game) game.fireHeld = false; });
      fireBtn.addEventListener("pointercancel", () => { if (game) game.fireHeld = false; });
    }
  }

  function bindUi() {
    if ($("hex-start")) $("hex-start").addEventListener("click", start);
    if ($("hex-pause")) $("hex-pause").addEventListener("click", togglePause);
    if ($("hex-quit")) $("hex-quit").addEventListener("click", quitToIntro);
    bindStick();
    if (global.CerebroApp && global.CerebroApp.hookHover) {
      ["hex-start", "hex-pause", "hex-quit"].forEach((id) => {
        if ($(id)) global.CerebroApp.hookHover($(id));
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindUi);
  else bindUi();

  global.CerebroHex = {
    open: open,
    leave: leave,
    start: start,
    _game: () => game,
    _togglePause: togglePause,
  };
})(window);
