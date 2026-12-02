(function (global) {
  "use strict";

  const TASKS_STORAGE_KEY = "injaz_daily_tasks";

  const PRIORITY_META = {
    high: { label: "عالية", className: "priority-high", order: 0 },
    medium: { label: "متوسطة", className: "priority-medium", order: 1 },
    low: { label: "منخفضة", className: "priority-low", order: 2 },
  };

  function loadTasks() {
    try {
      const parsed = JSON.parse(localStorage.getItem(TASKS_STORAGE_KEY));
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (t) => t && typeof t.id === "string" && typeof t.title === "string"
      );
    } catch {
      return [];
    }
  }

  function saveTasks(tasks) {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  }

  function generateId() {
    if (global.crypto && typeof global.crypto.randomUUID === "function") {
      return global.crypto.randomUUID();
    }
    return `task_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
  }

  function initTasks(showToast) {
    const taskForm = document.getElementById("taskForm");
    const taskTitleInput = document.getElementById("taskTitleInput");
    const taskPrioritySelect = document.getElementById("taskPrioritySelect");
    const taskList = document.getElementById("taskList");
    const tasksEmptyState = document.getElementById("tasksEmptyState");
    const emptyStateMessage = document.getElementById("emptyStateMessage");
    const tasksSummary = document.getElementById("tasksSummary");
    const progressPercent = document.getElementById("progressPercent");
    const progressFill = document.getElementById("progressFill");
    const progressBarTrack = document.getElementById("progressBarTrack");
    const resetProgressBtn = document.getElementById("resetProgressBtn");
    const resetConfirmModal = document.getElementById("resetConfirmModal");
    const confirmResetBtn = document.getElementById("confirmResetBtn");
    const cancelResetBtn = document.getElementById("cancelResetBtn");
    const clearCompletedBtn = document.getElementById("clearCompletedBtn");
    const filterChips = document.querySelectorAll(".filter-chip");
    const countAllEl = document.getElementById("countAll");
    const countActiveEl = document.getElementById("countActive");
    const countCompletedEl = document.getElementById("countCompleted");

    let tasks = loadTasks();
    let currentFilter = "all";

    function createTaskElement(task) {
      const li = document.createElement("li");
      li.className = `task-item${task.completed ? " completed" : ""}`;
      li.dataset.id = task.id;

      const mainDiv = document.createElement("div");
      mainDiv.className = "task-main";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "task-checkbox";
      checkbox.checked = Boolean(task.completed);
      checkbox.setAttribute("aria-label", `تحديد المهمة "${task.title}" كمكتملة`);
      checkbox.addEventListener("change", () => toggleTask(task.id));

      const titleSpan = document.createElement("span");
      titleSpan.className = "task-title";
      titleSpan.textContent = task.title;

      mainDiv.append(checkbox, titleSpan);

      const metaDiv = document.createElement("div");
      metaDiv.className = "task-meta";

      const prioInfo = PRIORITY_META[task.priority] || PRIORITY_META.medium;
      const badge = document.createElement("span");
      badge.className = `priority-badge ${prioInfo.className}`;
      badge.textContent = `أولوية ${prioInfo.label}`;

      const deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "delete-task-btn";
      deleteBtn.setAttribute("aria-label", `حذف المهمة "${task.title}"`);
      deleteBtn.title = "حذف المهمة";
      deleteBtn.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg>';
      deleteBtn.addEventListener("click", () => deleteTask(task.id));

      metaDiv.append(badge, deleteBtn);
      li.append(mainDiv, metaDiv);
      return li;
    }

    function updateProgressAndCounts() {
      const total = tasks.length;
      const completed = tasks.filter((t) => t.completed).length;
      const active = total - completed;
      const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

      tasksSummary.textContent = `${completed} من ${total} مكتملة`;
      progressPercent.textContent = `${percent}%`;
      progressFill.style.width = `${percent}%`;
      progressBarTrack.setAttribute("aria-valuenow", String(percent));

      countAllEl.textContent = String(total);
      countActiveEl.textContent = String(active);
      countCompletedEl.textContent = String(completed);

      clearCompletedBtn.classList.toggle("hidden", completed === 0);
      resetProgressBtn.disabled = completed === 0;
    }

    function getFilteredTasks() {
      const sorted = [...tasks].sort((a, b) => {
        if (a.completed !== b.completed) {
          return a.completed ? 1 : -1;
        }
        const prioA = (PRIORITY_META[a.priority] || PRIORITY_META.medium).order;
        const prioB = (PRIORITY_META[b.priority] || PRIORITY_META.medium).order;
        if (prioA !== prioB) return prioA - prioB;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });

      if (currentFilter === "active") {
        return sorted.filter((t) => !t.completed);
      }
      if (currentFilter === "completed") {
        return sorted.filter((t) => t.completed);
      }
      return sorted;
    }

    function render() {
      updateProgressAndCounts();
      const visibleTasks = getFilteredTasks();
      taskList.innerHTML = "";

      if (visibleTasks.length === 0) {
        tasksEmptyState.classList.remove("hidden");
        if (tasks.length === 0) {
          emptyStateMessage.textContent = "لا توجد مهام بعد. ابدأ بإضافة أول مهمة ليومك!";
        } else if (currentFilter === "active") {
          emptyStateMessage.textContent = "رائع! لا توجد مهام قيد التنفيذ حالياً.";
        } else {
          emptyStateMessage.textContent = "لم تكمل أي مهمة بعد في هذا العرض.";
        }
        return;
      }

      tasksEmptyState.classList.add("hidden");
      const fragment = document.createDocumentFragment();
      visibleTasks.forEach((task) => fragment.appendChild(createTaskElement(task)));
      taskList.appendChild(fragment);
    }

    function addTask(title, priority) {
      const cleanTitle = title.trim();
      if (!cleanTitle) return;

      tasks.unshift({
        id: generateId(),
        title: cleanTitle,
        priority: PRIORITY_META[priority] ? priority : "medium",
        completed: false,
        createdAt: Date.now(),
      });

      saveTasks(tasks);
      render();
    }

    function toggleTask(id) {
      const target = tasks.find((t) => t.id === id);
      if (!target) return;
      target.completed = !target.completed;
      saveTasks(tasks);
      render();

      if (target.completed && tasks.every((t) => t.completed)) {
        showToast("ما شاء الله! أنجزت جميع مهامك اليومية.");
      }
    }

    function deleteTask(id) {
      tasks = tasks.filter((t) => t.id !== id);
      saveTasks(tasks);
      render();
    }

    function clearCompleted() {
      tasks = tasks.filter((t) => !t.completed);
      saveTasks(tasks);
      render();
      showToast("تم حذف المهام المكتملة");
    }

    function openResetConfirm() {
      if (!tasks.some((t) => t.completed)) return;
      resetConfirmModal.classList.remove("hidden");
      cancelResetBtn.focus();
    }

    function closeResetConfirm() {
      resetConfirmModal.classList.add("hidden");
    }

    function resetDailyProgress() {
      tasks = tasks.map((t) => ({ ...t, completed: false }));
      saveTasks(tasks);
      closeResetConfirm();
      render();
      showToast("تم تصفير نسبة الإنجاز اليومي إلى 0%");
    }

    taskForm.addEventListener("submit", (e) => {
      e.preventDefault();
      addTask(taskTitleInput.value, taskPrioritySelect.value);
      taskTitleInput.value = "";
      taskTitleInput.focus();
    });

    clearCompletedBtn.addEventListener("click", clearCompleted);
    resetProgressBtn.addEventListener("click", openResetConfirm);
    cancelResetBtn.addEventListener("click", closeResetConfirm);
    confirmResetBtn.addEventListener("click", resetDailyProgress);

    resetConfirmModal.addEventListener("click", (e) => {
      if (e.target === resetConfirmModal) {
        closeResetConfirm();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !resetConfirmModal.classList.contains("hidden")) {
        closeResetConfirm();
      }
    });

    filterChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        currentFilter = chip.dataset.filter;
        filterChips.forEach((btn) =>
          btn.classList.toggle("active", btn === chip)
        );
        render();
      });
    });

    render();
  }

  global.InjazTasks = { initTasks };
})(window);
