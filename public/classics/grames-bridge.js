/* Loaded before each pinned classic. These games predate sharing a host.
 * A reset in one must never erase scores or preferences in another.
 * This is a compatibility layer for reviewed games, not a sandbox for uploads. */
(function () {
  "use strict";
  const id = document.currentScript.dataset.game;
  const prefix = "grames.classics." + id + ".";
  let store;
  try {
    store = window.localStorage;
    store.setItem(prefix + "__probe", "");
    store.removeItem(prefix + "__probe");
  } catch {
    const memory = new Map();
    store = {
      get length() {
        return memory.size;
      },
      key: (i) => Array.from(memory.keys())[i],
      getItem: (k) => memory.get(k) ?? null,
      setItem: (k, v) => memory.set(k, v),
      removeItem: (k) => memory.delete(k),
    };
  }

  function keys() {
    const result = [];
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k?.startsWith(prefix)) result.push(k.slice(prefix.length));
    }
    return result;
  }

  const scope = {
    get length() {
      return keys().length;
    },
    key: (i) => keys()[i] ?? null,
    getItem: (k) => store.getItem(prefix + k),
    setItem(k, v) {
      store.setItem(prefix + k, String(v));
    },
    removeItem(k) {
      store.removeItem(prefix + k);
    },
    clear() {
      keys().forEach(scope.removeItem);
    },
  };
  // Radius Raid adds methods to Storage.prototype. A Dark Room uses property access.
  const storage = new Proxy(Object.create(null), {
    get(_, k) {
      if (Object.hasOwn(scope, k)) return scope[k];
      if (typeof k !== "string") return undefined;
      return scope.getItem(k) ?? window.Storage?.prototype?.[k];
    },
    set(_, k, v) {
      scope.setItem(k, v);
      return true;
    },
    deleteProperty(_, k) {
      scope.removeItem(k);
      return true;
    },
    ownKeys: keys,
    has: (_, k) => Object.hasOwn(scope, k) || scope.getItem(k) !== null,
    getOwnPropertyDescriptor(_, k) {
      const value = scope.getItem(k);
      if (value !== null)
        return { value, enumerable: true, configurable: true, writable: true };
    },
  });
  Object.defineProperty(window, "localStorage", { value: storage });
  // 1. Safe no-op stubs for legacy 2010s third-party trackers removed from bundled HTML
  window.ga = window.ga || function () {};
  window.gtag = window.gtag || function () {};
  window._gaq = window._gaq || [];
  window.dataLayer = window.dataLayer || [];
  window.adsbygoogle = window.adsbygoogle || [];
  window.Clay = window.Clay || function () {};
  window.FB = window.FB || { init: function () {}, ui: function () {} };

  // 2. Focus window on click/touch so keyboard controls respond immediately
  window.addEventListener(
    "pointerdown",
    function () {
      if (document.activeElement && document.activeElement !== document.body) {
        var tag = document.activeElement.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      }
      window.focus();
    },
    { passive: true }
  );

  // 3. Prevent Arrow keys & Spacebar from scrolling outer viewport when playing
  var SCROLL_KEYS = {
    ArrowUp: true,
    ArrowDown: true,
    ArrowLeft: true,
    ArrowRight: true,
    " ": true,
    Spacebar: true,
  };

  window.addEventListener(
    "keydown",
    function (e) {
      if (!SCROLL_KEYS[e.key]) return;
      var target = e.target;
      if (target && target.tagName) {
        var tag = target.tagName.toUpperCase();
        if (
          tag === "BUTTON" ||
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return;
        }
      }
      e.preventDefault();
    },
    { passive: false }
  );

  // 4. Unified Audio Mute Bridge (Web Audio API + HTML5 <audio>/<video>)
  var isMuted = new URLSearchParams(location.search).get("muted") === "1";
  var trackedContexts = [];
  var trackedMedia = new Set();

  var NativeAudioCtx = window.AudioContext || window.webkitAudioContext;
  if (NativeAudioCtx) {
    var WrappedAudioCtx = function () {
      var ctx =
        arguments.length > 0
          ? new NativeAudioCtx(arguments[0])
          : new NativeAudioCtx();
      trackedContexts.push(ctx);
      if (isMuted && typeof ctx.suspend === "function") {
        ctx.suspend().catch(function () {});
      }
      return ctx;
    };
    WrappedAudioCtx.prototype = NativeAudioCtx.prototype;
    try {
      Object.setPrototypeOf(WrappedAudioCtx, NativeAudioCtx);
    } catch (_) {}
    if (window.AudioContext) window.AudioContext = WrappedAudioCtx;
    if (window.webkitAudioContext) window.webkitAudioContext = WrappedAudioCtx;
  }

  if (typeof HTMLMediaElement !== "undefined") {
    var origPlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      trackedMedia.add(this);
      if (isMuted) this.muted = true;
      return origPlay.apply(this, arguments);
    };
  }

  function applyMuteState(nextMuted) {
    isMuted = Boolean(nextMuted);
    var els = document.querySelectorAll("audio, video");
    for (var i = 0; i < els.length; i++) {
      trackedMedia.add(els[i]);
    }
    trackedMedia.forEach(function (media) {
      try {
        media.muted = isMuted;
      } catch (_) {}
    });
    for (var j = 0; j < trackedContexts.length; j++) {
      var ctx = trackedContexts[j];
      try {
        if (isMuted && ctx.state === "running") {
          ctx.suspend().catch(function () {});
        } else if (!isMuted && ctx.state === "suspended") {
          ctx.resume().catch(function () {});
        }
      } catch (_) {}
    }
  }

  window.addEventListener("message", function (event) {
    if (event.source !== parent || event.origin !== window.location.origin)
      return;
    var data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "grames-classic-mute") {
      applyMuteState(data.muted);
    } else if (data.type === "grames-classic-focus") {
      window.focus();
    }
  });
})();
