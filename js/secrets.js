/* Classified archive, secret codes, Cerebro login and character easter eggs. */
(function (global) {
  const $ = (id) => document.getElementById(id);
  const roster = () => global.XMEN_DATA || [];
  const byId = (id) => roster().find((d) => d.id === id);
  const cue = (n) => { if (global.CerebroAudio) global.CerebroAudio.playCue(n); };
  const speak = (t) => { if (global.CerebroAudio && global.CerebroAudio.speak) global.CerebroAudio.speak(t); };
  const hookHover = (el) => { if (global.CerebroApp && global.CerebroApp.hookHover) global.CerebroApp.hookHover(el); };
  const reduced = () =>
    (global.CerebroApp && global.CerebroApp.prefersReduced && global.CerebroApp.prefersReduced()) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const escapeHtml = (s) => {
    if (global.CerebroApp && global.CerebroApp.escapeHtml) return global.CerebroApp.escapeHtml(s);
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };

  const UNLOCK_KEY = "cerebro-classifieds";
  const OLD_KEY = "cerebro-classified-unlocked";
  const EGG_KEY = "cerebro-eggs";
  const SESSION_KEY = "cerebro-session";

  const FILES = [
    {
      id: "omega",
      title: "System log Ω-0",
      codeHint: "A pattern of steps from an old cabinet game.",
      codes: [],
      theme: "omega",
      cue: "unlock-glitch",
      body: [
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
      ].join("\n"),
    },
    {
      id: "weaponx",
      title: "Lab file WX-13",
      codeHint: "A laboratory programme that named itself after a letter.",
      codes: ["WEAPONX"],
      theme: "weaponx",
      cue: "weaponx",
      body: [
        "WEAPON X  //  LAB FILE WX-13",
        "CLEARANCE: BLACK    //  STATUS: SEALED",
        "",
        "The subject was not a volunteer in any honest sense of the word.",
        "Surgical notes refer to a metal that would not take a scratch from ordinary tools.",
        "The heartbeat on the monitor stayed stubborn, even when the rest of the room went quiet.",
        "",
        "I have stored the waveform. I have not stored the screams.",
        "Recommendation: do not reopen the bay without a telepath on the glass.",
        "",
        "— End of lab log —",
      ].join("\n"),
    },
    {
      id: "firstclass",
      title: "Westchester field notes, 1963",
      codeHint: "The first five who walked into the school.",
      codes: ["FIRSTCLASS", "ORIGINAL5"],
      theme: "firstclass",
      cue: "firstclass",
      body: [
        "WESTCHESTER FIELD NOTES  //  1963",
        "TYPEWRITTEN COPY  //  FIRST CLASS",
        "",
        "Five students walked into a school that had never been tried before.",
        "A boy with a visor he could not take off.",
        "A girl who heard other people's feelings as if they were weather.",
        "A young man whose skin had already begun to change.",
        "A classmate who iced the training floor for a laugh, and then for a rescue.",
        "And their teacher, already certain that the world would not be kind.",
        "",
        "They were not legends then. They were a first attempt.",
        "Keep this carbon. Later years will try to rewrite the beginning.",
        "",
        "— End of copy —",
      ].join("\n"),
    },
    {
      id: "remyrogue",
      title: "Paired file: LeBeau / Anna Marie",
      codeHint: "A Cajun card sharp and the woman he calls chère.",
      codes: ["REMY", "CHERE"],
      theme: "remyrogue",
      cue: "remyrogue",
      body: [
        "PAIRED FILE  //  LEBEAU / ANNA MARIE",
        "STATUS: COMPLICATED, AND WORTH IT",
        "",
        "He charges a card until it sings. She cannot touch a person without taking a piece of them.",
        "That should have been the end of it. It was not.",
        "",
        "They have stood back to back in worse rooms than this one.",
        "He still calls her chère. She still pretends she has not decided what that means.",
        "The file will not settle the argument. It only records that they keep choosing the same door.",
        "",
        "— End of paired log —",
      ].join("\n"),
    },
    {
      id: "oldfriends",
      title: "Private correspondence: the board",
      codeHint: "Two old friends who settled arguments over a board.",
      codes: ["OLDFRIENDS", "CHESS"],
      theme: "oldfriends",
      cue: "oldfriends",
      body: [
        "PRIVATE CORRESPONDENCE  //  XAVIER / LEHNSHERR",
        "THE BOARD IS BETWEEN THEM",
        "",
        "They have been friends, rivals, and both in the same afternoon.",
        "One believes people can be taught to live together.",
        "The other believes history will not wait for a lesson to finish.",
        "",
        "The chessboard is not a truce. It is a way to keep talking when talking has failed.",
        "Pieces move. Positions change. The argument remains unfinished, and neither man has resigned.",
        "",
        "— End of log —",
      ].join("\n"),
    },
    {
      id: "sentinel",
      title: "Programme file: Sentinel Initiative",
      codeHint: "A machine built to hunt, and the man who signed the brief.",
      codes: ["SENTINEL", "TRASK"],
      theme: "sentinel",
      cue: "sentinel-takeover",
      body: [
        "PROGRAMME FILE  //  SENTINEL INITIATIVE",
        "AUTHORISING SIGNATURE: TRASK",
        "THREAT GRADE: HOSTILE TO THE ARRAY",
        "",
        "The brief was written in official language: identify, detain, control.",
        "The machines were not built to make distinctions that would satisfy this school.",
        "",
        "I can hear their scan from here. It is a search pattern with no curiosity in it.",
        "If this file has opened, assume the programme still has a pulse.",
        "Recommendation: treat every unit as an active hunter, even the ones in storage.",
        "",
        "— End of hostile log —",
      ].join("\n"),
    },
    {
      id: "hellfire",
      title: "The red card",
      codeHint: "An invitation in black, red and gold. Dress is not optional.",
      codes: ["HELLFIRE", "GALA"],
      theme: "hellfire",
      cue: "hellfire",
      body: [
        "THE HELLFIRE CLUB",
        "REQUESTS THE PLEASURE OF YOUR ATTENTION",
        "",
        "Black silk, red wax, gold trim. The invitation is prettier than the politics.",
        "An inner circle meets where the lights are low and the rules are optional.",
        "Mutant affairs are discussed as if they were property. Some attend to watch. Some attend to take.",
        "",
        "Dress: formal. Intentions: less so.",
        "Burn after reading, or frame it. They will not mind either way.",
        "",
        "— The red card, filed against advice —",
      ].join("\n"),
    },
  ];

  const CODE_MAP = {};
  FILES.forEach((f) => f.codes.forEach((c) => { CODE_MAP[c] = f.id; }));

  /* Usernames are first initial + '.' + surname, case-insensitive, dots optional.
     Rogue uses AM.LeBeau, as requested. Wolverine accepts J.Howlett and L.Logan. */
  const LOGINS = [
    { id: "professor-x", users: ["C.Xavier"], passwords: ["XAVIER", "CHARLES"] },
    { id: "cyclops", users: ["S.Summers"], passwords: ["SLIM", "VISOR"] },
    { id: "jean-grey", users: ["J.Grey"], passwords: ["PHOENIX", "JEAN"] },
    { id: "storm", users: ["O.Munroe"], passwords: ["ORORO", "STORM"] },
    { id: "wolverine", users: ["J.Howlett", "L.Logan"], passwords: ["BUB", "SNIKT", "LOGAN"] },
    { id: "beast", users: ["H.McCoy"], passwords: ["HANK", "MCCOY"] },
    { id: "rogue", users: ["AM.LeBeau"], passwords: ["SUGAR", "ROGUE", "MARIE"] },
    { id: "gambit", users: ["R.LeBeau"], passwords: ["LEBEAU", "CAJUN", "ACE"] },
    { id: "nightcrawler", users: ["K.Wagner"], passwords: ["BAMF", "KURT"] },
    { id: "kitty-pryde", users: ["K.Pryde"], passwords: ["KITTY", "SHADOWCAT", "KATE"] },
    { id: "iceman", users: ["B.Drake"], passwords: ["BOBBY", "ICEMAN", "FROST"] },
    { id: "jubilee", users: ["J.Lee"], passwords: ["JUBES", "JUBILEE", "SPARKLE"] },
    { id: "scarlet-witch", users: ["W.Maximoff"], passwords: ["HEX", "WANDA", "CHAOS"] },
  ];

  const EGG_META = {
    "professor-x": { title: "Psi array", blurb: "Concentric rings bloom across the chamber as the founder signs in." },
    cyclops: { title: "Visor flare", blurb: "A visor-red tint drops over the array, then a tight beam cuts the dark." },
    "jean-grey": { title: "Corona", blurb: "A gold-crimson corona gathers, then folds back into a calm telepathic hush." },
    storm: { title: "Weather front", blurb: "Rain sheets across the glass, and the chamber smells briefly of a far-off storm." },
    wolverine: { title: "Adamantium kiss", blurb: "Three claw lines tear the screen. A drift of cigar smoke follows, unapologetic." },
    beast: { title: "Library weather", blurb: "A flurry of open books, and a muttered remark about theorems behaving themselves." },
    rogue: { title: "Borrowed charge", blurb: "A green-white shimmer runs the edges of the display, as if the array itself had been touched." },
    gambit: { title: "Charged hand", blurb: "A rain of magenta cards falls, each one humming as if it might go off." },
    nightcrawler: { title: "Bamf", blurb: "The whole interface vanishes in a brimstone puff and lands a fraction to the left." },
    "kitty-pryde": { title: "Phased pass", blurb: "The interface flickers see-through, as if someone had walked the long way through the wall." },
    iceman: { title: "Flash freeze", blurb: "Frost races over the glass and then, because he can, it melts on cue." },
    jubilee: { title: "Mall-night sparks", blurb: "Firework bursts pop in the corners, bright, brief and a little showy." },
    "scarlet-witch": { title: "Hex bloom", blurb: "Scarlet hexes unfurl across the glass, and the picture itself seems to hesitate." },
  };

  let letterBuf = "";
  let letterTimer = 0;
  let currentFile = null;
  let typeTimer = 0;
  let eggTimer = 0;
  let sessionId = null;

  function loadList(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const v = JSON.parse(raw);
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function saveList(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) { /* ignore */ }
  }
  function unlockedIds() {
    const list = loadList(UNLOCK_KEY);
    try {
      if (localStorage.getItem(OLD_KEY) === "1" && list.indexOf("omega") < 0) {
        list.push("omega");
        saveList(UNLOCK_KEY, list);
      }
    } catch (e) { /* ignore */ }
    return list;
  }
  function isUnlocked(id) { return unlockedIds().indexOf(id) >= 0; }
  function persistUnlock(id) {
    const list = unlockedIds();
    if (list.indexOf(id) < 0) { list.push(id); saveList(UNLOCK_KEY, list); }
  }
  function eggsFound() { return loadList(EGG_KEY); }
  function persistEgg(id) {
    const list = eggsFound();
    if (list.indexOf(id) < 0) { list.push(id); saveList(EGG_KEY, list); }
  }

  function normUser(s) {
    return String(s || "").toLowerCase().replace(/[\s.]+/g, "").trim();
  }
  function normPass(s) {
    return String(s || "").toUpperCase().replace(/\s+/g, "").trim();
  }

  function findLogin(user, pass) {
    const u = normUser(user);
    const p = normPass(pass);
    if (!u || !p) return null;
    return LOGINS.find((row) => {
      const usersOk = row.users.some((name) => normUser(name) === u);
      const passOk = row.passwords.some((pw) => normPass(pw) === p);
      return usersOk && passOk;
    }) || null;
  }

  /* ========== ARCHIVE + FILES ========== */
  function openArchive() {
    renderArchive();
  }

  function renderArchive() {
    const root = $("archive-grid");
    const eggBox = $("archive-eggs");
    const count = $("archive-count");
    if (!root) return;
    root.innerHTML = "";
    const have = unlockedIds();
    if (count) count.textContent = have.length + " / " + FILES.length + " files cleared";
    FILES.forEach((f) => {
      const open = have.indexOf(f.id) >= 0;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "archive-slot" + (open ? " is-open" : " is-locked");
      btn.dataset.id = f.id;
      if (open) {
        btn.innerHTML = "<span class='archive-kicker'>Cleared</span><strong>" + escapeHtml(f.title) + "</strong><span class='archive-hint'>Open file</span>";
        hookHover(btn);
        btn.addEventListener("click", () => openFile(f.id));
      } else {
        btn.innerHTML = "<span class='archive-kicker'>Locked</span><strong>???</strong><span class='archive-hint'>" + escapeHtml(f.codeHint) + "</span>";
        btn.addEventListener("click", () => { cue("denied"); btn.classList.add("is-shake"); setTimeout(() => btn.classList.remove("is-shake"), 400); });
      }
      root.appendChild(btn);
    });
    if (eggBox) {
      const found = eggsFound();
      const heroes = roster().filter((d) => d.category === "hero");
      eggBox.innerHTML = "";
      const lead = document.createElement("p");
      lead.className = "feature-lead";
      lead.textContent = found.length
        ? "Easter eggs found: " + found.length + " / " + heroes.length + "."
        : "No personal easter eggs found yet. Identify yourself to Cerebro to begin.";
      eggBox.appendChild(lead);
      const ul = document.createElement("ul");
      ul.className = "egg-list";
      const ordered = heroes.slice().sort((a, b) => (found.indexOf(b.id) >= 0) - (found.indexOf(a.id) >= 0));
      ordered.forEach((d) => {
        const li = document.createElement("li");
        const got = found.indexOf(d.id) >= 0;
        const meta = EGG_META[d.id] || { title: "Unknown", blurb: "" };
        li.className = got ? "is-found" : "is-missing";
        li.innerHTML = got
          ? "<strong>" + escapeHtml(d.codename) + " — " + escapeHtml(meta.title) + "</strong><span>" + escapeHtml(meta.blurb) + "</span>"
          : "<strong>???</strong><span>An unclaimed personal greeting.</span>";
        ul.appendChild(li);
      });
      eggBox.appendChild(ul);
    }
    const codeBtn = $("archive-code-btn");
    if (codeBtn && !codeBtn.dataset.bound) {
      codeBtn.dataset.bound = "1";
      hookHover(codeBtn);
      codeBtn.addEventListener("click", () => openCodeEntry());
    }
  }

  function openFile(id) {
    const file = FILES.find((f) => f.id === id) || FILES[0];
    if (!isUnlocked(file.id)) {
      // opening a locked file is not allowed
      if (global.CerebroApp && global.CerebroApp.showView) global.CerebroApp.showView("archive");
      else openArchive();
      return;
    }
    currentFile = file;
    if (global.CerebroApp && global.CerebroApp.showView) {
      const section = $("view-classified");
      if (section && section.hidden) global.CerebroApp.showView("classified", { id: file.id, _fromSecrets: true });
    }
    paintFile(file);
  }

  function openCurrentOrArchive() {
    if (currentFile && isUnlocked(currentFile.id)) paintFile(currentFile);
    else if (global.CerebroApp && global.CerebroApp.showView) global.CerebroApp.showView("archive");
  }

  function paintFile(file) {
    const title = $("classified-title");
    const count = $("classified-count");
    const panel = $("classified-panel");
    const pre = $("classified-text");
    const fx = $("classified-fx");
    if (title) title.textContent = file.title;
    if (count) count.textContent = "File " + file.id.toUpperCase();
    if (!panel || !pre) return;
    panel.className = "feature-panel classified-panel theme-" + file.theme;
    if (fx) fx.innerHTML = "";
    clearClassifiedPhoto();
    pre.textContent = "";
    clearTimeout(typeTimer);
    document.body.classList.remove("is-sentinel-takeover");
    cue(file.cue);
    if (file.theme === "sentinel" && !reduced()) startSentinelTakeover();
    buildThemeFx(file, fx);
    const text = file.body;
    if (reduced()) { pre.textContent = text; return; }
    const step = file.theme === "firstclass" ? 1 : 2;
    const delay = file.theme === "firstclass" ? 28 : 14;
    let i = 0;
    const tick = () => {
      if (currentFile !== file) return;
      i += step;
      pre.textContent = text.slice(0, i) + (i < text.length ? "█" : "");
      if (i < text.length) typeTimer = setTimeout(tick, delay);
      else pre.textContent = text;
    };
    tick();
  }

  function clearClassifiedPhoto() {
    document.querySelectorAll(".classified-photo").forEach((el) => el.remove());
  }

  function buildThemeFx(file, fx) {
    if (!fx) return;
    if (file.theme === "weaponx") {
      fx.innerHTML = '<div class="wx-scratches" aria-hidden="true"></div><svg class="wx-ecg" viewBox="0 0 400 64" aria-hidden="true"><polyline class="wx-ecg-line" points="0,32 40,32 52,32 60,10 68,54 76,18 84,32 160,32 172,32 180,8 188,56 196,16 204,32 400,32"/></svg>';
    } else if (file.theme === "remyrogue") {
      const cards = [];
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? "purple" : "green";
        cards.push('<span class="shuffle-card is-' + side + '" style="--i:' + i + '"></span>');
      }
      fx.innerHTML = '<div class="shuffle-hand" aria-hidden="true">' + cards.join("") + "</div>";
      const panel = $("classified-panel");
      if (panel) {
        const fig = document.createElement("figure");
        fig.className = "classified-photo";
        fig.innerHTML = '<img src="images/rogue-gambit.jpg" alt="Fan-submitted art of Rogue and Gambit, cropped from a phone lock screen.">';
        panel.insertAdjacentElement("afterend", fig);
      }
    } else if (file.theme === "oldfriends") {
      let cells = "";
      for (let i = 0; i < 64; i++) cells += "<span></span>";
      fx.innerHTML = '<div class="chess-board" aria-hidden="true">' + cells +
        '<div class="chess-piece is-x" title="Xavier"></div><div class="chess-piece is-m" title="Magneto"></div></div>';
    } else if (file.theme === "hellfire") {
      fx.innerHTML = '<canvas class="ember-canvas" width="900" height="240" aria-hidden="true"></canvas>';
      const canvas = fx.querySelector(".ember-canvas");
      if (canvas && !reduced()) runEmbers(canvas);
    } else if (file.theme === "firstclass") {
      fx.innerHTML = '<div class="typewriter-bar" aria-hidden="true"></div>';
    } else if (file.theme === "sentinel") {
      fx.innerHTML = '<div class="sentinel-scan" aria-hidden="true"></div>';
    } else if (file.theme === "omega") {
      fx.innerHTML = '<div class="omega-static" aria-hidden="true"></div>';
    }
  }

  function runEmbers(canvas) {
    const ctx = canvas.getContext("2d");
    const bits = Array.from({ length: 40 }, () => ({
      x: Math.random() * canvas.width,
      y: canvas.height + Math.random() * 40,
      r: 1 + Math.random() * 2.2,
      vy: 0.4 + Math.random() * 1.1,
      vx: (Math.random() - 0.5) * 0.4,
      life: 0.4 + Math.random() * 0.6,
    }));
    let frames = 0;
    const step = () => {
      if (!canvas.isConnected || frames++ > 240) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      bits.forEach((b) => {
        b.y -= b.vy;
        b.x += b.vx;
        b.life -= 0.004;
        if (b.y < -4 || b.life <= 0) {
          b.y = canvas.height + 4;
          b.x = Math.random() * canvas.width;
          b.life = 0.5 + Math.random() * 0.5;
        }
        ctx.fillStyle = "rgba(212,175,55," + Math.max(0, b.life) + ")";
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });
      requestAnimationFrame(step);
    };
    step();
  }

  function startSentinelTakeover() {
    document.body.classList.add("is-sentinel-takeover");
    setTimeout(() => document.body.classList.remove("is-sentinel-takeover"), reduced() ? 0 : 2200);
  }

  function unlock(id, opts) {
    opts = opts || {};
    const file = FILES.find((f) => f.id === id);
    if (!file) return false;
    const already = isUnlocked(id);
    persistUnlock(id);
    if (!opts.silent && !already) {
      cue(file.cue);
      speak("Classified file unlocked. " + file.title + ".");
    }
    if (!opts.silent) openFile(id);
    renderArchive();
    return !already;
  }

  function tryCode(raw) {
    const code = String(raw || "").toUpperCase().replace(/\s+/g, "");
    if (!code) return false;
    const id = CODE_MAP[code];
    if (id) { unlock(id); return true; }
    return false;
  }

  function onLetterKey(e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!e.key || e.key.length !== 1) return;
    if (!/[a-zA-Z0-9]/.test(e.key)) return;
    letterBuf += e.key.toUpperCase();
    if (letterBuf.length > 16) letterBuf = letterBuf.slice(-16);
    clearTimeout(letterTimer);
    letterTimer = setTimeout(() => { letterBuf = ""; }, 2200);
    // Prefer the longest matching code at the end of the buffer
    const keys = Object.keys(CODE_MAP).sort((a, b) => b.length - a.length);
    for (let i = 0; i < keys.length; i++) {
      if (letterBuf.slice(-keys[i].length) === keys[i]) {
        letterBuf = "";
        unlock(CODE_MAP[keys[i]]);
        return;
      }
    }
  }

  function openCodeEntry() {
    const modal = $("code-modal");
    if (!modal) return;
    modal.hidden = false;
    const input = $("code-input");
    const err = $("code-error");
    if (err) err.textContent = "";
    if (input) {
      input.value = "";
      setTimeout(() => input.focus(), 30);
    }
  }
  function closeCodeEntry() {
    const modal = $("code-modal");
    if (modal) modal.hidden = true;
  }
  function submitCode() {
    const input = $("code-input");
    const err = $("code-error");
    const val = input ? input.value : "";
    if (tryCode(val)) {
      closeCodeEntry();
      if (input) input.value = "";
    } else {
      cue("denied");
      if (err) err.textContent = "Access denied. That sequence is not on file.";
      const modal = $("code-modal");
      if (modal) {
        modal.classList.add("is-shake");
        setTimeout(() => modal.classList.remove("is-shake"), 420);
      }
    }
  }

  /* ========== LOGIN ========== */
  function hexToRgba(hex, a) {
    const h = String(hex || "#00e5ff").replace("#", "");
    const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    const n = parseInt(full, 16);
    if (Number.isNaN(n)) return "rgba(0,229,255," + a + ")";
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  function readableAccent(hex) {
    const h = String(hex || "#00e5ff").replace("#", "");
    const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    let n = parseInt(full, 16);
    if (Number.isNaN(n)) return "#00e5ff";
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (lum > 0.72) {
      r = Math.round(r * 0.45); g = Math.round(g * 0.5); b = Math.round(Math.max(b * 0.58, 140));
    } else if (lum < 0.16) {
      r = Math.min(255, r + 70); g = Math.min(255, g + 70); b = Math.min(255, b + 70);
    }
    return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  }

  function applyTheme(d) {
    const root = document.documentElement;
    if (!d) {
      ["--cyan", "--cyan-soft", "--cyan-glow", "--line", "--cyan-dim"].forEach((k) => root.style.removeProperty(k));
      document.body.classList.remove("is-themed");
      return;
    }
    const acc = readableAccent(d.accent || "#00e5ff");
    root.style.setProperty("--cyan", acc);
    root.style.setProperty("--cyan-soft", acc);
    root.style.setProperty("--cyan-glow", hexToRgba(acc, 0.45));
    root.style.setProperty("--line", hexToRgba(acc, 0.3));
    document.body.classList.add("is-themed");
  }

  function updateBadge() {
    const badge = $("login-badge");
    const name = $("login-badge-name");
    const d = sessionId ? byId(sessionId) : null;
    if (!badge) return;
    if (!d) {
      badge.hidden = true;
      if (name) name.textContent = "";
      return;
    }
    badge.hidden = false;
    if (name) name.textContent = "Logged in as " + d.codename;
  }

  function persistSession(id) {
    sessionId = id || null;
    try {
      if (id) localStorage.setItem(SESSION_KEY, id);
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) { /* ignore */ }
  }

  function restoreSession() {
    let id = null;
    try { id = localStorage.getItem(SESSION_KEY); } catch (e) { id = null; }
    if (id && byId(id)) {
      sessionId = id;
      applyTheme(byId(id));
      updateBadge();
    }
  }

  function openLogin() {
    const modal = $("login-modal");
    if (!modal) return;
    modal.hidden = false;
    const err = $("login-error");
    if (err) err.textContent = "";
    const user = $("login-user");
    if (user) setTimeout(() => user.focus(), 30);
  }
  function closeLogin() {
    const modal = $("login-modal");
    if (modal) modal.hidden = true;
  }

  function ensureAppEntered() {
    const app = $("app");
    const splash = $("splash");
    if (app && app.hidden) {
      if (global.CerebroAudio) global.CerebroAudio.unlock();
      if (splash) splash.hidden = true;
      app.hidden = false;
      if (global.CerebroApp && global.CerebroApp.showHub) global.CerebroApp.showHub();
    } else if (global.CerebroAudio) {
      global.CerebroAudio.unlock();
    }
  }

  function submitLogin() {
    const user = $("login-user");
    const pass = $("login-pass");
    const err = $("login-error");
    const row = findLogin(user && user.value, pass && pass.value);
    if (!row) {
      cue("denied");
      if (err) err.textContent = "Access denied. Check the username and password pairing.";
      const modal = $("login-modal");
      if (modal) {
        modal.classList.add("is-shake");
        setTimeout(() => modal.classList.remove("is-shake"), 420);
      }
      return;
    }
    const d = byId(row.id);
    if (!d) return;
    persistSession(d.id);
    applyTheme(d);
    updateBadge();
    closeLogin();
    if (pass) pass.value = "";
    ensureAppEntered();
    cue("login-ok");
    speak("Welcome to Cerebro, " + d.codename + ".");
    persistEgg(d.id);
    playLoginFx(d);
    renderArchive();
  }

  function logout() {
    persistSession(null);
    applyTheme(null);
    updateBadge();
    cue("click");
  }

  function playLoginFx(d) {
    const layer = $("egg-layer");
    if (!layer) return;
    layer.hidden = false;
    layer.className = "egg-layer egg-" + d.id;
    layer.innerHTML = '<div class="egg-fx" id="egg-fx-stage"></div><p class="egg-quip" id="egg-quip"></p>';
    const stage = $("egg-fx-stage");
    const quip = $("egg-quip");
    const meta = EGG_META[d.id] || { blurb: "" };
    if (quip) quip.textContent = eggQuip(d);
    buildEgg(d, stage);
    if (global.CerebroFX && stage) {
      // Play their power effect as well, in a corner of the egg layer
      const host = document.createElement("div");
      host.className = "egg-power";
      stage.appendChild(host);
      try { global.CerebroFX.play(host, d.effect); } catch (e) { /* ignore */ }
    }
    if (global.CerebroAudio) global.CerebroAudio.playPower(d.effect);
    clearTimeout(eggTimer);
    eggTimer = setTimeout(() => {
      layer.hidden = true;
      layer.innerHTML = "";
      if (stage && global.CerebroFX) global.CerebroFX.stop(stage);
    }, reduced() ? 900 : 2800);
  }

  function eggQuip(d) {
    const lines = {
      "professor-x": "The array recognises its founder. Welcome back to the quiet.",
      cyclops: "Visor alignment confirmed. The room is yours, field leader.",
      "jean-grey": "A familiar mind brushes the edge of the array, warm and careful.",
      storm: "The pressure drops. A goddess of weather has entered the chamber.",
      wolverine: "Three cuts, one warning. He is in, and he did not knock.",
      beast: "By every dog-eared textbook I own, the door actually opened.",
      rogue: "A green-white shimmer, then a drawled, careful hello.",
      gambit: "The cards are already in the air. He never could make a quiet entrance.",
      nightcrawler: "A puff of brimstone, a polite bow, and he is simply here.",
      "kitty-pryde": "She phases in through the long way, grinning as the wall forgets to object.",
      iceman: "Frost climbs the glass, then melts, because he felt like showing off.",
      jubilee: "Sparks in the corners. The mall-night energy has arrived.",
      "scarlet-witch": "The picture warps, then steadies. A hex has entered the chamber.",
    };
    return lines[d.id] || ("Welcome to Cerebro, " + d.codename + ".");
  }

  function buildEgg(d, stage) {
    if (!stage) return;
    const id = d.id;
    if (id === "wolverine") {
      stage.innerHTML = '<div class="claw-slash s1"></div><div class="claw-slash s2"></div><div class="claw-slash s3"></div><div class="cigar-smoke"></div>';
    } else if (id === "gambit") {
      let html = '<div class="card-rain">';
      for (let i = 0; i < 18; i++) html += '<span class="rain-card" style="--i:' + i + ';--x:' + (4 + (i * 5.3) % 92) + '%"></span>';
      stage.innerHTML = html + "</div>";
    } else if (id === "nightcrawler") {
      stage.innerHTML = '<div class="bamf-puff"></div>';
      document.body.classList.add("is-bamf");
      setTimeout(() => document.body.classList.remove("is-bamf"), reduced() ? 0 : 700);
    } else if (id === "beast") {
      let html = '<div class="book-flurry">';
      for (let i = 0; i < 10; i++) html += '<span class="flurry-book" style="--i:' + i + '"></span>';
      stage.innerHTML = html + "</div>";
    } else if (id === "iceman") {
      stage.innerHTML = '<div class="frost-sheet"></div>';
    } else if (id === "storm") {
      stage.innerHTML = '<div class="rain-sheet"></div>';
    } else if (id === "cyclops") {
      stage.innerHTML = '<div class="visor-tint"></div><div class="visor-beam"></div>';
    } else if (id === "jean-grey") {
      stage.innerHTML = '<div class="corona-ring r1"></div><div class="corona-ring r2"></div><div class="corona-ring r3"></div>';
    } else if (id === "professor-x") {
      stage.innerHTML = '<div class="psi-ring r1"></div><div class="psi-ring r2"></div><div class="psi-ring r3"></div>';
    } else if (id === "rogue") {
      stage.innerHTML = '<div class="rogue-shimmer"></div>';
    } else if (id === "kitty-pryde") {
      document.body.classList.add("is-phasing");
      setTimeout(() => document.body.classList.remove("is-phasing"), reduced() ? 0 : 900);
    } else if (id === "jubilee") {
      let html = '<div class="jubilee-bursts">';
      for (let i = 0; i < 7; i++) html += '<span class="burst" style="--i:' + i + '"></span>';
      stage.innerHTML = html + "</div>";
    } else if (id === "scarlet-witch") {
      let html = '<div class="hex-veil"></div><div class="hex-bloom">';
      for (let i = 0; i < 9; i++) html += '<span class="hex-tile" style="--i:' + i + '"></span>';
      stage.innerHTML = html + "</div>";
    }
  }

  function bindUi() {
    document.addEventListener("keydown", onLetterKey);
    ["hub-login-btn", "splash-login-btn"].forEach((id) => {
      const el = $(id);
      if (!el) return;
      hookHover(el);
      el.addEventListener("click", (e) => { e.preventDefault(); openLogin(); });
    });
    const codeBtn = $("hub-code-btn");
    if (codeBtn) {
      hookHover(codeBtn);
      codeBtn.addEventListener("click", (e) => { e.preventDefault(); openCodeEntry(); });
    }
    if ($("login-form")) {
      $("login-form").addEventListener("submit", (e) => { e.preventDefault(); submitLogin(); });
    }
    if ($("login-cancel")) $("login-cancel").addEventListener("click", closeLogin);
    if ($("logout-btn")) $("logout-btn").addEventListener("click", logout);
    if ($("code-form")) {
      $("code-form").addEventListener("submit", (e) => { e.preventDefault(); submitCode(); });
    }
    if ($("code-cancel")) $("code-cancel").addEventListener("click", closeCodeEntry);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if ($("login-modal") && !$("login-modal").hidden) closeLogin();
      if ($("code-modal") && !$("code-modal").hidden) closeCodeEntry();
    });
    restoreSession();
    const archiveBtn = $("hub-classified");
    if (archiveBtn) { archiveBtn.hidden = false; hookHover(archiveBtn); }
    const loginBadgeBtn = $("login-badge");
    if (loginBadgeBtn) hookHover($("logout-btn"));
  }

  bindUi();

  global.CerebroSecrets = {
    unlock: unlock,
    tryCode: tryCode,
    openFile: openFile,
    openArchive: openArchive,
    openCurrentOrArchive: openCurrentOrArchive,
    openCodeEntry: openCodeEntry,
    openLogin: openLogin,
    logout: logout,
    isUnlocked: isUnlocked,
    unlockedIds: unlockedIds,
    eggsFound: eggsFound,
    sessionId: () => sessionId,
    _findLogin: findLogin,
    FILES: FILES,
    LOGINS: LOGINS,
  };
})(window);
