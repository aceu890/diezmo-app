(() => {
  const STORAGE_KEY = "diezmo-entries-v1";
  const MONTHS_ES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
  ];

  const money = new Intl.NumberFormat("es", {
    maximumFractionDigits: 0,
  });

  const els = {
    currentMonthLabel: document.getElementById("current-month-label"),
    monthTotal: document.getElementById("month-total"),
    monthExpenses: document.getElementById("month-expenses"),
    monthTithe: document.getElementById("month-tithe"),
    monthEntries: document.getElementById("month-entries"),
    homeEmpty: document.getElementById("home-empty"),
    btnClearMonth: document.getElementById("btn-clear-month"),
    historyList: document.getElementById("history-list"),
    historyEmpty: document.getElementById("history-empty"),
    historyDetail: document.getElementById("history-detail"),
    detailMonthLabel: document.getElementById("detail-month-label"),
    detailTotal: document.getElementById("detail-total"),
    detailExpenses: document.getElementById("detail-expenses"),
    detailTithe: document.getElementById("detail-tithe"),
    detailEntries: document.getElementById("detail-entries"),
    btnBackHistory: document.getElementById("btn-back-history"),
    viewHome: document.getElementById("view-home"),
    viewHistory: document.getElementById("view-history"),
    navBtns: document.querySelectorAll(".nav-btn"),
    btnOpenAdd: document.getElementById("btn-open-add"),
    btnOpenExpense: document.getElementById("btn-open-expense"),
    sheet: document.getElementById("add-sheet"),
    backdrop: document.getElementById("sheet-backdrop"),
    form: document.getElementById("entry-form"),
    sheetTitle: document.getElementById("sheet-title"),
    entryId: document.getElementById("entry-id"),
    entryType: document.getElementById("entry-type"),
    entryAmount: document.getElementById("entry-amount"),
    entrySource: document.getElementById("entry-source"),
    entrySourceLabel: document.getElementById("entry-source-label"),
    amountWrap: document.getElementById("amount-input-wrap"),
    entryDate: document.getElementById("entry-date"),
    btnCancel: document.getElementById("btn-cancel-sheet"),
    btnDelete: document.getElementById("btn-delete-entry"),
    toast: document.getElementById("toast"),
  };

  let entries = loadEntries();
  let toastTimer = null;
  let viewingMonthKey = null;

  function normalizeEntry(entry) {
    return {
      ...entry,
      type: entry.type === "expense" ? "expense" : "income",
    };
  }

  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(normalizeEntry) : [];
    } catch {
      return [];
    }
  }

  function saveEntries() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }

  function uid() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function monthKeyFromDate(isoDate) {
    return isoDate.slice(0, 7);
  }

  function currentMonthKey() {
    return monthKeyFromDate(todayISO());
  }

  function formatMonthLabel(key) {
    const [y, m] = key.split("-").map(Number);
    const name = MONTHS_ES[m - 1] || "";
    return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${y}`;
  }

  function formatDayLabel(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("es", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }

  function formatMoney(n) {
    return `$${money.format(Number(n) || 0)}`;
  }

  function isExpense(entry) {
    return entry.type === "expense";
  }

  function entriesForMonth(key) {
    return entries
      .filter((e) => monthKeyFromDate(e.date) === key)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
  }

  function sumByType(list, type) {
    return list
      .filter((e) => (type === "expense" ? isExpense(e) : !isExpense(e)))
      .reduce((acc, e) => acc + Number(e.amount), 0);
  }

  function monthStats(key) {
    const list = entriesForMonth(key);
    const income = sumByType(list, "income");
    const expenses = sumByType(list, "expense");
    return {
      list,
      income,
      expenses,
      tithe: income * 0.1,
    };
  }

  function allMonthKeys() {
    const keys = new Set(entries.map((e) => monthKeyFromDate(e.date)));
    keys.add(currentMonthKey());
    return [...keys].sort((a, b) => (a < b ? 1 : -1));
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2200);
  }

  function deleteEntryById(id) {
    const entry = entries.find((e) => e.id === id);
    if (!entry) return false;
    const label = isExpense(entry) ? "gasto" : "ingreso";
    if (!confirm(`¿Eliminar este ${label}?`)) return false;
    entries = entries.filter((e) => e.id !== id);
    saveEntries();
    showToast(`${label.charAt(0).toUpperCase()}${label.slice(1)} eliminado`);
    refresh();
    return true;
  }

  function createEntryCard(entry) {
    const expense = isExpense(entry);
    const card = document.createElement("div");
    card.className = `entry-item${expense ? " is-expense" : ""}`;
    card.dataset.id = entry.id;
    card.innerHTML = `
      <span class="entry-source"></span>
      <span class="entry-amount${expense ? " expense" : ""}"></span>
      <span class="entry-meta"></span>
      <div class="entry-actions">
        <button type="button" class="entry-action edit" aria-label="Editar">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10-10-4-4L4 16v4zM14 6l4 4"/></svg>
          <span>Editar</span>
        </button>
        <button type="button" class="entry-action delete" aria-label="Eliminar">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V5h6v2M10 11v6M14 11v6M7 7l1 12h8l1-12"/></svg>
          <span>Eliminar</span>
        </button>
      </div>
    `;
    card.querySelector(".entry-source").textContent = entry.source;
    card.querySelector(".entry-amount").textContent =
      `${expense ? "−" : "+"}${formatMoney(entry.amount)}`;
    card.querySelector(".entry-meta").textContent =
      `${expense ? "Gasto" : "Ingreso"} · ${formatDayLabel(entry.date)}`;
    card.querySelector(".entry-action.edit").addEventListener("click", () => openSheet(entry));
    card.querySelector(".entry-action.delete").addEventListener("click", () => deleteEntryById(entry.id));
    return card;
  }

  function renderEntryList(container, list) {
    container.innerHTML = "";
    list.forEach((entry) => {
      const li = document.createElement("li");
      li.appendChild(createEntryCard(entry));
      container.appendChild(li);
    });
  }

  function configureSheetForType(type) {
    const expense = type === "expense";
    els.entryType.value = expense ? "expense" : "income";
    els.sheet.classList.toggle("is-expense", expense);
    els.amountWrap.classList.toggle("is-expense", expense);
    els.entrySourceLabel.textContent = expense ? "¿En qué lo gastaste?" : "¿Cómo lo ganaste?";
    els.entrySource.placeholder = expense
      ? "Ej: Comida, gasolina, mercado…"
      : "Ej: Uber, venta de pescado…";
    els.entrySource.setAttribute("list", expense ? "expense-suggestions" : "source-suggestions");
  }

  function renderHome() {
    const key = currentMonthKey();
    const { list, income, expenses, tithe } = monthStats(key);

    els.currentMonthLabel.textContent = formatMonthLabel(key);
    els.monthTotal.textContent = formatMoney(income);
    els.monthExpenses.textContent = formatMoney(expenses);
    els.monthTithe.textContent = formatMoney(tithe);

    renderEntryList(els.monthEntries, list);
    els.homeEmpty.hidden = list.length > 0;
    els.btnClearMonth.hidden = list.length === 0;
  }

  function renderHistoryList() {
    const keys = allMonthKeys().filter((k) => entriesForMonth(k).length > 0);
    els.historyList.innerHTML = "";
    els.historyEmpty.hidden = keys.length > 0;
    els.historyList.hidden = keys.length === 0;

    keys.forEach((key) => {
      const { list, income, expenses, tithe } = monthStats(key);
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-item";
      btn.dataset.month = key;
      btn.innerHTML = `
        <span class="history-month"></span>
        <span class="history-tithe"></span>
        <span class="history-meta">
          Ingresos <span class="history-income"></span>
          · Gastos <span class="history-expenses"></span>
          · <span class="history-count"></span>
        </span>
      `;
      btn.querySelector(".history-month").textContent = formatMonthLabel(key);
      btn.querySelector(".history-tithe").textContent = formatMoney(tithe);
      btn.querySelector(".history-income").textContent = formatMoney(income);
      btn.querySelector(".history-expenses").textContent = formatMoney(expenses);
      btn.querySelector(".history-count").textContent = `${list.length} mov.`;
      btn.addEventListener("click", () => openHistoryDetail(key));
      li.appendChild(btn);
      els.historyList.appendChild(li);
    });
  }

  function openHistoryDetail(key) {
    viewingMonthKey = key;
    const { list, income, expenses, tithe } = monthStats(key);

    els.historyList.hidden = true;
    els.historyEmpty.hidden = true;
    els.historyDetail.hidden = false;

    els.detailMonthLabel.textContent = formatMonthLabel(key);
    els.detailTotal.textContent = formatMoney(income);
    els.detailExpenses.textContent = formatMoney(expenses);
    els.detailTithe.textContent = formatMoney(tithe);
    renderEntryList(els.detailEntries, list);
  }

  function closeHistoryDetail() {
    viewingMonthKey = null;
    els.historyDetail.hidden = true;
    renderHistoryList();
  }

  function switchView(name) {
    const isHome = name === "home";
    els.viewHome.hidden = !isHome;
    els.viewHome.classList.toggle("active", isHome);
    els.viewHistory.hidden = isHome;
    els.viewHistory.classList.toggle("active", !isHome);

    els.navBtns.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === name);
    });

    if (!isHome) {
      closeHistoryDetail();
      renderHistoryList();
    } else {
      renderHome();
    }
  }

  function openSheet(entryOrType = "income") {
    els.form.reset();

    const editing = typeof entryOrType === "object" && entryOrType !== null;
    const type = editing
      ? (isExpense(entryOrType) ? "expense" : "income")
      : (entryOrType === "expense" ? "expense" : "income");

    configureSheetForType(type);

    if (editing) {
      const expense = isExpense(entryOrType);
      els.sheetTitle.textContent = expense ? "Editar gasto" : "Editar ingreso";
      els.entryId.value = entryOrType.id;
      els.entryAmount.value = entryOrType.amount;
      els.entrySource.value = entryOrType.source;
      els.entryDate.value = entryOrType.date;
      els.btnDelete.hidden = false;
      els.btnDelete.textContent = expense ? "Eliminar gasto" : "Eliminar ingreso";
    } else {
      els.sheetTitle.textContent = type === "expense" ? "Nuevo gasto" : "Nuevo ingreso";
      els.entryId.value = "";
      els.entryDate.value = todayISO();
      els.btnDelete.hidden = true;
    }

    els.sheet.hidden = false;
    els.backdrop.hidden = false;
    setTimeout(() => els.entryAmount.focus(), 50);
  }

  function closeSheet() {
    els.sheet.hidden = true;
    els.backdrop.hidden = true;
    els.sheet.classList.remove("is-expense");
    els.amountWrap.classList.remove("is-expense");
  }

  function refresh() {
    renderHome();
    if (!els.viewHistory.hidden) {
      if (viewingMonthKey) openHistoryDetail(viewingMonthKey);
      else renderHistoryList();
    }
  }

  els.navBtns.forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  els.btnOpenAdd.addEventListener("click", () => openSheet("income"));
  els.btnOpenExpense.addEventListener("click", () => openSheet("expense"));
  els.btnCancel.addEventListener("click", closeSheet);
  els.backdrop.addEventListener("click", closeSheet);
  els.btnBackHistory.addEventListener("click", closeHistoryDetail);

  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const amount = Number(els.entryAmount.value);
    const source = els.entrySource.value.trim();
    const date = els.entryDate.value;
    const id = els.entryId.value;
    const type = els.entryType.value === "expense" ? "expense" : "income";

    if (!amount || amount <= 0 || !source || !date) {
      showToast("Completa todos los campos");
      return;
    }

    if (id) {
      const idx = entries.findIndex((x) => x.id === id);
      if (idx >= 0) {
        entries[idx] = { ...entries[idx], amount, source, date, type };
        showToast(type === "expense" ? "Gasto actualizado" : "Ingreso actualizado");
      }
    } else {
      entries.push({ id: uid(), amount, source, date, type, createdAt: Date.now() });
      showToast(type === "expense" ? "Gasto agregado" : "Ingreso agregado");
    }

    saveEntries();
    closeSheet();
    refresh();
  });

  els.btnDelete.addEventListener("click", () => {
    const id = els.entryId.value;
    if (!id) return;
    if (deleteEntryById(id)) closeSheet();
  });

  els.btnClearMonth.addEventListener("click", () => {
    const key = currentMonthKey();
    if (!confirm(`¿Vaciar todos los movimientos de ${formatMonthLabel(key)}?`)) return;
    entries = entries.filter((e) => monthKeyFromDate(e.date) !== key);
    saveEntries();
    showToast("Mes vaciado");
    refresh();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.sheet.hidden) closeSheet();
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    });
  }

  renderHome();
})();
