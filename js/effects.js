/* Abstract power effects for fact-file open. No character likenesses. */
(function (global) {
  const reduced = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let rafIds = [];
  let timers = [];

  function stopAll(stage) {
    rafIds.forEach((id) => cancelAnimationFrame(id));
    timers.forEach((id) => clearTimeout(id));
    rafIds = [];
    timers = [];
    if (stage) stage.innerHTML = "";
  }

  function later(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function loop(fn) {
    let alive = true;
    const tick = (t) => {
      if (!alive) return;
      const keep = fn(t);
      if (keep !== false) rafIds.push(requestAnimationFrame(tick));
    };
    rafIds.push(requestAnimationFrame(tick));
    return () => {
      alive = false;
    };
  }

  function layer(stage, className) {
    const el = document.createElement("div");
    el.className = "fx-layer " + className;
    stage.appendChild(el);
    return el;
  }

  function makeCanvas(stage) {
    const c = document.createElement("canvas");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = stage.clientWidth || window.innerWidth;
    const h = stage.clientHeight || window.innerHeight;
    c.width = Math.max(1, w * dpr);
    c.height = Math.max(1, h * dpr);
    c.style.width = "100%";
    c.style.height = "100%";
    const ctx = c.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stage.appendChild(c);
    return { c, ctx, w, h };
  }

  function rand(a, b) {
    return a + Math.random() * (b - a);
  }

  function bolt(ctx, x1, y1, x2, y2, displace, color) {
    if (displace < 6) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      return;
    }
    const mx = (x1 + x2) / 2 + rand(-displace, displace);
    const my = (y1 + y2) / 2 + rand(-displace, displace);
    bolt(ctx, x1, y1, mx, my, displace / 2, color);
    bolt(ctx, mx, my, x2, y2, displace / 2, color);
  }

  /* ---------- individual effects ---------- */

  function opticBeam(stage) {
    layer(stage, "fx-optic");
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    loop((t) => {
      const p = (t - t0) / 1200;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      const x = w * (-0.2 + p * 1.4);
      const g = ctx.createLinearGradient(x - 80, 0, x + 80, 0);
      g.addColorStop(0, "rgba(255,0,0,0)");
      g.addColorStop(0.45, "rgba(255,30,30,0.0)");
      g.addColorStop(0.5, "rgba(255,240,240,0.95)");
      g.addColorStop(0.55, "rgba(255,20,20,0.7)");
      g.addColorStop(1, "rgba(255,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, h * 0.25, w, h * 0.5);
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = "rgba(180,0,0,0.12)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      return p < 1;
    });
  }

  function psiRings(stage, color, extra) {
    const { ctx, w, h } = makeCanvas(stage);
    const cx = w / 2;
    const cy = h / 2;
    const t0 = performance.now();
    const col = color || "0, 200, 255";
    loop((t) => {
      const elapsed = t - t0;
      const p = elapsed / 2200;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      for (let i = 0; i < 6; i++) {
        const age = (elapsed / 700 - i * 0.18) % 1.4;
        if (age < 0) continue;
        const r = 20 + age * Math.min(w, h) * 0.55;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${col}, ${Math.max(0, 0.85 - age)})`;
        ctx.lineWidth = 2 + (extra ? 1 : 0);
        ctx.stroke();
      }
      if (extra === "phoenix") {
        const embers = 28;
        for (let i = 0; i < embers; i++) {
          const seed = i * 1.7;
          const a = seed + elapsed / 400;
          const rise = ((elapsed / 8 + i * 18) % (h * 0.6)) ;
          const x = cx + Math.cos(a) * (40 + i * 6);
          const y = cy + 80 - rise;
          const fade = 1 - rise / (h * 0.6);
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, ${120 + (i % 80)}, 80, ${0.7 * fade})`;
          ctx.fill();
        }
      }
      return p < 1;
    });
  }

  function stormFx(stage) {
    layer(stage, "fx-wind");
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    const strikes = [];
    function addStrike() {
      strikes.push({
        x1: rand(w * 0.1, w * 0.9),
        y1: 0,
        x2: rand(w * 0.1, w * 0.9),
        y2: rand(h * 0.45, h * 0.95),
        born: performance.now(),
      });
    }
    addStrike();
    later(addStrike, 80);
    later(addStrike, 200);
    later(addStrike, 360);
    later(addStrike, 520);
    later(addStrike, 800);
    later(addStrike, 1100);
    loop((t) => {
      const p = (t - t0) / 2000;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      // wind dashes
      ctx.globalAlpha = 0.35 * (1 - p);
      ctx.strokeStyle = "rgba(210,230,255,0.5)";
      for (let i = 0; i < 18; i++) {
        const y = ((t / 8 + i * 40) % h);
        const x = (i * 97 + t / 3) % w;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 40, y + 6);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      strikes.forEach((s) => {
        const age = t - s.born;
        if (age < 0 || age > 520) return;
        const a = 1 - age / 520;
        ctx.shadowColor = "#d7c8ff";
        ctx.shadowBlur = 32;
        ctx.lineWidth = 3;
        bolt(ctx, s.x1, s.y1, s.x2, s.y2, 48, `rgba(230,220,255,${a})`);
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2.4;
        bolt(ctx, s.x1, s.y1, s.x2, s.y2, 22, `rgba(255,255,255,${a})`);
      });
      return p < 1;
    });
  }

  function clawSlash(stage, heavy) {
    const a = layer(stage, "fx-slash" + (heavy ? " alt" : ""));
    if (heavy) {
      later(() => layer(stage, "fx-slash alt"), 160);
      later(() => layer(stage, "fx-slash"), 320);
    } else {
      later(() => {
        const b = layer(stage, "fx-slash");
        b.style.transform = "translateY(8%) rotate(-8deg)";
      }, 140);
    }
    // spark ticks
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    const sparks = Array.from({ length: heavy ? 40 : 24 }, () => ({
      x: w * rand(0.2, 0.8),
      y: h * rand(0.25, 0.75),
      vx: rand(-4, 8),
      vy: rand(-5, 3),
    }));
    loop((t) => {
      const p = (t - t0) / 900;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      sparks.forEach((s) => {
        s.x += s.vx;
        s.y += s.vy;
        ctx.fillStyle = heavy
          ? `rgba(230,210,140,${1 - p})`
          : `rgba(230,240,255,${1 - p})`;
        ctx.fillRect(s.x, s.y, 3, 1.5);
      });
      return p < 1;
    });
  }

  function agility(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const cx = w / 2;
    const cy = h / 2;
    const t0 = performance.now();
    loop((t) => {
      const p = (t - t0) / 1800;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      ctx.strokeStyle = `rgba(74,163,255,${0.85 - p * 0.5})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, 60 + i * 40, 28 + i * 16, t / 200 + i, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 12; i++) {
        const a = t / 180 + i * (Math.PI / 6);
        const r = 80 + Math.sin(t / 100 + i) * 20;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.4, 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(120,200,255,${0.8 * (1 - p)})`;
        ctx.fill();
      }
      return p < 1;
    });
  }

  function absorb(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const cx = w / 2;
    const cy = h / 2;
    const t0 = performance.now();
    const bits = Array.from({ length: 50 }, () => ({
      a: rand(0, Math.PI * 2),
      r: rand(80, Math.min(w, h) * 0.48),
      s: rand(1.5, 3.5),
    }));
    loop((t) => {
      const p = (t - t0) / 1800;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      bits.forEach((b) => {
        const r = b.r * (1 - p);
        const x = cx + Math.cos(b.a) * r;
        const y = cy + Math.sin(b.a) * r;
        ctx.beginPath();
        ctx.arc(x, y, b.s, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(200,255,210,${0.85 * (1 - p * 0.3)})`;
        ctx.fill();
      });
      ctx.beginPath();
      ctx.arc(cx, cy, 8 + p * 20, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(240,240,240,${0.8 - p * 0.6})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      return p < 1;
    });
  }

  function cards(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    const sparks = [];
    const deck = Array.from({ length: 22 }, (_, i) => {
      const lane = i % 3;
      const x = lane === 0 ? rand(16, w * 0.22) : lane === 1 ? rand(w * 0.78, w - 16) : rand(w * 0.08, w * 0.92);
      const vx = lane === 0 ? rand(0.3, 2.2) : lane === 1 ? rand(-2.2, -0.3) : rand(-2.2, 2.2);
      return {
        x,
        y: rand(h * 0.08, h * 0.92),
        rot: rand(-1, 1),
        vr: rand(-0.1, 0.1),
        vx,
        vy: rand(-1.8, 1.4),
        delay: i * 28,
        trail: [],
      };
    });
    loop((t) => {
      const elapsed = t - t0;
      const p = elapsed / 2200;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;

      if (Math.random() < 0.2) {
        const c = deck[Math.floor(Math.random() * deck.length)];
        if (elapsed > c.delay) {
          for (let k = 0; k < 7; k++) {
            sparks.push({
              x: c.x + rand(-8, 8),
              y: c.y + rand(-10, 10),
              vx: rand(-3.2, 3.2),
              vy: rand(-3.2, 3.2),
              life: 1,
            });
          }
        }
      }

      deck.forEach((c) => {
        const local = elapsed - c.delay;
        if (local < 0) return;
        c.x += c.vx;
        c.y += c.vy;
        c.rot += c.vr;
        c.trail.push({ x: c.x, y: c.y, rot: c.rot });
        if (c.trail.length > 12) c.trail.shift();
        const fade = Math.max(0, 1 - local / 1800);
        c.trail.forEach((tr, i) => {
          const tf = fade * (i / c.trail.length) * 0.6;
          ctx.save();
          ctx.translate(tr.x, tr.y);
          ctx.rotate(tr.rot);
          ctx.fillStyle = `rgba(170, 40, 255, ${tf})`;
          ctx.shadowColor = "rgba(200, 60, 255, 0.8)";
          ctx.shadowBlur = 10;
          ctx.fillRect(-10, -15, 20, 30);
          ctx.restore();
        });
      });

      sparks.forEach((s) => {
        s.x += s.vx;
        s.y += s.vy;
        s.life -= 0.035;
        if (s.life <= 0) return;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(230, 130, 255, ${s.life})`;
        ctx.shadowColor = "rgba(210, 80, 255, 1)";
        ctx.shadowBlur = 10;
        ctx.fill();
      });

      deck.forEach((c) => {
        const local = elapsed - c.delay;
        if (local < 0) return;
        const fade = Math.max(0, 1 - local / 1800);
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.shadowColor = "rgba(200, 50, 255, 1)";
        ctx.shadowBlur = 24;
        ctx.fillStyle = `rgba(24, 4, 40, ${0.92 * fade})`;
        ctx.fillRect(-13, -19, 26, 38);
        ctx.strokeStyle = `rgba(225, 110, 255, ${fade})`;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-13, -19, 26, 38);
        ctx.strokeStyle = `rgba(255, 190, 255, ${0.75 * fade})`;
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-9, -14, 18, 28);
        // crackling purple aura, no card-face art
        ctx.strokeStyle = `rgba(220, 140, 255, ${fade})`;
        ctx.lineWidth = 1.1;
        for (let k = 0; k < 4; k++) {
          const ox = rand(-17, 17);
          const oy = rand(-22, 22);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(ox + rand(-7, 7), oy + rand(-7, 7));
          ctx.lineTo(ox + rand(-6, 6), oy + rand(-6, 6));
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-4, -6);
        ctx.lineTo(1, 0);
        ctx.lineTo(-2, 2);
        ctx.lineTo(4, 8);
        ctx.strokeStyle = `rgba(255, 220, 255, ${fade})`;
        ctx.shadowBlur = 14;
        ctx.stroke();
        ctx.restore();
      });
      return p < 1;
    });
  }

  function bamf(stage) {
    layer(stage, "fx-flash");
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    const puffs = Array.from({ length: 26 }, () => ({
      x: w / 2 + rand(-40, 40),
      y: h / 2 + rand(-30, 30),
      r: rand(10, 36),
      vx: rand(-2.2, 2.2),
      vy: rand(-2.8, 1.2),
      growth: rand(0.3, 1.1),
    }));
    loop((t) => {
      const p = (t - t0) / 1400;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      puffs.forEach((s) => {
        s.x += s.vx;
        s.y += s.vy;
        s.r += s.growth;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(90, 40, 180, ${0.35 * (1 - p)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(180, 140, 255, ${0.4 * (1 - p)})`;
        ctx.stroke();
      });
      return p < 1;
    });
  }

  function phase(stage) {
    layer(stage, "fx-ripple");
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    loop((t) => {
      const p = (t - t0) / 1600;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      const offset = Math.sin(t / 70) * 14 * (1 - p);
      ctx.save();
      ctx.globalAlpha = 0.45 * (1 - p);
      ctx.fillStyle = "rgba(127,224,200,0.15)";
      for (let y = 0; y < h; y += 8) {
        ctx.fillRect(0, y, w, 3);
        ctx.drawImage && null;
      }
      ctx.restore();
      ctx.strokeStyle = `rgba(160,255,230,${0.7 * (1 - p)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5 + offset);
      ctx.bezierCurveTo(w * 0.3, h * 0.5 - 40, w * 0.7, h * 0.5 + 40, w, h * 0.5 - offset);
      ctx.stroke();
      const r = 30 + p * Math.min(w, h) * 0.5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(127,224,200,${0.8 - p})`;
      ctx.stroke();
      return p < 1;
    });
  }

  function frost(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    const seeds = Array.from({ length: 7 }, () => ({
      x: rand(w * 0.15, w * 0.85),
      y: rand(h * 0.15, h * 0.85),
      rot: rand(0, Math.PI),
    }));
    function branch(x, y, ang, len, depth, alpha) {
      if (depth <= 0 || len < 4) return;
      const x2 = x + Math.cos(ang) * len;
      const y2 = y + Math.sin(ang) * len;
      ctx.strokeStyle = `rgba(180, 235, 255, ${alpha})`;
      ctx.lineWidth = Math.max(0.6, depth * 0.6);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      branch(x2, y2, ang - 0.55, len * 0.55, depth - 1, alpha);
      branch(x2, y2, ang + 0.55, len * 0.55, depth - 1, alpha);
    }
    loop((t) => {
      const p = (t - t0) / 2000;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      const depth = Math.min(5, 1 + Math.floor(p * 5));
      const alpha = 0.9 * (p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3);
      seeds.forEach((s) => {
        for (let k = 0; k < 6; k++) {
          branch(s.x, s.y, s.rot + (k * Math.PI) / 3, 18 + p * 36, depth, alpha);
        }
        ctx.fillStyle = `rgba(220,250,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
      // frost veil
      ctx.fillStyle = `rgba(180,230,255,${0.08 * (1 - p)})`;
      ctx.fillRect(0, 0, w, h);
      return p < 1;
    });
  }

  function fireworks(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    const bursts = [];
    function addBurst(delay) {
      later(() => {
        const x = rand(w * 0.2, w * 0.8);
        const y = rand(h * 0.2, h * 0.65);
        const cols = [
          [255, 122, 217],
          [255, 220, 80],
          [180, 120, 255],
          [80, 220, 255],
        ];
        const col = cols[Math.floor(rand(0, cols.length))];
        const bits = Array.from({ length: 36 }, (_, i) => {
          const a = (i / 36) * Math.PI * 2;
          const sp = rand(1.4, 3.8);
          return { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col };
        });
        bursts.push({ bits, born: performance.now() });
      }, delay);
    }
    addBurst(0);
    addBurst(280);
    addBurst(540);
    addBurst(820);
    loop((t) => {
      const p = (t - t0) / 2000;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      bursts.forEach((b) => {
        const age = (t - b.born) / 1000;
        if (age < 0 || age > 1) return;
        b.bits.forEach((s) => {
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.04;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${s.col[0]},${s.col[1]},${s.col[2]},${1 - age})`;
          ctx.fill();
        });
      });
      return p < 1;
    });
  }

  function magnetic(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const cx = w / 2;
    const cy = h / 2;
    const t0 = performance.now();
    const shards = Array.from({ length: 36 }, () => ({
      a: rand(0, Math.PI * 2),
      r: rand(120, Math.min(w, h) * 0.48),
      len: rand(6, 16),
    }));
    loop((t) => {
      const p = (t - t0) / 2200;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      ctx.strokeStyle = `rgba(212, 175, 55, ${0.7 * (1 - p * 0.4)})`;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 8; i++) {
        const rot = i * (Math.PI / 8) + t / 1800;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 70 + i * 28, 140 + i * 18, rot, 0, Math.PI * 2);
        ctx.stroke();
      }
      shards.forEach((s) => {
        const r = s.r * (1 - p * 0.65);
        const x = cx + Math.cos(s.a + p * 0.6) * r;
        const y = cy + Math.sin(s.a + p * 0.6) * r;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(s.a);
        ctx.fillStyle = `rgba(200, 200, 210, ${0.85 * (1 - p)})`;
        ctx.fillRect(-s.len / 2, -1.5, s.len, 3);
        ctx.restore();
      });
      return p < 1;
    });
  }

  function shimmer(stage) {
    layer(stage, "fx-shimmer");
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    const blobs = Array.from({ length: 8 }, () => ({
      x: rand(0, w),
      y: rand(0, h),
      r: rand(40, 110),
      vx: rand(-0.6, 0.6),
      hue: rand(0, 360),
    }));
    loop((t) => {
      const p = (t - t0) / 1800;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      blobs.forEach((b) => {
        b.x += b.vx;
        b.hue += 2;
        const g = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, b.r);
        g.addColorStop(0, `hsla(${b.hue}, 70%, 60%, ${0.35 * (1 - p)})`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });
      return p < 1;
    });
  }

  function ancient(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const cx = w / 2;
    const cy = h / 2;
    const t0 = performance.now();
    loop((t) => {
      const p = (t - t0) / 2000;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      const a = 0.85 * (1 - p * 0.5);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p * 0.4);
      ctx.strokeStyle = `rgba(167, 139, 250, ${a})`;
      ctx.lineWidth = 2;
      const s = 40 + p * 120;
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.18, -s * 0.2);
        ctx.lineTo(0, s * 0.15);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.35, 0, Math.PI * 2 * Math.min(1, p * 1.4));
      ctx.stroke();
      ctx.restore();
      return p < 1;
    });
  }

  function impact(stage) {
    layer(stage, "fx-impact");
    const dossier = document.getElementById("dossier");
    if (dossier) {
      dossier.animate(
        [
          { transform: "translate(0,0)" },
          { transform: "translate(-8px, 3px)" },
          { transform: "translate(7px, -2px)" },
          { transform: "translate(-4px, 2px)" },
          { transform: "translate(0,0)" },
        ],
        { duration: 500, easing: "ease-out" }
      );
    }
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    loop((t) => {
      const p = (t - t0) / 1100;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, (p * 0.5 + i * 0.12) * Math.min(w, h), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255,70,50,${0.7 - p - i * 0.1})`;
        ctx.lineWidth = 6 - i;
        ctx.stroke();
      }
      return p < 1;
    });
  }

  function helix(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    loop((t) => {
      const p = (t - t0) / 2400;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      const cx = w / 2;
      const top = h * 0.1;
      const len = h * 0.8;
      ctx.lineWidth = 2;
      const fade = 0.9 * (p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25);
      for (let i = 0; i < 40; i++) {
        const y = top + (i / 39) * len;
        const phase = i * 0.35 + t / 200;
        const x1 = cx + Math.sin(phase) * 50;
        const x2 = cx + Math.sin(phase + Math.PI) * 50;
        ctx.fillStyle = `rgba(255, 40, 40, ${fade})`;
        ctx.beginPath();
        ctx.arc(x1, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(40, 0, 0, ${fade})`;
        ctx.beginPath();
        ctx.arc(x2, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        if (i % 3 === 0) {
          ctx.strokeStyle = `rgba(255,80,80,${0.55 * fade})`;
          ctx.beginPath();
          ctx.moveTo(x1, y);
          ctx.lineTo(x2, y);
          ctx.stroke();
        }
      }
      return p < 1;
    });
  }

  function scanGrid(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    loop((t) => {
      const p = (t - t0) / 2000;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      const fade = 0.85 * (1 - p * 0.3);
      ctx.strokeStyle = `rgba(160, 200, 220, ${fade})`;
      ctx.lineWidth = 1;
      const step = 48;
      const off = (t / 20) % step;
      for (let x = -step + off; x < w; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = -step + off; y < h; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      const y = (p * 1.2 % 1) * h;
      const g = ctx.createLinearGradient(0, y - 20, 0, y + 20);
      g.addColorStop(0, "rgba(0,229,255,0)");
      g.addColorStop(0.5, "rgba(0,229,255,0.55)");
      g.addColorStop(1, "rgba(0,229,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 20, w, 40);
      // corner brackets
      ctx.strokeStyle = `rgba(0,229,255,${fade})`;
      ctx.lineWidth = 2;
      const b = 28;
      const inset = 40;
      [
        [inset, inset, 1, 1],
        [w - inset, inset, -1, 1],
        [inset, h - inset, 1, -1],
        [w - inset, h - inset, -1, -1],
      ].forEach(([x, y0, sx, sy]) => {
        ctx.beginPath();
        ctx.moveTo(x, y0 + sy * b);
        ctx.lineTo(x, y0);
        ctx.lineTo(x + sx * b, y0);
        ctx.stroke();
      });
      return p < 1;
    });
  }

  function diamondPsi(stage) {
    psiRings(stage, "230, 220, 200");
    const { ctx, w, h } = makeCanvas(stage);
    const cx = w / 2;
    const cy = h / 2;
    const t0 = performance.now();
    loop((t) => {
      const p = (t - t0) / 1800;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      const fade = 0.9 * (1 - p * 0.5);
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + p * 0.5;
        const dist = 30 + p * 140;
        ctx.save();
        ctx.translate(Math.cos(ang) * dist, Math.sin(ang) * dist);
        ctx.rotate(Math.PI / 4);
        ctx.strokeStyle = `rgba(245,240,230,${fade})`;
        ctx.fillStyle = `rgba(255,255,255,${0.12 * fade})`;
        ctx.lineWidth = 1.5;
        const s = 10 + (i % 3) * 4;
        ctx.beginPath();
        ctx.rect(-s / 2, -s / 2, s, s);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      return p < 1;
    });
  }

  function coils(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    loop((t) => {
      const p = (t - t0) / 2200;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      const fade = 0.9 * (p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3);
      // green mist
      const mist = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.min(w, h) * 0.5);
      mist.addColorStop(0, `rgba(80,255,120,${0.12 * fade})`);
      mist.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, w, h);
      for (let c = 0; c < 4; c++) {
        ctx.beginPath();
        const base = h * (0.2 + c * 0.15);
        for (let x = 0; x <= w; x += 6) {
          const y =
            base +
            Math.sin(x * 0.02 + t / 200 + c) * 28 +
            Math.sin(x * 0.01 + c) * 18;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(160, 255, 180, ${fade})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = "rgba(80,255,120,0.8)";
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      return p < 1;
    });
  }


  function hexChaos(stage) {
    const { ctx, w, h } = makeCanvas(stage);
    const cx = w / 2, cy = h / 2;
    const t0 = performance.now();
    const hexPath = (x, y, r) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + (i / 6) * Math.PI * 2;
        const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    loop((t) => {
      const p = (t - t0) / 2000;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      const fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
      const mist = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(w, h) * 0.55);
      mist.addColorStop(0, "rgba(227,38,47," + (0.22 * fade) + ")");
      mist.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + p * 1.4;
        const dist = 40 + p * 200 + (i % 3) * 16;
        const x = cx + Math.cos(ang) * dist;
        const y = cy + Math.sin(ang) * dist;
        const r = 8 + (i % 4) * 4 + p * 8;
        hexPath(x, y, r);
        ctx.strokeStyle = "rgba(227,38,47," + (0.85 * fade) + ")";
        ctx.fillStyle = "rgba(255,80,90," + (0.12 * fade) + ")";
        ctx.lineWidth = 2;
        ctx.shadowColor = "rgba(227,38,47,0.9)";
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      // inner ring
      ctx.beginPath();
      ctx.arc(cx, cy, 20 + p * 160, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,180,180," + (0.5 * fade) + ")";
      ctx.lineWidth = 2;
      ctx.stroke();
      return p < 1;
    });
  }

  function generic(stage) {
    layer(stage, "fx-generic");
    const { ctx, w, h } = makeCanvas(stage);
    const t0 = performance.now();
    loop((t) => {
      const p = (t - t0) / 1400;
      ctx.clearRect(0, 0, w, h);
      if (p > 1) return false;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 20 + p * 220, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,229,255,${0.7 - p * 0.7})`;
      ctx.lineWidth = 3;
      ctx.stroke();
      return p < 1;
    });
  }

  const map = {
    "optic-beam": opticBeam,
    "psi-rings": (s) => psiRings(s, "0, 200, 255"),
    "psi-phoenix": (s) => psiRings(s, "255, 90, 140", "phoenix"),
    storm: stormFx,
    "claw-slash": (s) => clawSlash(s, false),
    "claw-heavy": (s) => clawSlash(s, true),
    agility,
    absorb,
    cards,
    bamf,
    phase,
    frost,
    fireworks,
    magnetic,
    shimmer,
    ancient,
    impact,
    helix,
    "scan-grid": scanGrid,
    "diamond-psi": diamondPsi,
    coils,
    "hex-chaos": hexChaos,
    generic,
  };

  global.CerebroFX = {
    play(stage, name) {
      stopAll(stage);
      if (!stage || reduced()) return;
      const fn = map[name] || map.generic;
      fn(stage);
    },
    stop: stopAll,
    reduced,
  };
})(window);
