(function (global) {
  "use strict";

  const STORAGE_KEYS = {
    durations: "injaz_timer_durations",
    sessions: "injaz_focus_sessions",
  };

  const DEFAULT_DURATIONS = {
    focus: 25,
    short: 5,
    long: 15,
  };

  const MODE_LABELS = {
    focus: "جلسة تركيز",
    short: "استراحة قصيرة",
    long: "استراحة طويلة",
  };

  const RING_RADIUS = 104;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
  const DEFAULT_PAGE_TITLE = "إنجاز — مساعد التركيز والمهام اليومية";

  function loadDurations() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.durations));
      return {
        focus: clampMinutes(raw?.focus ?? DEFAULT_DURATIONS.focus),
        short: clampMinutes(raw?.short ?? DEFAULT_DURATIONS.short),
        long: clampMinutes(raw?.long ?? DEFAULT_DURATIONS.long),
      };
    } catch {
      return { ...DEFAULT_DURATIONS };
    }
  }

  function loadSessions() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.sessions));
      const todayKey = new Date().toISOString().slice(0, 10);
      if (raw && raw.date === todayKey && Number.isFinite(raw.count)) {
        return raw.count;
      }
      return 0;
    } catch {
      return 0;
    }
  }

  function saveSessions(count) {
    const todayKey = new Date().toISOString().slice(0, 10);
    localStorage.setItem(
      STORAGE_KEYS.sessions,
      JSON.stringify({ date: todayKey, count })
    );
  }

  function clampMinutes(value) {
    const parsed = parseInt(value, 10);
    if (Number.isNaN(parsed)) return 1;
    return Math.min(180, Math.max(1, parsed));
  }

  function formatTime(totalSeconds) {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function initTimer(showToast) {
    const timerCard = document.querySelector(".timer-card");
    const modeBadge = document.getElementById("activeModeBadge");
    const modeTabs = document.querySelectorAll(".mode-tab");
    const ringProgress = document.getElementById("ringProgress");
    const timerDisplay = document.getElementById("timerDisplay");
    const timerStatus = document.getElementById("timerStatus");
    const customMinutesInput = document.getElementById("customMinutesInput");
    const decreaseMinBtn = document.getElementById("decreaseMinBtn");
    const increaseMinBtn = document.getElementById("increaseMinBtn");
    const startBtn = document.getElementById("startBtn");
    const startBtnLabel = startBtn.querySelector("span");
    const pauseBtn = document.getElementById("pauseBtn");
    const resetBtn = document.getElementById("resetBtn");
    const sessionsCountEl = document.getElementById("sessionsCount");

    ringProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    ringProgress.style.strokeDashoffset = "0";

    const durations = loadDurations();
    let sessionsCount = loadSessions();
    let currentMode = "focus";
    let totalSeconds = durations[currentMode] * 60;
    let remainingSeconds = totalSeconds;
    let intervalId = null;
    let isRunning = false;
    let targetTimestamp = 0;

    function updateTabLabels() {
      modeTabs.forEach((tab) => {
        const mode = tab.dataset.mode;
        const mins = durations[mode];
        if (mode === "focus") tab.textContent = `تركيز (${mins} د)`;
        if (mode === "short") tab.textContent = `استراحة قصيرة (${mins} د)`;
        if (mode === "long") tab.textContent = `استراحة طويلة (${mins} د)`;
      });
    }

    function updateRing() {
      const ratio = totalSeconds > 0 ? remainingSeconds / totalSeconds : 0;
      const offset = RING_CIRCUMFERENCE * (1 - ratio);
      ringProgress.style.strokeDashoffset = String(offset);
    }

    function render() {
      const formatted = formatTime(remainingSeconds);
      timerDisplay.textContent = formatted;
      sessionsCountEl.textContent = String(sessionsCount);
      updateRing();

      if (isRunning) {
        document.title = `${formatted} • ${MODE_LABELS[currentMode]} — إنجاز`;
      } else {
        document.title = DEFAULT_PAGE_TITLE;
      }

      startBtn.disabled = isRunning;
      pauseBtn.disabled = !isRunning;
      customMinutesInput.disabled = isRunning;
      decreaseMinBtn.disabled = isRunning;
      increaseMinBtn.disabled = isRunning;
    }

    function stopInterval() {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
      isRunning = false;
    }

    function switchMode(mode) {
      stopInterval();
      timerCard.classList.remove("is-finished");
      currentMode = mode;
      timerCard.dataset.mode = mode;
      modeBadge.textContent = MODE_LABELS[mode];

      modeTabs.forEach((tab) => {
        const active = tab.dataset.mode === mode;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });

      const minutes = durations[mode];
      customMinutesInput.value = String(minutes);
      totalSeconds = minutes * 60;
      remainingSeconds = totalSeconds;
      startBtnLabel.textContent = "بدء";
      timerStatus.textContent = "جاهز للبدء";
      render();
    }

    function applyManualMinutes(newMinutes) {
      if (isRunning) return;
      const clamped = clampMinutes(newMinutes);
      durations[currentMode] = clamped;
      localStorage.setItem(STORAGE_KEYS.durations, JSON.stringify(durations));

      customMinutesInput.value = String(clamped);
      totalSeconds = clamped * 60;
      remainingSeconds = totalSeconds;
      startBtnLabel.textContent = "بدء";
      timerStatus.textContent = "جاهز للبدء";
      timerCard.classList.remove("is-finished");
      updateTabLabels();
      render();
    }

    function handleTimerComplete() {
      stopInterval();
      remainingSeconds = 0;
      startBtnLabel.textContent = "بدء";
      timerStatus.textContent = "انتهى الوقت!";
      timerCard.classList.add("is-finished");

      if (currentMode === "focus") {
        sessionsCount += 1;
        saveSessions(sessionsCount);
      }

      global.InjazSound.playGentleChime();
      render();

      const msg =
        currentMode === "focus"
          ? "أحسنت! انتهت جلسة التركيز، خذ استراحة قصيرة."
          : "انتهت الاستراحة! حان وقت العودة للتركيز.";
      showToast(msg);
    }

    function tick() {
      const diffMs = targetTimestamp - Date.now();
      const nextRemaining = Math.max(0, Math.ceil(diffMs / 1000));

      if (nextRemaining !== remainingSeconds) {
        remainingSeconds = nextRemaining;
        render();
      }

      if (remainingSeconds <= 0) {
        handleTimerComplete();
      }
    }

    function startTimer() {
      if (isRunning) return;
      global.InjazSound.ensureAudioContext();

      if (remainingSeconds <= 0) {
        remainingSeconds = totalSeconds;
      }

      timerCard.classList.remove("is-finished");
      isRunning = true;
      targetTimestamp = Date.now() + remainingSeconds * 1000;
      timerStatus.textContent =
        currentMode === "focus" ? "قيد التركيز الآن..." : "استراحة مستحقة...";
      startBtnLabel.textContent = "استئناف";

      render();
      intervalId = setInterval(tick, 250);
    }

    function pauseTimer() {
      if (!isRunning) return;
      tick();
      stopInterval();
      timerStatus.textContent = "متوقف مؤقتاً";
      startBtnLabel.textContent = "استئناف";
      render();
    }

    function resetTimer() {
      stopInterval();
      timerCard.classList.remove("is-finished");
      totalSeconds = durations[currentMode] * 60;
      remainingSeconds = totalSeconds;
      startBtnLabel.textContent = "بدء";
      timerStatus.textContent = "جاهز للبدء";
      render();
    }

    modeTabs.forEach((tab) => {
      tab.addEventListener("click", () => switchMode(tab.dataset.mode));
    });

    decreaseMinBtn.addEventListener("click", () => {
      applyManualMinutes(durations[currentMode] - 1);
    });

    increaseMinBtn.addEventListener("click", () => {
      applyManualMinutes(durations[currentMode] + 1);
    });

    customMinutesInput.addEventListener("change", () => {
      applyManualMinutes(customMinutesInput.value);
    });

    customMinutesInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        applyManualMinutes(customMinutesInput.value);
        customMinutesInput.blur();
      }
    });

    startBtn.addEventListener("click", startTimer);
    pauseBtn.addEventListener("click", pauseTimer);
    resetBtn.addEventListener("click", resetTimer);

    updateTabLabels();
    switchMode("focus");
  }

  global.InjazTimer = { initTimer };
})(window);
