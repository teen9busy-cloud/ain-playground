/* 아인이의 놀이터 공용 보상·스티커북·도장판 모듈 (전역 AinProgress) */
(function (global) {
  "use strict";

  const STORAGE_KEY = "ain-progress-v1";
  const DAILY_GOAL = 3; // 하루 3판 완료 시 출석 도장!
  let lastRecordTs = 0;

  /* 7세 아인이 맞춤형 스티커 16종 (별이 쌓일수록 자동 해금) */
  const STICKERS = [
    { id: "s01", emoji: "🦖", name: "티라노 왕", need: 1 },
    { id: "s02", emoji: "🦕", name: "목 긴 브라키오", need: 3 },
    { id: "s03", emoji: "🚀", name: "우주 로켓", need: 5 },
    { id: "s04", emoji: "🤖", name: "똑똑 로봇", need: 8 },
    { id: "s05", emoji: "🦁", name: "용감한 사자", need: 12 },
    { id: "s06", emoji: "🏎️", name: "번개 레이서", need: 16 },
    { id: "s07", emoji: "🐋", name: "푸른 고래", need: 20 },
    { id: "s08", emoji: "🧙‍♂️", name: "색깔 마법사", need: 25 },
    { id: "s09", emoji: "🚂", name: "문장 기관차", need: 30 },
    { id: "s10", emoji: "🐉", name: "황금 용", need: 36 },
    { id: "s11", emoji: "🛸", name: "외계인 우주선", need: 42 },
    { id: "s12", emoji: "🦅", name: "하늘 독수리", need: 50 },
    { id: "s13", emoji: "🏆", name: "박사 트로피", need: 60 },
    { id: "s14", emoji: "🌋", name: "공룡 화산섬", need: 72 },
    { id: "s15", emoji: "🪐", name: "토성 탐험가", need: 85 },
    { id: "s16", emoji: "👑", name: "놀이터 대왕", need: 100 }
  ];

  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function defaultData() {
    return {
      v: 1,
      totalStars: 0,
      games: {},       // { [gameId]: { plays: n, stars: n, lastAt: ts } }
      daily: {},       // { "YYYY-MM-DD": count }
      stamps: []       // ["YYYY-MM-DD", ...] (하루 DAILY_GOAL 이상 달성한 날)
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return defaultData();
      const base = Object.assign(defaultData(), parsed);
      if (typeof base.totalStars !== "number" || isNaN(base.totalStars)) base.totalStars = 0;
      if (!base.games || typeof base.games !== "object" || Array.isArray(base.games)) base.games = {};
      if (!base.daily || typeof base.daily !== "object" || Array.isArray(base.daily)) base.daily = {};
      if (!Array.isArray(base.stamps)) base.stamps = [];
      return base;
    } catch (e) {
      return defaultData();
    }
  }

  function save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getUnlockedCount(totalStars) {
    return STICKERS.filter(function (s) { return totalStars >= s.need; }).length;
  }

  /* 게임 클리어 기록 (1.5초 이내 중복 호출 자동 무시) */
  function recordWin(gameId, stars) {
    const now = Date.now();
    if (now - lastRecordTs < 1500) return null;
    lastRecordTs = now;

    const addStars = Math.max(1, Number(stars) || 1);
    const data = load();
    const prevUnlocked = getUnlockedCount(data.totalStars);

    data.totalStars += addStars;
    if (!data.games[gameId]) {
      data.games[gameId] = { plays: 0, stars: 0, lastAt: 0 };
    }
    data.games[gameId].plays += 1;
    data.games[gameId].stars += addStars;
    data.games[gameId].lastAt = now;

    const tk = todayKey();
    data.daily[tk] = (data.daily[tk] || 0) + 1;
    let earnedStampToday = false;
    if (data.daily[tk] >= DAILY_GOAL && data.stamps.indexOf(tk) === -1) {
      data.stamps.push(tk);
      earnedStampToday = true;
    }

    save(data);

    const newUnlocked = getUnlockedCount(data.totalStars);
    const unlockedSticker = newUnlocked > prevUnlocked ? STICKERS[newUnlocked - 1] : null;

    // 새 스티커나 오늘 도장 달성 시 즐거운 토스트 표시
    if (global.AinUI && typeof global.AinUI.showToast === "function") {
      if (unlockedSticker) {
        setTimeout(function () {
          global.AinUI.showToast(
            "새 스티커 획득! [" + unlockedSticker.name + "] 스티커북에 모였어요!",
            { type: "success", emoji: unlockedSticker.emoji, duration: 3400 }
          );
        }, 500);
      } else if (earnedStampToday) {
        setTimeout(function () {
          global.AinUI.showToast(
            "오늘의 도장 쾅! 3판 미션을 멋지게 끝냈어요!",
            { type: "success", emoji: "💮", duration: 3200 }
          );
        }, 500);
      }
    }

    return {
      totalStars: data.totalStars,
      todayCount: data.daily[tk],
      dailyGoal: DAILY_GOAL,
      earnedStampToday: earnedStampToday,
      unlockedSticker: unlockedSticker
    };
  }

  function getSummary() {
    const data = load();
    const tk = todayKey();
    const todayCount = data.daily[tk] || 0;
    const unlocked = STICKERS.filter(function (s) { return data.totalStars >= s.need; });
    const nextSticker = STICKERS.find(function (s) { return data.totalStars < s.need; }) || null;
    return {
      totalStars: data.totalStars,
      todayCount: todayCount,
      dailyGoal: DAILY_GOAL,
      todayStamped: data.stamps.indexOf(tk) !== -1,
      stampCount: data.stamps.length,
      stamps: data.stamps.slice(-14),
      games: data.games,
      unlockedCount: unlocked.length,
      totalStickers: STICKERS.length,
      nextSticker: nextSticker
    };
  }

  function resetAll() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  global.AinProgress = {
    STICKERS: STICKERS,
    DAILY_GOAL: DAILY_GOAL,
    recordWin: recordWin,
    getSummary: getSummary,
    resetAll: resetAll
  };
})(window);
