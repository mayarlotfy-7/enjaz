(function (global) {
  "use strict";

  const THEME_STORAGE_KEY = "injaz_theme";

  function createToastManager() {
    const toastEl = document.getElementById("toast");
    let hideTimer = null;

    return function showToast(message) {
      toastEl.textContent = message;
      toastEl.classList.add("show");

      if (hideTimer) {
        clearTimeout(hideTimer);
      }
      hideTimer = setTimeout(() => {
        toastEl.classList.remove("show");
      }, 3200);
    };
  }

  function initTheme() {
    const root = document.documentElement;
    const themeToggleBtn = document.getElementById("themeToggleBtn");
    const themeLabel = document.getElementById("themeLabel");
    const moonIcon = document.getElementById("moonIcon");
    const sunIcon = document.getElementById("sunIcon");

    function applyTheme(theme) {
      const isDark = theme === "dark";
      root.setAttribute("data-theme", isDark ? "dark" : "light");
      themeLabel.textContent = isDark ? "الوضع النهاري" : "الوضع الليلي";
      moonIcon.classList.toggle("hidden", isDark);
      sunIcon.classList.toggle("hidden", !isDark);
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
    }

    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    const prefersDark =
      global.matchMedia &&
      global.matchMedia("(prefers-color-scheme: dark)").matches;

    applyTheme(savedTheme || (prefersDark ? "dark" : "light"));

    themeToggleBtn.addEventListener("click", () => {
      const current = root.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  function initSoundButton(showToast) {
    const btn = document.getElementById("soundToggleBtn");
    const soundOnIcon = document.getElementById("soundOnIcon");
    const soundOffIcon = document.getElementById("soundOffIcon");

    function syncUI() {
      const enabled = global.InjazSound.isSoundEnabled();
      soundOnIcon.classList.toggle("hidden", !enabled);
      soundOffIcon.classList.toggle("hidden", enabled);
      btn.setAttribute(
        "aria-label",
        enabled ? "كتم صوت التنبيه" : "تفعيل صوت التنبيه"
      );
      btn.title = enabled ? "صوت التنبيه مفعّل" : "صوت التنبيه مكتوم";
    }

    syncUI();

    btn.addEventListener("click", () => {
      const next = !global.InjazSound.isSoundEnabled();
      global.InjazSound.setSoundEnabled(next);
      syncUI();
      if (next) {
        global.InjazSound.playGentleChime();
        showToast("تم تفعيل صوت التنبيه");
      } else {
        showToast("تم كتم صوت التنبيه");
      }
    });
  }

  function renderTodayDate() {
    const el = document.getElementById("todayDate");
    try {
      const formatted = new Intl.DateTimeFormat("ar-EG", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(new Date());
      el.textContent = formatted;
    } catch {
      el.textContent = new Date().toLocaleDateString("ar");
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const showToast = createToastManager();
    renderTodayDate();
    initTheme();
    initSoundButton(showToast);
    global.InjazTimer.initTimer(showToast);
    global.InjazTasks.initTasks(showToast);
    global.InjazNotes.initNotes(showToast);
  });
})(window);
