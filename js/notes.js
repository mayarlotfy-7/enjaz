(function (global) {
  "use strict";

  const NOTES_STORAGE_KEY = "injaz_quick_notes";

  function initNotes(showToast) {
    const textarea = document.getElementById("quickNotes");
    const statusEl = document.getElementById("notesSaveStatus");
    const countEl = document.getElementById("notesCount");
    const clearBtn = document.getElementById("clearNotesBtn");

    let saveTimeout = null;

    function updateCounter(text) {
      const length = text.length;
      countEl.textContent = `${length} حرف`;
      clearBtn.classList.toggle("hidden", length === 0);
    }

    function saveNow() {
      localStorage.setItem(NOTES_STORAGE_KEY, textarea.value);
      statusEl.textContent = "محفوظ تلقائياً";
      statusEl.style.opacity = "1";
    }

    const savedNotes = localStorage.getItem(NOTES_STORAGE_KEY) || "";
    textarea.value = savedNotes;
    updateCounter(savedNotes);

    textarea.addEventListener("input", () => {
      updateCounter(textarea.value);
      statusEl.textContent = "جاري الحفظ...";

      if (saveTimeout) {
        clearTimeout(saveTimeout);
      }
      saveTimeout = setTimeout(saveNow, 250);
    });

    clearBtn.addEventListener("click", () => {
      if (!textarea.value.trim()) return;
      textarea.value = "";
      updateCounter("");
      saveNow();
      showToast("تم مسح الملاحظات السريعة");
    });
  }

  global.InjazNotes = { initNotes };
})(window);
