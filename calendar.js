(() => {
  "use strict";

  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const themeKey = "haru-check-calendar-theme-v1";
  const eventKey = "haru-check-events-v1";
  const tabKey = "haru-check-tab-v1";
  const colors = new Set(["pink", "purple", "blue", "green"]);
  const calendarThemes = {
    kimyuyeon: {
      name: "김유연", headline: "유연이와 함께 채우는 오늘",
      video: "assets/videos/calendar/kimyuyeon.mp4",
      photos: "assets/calendar/kimyuyeon/"
    },
    songhayeong: {
      name: "송하영", headline: "하영이와 함께 계획하는 하루",
      video: "assets/videos/calendar/songhayeong.mp4",
      photos: "assets/calendar/songhayeong/"
    },
    kimchaehyeon: {
      name: "김채현", headline: "채현이와 함께 빛나는 하루",
      video: "assets/videos/calendar/kimchaehyeon.mp4",
      photos: "assets/calendar/kimchaehyeon/"
    }
  };

  const calendarGrid = $("#calendar-grid");
  const dayItems = $("#calendar-day-items");
  const dialog = $("#event-dialog");
  const form = $("#event-form");
  const today = new Date();
  let selectedDate = dateKey(today);
  let displayedMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  let events = loadEvents();
  let activeTab = "todo";
  let calendarTheme = loadCalendarTheme();
  let editingEventId = null;
  let todoAppearance = null;
  let hourlyTimer;

  function dateKey(value) {
    return value.getFullYear() + "-" + String(value.getMonth() + 1).padStart(2, "0") + "-" + String(value.getDate()).padStart(2, "0");
  }

  function dateFromKey(value) {
    const parts = value.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = dateFromKey(value);
    return !Number.isNaN(date.getTime()) && dateKey(date) === value;
  }

  function formatDate(value, options) {
    return new Intl.DateTimeFormat("ko-KR", options).format(dateFromKey(value));
  }

  function node(tag, className, value) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (value !== undefined) item.textContent = value;
    return item;
  }

  function readStorage(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function writeStorage(key, value) {
    try { localStorage.setItem(key, value); return true; }
    catch {
      $("#calendar-save-notice").textContent = "브라우저에 저장할 수 없어 창을 닫으면 변경 사항이 사라질 수 있어요.";
      return false;
    }
  }

  function loadCalendarTheme() {
    const value = readStorage(themeKey);
    return Object.hasOwn(calendarThemes, value) ? value : "kimyuyeon";
  }

  function loadEvents() {
    try {
      const saved = JSON.parse(readStorage(eventKey) || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.filter(item =>
        item && typeof item.id === "string" && typeof item.title === "string" &&
        validDate(item.startDate) && validDate(item.endDate) && item.endDate >= item.startDate &&
        typeof item.allDay === "boolean"
      );
    } catch { return []; }
  }

  function readTodos() {
    try {
      const saved = JSON.parse(readStorage("haru-check-todos-v1") || "[]");
      return Array.isArray(saved) ? saved.filter(item =>
        item && typeof item.id === "string" && typeof item.text === "string" &&
        typeof item.done === "boolean" && validDate(item.dueDate)
      ) : [];
    } catch { return []; }
  }

  function saveEvents() {
    writeStorage(eventKey, JSON.stringify(events));
  }

  function updateVideo(source) {
    const video = $("#background-video");
    const frame = $("#wallpaper-video");
    if (video.getAttribute("src") === source) return;
    frame.classList.remove("is-ready");
    video.pause();
    video.src = source;
    video.load();
    video.play().catch(() => frame.classList.remove("is-ready"));
  }

  function updateMetaColor() {
    $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--wash").trim();
  }

  function updateGallery(now = new Date()) {
    const theme = calendarThemes[calendarTheme];
    const first = (now.getHours() * 3) % 6;
    $("#calendar-artist").textContent = theme.name + " · CALENDAR";
    $("#calendar-headline").textContent = theme.headline;
    $("#calendar-video-link").href = theme.video;
    $("#calendar-video-link").title = theme.name + " 배경 영상 · 사용자 제공";
    document.querySelectorAll(".calendar-gallery .photo-card").forEach((slot, index) => {
      const image = slot.querySelector("img");
      const number = first + index + 1;
      const path = theme.photos + "photo-" + number + ".jpg";
      if (image.getAttribute("src") !== path) image.src = path;
      image.alt = theme.name + " 무대 사진 " + number;
      slot.querySelector("a").href = theme.video;
      slot.querySelector("figcaption").textContent = "무대의 순간 " + number;
    });
  }

  function applyCalendarTheme(key) {
    calendarTheme = key;
    document.querySelectorAll('input[name="calendar-theme"]').forEach(option => {
      option.checked = option.value === key;
    });
    updateGallery();
    if (activeTab !== "calendar") return;
    const theme = calendarThemes[key];
    root.dataset.theme = key;
    const poster = theme.photos + "photo-1.jpg";
    root.style.setProperty("--portrait", 'url("' + poster + '")');
    $("#portrait").src = poster;
    updateMetaColor();
    updateVideo(theme.video);
  }

  function restoreTodoAppearance() {
    if (!todoAppearance) return;
    root.dataset.theme = todoAppearance.theme;
    root.style.setProperty("--portrait", todoAppearance.wallpaper);
    $("#portrait").src = todoAppearance.portrait;
    updateMetaColor();
    updateVideo(todoAppearance.video);
  }

  function switchTab(target) {
    if (target !== "todo" && target !== "calendar") return;
    if (target === "calendar" && activeTab !== "calendar") {
      todoAppearance = {
        theme: root.dataset.theme,
        wallpaper: root.style.getPropertyValue("--portrait"),
        portrait: $("#portrait").getAttribute("src"),
        video: $("#background-video").getAttribute("src")
      };
    }
    if (target === "todo" && activeTab === "calendar") restoreTodoAppearance();
    activeTab = target;
    const showingCalendar = target === "calendar";
    document.body.classList.toggle("calendar-active", showingCalendar);
    $("#todo-view").hidden = showingCalendar;
    $("#calendar-view").hidden = !showingCalendar;
    $(".topbar > .theme-picker:not(.calendar-theme-picker)").hidden = showingCalendar;
    $("#calendar-theme-picker").hidden = !showingCalendar;
    $("#todo-tab").setAttribute("aria-selected", String(!showingCalendar));
    $("#calendar-tab").setAttribute("aria-selected", String(showingCalendar));
    writeStorage(tabKey, target);
    if (showingCalendar) {
      applyCalendarTheme(calendarTheme);
      renderCalendar();
    }
  }

  function eventsOn(date) {
    return events.filter(item => item.startDate <= date && item.endDate >= date)
      .sort((a, b) => Number(b.allDay) - Number(a.allDay) ||
        (a.startTime || "").localeCompare(b.startTime || "") ||
        a.title.localeCompare(b.title, "ko"));
  }

  function todosOn(date, todos) {
    return todos.filter(item => item.dueDate === date);
  }

  function renderCalendar() {
    const year = displayedMonth.getFullYear();
    const month = displayedMonth.getMonth();
    $("#calendar-month").textContent = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "long" }).format(displayedMonth);
    const firstWeekday = new Date(year, month, 1).getDay();
    const days = new Date(year, month + 1, 0).getDate();
    const count = Math.ceil((firstWeekday + days) / 7) * 7;
    const allTodos = readTodos();
    const fragment = document.createDocumentFragment();
    const currentDate = dateKey(new Date());
    for (let index = 0; index < count; index++) {
      const date = dateKey(new Date(year, month, index - firstWeekday + 1));
      const items = eventsOn(date);
      const todos = todosOn(date, allTodos);
      const cell = node("button", "calendar-cell");
      cell.type = "button";
      if (date.slice(0, 7) !== dateKey(displayedMonth).slice(0, 7)) cell.classList.add("outside");
      if (date === currentDate) cell.classList.add("today");
      if (date === selectedDate) cell.classList.add("selected");
      cell.setAttribute("aria-pressed", String(date === selectedDate));
      if (date === currentDate) cell.setAttribute("aria-current", "date");
      cell.setAttribute("aria-label", formatDate(date, { year: "numeric", month: "long", day: "numeric", weekday: "long" }) +
        ", 일정 " + items.length + "개, 할 일 " + todos.length + "개");
      cell.append(node("span", "calendar-day-number", String(dateFromKey(date).getDate())));
      const entries = [
        ...items.map(item => ({ title: item.title, color: item.color, task: false })),
        ...todos.map(item => ({ title: item.text, color: "", task: true, done: item.done }))
      ];
      entries.slice(0, 2).forEach(entry => {
        const chip = node("span", "calendar-chip" + (entry.task ? " todo-chip" : " color-" + (colors.has(entry.color) ? entry.color : "pink")) +
          (entry.done ? " is-done" : ""), entry.title);
        cell.append(chip);
      });
      if (entries.length > 2) cell.append(node("span", "calendar-more", "+" + (entries.length - 2) + "개 더"));
      cell.addEventListener("click", () => {
        selectedDate = date;
        displayedMonth = new Date(dateFromKey(date).getFullYear(), dateFromKey(date).getMonth(), 1);
        renderCalendar();
      });
      fragment.append(cell);
    }
    calendarGrid.replaceChildren(fragment);
    renderDay(allTodos);
  }

  function eventTimeLabel(item) {
    if (item.allDay) {
      return item.startDate === item.endDate ? "종일" :
        "종일 · " + formatDate(item.startDate, { month: "numeric", day: "numeric" }) +
        "–" + formatDate(item.endDate, { month: "numeric", day: "numeric" });
    }
    return item.startTime + "–" + item.endTime;
  }

  function openTodo(task) {
    switchTab("todo");
    const allFilter = $('.filter[data-filter="all"]');
    if (allFilter) allFilter.click();
    requestAnimationFrame(() => {
      const row = [...document.querySelectorAll("#tasks .task")]
        .find(item => item.dataset.taskId === task.id);
      if (row) {
        row.scrollIntoView({ block: "center", behavior: "smooth" });
        row.focus({ preventScroll: true });
      }
    });
  }

  function renderDay(allTodos = readTodos()) {
    const items = eventsOn(selectedDate);
    const todos = todosOn(selectedDate, allTodos);
    $("#calendar-day-title").textContent = formatDate(selectedDate, { month: "long", day: "numeric", weekday: "long" });
    $("#calendar-day-count").textContent = "일정 " + items.length + " · 할 일 " + todos.length;
    const fragment = document.createDocumentFragment();
    items.forEach(item => {
      const row = node("li", "calendar-list-item color-" + (colors.has(item.color) ? item.color : "pink"));
      const button = node("button", "calendar-item-open");
      button.type = "button";
      button.setAttribute("aria-label", item.title + " 일정 수정");
      button.append(node("strong", "", item.title), node("span", "calendar-item-time", eventTimeLabel(item)));
      if (item.memo) button.append(node("span", "calendar-item-memo", item.memo));
      button.addEventListener("click", () => openEvent(item.id));
      row.append(button);
      fragment.append(row);
    });
    todos.forEach(item => {
      const row = node("li", "calendar-list-item calendar-task" + (item.done ? " is-done" : ""));
      const button = node("button", "calendar-item-open");
      button.type = "button";
      button.setAttribute("aria-label", item.text + " 할 일로 이동");
      button.append(node("strong", "", (item.done ? "✓ " : "□ ") + item.text),
        node("span", "calendar-item-time", item.done ? "완료한 할 일" : "마감일이 있는 할 일"));
      button.addEventListener("click", () => openTodo(item));
      row.append(button);
      fragment.append(row);
    });
    dayItems.replaceChildren(fragment);
    $("#calendar-day-empty").hidden = items.length + todos.length !== 0;
  }

  function syncAllDay() {
    const allDay = $("#event-all-day").checked;
    $("#event-end-date-field").hidden = !allDay;
    $("#event-time-fields").hidden = allDay;
    $("#event-end-date").required = allDay;
    $("#event-start-time").required = !allDay;
    $("#event-end-time").required = !allDay;
    if (!allDay) $("#event-end-date").value = $("#event-start-date").value;
  }

  function showError(message) {
    const field = $("#event-error");
    field.textContent = message;
    field.hidden = !message;
  }

  function openEvent(id = null) {
    editingEventId = id;
    const item = id ? events.find(candidate => candidate.id === id) : null;
    form.reset();
    $("#event-dialog-title").textContent = item ? "일정 수정" : "새 일정";
    $("#event-delete").hidden = !item;
    $("#event-title").value = item ? item.title : "";
    $("#event-start-date").value = item ? item.startDate : selectedDate;
    $("#event-all-day").checked = item ? item.allDay : false;
    $("#event-end-date").value = item ? item.endDate : selectedDate;
    const startHour = selectedDate === dateKey(new Date()) ? Math.min(new Date().getHours() + 1, 22) : 9;
    $("#event-start-time").value = item ? item.startTime : String(startHour).padStart(2, "0") + ":00";
    $("#event-end-time").value = item ? item.endTime : String(startHour + 1).padStart(2, "0") + ":00";
    $("#event-color").value = item && colors.has(item.color) ? item.color : "pink";
    $("#event-memo").value = item ? item.memo || "" : "";
    syncAllDay();
    showError("");
    dialog.showModal();
    $("#event-title").focus();
  }

  function saveEvent(event) {
    event.preventDefault();
    const title = $("#event-title").value.trim();
    const startDate = $("#event-start-date").value;
    const allDay = $("#event-all-day").checked;
    const endDate = allDay ? $("#event-end-date").value : startDate;
    const startTime = allDay ? "" : $("#event-start-time").value;
    const endTime = allDay ? "" : $("#event-end-time").value;
    if (!title) { showError("일정 제목을 입력해 주세요."); $("#event-title").focus(); return; }
    if (!validDate(startDate) || !validDate(endDate) || endDate < startDate) {
      showError("종료 날짜를 시작 날짜 이후로 설정해 주세요."); return;
    }
    if (!allDay && (!startTime || !endTime || endTime <= startTime)) {
      showError("종료 시각을 시작 시각보다 뒤로 설정해 주세요."); return;
    }
    const value = {
      id: editingEventId || (globalThis.crypto?.randomUUID?.() || Date.now() + "-" + Math.random()),
      title, startDate, endDate, allDay, startTime, endTime,
      color: $("#event-color").value,
      memo: $("#event-memo").value.trim()
    };
    if (editingEventId) events = events.map(item => item.id === editingEventId ? value : item);
    else events.push(value);
    saveEvents();
    selectedDate = startDate;
    displayedMonth = new Date(dateFromKey(startDate).getFullYear(), dateFromKey(startDate).getMonth(), 1);
    renderCalendar();
    dialog.close();
  }

  function deleteEvent() {
    const item = events.find(candidate => candidate.id === editingEventId);
    if (!item || !confirm("‘" + item.title + "’ 일정을 삭제할까요?")) return;
    events = events.filter(candidate => candidate.id !== editingEventId);
    saveEvents();
    renderCalendar();
    dialog.close();
  }

  $("#todo-tab").addEventListener("click", () => switchTab("todo"));
  $("#calendar-tab").addEventListener("click", () => switchTab("calendar"));
  document.querySelector(".app-tabs").addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = activeTab === "todo" ? "calendar" : "todo";
    switchTab(next);
    $("#" + next + "-tab").focus();
  });
  $("#calendar-theme-picker").addEventListener("change", event => {
    const key = event.target.value;
    if (!Object.hasOwn(calendarThemes, key)) return;
    applyCalendarTheme(key);
    writeStorage(themeKey, key);
  });
  $("#calendar-prev").addEventListener("click", () => {
    displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() - 1, 1);
    selectedDate = dateKey(displayedMonth);
    renderCalendar();
  });
  $("#calendar-next").addEventListener("click", () => {
    displayedMonth = new Date(displayedMonth.getFullYear(), displayedMonth.getMonth() + 1, 1);
    selectedDate = dateKey(displayedMonth);
    renderCalendar();
  });
  $("#calendar-today").addEventListener("click", () => {
    selectedDate = dateKey(new Date());
    displayedMonth = new Date(dateFromKey(selectedDate).getFullYear(), dateFromKey(selectedDate).getMonth(), 1);
    renderCalendar();
  });
  $("#calendar-new").addEventListener("click", () => openEvent());
  $("#calendar-day-add").addEventListener("click", () => openEvent());
  $("#event-all-day").addEventListener("change", syncAllDay);
  $("#event-start-date").addEventListener("change", () => {
    if (!$("#event-end-date").value || $("#event-end-date").value < $("#event-start-date").value)
      $("#event-end-date").value = $("#event-start-date").value;
  });
  $("#event-close").addEventListener("click", () => dialog.close());
  $("#event-cancel").addEventListener("click", () => dialog.close());
  $("#event-delete").addEventListener("click", deleteEvent);
  form.addEventListener("submit", saveEvent);
  window.addEventListener("storage", event => {
    if (event.key === eventKey) events = loadEvents();
    if (event.key === eventKey || event.key === "haru-check-todos-v1") renderCalendar();
  });
  function hourlyRefresh() {
    const now = new Date();
    updateGallery(now);
    if (activeTab === "calendar") renderCalendar();
    const next = new Date(now);
    next.setHours(now.getHours() + 1, 0, 0, 100);
    clearTimeout(hourlyTimer);
    hourlyTimer = setTimeout(hourlyRefresh, next - now);
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      hourlyRefresh();
      if (activeTab === "calendar") renderCalendar();
    }
  });
  applyCalendarTheme(calendarTheme);
  hourlyRefresh();
  renderCalendar();
  if (readStorage(tabKey) === "calendar") switchTab("calendar");
})();
