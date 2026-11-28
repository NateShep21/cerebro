(function () {
  const data = window.XMEN_DATA || [];
  const $ = (id) => document.getElementById(id);

  const splash = $("splash");
  const enterBtn = $("enter-btn");
  const app = $("app");
  const backBtn = $("back-btn");
  const humBtn = $("hum-btn");
  const soundBtn = $("sound-btn");
  const statusScan = $("status-scan");
  const statusText = $("status-text");
  const viewHub = $("view-hub");
  const viewRoster = $("view-roster");
  const rosterTitle = $("roster-title");
  const rosterCount = $("roster-count");
  const cardGrid = $("card-grid");
  const emptyState = $("empty-state");
  const rosterSearch = $("roster-search");
  const filterAff = $("filter-aff");
  const filterPower = $("filter-power");
  const clearFilters = $("clear-filters");
  const hubSearchForm = $("hub-search-form");
  const hubSearch = $("hub-search");
  const sigCount = $("sig-count");
  const modal = $("modal");
  const modalClose = $("modal-close");
  const fxStage = $("fx-stage");
  const dossier = $("dossier");

  let currentCategory = "hero"; // hero | villain | all
  let lastFocus = null;
  let scanTimer = 0;
  let audio = { ctx: null, nodes: [], on: false };

  const SCAN_LINES = [
    "Standby",
    "Scanning North America",
    "Signature lock",
    "Array stable",
    "Sweep complete",
    "Monitoring residuals",
  ];

  function prefersReduced() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function hookHover(el) {
    if (!el || el.dataset.hoverSfx === "1") return;
    el.dataset.hoverSfx = "1";
    el.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "touch") return;
      if (window.CerebroAudio) window.CerebroAudio.hover();
    });
    let lastTouch = 0;
    el.addEventListener("touchstart", () => {
      const now = performance.now();
      if (now - lastTouch < 120) return;
      lastTouch = now;
      if (window.CerebroAudio) window.CerebroAudio.hover();
    }, { passive: true });
  }

  /* ----- splash ----- */
  function enterArchive() {
    if (splash.classList.contains("is-exiting") || !splash) return;
    if (window.CerebroAudio) {
      window.CerebroAudio.unlock();
      if (window.CerebroAudio.warmSpeech) window.CerebroAudio.warmSpeech();
      window.CerebroAudio.click();
    }
    splash.classList.add("is-exiting");
    app.hidden = false;
    app.removeAttribute("hidden");
    const done = () => {
      splash.setAttribute("hidden", "");
      splash.setAttribute("aria-hidden", "true");
      const first = document.querySelector(".hub-btn");
      if (first) first.focus();
    };
    if (prefersReduced()) done();
    else setTimeout(done, 900);
    startScanCopy();
  }

  enterBtn.addEventListener("click", enterArchive);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !splash.hidden && !splash.classList.contains("is-exiting")) {
      if (document.activeElement && ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
      e.preventDefault();
      enterArchive();
    }
  });

  /* ----- chamber particles ----- */
  function seedParticles() {
    const root = $("particles");
    if (!root) return;
    const n = 28;
    for (let i = 0; i < n; i++) {
      const p = document.createElement("span");
      p.className = "particle";
      p.style.left = (8 + Math.random() * 84).toFixed(2) + "%";
      p.style.top = (10 + Math.random() * 80).toFixed(2) + "%";
      p.style.animationDelay = (Math.random() * 6).toFixed(2) + "s";
      p.style.animationDuration = (6 + Math.random() * 5).toFixed(2) + "s";
      p.style.transform = "scale(" + (0.6 + Math.random() * 1.1).toFixed(2) + ")";
      root.appendChild(p);
    }
  }

  function startScanCopy() {
    let i = 0;
    const tick = () => {
      statusScan.textContent = SCAN_LINES[i % SCAN_LINES.length];
      i += 1;
    };
    tick();
    clearInterval(scanTimer);
    scanTimer = setInterval(tick, 3200);
  }

  /* ----- views ----- */
  const VIEW_TITLES = {
    hero: "X-Men Roster",
    villain: "Threat Files",
    all: "Full Archive",
    danger: "Danger Room",
    team: "Team Builder",
    match: "Head to Head",
    scan: "World Scan",
    web: "Link Web",
    quiz: "Mutant Quiz",
    classified: "Classified",
    archive: "Classified Archive",
    hex: "Hex Broadcast",
  };

  function hideAllViews() {
    document.querySelectorAll("main .view").forEach((v) => { v.hidden = true; });
    if (window.CerebroFeatures) window.CerebroFeatures.leave();
  }

  function showHub() {
    hideAllViews();
    viewHub.hidden = false;
    backBtn.hidden = true;
    statusText.textContent = "Cerebro online";
    currentCategory = "hero";
  }

  function showView(name, opts) {
    if (name === "hub") { showHub(); return; }
    if (name === "heroes") { showRoster("hero", ""); return; }
    if (name === "villains") { showRoster("villain", ""); return; }
    if (name === "roster") { showRoster(currentCategory || "all", ""); return; }
    hideAllViews();
    const el = document.querySelector('main .view[data-view="' + name + '"]');
    if (el) el.hidden = false;
    backBtn.hidden = false;
    statusText.textContent = VIEW_TITLES[name] || "Cerebro";
    if (window.CerebroFeatures) window.CerebroFeatures.open(name, opts || {});
  }

  function showRoster(category, presetQuery) {
    currentCategory = category;
    hideAllViews();
    viewRoster.hidden = false;
    backBtn.hidden = false;
    rosterTitle.textContent = VIEW_TITLES[category] || "Archive";
    statusText.textContent = VIEW_TITLES[category] || "Archive";
    if (typeof presetQuery === "string") rosterSearch.value = presetQuery;
    renderCards();
    rosterSearch.focus();
  }

  backBtn.addEventListener("click", showHub);
  document.querySelectorAll("button[data-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const v = btn.getAttribute("data-view");
      if (window.CerebroAudio) window.CerebroAudio.click();
      showView(v);
    });
  });

  hubSearchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    showView("scan", { query: hubSearch.value.trim() });
  });

  /* ----- filters ----- */
  function fillSelects() {
    const affOpts = ["All affiliations", ...window.AFFILIATIONS];
    const powOpts = ["All power types", ...window.POWER_TYPES];
    filterAff.innerHTML = affOpts
      .map((n, i) => `<option value="${i === 0 ? "all" : escapeAttr(n)}">${escapeHtml(n)}</option>`)
      .join("");
    filterPower.innerHTML = powOpts
      .map((n, i) => `<option value="${i === 0 ? "all" : escapeAttr(n)}">${escapeHtml(n)}</option>`)
      .join("");
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function escapeAttr(s) {
    return escapeHtml(s);
  }

  function badgeHtml(d) {
    if (d && d.portrait) {
      const pos = escapeAttr(d.portraitPos || "center 20%");
      return '<div class="hex-badge has-portrait" aria-hidden="true" style="--portrait-pos:' + pos + '"><img src="' + escapeAttr(d.portrait) + '" alt=""></div>';
    }
    return '<div class="hex-badge" aria-hidden="true"><span>' + escapeHtml((d && d.initials) || "") + "</span></div>";
  }

  function activeList() {
    const q = (rosterSearch.value || "").trim().toLowerCase();
    const aff = filterAff.value;
    const pow = filterPower.value;
    return data.filter((d) => {
      if (currentCategory !== "all" && d.category !== currentCategory) return false;
      if (aff !== "all" && !(d.affiliations || []).includes(aff) && d.affiliation !== aff) return false;
      if (pow !== "all" && !(d.powerTypes || []).includes(pow)) return false;
      if (q) {
        const hay = [
          d.codename,
          d.realName,
          d.affiliation,
          (d.powers || []).join(" "),
          (d.powerTypes || []).join(" "),
          d.bio,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderCards() {
    const list = activeList();
    rosterCount.textContent = list.length + " file" + (list.length === 1 ? "" : "s");
    cardGrid.innerHTML = "";
    emptyState.hidden = list.length > 0;
    list.forEach((d) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "file-card" + (d.category === "villain" ? " is-villain" : "");
      btn.style.setProperty("--card-accent", d.accent || "#00e5ff");
      btn.setAttribute("data-id", d.id);
      btn.innerHTML = `
        <div class="card-top">
          ${badgeHtml(d)}
          <div class="card-names">
            <p class="card-code">${escapeHtml(d.codename)}</p>
            <p class="card-real">${escapeHtml(d.realName)}</p>
          </div>
        </div>
        <div class="card-tags">
          <span class="tag tag-aff">${escapeHtml(d.affiliation)}</span>
          ${(d.powerTypes || [])
            .slice(0, 2)
            .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
            .join("")}
        </div>
        <span class="card-file">${escapeHtml(d.fileNumber)}</span>
      `;
      btn.addEventListener("click", () => openFile(d.id, btn));
      hookHover(btn);
      cardGrid.appendChild(btn);
    });
  }

  ["input", "change"].forEach((ev) => {
    rosterSearch.addEventListener(ev, renderCards);
    filterAff.addEventListener(ev, renderCards);
    filterPower.addEventListener(ev, renderCards);
  });
  clearFilters.addEventListener("click", () => {
    rosterSearch.value = "";
    filterAff.value = "all";
    filterPower.value = "all";
    renderCards();
    rosterSearch.focus();
  });

  /* ----- modal / fact file ----- */
  function openFile(id, fromEl) {
    const d = data.find((x) => x.id === id);
    if (!d) return;
    lastFocus = fromEl || document.activeElement;
    modal.hidden = false;
    modal.dataset.side = d.category === "villain" ? "villain" : "hero";
    document.body.style.overflow = "hidden";

    $("file-stamp").textContent = d.category === "villain" ? "Threat file" : "Classified";
    $("file-number").textContent = d.fileNumber;
    $("file-clearance").textContent = "Clearance: Cerebro";
    const badge = $("file-badge");
    badge.style.setProperty("--card-accent", d.accent || "#00e5ff");
    if (d.portrait) {
      badge.classList.add("has-portrait");
      badge.style.setProperty("--portrait-pos", d.portraitPos || "center 20%");
      badge.innerHTML = '<img src="' + escapeAttr(d.portrait) + '" alt="">';
    } else {
      badge.classList.remove("has-portrait");
      badge.innerHTML = '<span id="file-initials">' + escapeHtml(d.initials) + "</span>";
    }
    $("file-category").textContent = d.category === "villain" ? "Adversary record" : "Team record";
    $("file-codename").textContent = d.codename;
    $("file-real").textContent = d.realName;
    $("file-year").textContent = String(d.firstAppearance);
    $("file-aff").textContent = d.affiliation;
    $("file-types").textContent = (d.powerTypes || []).join(", ");
    $("file-bio").textContent = d.bio;
    $("rating-label").textContent = d.ratingLabel || "Power Index";

    const powers = $("file-powers");
    powers.classList.remove("is-animating");
    powers.innerHTML = (d.powers || []).map((p) => `<li>${escapeHtml(p)}</li>`).join("");
    void powers.offsetWidth;
    if (!prefersReduced()) powers.classList.add("is-animating");
    else powers.querySelectorAll("li").forEach((li) => { li.style.opacity = "1"; });

    const facts = $("file-facts");
    facts.innerHTML = (d.facts || []).map((p) => `<li>${escapeHtml(p)}</li>`).join("");

    const rating = $("file-rating");
    const fill = Math.max(0, Math.min(10, d.rating || 0)) * 10;
    rating.innerHTML = `
      <div class="rating-row">
        <div class="rating-track">
          <div class="rating-fill" style="--fill:${fill}%"></div>
        </div>
        <span>${d.rating}/10</span>
      </div>
    `;
    const bar = rating.querySelector(".rating-fill");
    void bar.offsetWidth;
    if (!prefersReduced()) bar.classList.add("is-animating");
    else bar.style.width = fill + "%";

    dossier.scrollTop = 0;
    modalClose.focus();

    if (window.CerebroAudio) {
      window.CerebroAudio.click();
      window.CerebroAudio.playPower(d.effect);
      window.CerebroAudio.speakName(d.codename);
    }
    if (window.CerebroFX) window.CerebroFX.play(fxStage, d.effect);
    if (window.CerebroFeatures) window.CerebroFeatures.threatAlert(d);

    const extra = $("file-extra");
    if (extra) {
      if (d.id === "scarlet-witch") {
        extra.hidden = false;
        extra.innerHTML = '<h4>Signal desk</h4><p class="bio">An unofficial broadcast sits on a side channel of this file.</p><button type="button" class="hub-search-btn" id="file-hex-btn">Open Hex Broadcast</button>';
        const b = $("file-hex-btn");
        if (b) {
          hookHover(b);
          b.addEventListener("click", () => { closeFile(); showView("hex"); });
        }
      } else {
        extra.hidden = true;
        extra.innerHTML = "";
      }
    }
  }

  function closeFile() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = "";
    if (window.CerebroAudio) window.CerebroAudio.stopAll();
    if (window.CerebroFX) window.CerebroFX.stop(fxStage);
    const powers = $("file-powers");
    powers.classList.remove("is-animating");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  modalClose.addEventListener("click", closeFile);
  modal.querySelector(".modal-backdrop").addEventListener("click", closeFile);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modal.hidden) {
      e.preventDefault();
      closeFile();
      return;
    }
    if (e.key !== "Tab" || modal.hidden) return;
    const focusable = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    const list = Array.from(focusable).filter((el) => !el.hidden && !el.closest("[hidden]"));
    if (!list.length) return;
    const first = list[0];
    const last = list[list.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  /* ----- ambient hum (off by default) ----- */
  function stopHum() {
    audio.nodes.forEach((n) => {
      try {
        if (n.stop) n.stop();
        n.disconnect();
      } catch (err) { /* already stopped */ }
    });
    audio.nodes = [];
    audio.on = false;
    humBtn.setAttribute("aria-pressed", "false");
    humBtn.textContent = "Hum: Off";
  }

  function startHum() {
    if (window.CerebroAudio && !window.CerebroAudio.isEnabled()) return;
    const shared = window.CerebroAudio && window.CerebroAudio.getContext();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!shared && !AC) return;
    audio.ctx = shared || audio.ctx || new AC();
    const ctx = audio.ctx;
    if (ctx.state === "suspended") ctx.resume();
    const gain = ctx.createGain();
    gain.gain.value = 0.028;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 240;
    const o1 = ctx.createOscillator();
    o1.type = "sine";
    o1.frequency.value = 66;
    const o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = 69.5;
    const o3 = ctx.createOscillator();
    o3.type = "triangle";
    o3.frequency.value = 33;
    const g3 = ctx.createGain();
    g3.gain.value = 0.35;
    o1.connect(filter);
    o2.connect(filter);
    o3.connect(g3);
    g3.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    o1.start();
    o2.start();
    o3.start();
    audio.nodes = [o1, o2, o3, g3, filter, gain];
    audio.on = true;
    humBtn.setAttribute("aria-pressed", "true");
    humBtn.textContent = "Hum: On";
  }

  humBtn.addEventListener("click", () => {
    if (audio.on) stopHum();
    else startHum();
  });

  function syncSoundBtn() {
    if (!soundBtn) return;
    const on = !window.CerebroAudio || window.CerebroAudio.isEnabled();
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    soundBtn.textContent = on ? "Sound: On" : "Sound: Off";
  }

  if (soundBtn) {
    syncSoundBtn();
    soundBtn.addEventListener("click", () => {
      if (!window.CerebroAudio) return;
      const on = window.CerebroAudio.setEnabled(!window.CerebroAudio.isEnabled());
      syncSoundBtn();
      if (!on) stopHum();
    });
  }

  hookHover(enterBtn);
  document.querySelectorAll("button.hub-btn, #back-btn, #clear-filters, .hub-search-btn").forEach(hookHover);

  window.CerebroApp = {
    openFile: openFile,
    closeFile: closeFile,
    showHub: showHub,
    showView: showView,
    prefersReduced: prefersReduced,
    hookHover: hookHover,
    escapeHtml: escapeHtml,
    badgeHtml: badgeHtml,
  };

  /* ----- init ----- */
  if (sigCount) sigCount.textContent = String(data.length);
  fillSelects();
  seedParticles();
  if (window.CerebroFeatures) window.CerebroFeatures.showClassifiedButton();
})();
