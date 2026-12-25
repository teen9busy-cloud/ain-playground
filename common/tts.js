/* 아인이의 놀이터 공용 한국어 음성(TTS) 모듈 (전역 AinTTS) */
(function (global) {
  "use strict";

  const MUTE_KEY = "ain-tts-muted";
  let koVoice = null;
  let muted = false;

  try {
    muted = localStorage.getItem(MUTE_KEY) === "1";
  } catch (e) {}

  function pickKoreanVoice() {
    try {
      if (!global.speechSynthesis) return null;
      const voices = global.speechSynthesis.getVoices() || [];
      koVoice =
        voices.find(function (v) { return /^ko/i.test(v.lang) && /Google|Yuna|Sora|Heami/i.test(v.name); }) ||
        voices.find(function (v) { return /^ko/i.test(v.lang); }) ||
        null;
      return koVoice;
    } catch (e) {
      return null;
    }
  }

  if (global.speechSynthesis) {
    pickKoreanVoice();
    if (typeof global.speechSynthesis.addEventListener === "function") {
      global.speechSynthesis.addEventListener("voiceschanged", pickKoreanVoice);
    } else {
      global.speechSynthesis.onvoiceschanged = pickKoreanVoice;
    }
  }

  function speak(text, opts) {
    if (muted || !text) return false;
    try {
      if (!global.speechSynthesis) return false;
      const o = opts || {};
      const clean = String(text).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();
      if (!clean) return false;

      global.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = "ko-KR";
      u.rate = typeof o.rate === "number" ? o.rate : 0.88;
      u.pitch = typeof o.pitch === "number" ? o.pitch : 1.05;
      const v = koVoice || pickKoreanVoice();
      if (v) u.voice = v;
      global.speechSynthesis.speak(u);
      return true;
    } catch (e) {
      return false;
    }
  }

  function stop() {
    try {
      if (global.speechSynthesis) global.speechSynthesis.cancel();
    } catch (e) {}
  }

  function isMuted() {
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    if (muted) stop();
    try {
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
    } catch (e) {}
    return muted;
  }

  function bindToggleButton(btnEl) {
    if (!btnEl) return;
    function sync() {
      btnEl.classList.toggle("muted", muted);
      btnEl.textContent = muted ? "🔇 소리 끔" : "🔊 소리 켬";
    }
    sync();
    btnEl.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      toggleMute();
      sync();
      if (!muted) speak("소리가 켜졌어요!");
    });
  }

  global.AinTTS = {
    speak: speak,
    stop: stop,
    isMuted: isMuted,
    toggleMute: toggleMute,
    bindToggleButton: bindToggleButton
  };
})(window);
