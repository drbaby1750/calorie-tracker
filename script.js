/* ============================================
   NutriTrack — Calorie Tracker Logic
   localStorage-backed, zero-backend
   ============================================ */

(function () {
  'use strict';

  // ── Constants ──────────────────────────────────────────────
  const STORAGE_KEYS = {
    entries: 'nutritrack_entries',
    settings: 'nutritrack_settings',
  };

  const DEFAULT_SETTINGS = {
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
  };

  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  // ── State ──────────────────────────────────────────────────
  let currentDate = new Date();
  let settings = loadSettings();

  // ── DOM References ─────────────────────────────────────────
  const $ = (id) => document.getElementById(id);

  const DOM = {
    headerDate: $('header-date'),
    btnPrevDay: $('btn-prev-day'),
    btnToday: $('btn-today'),
    btnNextDay: $('btn-next-day'),
    btnSettings: $('btn-settings'),
    btnAddFood: $('btn-add-food'),

    // Progress
    calorieRingFill: $('calorie-ring-fill'),
    caloriesRemaining: $('calories-remaining'),
    caloriesConsumed: $('calories-consumed'),
    caloriesGoal: $('calories-goal'),

    // Macros
    proteinBar: $('protein-bar'),
    proteinCurrent: $('protein-current'),
    proteinTarget: $('protein-target'),
    carbsBar: $('carbs-bar'),
    carbsCurrent: $('carbs-current'),
    carbsTarget: $('carbs-target'),
    fatBar: $('fat-bar'),
    fatCurrent: $('fat-current'),
    fatTarget: $('fat-target'),

    // Meal entries
    breakfastEntries: $('breakfast-entries'),
    lunchEntries: $('lunch-entries'),
    dinnerEntries: $('dinner-entries'),
    snacksEntries: $('snacks-entries'),
    breakfastCalories: $('breakfast-calories'),
    lunchCalories: $('lunch-calories'),
    dinnerCalories: $('dinner-calories'),
    snacksCalories: $('snacks-calories'),

    // Weekly
    weeklyChart: $('weekly-chart'),

    // Modals
    modalAddFood: $('modal-add-food'),
    modalSettings: $('modal-settings'),
    formAddFood: $('form-add-food'),
    formSettings: $('form-settings'),
    btnCloseAdd: $('btn-close-add'),
    btnCloseSettings: $('btn-close-settings'),
    mealSelector: $('meal-selector'),

    // Settings form
    inputGoalCalories: $('input-goal-calories'),
    inputGoalProtein: $('input-goal-protein'),
    inputGoalCarbs: $('input-goal-carbs'),
    inputGoalFat: $('input-goal-fat'),
    btnClearToday: $('btn-clear-today'),
    btnClearAll: $('btn-clear-all'),

    // Toast
    toastContainer: $('toast-container'),
  };

  // ── SVG Gradient for Ring ──────────────────────────────────
  function injectRingGradient() {
    const svg = document.querySelector('#calorie-ring');
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    gradient.setAttribute('id', 'ring-gradient');
    gradient.setAttribute('x1', '0%');
    gradient.setAttribute('y1', '0%');
    gradient.setAttribute('x2', '100%');
    gradient.setAttribute('y2', '100%');

    const stops = [
      { offset: '0%', color: '#FF6B6B' },
      { offset: '50%', color: '#FF8E53' },
      { offset: '100%', color: '#FEC163' },
    ];

    stops.forEach((s) => {
      const stop = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      stop.setAttribute('offset', s.offset);
      stop.setAttribute('stop-color', s.color);
      gradient.appendChild(stop);
    });

    defs.appendChild(gradient);
    svg.insertBefore(defs, svg.firstChild);
  }

  // ── LocalStorage Helpers ───────────────────────────────────
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.settings);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }

  function dateKey(date) {
    const d = new Date(date);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadEntries(date) {
    try {
      const all = JSON.parse(localStorage.getItem(STORAGE_KEYS.entries) || '{}');
      return all[dateKey(date)] || [];
    } catch {
      return [];
    }
  }

  function saveEntries(date, entries) {
    try {
      const all = JSON.parse(localStorage.getItem(STORAGE_KEYS.entries) || '{}');
      if (entries.length === 0) {
        delete all[dateKey(date)];
      } else {
        all[dateKey(date)] = entries;
      }
      localStorage.setItem(STORAGE_KEYS.entries, JSON.stringify(all));
    } catch {
      // Fail silently
    }
  }

  function clearAllData() {
    localStorage.removeItem(STORAGE_KEYS.entries);
  }

  // ── Date Navigation ────────────────────────────────────────
  function formatDate(date) {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (dateKey(date) === dateKey(today)) return 'Today';
    if (dateKey(date) === dateKey(yesterday)) return 'Yesterday';
    if (dateKey(date) === dateKey(tomorrow)) return 'Tomorrow';

    return `${DAY_NAMES[date.getDay()]}, ${MONTH_NAMES[date.getMonth()]} ${date.getDate()}`;
  }

  function goToDate(date) {
    currentDate = new Date(date);
    render();
  }

  function goToToday() {
    goToDate(new Date());
  }

  function goToPrevDay() {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 1);
    goToDate(d);
  }

  function goToNextDay() {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 1);
    goToDate(d);
  }

  // ── Rendering ──────────────────────────────────────────────
  function render() {
    renderHeader();
    renderSummary();
    renderMeals();
    renderWeekly();
  }

  function renderHeader() {
    DOM.headerDate.textContent = formatDate(currentDate);
  }

  function renderSummary() {
    const entries = loadEntries(currentDate);
    const totals = calculateTotals(entries);

    // Calorie ring
    const remaining = Math.max(0, settings.calorieGoal - totals.calories);
    const pct = Math.min(totals.calories / settings.calorieGoal, 1);
    const circumference = 2 * Math.PI * 60; // r=60

    DOM.calorieRingFill.style.strokeDasharray = circumference;
    DOM.calorieRingFill.style.strokeDashoffset = circumference * (1 - pct);
    DOM.caloriesRemaining.textContent = remaining;
    DOM.caloriesConsumed.textContent = totals.calories;
    DOM.caloriesGoal.textContent = settings.calorieGoal;

    // Change ring color if over
    if (totals.calories > settings.calorieGoal) {
      DOM.caloriesRemaining.textContent = '+' + (totals.calories - settings.calorieGoal);
      DOM.caloriesRemaining.parentElement.querySelector('.progress-label').textContent = 'over';
    } else {
      DOM.caloriesRemaining.parentElement.querySelector('.progress-label').textContent = 'remaining';
    }

    // Macros
    updateMacroBar(DOM.proteinBar, DOM.proteinCurrent, DOM.proteinTarget, totals.protein, settings.proteinGoal);
    updateMacroBar(DOM.carbsBar, DOM.carbsCurrent, DOM.carbsTarget, totals.carbs, settings.carbsGoal);
    updateMacroBar(DOM.fatBar, DOM.fatCurrent, DOM.fatTarget, totals.fat, settings.fatGoal);
  }

  function updateMacroBar(barEl, currentEl, targetEl, current, goal) {
    const pct = goal > 0 ? Math.min((current / goal) * 100, 100) : 0;
    barEl.style.width = pct + '%';
    currentEl.textContent = Math.round(current) + 'g';
    targetEl.textContent = '/ ' + goal + 'g';
  }

  function calculateTotals(entries) {
    return entries.reduce(
      (acc, e) => ({
        calories: acc.calories + (e.calories || 0),
        protein: acc.protein + (e.protein || 0),
        carbs: acc.carbs + (e.carbs || 0),
        fat: acc.fat + (e.fat || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }

  function renderMeals() {
    const entries = loadEntries(currentDate);
    const meals = {
      breakfast: entries.filter((e) => e.meal === 'breakfast'),
      lunch: entries.filter((e) => e.meal === 'lunch'),
      dinner: entries.filter((e) => e.meal === 'dinner'),
      snacks: entries.filter((e) => e.meal === 'snacks'),
    };

    renderMealGroup('breakfast', meals.breakfast, DOM.breakfastEntries, DOM.breakfastCalories);
    renderMealGroup('lunch', meals.lunch, DOM.lunchEntries, DOM.lunchCalories);
    renderMealGroup('dinner', meals.dinner, DOM.dinnerEntries, DOM.dinnerCalories);
    renderMealGroup('snacks', meals.snacks, DOM.snacksEntries, DOM.snacksCalories);
  }

  function renderMealGroup(mealName, entries, containerEl, calorieEl) {
    const totalCals = entries.reduce((sum, e) => sum + (e.calories || 0), 0);
    calorieEl.textContent = totalCals + ' kcal';

    if (entries.length === 0) {
      containerEl.innerHTML = '<div class="empty-state"><p>No entries yet</p></div>';
      return;
    }

    containerEl.innerHTML = entries
      .map(
        (entry, i) => `
      <div class="food-entry" data-meal="${mealName}" data-index="${i}">
        <div class="food-entry-info">
          <div class="food-entry-name">${escapeHTML(entry.name)}</div>
          <div class="food-entry-meta">
            ${entry.serving ? `<span>${escapeHTML(entry.serving)}</span>` : ''}
            ${entry.protein ? `<span class="meta-protein">P: ${entry.protein}g</span>` : ''}
            ${entry.carbs ? `<span class="meta-carbs">C: ${entry.carbs}g</span>` : ''}
            ${entry.fat ? `<span class="meta-fat">F: ${entry.fat}g</span>` : ''}
          </div>
        </div>
        <div class="food-entry-calories">${entry.calories} kcal</div>
        <button class="food-entry-delete" title="Delete entry" aria-label="Delete ${escapeHTML(entry.name)}" data-delete-meal="${mealName}" data-delete-index="${i}">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M4 4L12 12M12 4L4 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </button>
      </div>`
      )
      .join('');
  }

  function renderWeekly() {
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay()); // Start Sunday

    let html = '';
    let maxCals = settings.calorieGoal;

    // First pass to find max
    const weekData = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const entries = loadEntries(d);
      const totals = calculateTotals(entries);
      weekData.push({ date: d, totals });
      if (totals.calories > maxCals) maxCals = totals.calories;
    }

    weekData.forEach(({ date, totals }) => {
      const isToday = dateKey(date) === dateKey(today);
      const isCurrent = dateKey(date) === dateKey(currentDate);
      const heightPct = maxCals > 0 ? (totals.calories / maxCals) * 100 : 0;
      const isOver = totals.calories > settings.calorieGoal;
      const barClass = isToday ? 'today' : isOver ? 'over' : 'under';
      const labelClass = isCurrent ? 'active' : '';

      html += `
        <div class="weekly-bar-wrapper" data-date="${dateKey(date)}" style="cursor: pointer;">
          <div class="weekly-bar-value">${totals.calories > 0 ? totals.calories : ''}</div>
          <div class="weekly-bar-track">
            <div class="weekly-bar ${barClass}" style="height: ${Math.max(heightPct, 3)}%"></div>
          </div>
          <div class="weekly-bar-label ${labelClass}">${DAY_NAMES[date.getDay()]}</div>
        </div>`;
    });

    DOM.weeklyChart.innerHTML = html;

    // Click to jump to that day
    DOM.weeklyChart.querySelectorAll('.weekly-bar-wrapper').forEach((el) => {
      el.addEventListener('click', () => {
        const parts = el.dataset.date.split('-');
        goToDate(new Date(parts[0], parts[1] - 1, parts[2]));
      });
    });
  }

  // ── Food Entry Actions ─────────────────────────────────────
  function addEntry(entry) {
    const entries = loadEntries(currentDate);
    entries.push(entry);
    saveEntries(currentDate, entries);
    render();
    showToast('✅', `Added ${entry.name}`, 'success');
  }

  function deleteEntry(mealName, index) {
    const entries = loadEntries(currentDate);
    const mealEntries = entries.filter((e) => e.meal === mealName);
    if (index < 0 || index >= mealEntries.length) return;

    const entryToDelete = mealEntries[index];
    const globalIndex = entries.indexOf(entryToDelete);
    if (globalIndex > -1) {
      const deletedName = entries[globalIndex].name;
      entries.splice(globalIndex, 1);
      saveEntries(currentDate, entries);
      render();
      showToast('🗑️', `Removed ${deletedName}`, 'error');
    }
  }

  // ── Modal Management ───────────────────────────────────────
  function openModal(modalEl) {
    modalEl.classList.add('active');
    document.body.style.overflow = 'hidden';
    // Focus first input after animation
    setTimeout(() => {
      const firstInput = modalEl.querySelector('input');
      if (firstInput) firstInput.focus();
    }, 150);
  }

  function closeModal(modalEl) {
    modalEl.classList.remove('active');
    document.body.style.overflow = '';
  }

  // ── Toast ──────────────────────────────────────────────────
  function showToast(icon, message, type) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${escapeHTML(message)}</span>`;
    DOM.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('leaving');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  // ── Utility ────────────────────────────────────────────────
  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ── Event Listeners ────────────────────────────────────────
  function initEvents() {
    // Navigation
    DOM.btnPrevDay.addEventListener('click', goToPrevDay);
    DOM.btnNextDay.addEventListener('click', goToNextDay);
    DOM.btnToday.addEventListener('click', goToToday);

    // Open modals
    DOM.btnAddFood.addEventListener('click', () => openModal(DOM.modalAddFood));
    DOM.btnSettings.addEventListener('click', () => {
      // Populate settings form
      DOM.inputGoalCalories.value = settings.calorieGoal;
      DOM.inputGoalProtein.value = settings.proteinGoal;
      DOM.inputGoalCarbs.value = settings.carbsGoal;
      DOM.inputGoalFat.value = settings.fatGoal;
      openModal(DOM.modalSettings);
    });

    // Close modals
    DOM.btnCloseAdd.addEventListener('click', () => closeModal(DOM.modalAddFood));
    DOM.btnCloseSettings.addEventListener('click', () => closeModal(DOM.modalSettings));

    // Close on overlay click
    [DOM.modalAddFood, DOM.modalSettings].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal(DOM.modalAddFood);
        closeModal(DOM.modalSettings);
      }
    });

    // Meal selector
    DOM.mealSelector.addEventListener('click', (e) => {
      const btn = e.target.closest('.meal-option');
      if (!btn) return;
      DOM.mealSelector.querySelectorAll('.meal-option').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });

    // Add food form submit
    DOM.formAddFood.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = $('input-food-name').value.trim();
      const calories = parseInt($('input-calories').value) || 0;
      const serving = $('input-serving').value.trim();
      const protein = parseFloat($('input-protein').value) || 0;
      const carbs = parseFloat($('input-carbs').value) || 0;
      const fat = parseFloat($('input-fat').value) || 0;
      const activeMeal = DOM.mealSelector.querySelector('.meal-option.active');
      const meal = activeMeal ? activeMeal.dataset.meal : 'snacks';

      if (!name || calories <= 0) {
        showToast('⚠️', 'Please enter a food name and calories', 'error');
        return;
      }

      addEntry({
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name,
        calories,
        serving,
        protein,
        carbs,
        fat,
        meal,
        timestamp: new Date().toISOString(),
      });

      DOM.formAddFood.reset();
      // Re-activate breakfast as default
      DOM.mealSelector.querySelectorAll('.meal-option').forEach((b) => b.classList.remove('active'));
      DOM.mealSelector.querySelector('[data-meal="breakfast"]').classList.add('active');
      closeModal(DOM.modalAddFood);
    });

    // Settings form submit
    DOM.formSettings.addEventListener('submit', (e) => {
      e.preventDefault();
      settings.calorieGoal = parseInt(DOM.inputGoalCalories.value) || DEFAULT_SETTINGS.calorieGoal;
      settings.proteinGoal = parseInt(DOM.inputGoalProtein.value) || DEFAULT_SETTINGS.proteinGoal;
      settings.carbsGoal = parseInt(DOM.inputGoalCarbs.value) || DEFAULT_SETTINGS.carbsGoal;
      settings.fatGoal = parseInt(DOM.inputGoalFat.value) || DEFAULT_SETTINGS.fatGoal;
      saveSettings();
      closeModal(DOM.modalSettings);
      render();
      showToast('⚙️', 'Settings saved', 'success');
    });

    // Clear today
    DOM.btnClearToday.addEventListener('click', () => {
      if (confirm('Clear all entries for today?')) {
        saveEntries(currentDate, []);
        closeModal(DOM.modalSettings);
        render();
        showToast('🗑️', "Today's entries cleared", 'error');
      }
    });

    // Clear all
    DOM.btnClearAll.addEventListener('click', () => {
      if (confirm('Delete ALL data? This cannot be undone.')) {
        clearAllData();
        closeModal(DOM.modalSettings);
        render();
        showToast('🗑️', 'All data cleared', 'error');
      }
    });

    // Delete entry (delegated)
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.food-entry-delete');
      if (!btn) return;
      const meal = btn.dataset.deleteMeal;
      const index = parseInt(btn.dataset.deleteIndex);
      deleteEntry(meal, index);
    });
  }

  // ── Init ───────────────────────────────────────────────────
  function init() {
    injectRingGradient();
    initEvents();
    render();
  }

  // Go!
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
