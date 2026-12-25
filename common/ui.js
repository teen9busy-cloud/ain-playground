/* 아인이의 놀이터 공용 UI 유틸리티 (전역 AinUI) */
(function (global) {
  "use strict";

  let toastEl = null;
  let toastTimer = null;
  let audioCtx = null;

  function ensureToast() {
    if (toastEl && document.body.contains(toastEl)) return toastEl;
    toastEl = document.createElement("div");
    toastEl.className = "ain-toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    document.body.appendChild(toastEl);
    return toastEl;
  }

  function showToast(msg, opts) {
    const o = typeof opts === "string" ? { type: opts } : (opts || {});
    const type = o.type || "info";
    const emoji = o.emoji || (type === "error" ? "😅" : type === "warn" ? "💡" : type === "success" ? "🎉" : "💬");
    const duration = o.duration || 2400;

    const el = ensureToast();
    el.className = "ain-toast type-" + type;
    el.innerHTML = '<span class="ain-toast-em">' + emoji + "</span><span></span>";
    el.lastChild.textContent = msg;

    clearTimeout(toastTimer);
    requestAnimationFrame(function () {
      el.classList.add("show");
    });
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
    }, duration);
  }

  function showConfirm(msg, onConfirm, opts) {
    const o = opts || {};
    const backdrop = document.createElement("div");
    backdrop.className = "ain-confirm-backdrop";
    backdrop.innerHTML =
      '<div class="ain-confirm-box">' +
        '<div class="ain-confirm-em">' + (o.emoji || "🔄") + "</div>" +
        '<p class="ain-confirm-msg"></p>' +
        '<div class="ain-confirm-btns">' +
          '<button type="button" class="ain-confirm-cancel">' + (o.cancelText || "아니요") + "</button>" +
          '<button type="button" class="ain-confirm-ok">' + (o.okText || "네, 할게요") + "</button>" +
        "</div>" +
      "</div>";
    backdrop.querySelector(".ain-confirm-msg").textContent = msg;

    function close() {
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    }
    backdrop.querySelector(".ain-confirm-cancel").addEventListener("pointerdown", function (e) {
      e.preventDefault();
      close();
    });
    backdrop.querySelector(".ain-confirm-ok").addEventListener("pointerdown", function (e) {
      e.preventDefault();
      close();
      if (typeof onConfirm === "function") onConfirm();
    });
    document.body.appendChild(backdrop);
  }

  function playSound(type) {
    try {
      if (!audioCtx) {
        const Ctx = global.AudioContext || global.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const t = audioCtx.currentTime;
      const beep = function (f, d, dt, w, v) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = w || "sine";
        osc.frequency.setValueAtTime(f, t + (dt || 0));
        gain.gain.setValueAtTime(v || 0.12, t + (dt || 0));
        gain.gain.exponentialRampToValueAtTime(0.0001, t + (dt || 0) + d);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t + (dt || 0));
        osc.stop(t + (dt || 0) + d);
      };
      if (type === "tap") {
        beep(560, 0.06, 0, "sine", 0.08);
      } else if (type === "good") {
        beep(523.25, 0.09, 0, "triangle", 0.12);
        beep(659.25, 0.13, 0.06, "triangle", 0.12);
      } else if (type === "wrong") {
        beep(240, 0.14, 0, "sawtooth", 0.08);
        beep(190, 0.2, 0.1, "sawtooth", 0.08);
      } else if (type === "win") {
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          beep(f, 0.22, i * 0.09, "triangle", 0.15);
        });
      }
    } catch (e) {}
  }

  function launchConfetti(count) {
    const n = count || 28;
    const colors = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899"];
    for (let i = 0; i < n; i++) {
      const p = document.createElement("div");
      p.className = "ain-confetti";
      p.style.left = Math.random() * 100 + "vw";
      p.style.background = colors[i % colors.length];
      const dur = 1.4 + Math.random() * 1.4;
      p.style.animationDuration = dur + "s";
      p.style.animationDelay = Math.random() * 0.35 + "s";
      document.body.appendChild(p);
      setTimeout(function () {
        if (p.parentNode) p.parentNode.removeChild(p);
      }, (dur + 0.5) * 1000);
    }
  }

  global.AinUI = {
    showToast: showToast,
    showConfirm: showConfirm,
    playSound: playSound,
    launchConfetti: launchConfetti
  };
})(window);
