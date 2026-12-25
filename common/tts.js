/* 아인이의 놀이터 공용 한국어 음성 모듈 (전역 AinTTS)
 * 1순위: 사전 생성된 AI 신경망 선생님 음성 MP3 (ko-KR-SunHiNeural, assets/voice/)
 * 2순위: 브라우저 Natural/신경망 음성 폴백 (속도/톤 자연화)
 */
(function (global) {
  "use strict";

  const MUTE_KEY = "ain-tts-muted";
  let koVoice = null;
  let muted = false;
  let currentAudio = null;
  let seqToken = 0;

  // common/tts.js 위치로부터 프로젝트 루트 경로 자동 계산 (file:// 및 GitHub Pages 모두 호환)
  const ROOT_URL = (function () {
    try {
      const sc = document.currentScript && document.currentScript.src;
      if (sc) return sc.replace(/common\/tts\.js(?:\?.*)?$/i, "");
    } catch (e) {}
    return /\/games\//i.test(location.pathname) ? "../" : "./";
  })();

  try {
    muted = localStorage.getItem(MUTE_KEY) === "1";
  } catch (e) {}

  function normalizeKey(text) {
    return String(text || "")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
      .replace(/[\s!?.,~·]+/g, " ")
      .trim();
  }

  function pickBestKoreanVoice() {
    try {
      if (!global.speechSynthesis) return null;
      const voices = global.speechSynthesis.getVoices() || [];
      const koVoices = voices.filter(function (v) { return /^ko/i.test(v.lang); });
      if (!koVoices.length) return null;

      // 우선순위: MS Natural/Online 신경망 > Apple Yuna/Sora > Google > 기타 (구형 Heami는 최후순위)
      const score = function (v) {
        const n = v.name || "";
        if (/Natural|Neural/i.test(n) && /SunHi|SeoHyeon|JiMin|YuJin/i.test(n)) return 100;
        if (/Natural|Neural|Online/i.test(n)) return 90;
        if (/Yuna|Sora/i.test(n)) return 80;
        if (/Google/i.test(n)) return 70;
        if (/Heami/i.test(n)) return 10;
        return 40;
      };
      koVoices.sort(function (a, b) { return score(b) - score(a); });
      koVoice = koVoices[0];
      return koVoice;
    } catch (e) {
      return null;
    }
  }

  if (global.speechSynthesis) {
    pickBestKoreanVoice();
    if (typeof global.speechSynthesis.addEventListener === "function") {
      global.speechSynthesis.addEventListener("voiceschanged", pickBestKoreanVoice);
    } else {
      global.speechSynthesis.onvoiceschanged = pickBestKoreanVoice;
    }
  }

  function stop() {
    seqToken++;
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      } catch (e) {}
      currentAudio = null;
    }
    try {
      if (global.speechSynthesis) global.speechSynthesis.cancel();
    } catch (e) {}
  }

  function findClipPath(text) {
    const map = global.AIN_VOICE_MAP;
    if (!map) return null;
    const key = normalizeKey(text);
    if (!key) return null;
    return map[key] || null;
  }

  function playBrowserTTS(text, opts, onDone) {
    try {
      if (!global.speechSynthesis) {
        if (onDone) onDone();
        return false;
      }
      const o = opts || {};
      const clean = String(text).replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();
      if (!clean) {
        if (onDone) onDone();
        return false;
      }
      global.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = "ko-KR";
      // 자연스러운 선생님 톤: 과도하게 느리거나 높은 피치 제거
      u.rate = typeof o.rate === "number" ? o.rate : 0.96;
      u.pitch = typeof o.pitch === "number" ? o.pitch : 1.0;
      const v = koVoice || pickBestKoreanVoice();
      if (v) u.voice = v;
      if (onDone) {
        u.onend = onDone;
        u.onerror = onDone;
      }
      global.speechSynthesis.speak(u);
      return true;
    } catch (e) {
      if (onDone) onDone();
      return false;
    }
  }

  function playOne(text, opts, token, onDone) {
    if (muted || token !== seqToken) return;
    const clip = findClipPath(text);
    if (clip) {
      try {
        const audio = new Audio(ROOT_URL + clip);
        currentAudio = audio;
        audio.onended = function () {
          if (currentAudio === audio) currentAudio = null;
          if (onDone && token === seqToken) onDone();
        };
        audio.onerror = function () {
          if (currentAudio === audio) currentAudio = null;
          if (token === seqToken) playBrowserTTS(text, opts, onDone);
        };
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(function () {
            if (currentAudio === audio) currentAudio = null;
            if (token === seqToken) playBrowserTTS(text, opts, onDone);
          });
        }
        return;
      } catch (e) {
        // fallback below
      }
    }
    playBrowserTTS(text, opts, onDone);
  }

  function speak(text, opts) {
    if (muted || !text) return false;
    stop();
    const token = seqToken;
    playOne(text, opts, token, null);
    return true;
  }

  function speakSequence(texts, opts) {
    if (muted || !Array.isArray(texts) || !texts.length) return false;
    stop();
    const token = seqToken;
    let idx = 0;
    function next() {
      if (token !== seqToken || idx >= texts.length) return;
      const t = texts[idx++];
      playOne(t, opts, token, next);
    }
    next();
    return true;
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
    speakSequence: speakSequence,
    stop: stop,
    isMuted: isMuted,
    toggleMute: toggleMute,
    bindToggleButton: bindToggleButton
  };
})(window);
