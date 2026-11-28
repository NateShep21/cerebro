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
  const ATLAS_SRC = "images/hex/wanda-atlas.png";
  const FRAME_W = 138;
  const FRAME_H = 164;
  const ATLAS_MAP = {
    "60s":       [{ x: 0, y: 0 }, { x: 138, y: 0 }],
    "70s":       [{ x: 276, y: 0 }, { x: 414, y: 0 }],
    "70s_s2":    [{ x: 552, y: 0 }],
    "70s_s3":    [{ x: 690, y: 0 }],
    "80s":       [{ x: 0, y: 164 }, { x: 138, y: 164 }],
    "2000s":     [{ x: 276, y: 164 }, { x: 414, y: 164 }],
    "finale":    [{ x: 552, y: 164 }, { x: 690, y: 164 }]
  };
  /* Hand positions as fractions of the frame, used as bolt origins. */
  const HANDS = {
    "60s":    { left: [0.16, 0.63], right: [0.83, 0.65] },
    "70s":    { left: [0.28, 0.68], right: [0.72, 0.68] },
    "70s_s2": { left: [0.28, 0.66], right: [0.78, 0.66] },
    "70s_s3": { left: [0.22, 0.64], right: [0.80, 0.64] },
    "80s":    { left: [0.24, 0.63], right: [0.73, 0.62] },
    "2000s":  { left: [0.19, 0.63], right: [0.78, 0.64] },
    "finale": { left: [0.25, 0.64], right: [0.74, 0.62] }
  };

  let atlasImg = null;
  let atlasReady = false;
  function loadAtlas() {
    if (atlasImg) return;
    atlasImg = new Image();
    atlasImg.onload = function () { atlasReady = true; };
    atlasImg.onerror = function () { atlasReady = false; };
    atlasImg.src = ATLAS_SRC;
  }

  function spriteKey(g) {
    const id = ERAS[g.era].id;
    if (id === "parlour" || id === "colourtest") return "60s";
    if (id === "familynight") {
      const t = g.eraT / ERA_LEN;
      if (t < 1 / 3) return "70s";
      if (t < 2 / 3) return "70s_s2";
      return "70s_s3";
    }
    if (id === "primetime") return "80s";
    if (id === "lateslot") return "2000s";
    return "finale";
  }

  function spriteLayout(g) {
    const key = spriteKey(g);
    const frames = ATLAS_MAP[key];
    const n = frames.length;
    const bob = n === 1 && !reduced();
    const fi = n > 1 ? Math.floor((g.animT || 0) / 0.22) % n : 0;
    const drawH = Math.round(Math.max(80, Math.min(160, g.h * 0.30)));
    const drawW = Math.round(drawH * (FRAME_W / FRAME_H));
    const bobY = bob ? Math.sin((g.animT || 0) * 10) * (drawH * 0.022) : 0;
    const dx = g.x - drawW / 2;
    const dy = g.y - drawH * 0.70 + bobY;
    const hitR = Math.max(16, Math.round(drawH * 0.16));
    return { key: key, frame: frames[fi], fi: fi, n: n, drawW: drawW, drawH: drawH, dx: dx, dy: dy, bobY: bobY, hitR: hitR };
  }

  function spawnShimmer(g) {
    cue("hex-fix");
    if (reduced()) {
      g.shimmerFlash = 0.28;
      return;
    }
    const n = 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const s = 50 + Math.random() * 90;
      g.shimmer.push({
        x: g.x, y: g.y - 8,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30,
        life: 0.4 + Math.random() * 0.3, max: 0.7,
        r: 3 + Math.random() * 5, hex: i % 2 === 0
      });
    }
    g.shimmerFlash = 0.22;
  }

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
    loadAtlas();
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
      fixed: 0, animT: 0, shimmer: [], shimmerFlash: 0, lastSprite: null,
    };
    loadAtlas();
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
    game.animT += dt;
    game.shimmerFlash = Math.max(0, (game.shimmerFlash || 0) - dt);
    const sk = spriteKey(game);
    if (game.lastSprite && game.lastSprite !== sk) spawnShimmer(game);
    game.lastSprite = sk;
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
    game.shimmer = (game.shimmer || []).filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 40 * dt;
      p.life -= dt;
      return p.life > 0;
    });

    if (game.inv <= 0) {
      const hitR = spriteLayout(game).hitR;
      for (let i = 0; i < game.hazards.length; i++) {
        const h = game.hazards[i];
        if (Math.hypot(h.x - game.x, h.y - game.y) < h.r + hitR) { hurt(); break; }
      }
    }

    if (game.eraT >= ERA_LEN) nextEra();
    updateHud();
  }

  function fire() {
    if (!game || game.paused || game.carding || game.cool > 0) return;
    game.cool = 0.28;
    const lay = spriteLayout(game);
    const hands = HANDS[lay.key] || { right: [0.78, 0.62], left: [0.22, 0.62] };
    let which = "right";
    if (lay.key === "2000s") which = (game.fixed + game.shots.length) % 2 === 0 ? "right" : "left";
    const h = hands[which];
    const sx = lay.dx + h[0] * lay.drawW;
    const sy = lay.dy + h[1] * lay.drawH;
    game.shots.push({ x: sx, y: sy, dx: 520, dy: 0, life: 0.9 });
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

    // shimmer / hex sparkle (70s stage swaps)
    (game.shimmer || []).forEach((p) => {
      const a = Math.max(0, p.life / (p.max || 0.6));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = "#e3262f";
      ctx.strokeStyle = "#ffd0a8";
      if (p.hex) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ang = Math.PI / 6 + (i / 6) * Math.PI * 2;
          const px = Math.cos(ang) * p.r, py = Math.sin(ang) * p.r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = a * 0.9;
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // player sprite
    const lay = spriteLayout(game);
    ctx.save();
    if (game.inv > 0 && Math.floor(game.inv * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    if (game.shimmerFlash > 0) {
      ctx.shadowColor = "rgba(227,38,47,0.95)";
      ctx.shadowBlur = 22;
    }
    if (atlasReady && atlasImg) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(atlasImg, lay.frame.x, lay.frame.y, FRAME_W, FRAME_H, lay.dx, lay.dy, lay.drawW, lay.drawH);
      ctx.imageSmoothingEnabled = true;
    } else {
      // fallback silhouette while the atlas loads
      ctx.translate(game.x, game.y);
      ctx.fillStyle = "#e3262f";
      ctx.beginPath();
      ctx.ellipse(0, 8, 8, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f3d6c4";
      ctx.beginPath();
      ctx.arc(0, -10, 8, 0, Math.PI * 2);
      ctx.fill();
    }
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
    _setEra: function (i, t) {
      if (!game) return;
      game.era = i;
      game.eraT = typeof t === "number" ? t : 0;
      game.lastSprite = spriteKey(game);
      applyEraClass();
      updateHud();
    }
  };
})(window);
