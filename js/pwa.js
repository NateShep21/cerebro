/* PWA registration, install prompt, iOS tip, sound hint, keyboard inset. */
(function (global) {
  const TIP_KEY = "cerebro-ios-install-dismissed";

  function $(id) { return document.getElementById(id); }

  function isHttp() {
    return location.protocol === "http:" || location.protocol === "https:";
  }

  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches)
      || window.navigator.standalone === true;
  }

  function isIos() {
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) return true;
    return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  }

  function registerSw() {
    if (!isHttp()) return;
    if (!("serviceWorker" in navigator)) return;
    const swUrl = new URL("sw.js", document.baseURI || location.href);
    navigator.serviceWorker.register(swUrl.href, { scope: "./" }).catch(function () {});
  }

  let deferredPrompt = null;

  function show(el, on) {
    if (!el) return;
    if (on) {
      el.hidden = false;
      el.removeAttribute("hidden");
    } else {
      el.hidden = true;
      el.setAttribute("hidden", "");
    }
  }

  function refreshInstallUi() {
    const standalone = isStandalone();
    const banner = $("install-banner");
    const iosTip = $("ios-install-tip");
    const hubBtn = $("hub-install-btn");
    const splashBtn = $("splash-install-btn");

    if (standalone) {
      show(banner, false);
      show(iosTip, false);
      show(hubBtn, false);
      show(splashBtn, false);
      return;
    }

    if (deferredPrompt) {
      show(banner, true);
      if (banner) {
        const copy = banner.querySelector("p");
        if (copy) copy.textContent = "Install Cerebro as an app on this device.";
      }
      show(hubBtn, true);
      show(splashBtn, true);
      show(iosTip, false);
      return;
    }

    show(banner, false);
    /* Android without a deferred prompt: hide install buttons (browser may still offer the menu). */
    show(hubBtn, isIos());
    show(splashBtn, isIos());

    if (isIos()) {
      let dismissed = false;
      try { dismissed = localStorage.getItem(TIP_KEY) === "1"; } catch (err) { /* ignore */ }
      show(iosTip, !dismissed);
    } else {
      show(iosTip, false);
    }
  }

  async function promptInstall() {
    if (deferredPrompt) {
      try {
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
      } catch (err) { /* user dismissed */ }
      deferredPrompt = null;
      refreshInstallUi();
      return;
    }
    if (isIos() && !isStandalone()) {
      try { localStorage.removeItem(TIP_KEY); } catch (err) { /* ignore */ }
      show($("ios-install-tip"), true);
    }
  }

  function dismissIosTip() {
    try { localStorage.setItem(TIP_KEY, "1"); } catch (err) { /* ignore */ }
    show($("ios-install-tip"), false);
  }

  function refreshSoundHint() {
    const hint = $("sound-hint");
    if (!hint) return;
    const audio = global.CerebroAudio;
    const unlocked = audio && typeof audio.isUnlocked === "function" && audio.isUnlocked();
    const enabled = !audio || audio.isEnabled();
    /* Show on iOS (and other locked contexts) until the first gesture unlocks audio. */
    const needs = enabled && !unlocked && (isIos() || (audio && audio.needsUnlock && audio.needsUnlock()));
    show(hint, !!needs);
  }

  function onAudioUnlocked() {
    show($("sound-hint"), false);
  }

  function bindKeyboardInset() {
    if (!window.visualViewport) return;
    const vv = window.visualViewport;
    const apply = function () {
      const keyboard = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty("--keyboard", keyboard + "px");
      const el = document.activeElement;
      if (el && /INPUT|TEXTAREA|SELECT/.test(el.tagName)) {
        try { el.scrollIntoView({ block: "center", inline: "nearest" }); } catch (err) { /* ignore */ }
      }
    };
    vv.addEventListener("resize", apply);
    vv.addEventListener("scroll", apply);
    document.addEventListener("focusin", function (e) {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) {
        setTimeout(apply, 50);
        setTimeout(apply, 300);
      }
    });
  }

  function init() {
    registerSw();
    bindKeyboardInset();

    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      deferredPrompt = e;
      refreshInstallUi();
    });
    window.addEventListener("appinstalled", function () {
      deferredPrompt = null;
      refreshInstallUi();
    });
    if (window.matchMedia) {
      try {
        window.matchMedia("(display-mode: standalone)").addEventListener("change", refreshInstallUi);
      } catch (err) { /* older Safari */ }
    }

    const installBtns = ["install-accept", "hub-install-btn", "splash-install-btn"];
    installBtns.forEach(function (id) {
      const el = $(id);
      if (el) el.addEventListener("click", function (e) {
        e.preventDefault();
        promptInstall();
      });
    });
    if ($("install-dismiss")) {
      $("install-dismiss").addEventListener("click", function () {
        deferredPrompt = null;
        show($("install-banner"), false);
      });
    }
    if ($("ios-tip-dismiss")) {
      $("ios-tip-dismiss").addEventListener("click", dismissIosTip);
    }
    if ($("sound-hint")) {
      $("sound-hint").addEventListener("click", function () {
        if (global.CerebroAudio) {
          global.CerebroAudio.unlock();
          if (global.CerebroAudio.warmSpeech) global.CerebroAudio.warmSpeech();
        }
        refreshSoundHint();
      });
    }

    refreshInstallUi();
    refreshSoundHint();
    setTimeout(refreshSoundHint, 400);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  global.CerebroPwa = {
    isStandalone: isStandalone,
    isIos: isIos,
    promptInstall: promptInstall,
    onAudioUnlocked: onAudioUnlocked,
    refreshSoundHint: refreshSoundHint,
    registerSw: registerSw,
  };
})(window);
