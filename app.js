"use strict";

/* Ledger — local-first freelance books for 2026.
   Entries live in localStorage under ledger.transactions.v1.
   No server, no sync: this file is the whole application. */

const STORAGE_KEY = "ledger.transactions.v1";
const YEAR = 2026;
const PAGE_SIZE = 8;

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3));

const CATEGORIES = {
  income: ["Product design", "Design systems", "Consulting", "Retainers", "Workshops"],
  expense: ["Software", "Hardware", "Taxes & contributions", "Office", "Travel", "Education"],
};

/* A plausible sample year for a Warsaw freelancer, in PLN.
   Amounts are stored as positive numbers; type carries the sign. */
const SAMPLE = [
  ["2026-01-09", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-01-14", "expense", 189, "Software", "Figma seat, January"],
  ["2026-01-21", "income", 6800, "Product design", "Checkout redesign, first half"],
  ["2026-01-28", "expense", 1646, "Taxes & contributions", "ZUS, January"],
  ["2026-02-04", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-02-11", "income", 3400, "Consulting", "Design audit, two days"],
  ["2026-02-18", "expense", 749, "Office", "Coworking desk, February"],
  ["2026-02-25", "expense", 1646, "Taxes & contributions", "ZUS, February"],
  ["2026-03-03", "income", 6800, "Product design", "Checkout redesign, second half"],
  ["2026-03-10", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-03-17", "expense", 2199, "Hardware", "27-inch monitor"],
  ["2026-03-26", "expense", 1646, "Taxes & contributions", "ZUS, March"],
  ["2026-04-07", "income", 5400, "Design systems", "Token library for a fintech"],
  ["2026-04-14", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-04-22", "expense", 420, "Travel", "Train to Kraków, client workshop"],
  ["2026-04-28", "expense", 1646, "Taxes & contributions", "ZUS, April"],
  ["2026-05-06", "income", 2900, "Workshops", "Half-day workshop, product team"],
  ["2026-05-13", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-05-20", "expense", 189, "Software", "Figma seat, May"],
  ["2026-05-27", "expense", 1646, "Taxes & contributions", "ZUS, May"],
  ["2026-06-04", "income", 7600, "Product design", "Mobile app flows, banking client"],
  ["2026-06-11", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-06-18", "expense", 899, "Education", "Typography course, part one"],
  ["2026-06-25", "expense", 1646, "Taxes & contributions", "ZUS, June"],
  ["2026-07-08", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-07-15", "expense", 749, "Office", "Coworking desk, July"],
  ["2026-07-23", "income", 3100, "Consulting", "Heuristic review, e-commerce"],
  ["2026-07-29", "expense", 1646, "Taxes & contributions", "ZUS, July"],
  ["2026-08-05", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-08-19", "expense", 560, "Travel", "Flight to Berlin, design meetup"],
  ["2026-08-26", "expense", 1646, "Taxes & contributions", "ZUS, August"],
  ["2026-09-03", "income", 8900, "Product design", "Dashboard rebuild, logistics SaaS"],
  ["2026-09-10", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-09-17", "expense", 349, "Software", "Hosting and domains, yearly"],
  ["2026-09-24", "expense", 1646, "Taxes & contributions", "ZUS, September"],
  ["2026-10-07", "income", 4800, "Design systems", "Component audit and fixes"],
  ["2026-10-14", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-10-21", "expense", 1299, "Hardware", "Mechanical keyboard and mouse"],
  ["2026-10-28", "expense", 1646, "Taxes & contributions", "ZUS, October"],
  ["2026-11-05", "income", 6200, "Product design", "Onboarding flow, health app"],
  ["2026-11-12", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-11-19", "expense", 899, "Education", "Typography course, part two"],
  ["2026-11-26", "expense", 1646, "Taxes & contributions", "ZUS, November"],
  ["2026-12-03", "income", 4200, "Retainers", "Monthly retainer, Klar Studio"],
  ["2026-12-10", "income", 3750, "Consulting", "Year-end product review"],
  ["2026-12-14", "expense", 189, "Software", "Figma seat, December"],
].map(([date, type, amount, category, description], i) => ({
  id: "sample-" + (i + 1),
  date, type, amount, category, description,
}));

const state = {
  entries: [],
  pinnedMonth: null,   // 0-11 or null for the full year
  chartMonth: 11,      // month the keyboard is reading
  filter: "all",
  search: "",
  showAll: false,
  storageOk: true,
  isSample: true,
};

const $ = (id) => document.getElementById(id);
const els = {
  warning: $("storage-warning"),
  periodLabel: $("period-label"),
  clearMonth: $("clear-month"),
  sumIncome: $("sum-income"),
  sumExpenses: $("sum-expenses"),
  sumKept: $("sum-kept"),
  sumRate: $("sum-rate"),
  balanceNote: $("balance-note"),
  chartFrame: $("chart-frame"),
  chartCanvas: $("monthly-chart"),
  chartReadout: $("chart-readout"),
  breakdownLede: $("breakdown-lede"),
  outBody: $("breakdown-out"),
  inBody: $("breakdown-in"),
  outTotal: $("breakdown-out-total"),
  inTotal: $("breakdown-in-total"),
  ledgerLede: $("ledger-lede"),
  ledgerBody: $("ledger-body"),
  ledgerCount: $("ledger-count"),
  ledgerToggle: $("ledger-toggle"),
  typeFilter: $("type-filter"),
  search: $("ledger-search"),
  form: $("entry-form"),
  category: $("entry-category"),
  railStatus: $("rail-status"),
  statusMark: $("status-mark"),
  toast: $("toast"),
  toastMessage: $("toast-message"),
  toastAction: $("toast-action"),
  live: $("live-region"),
  dialog: $("confirm-dialog"),
};

const pln = new Intl.NumberFormat("pl-PL", {
  style: "currency", currency: "PLN",
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const fmt = (n) => pln.format(n);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[c]));

/* ---------- storage ---------- */

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      state.entries = SAMPLE.slice();
      state.isSample = true;
      save();
    } else {
      const parsed = JSON.parse(raw);
      state.entries = Array.isArray(parsed) ? parsed.filter(validEntry) : [];
      state.isSample = state.entries.length > 0 &&
        state.entries.every((e) => String(e.id).startsWith("sample-"));
    }
  } catch (err) {
    state.storageOk = false;
    state.entries = SAMPLE.slice();
    els.warning.hidden = false;
  }
}

function save() {
  if (!state.storageOk) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
  } catch (err) {
    state.storageOk = false;
    els.warning.hidden = false;
  }
}

function validEntry(e) {
  return e && typeof e.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.date) &&
    (e.type === "income" || e.type === "expense") &&
    Number.isFinite(e.amount) && e.amount > 0;
}

/* ---------- derived data ---------- */

const monthOf = (e) => Number(e.date.slice(5, 7)) - 1;

function inPeriod(e) {
  return state.pinnedMonth === null || monthOf(e) === state.pinnedMonth;
}

function totals(entries) {
  let income = 0, expenses = 0;
  for (const e of entries) {
    if (e.type === "income") income += e.amount; else expenses += e.amount;
  }
  return { income, expenses, kept: income - expenses };
}

function monthlyTotals() {
  const rows = Array.from({ length: 12 }, () => ({ income: 0, expenses: 0 }));
  for (const e of state.entries) rows[monthOf(e)][e.type === "income" ? "income" : "expenses"] += e.amount;
  return rows.map((r) => ({ ...r, kept: r.income - r.expenses }));
}

function byCategory(type) {
  const map = new Map();
  for (const e of state.entries) {
    if (e.type !== type || !inPeriod(e)) continue;
    map.set(e.category, (map.get(e.category) || 0) + e.amount);
  }
  return [...map.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

/* ---------- rendering ---------- */

function render() {
  renderBalance();
  renderChart();
  renderBreakdown();
  renderLedger();
  renderRail();
}

function renderRail() {
  const n = state.entries.length;
  els.railStatus.textContent = !state.storageOk
    ? "Storage blocked in this browser"
    : state.isSample
      ? "Sample ledger, saved locally"
      : n + (n === 1 ? " entry" : " entries") + ", saved locally";
  els.statusMark.classList.toggle("is-warn", !state.storageOk);
}

function renderBalance() {
  const period = state.entries.filter(inPeriod);
  const t = totals(period);
  els.periodLabel.textContent = state.pinnedMonth === null
    ? "Full year " + YEAR
    : MONTHS[state.pinnedMonth] + " " + YEAR;
  els.clearMonth.hidden = state.pinnedMonth === null;
  els.sumIncome.textContent = fmt(t.income);
  els.sumExpenses.textContent = fmt(t.expenses);
  els.sumKept.textContent = fmt(t.kept);
  els.sumKept.classList.toggle("is-negative", t.kept < 0);
  els.sumRate.textContent = t.income > 0
    ? Math.round((t.kept / t.income) * 100) + "%" : "—";
  if (period.length === 0) {
    els.balanceNote.hidden = false;
    els.balanceNote.textContent = state.pinnedMonth === null
      ? "The books are empty. Add the first entry below, or reset the sample data in the footer."
      : "No entries in " + MONTHS[state.pinnedMonth] + " yet.";
  } else {
    els.balanceNote.hidden = true;
  }
}

/* ---------- monthly chart (canvas) ---------- */

const CHART = { height: 320, padL: 10, padR: 10, padT: 30, padB: 36 };

function chartColors() {
  const css = getComputedStyle(document.documentElement);
  const pick = (name, fallback) => (css.getPropertyValue(name).trim() || fallback);
  return {
    ink: pick("--ink", "#1A232B"),
    muted: pick("--muted", "#46525C"),
    faint: pick("--faint", "#68737E"),
    rule: pick("--rule", "#C6CFC5"),
    steel: pick("--steel", "#1F5E7A"),
    brick: pick("--brick", "#A63424"),
    paper: pick("--sheet-raised", "#FFFFFF"),
  };
}

function renderChart() {
  const canvas = els.chartCanvas;
  if (!canvas || !els.chartReadout) return;

  const rows = monthlyTotals();
  const cssW = Math.max(280, Math.floor(canvas.clientWidth || canvas.parentElement.clientWidth || 720));
  const cssH = cssW < 480 ? 250 : CHART.height;
  const dpr = Math.max(1, window.devicePixelRatio || 1);

  // size the backing store for the display density, then draw in CSS pixels
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.height = cssH + "px";
  canvas.setAttribute("aria-label",
    "Monthly income and expenses for " + YEAR + ". " +
    MONTHS[state.chartMonth] + ": income " + fmt(rows[state.chartMonth].income) +
    ", expenses " + fmt(rows[state.chartMonth].expenses) +
    ", kept " + fmt(rows[state.chartMonth].kept) + ".");

  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const W = cssW, H = cssH;
  const padL = CHART.padL, padR = CHART.padR, padT = CHART.padT, padB = CHART.padB;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const max = Math.max(1000, ...rows.flatMap((r) => [r.income, r.expenses]));
  const yOf = (v) => padT + plotH - (Math.min(v, max) / max) * plotH;
  const slot = plotW / 12;
  const barW = Math.max(5, Math.min(20, slot * 0.26));
  const C = chartColors();
  const smallWidth = cssW < 520;

  ctx.font = "600 11px 'IBM Plex Sans', system-ui, sans-serif";
  ctx.textBaseline = "alphabetic";

  // gridlines at quarters, with a scale label at the right edge
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i, gy = Math.round(yOf(v)) + 0.5;
    ctx.strokeStyle = i === 0 ? C.muted : C.rule;
    ctx.beginPath();
    ctx.moveTo(padL, gy);
    ctx.lineTo(W - padR, gy);
    ctx.stroke();
    if (i > 0) {
      ctx.fillStyle = C.faint;
      ctx.textAlign = "right";
      ctx.fillText(Math.round(v / 100) / 10 + "k", W - padR - 2, gy - 6);
    }
  }

  // month slots: highlight the month being read, deepen it when pinned
  rows.forEach((r, m) => {
    const pinned = state.pinnedMonth === m;
    const reading = state.chartMonth === m;
    if (!pinned && !reading) return;
    ctx.fillStyle = pinned ? "rgba(31, 94, 122, 0.18)" : "rgba(31, 94, 122, 0.08)";
    ctx.fillRect(padL + slot * m + 2, padT, slot - 4, plotH);
  });

  // income and expense bars, income on the left of each slot
  rows.forEach((r, m) => {
    const cx = padL + slot * m + slot / 2;
    ctx.fillStyle = C.steel;
    ctx.fillRect(cx - barW - 2, yOf(r.income), barW, Math.max(0, yOf(0) - yOf(r.income)));
    ctx.fillStyle = C.brick;
    ctx.fillRect(cx + 2, yOf(r.expenses), barW, Math.max(0, yOf(0) - yOf(r.expenses)));
  });

  // kept line and its points
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = cssW < 520 ? 1.8 : 2.2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  rows.forEach((r, m) => {
    const x = padL + slot * m + slot / 2, yy = yOf(Math.max(0, r.kept));
    if (m === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  });
  ctx.stroke();
  rows.forEach((r, m) => {
    const x = padL + slot * m + slot / 2, yy = yOf(Math.max(0, r.kept));
    ctx.beginPath();
    ctx.arc(x, yy, state.pinnedMonth === m ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fillStyle = C.paper;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = C.ink;
    ctx.stroke();
  });

  // month labels; keep every third label on narrow canvases
  ctx.textAlign = "center";
  rows.forEach((r, m) => {
    if (smallWidth && m % 3 !== 0 && state.pinnedMonth !== m && state.chartMonth !== m) return;
    const x = padL + slot * m + slot / 2;
    const active = state.pinnedMonth === m || state.chartMonth === m;
    ctx.font = (active ? "700 " : "600 ") + "12px 'IBM Plex Sans', system-ui, sans-serif";
    ctx.fillStyle = active ? C.steel : C.faint;
    ctx.fillText(MONTHS_SHORT[m], x, H - 12);
  });

  // focus ring around the month being read, so keyboard position is visible
  const fm = state.chartMonth;
  ctx.strokeStyle = C.steel;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(padL + slot * fm + 2.5, padT + 0.5, slot - 5, plotH - 1);

  // text readout beside the chart (aria-live) — the accessible version of the plot
  const r = rows[state.chartMonth];
  els.chartReadout.innerHTML = "<strong>" + esc(MONTHS[state.chartMonth]) + "</strong>" +
    " · income " + fmt(r.income) +
    " · expenses " + fmt(r.expenses) +
    " · kept " + fmt(r.kept) +
    (state.pinnedMonth === state.chartMonth ? " · pinned" : "");
}

function breakdownRows(rows, total) {
  if (rows.length === 0) {
    return '<tr class="is-empty"><td colspan="3">Nothing here yet.</td></tr>';
  }
  return rows.map((r) => {
    const share = total > 0 ? Math.round((r.amount / total) * 100) : 0;
    return "<tr><td>" + esc(r.category) + '</td><td class="num">' + fmt(r.amount) +
      '</td><td class="share"><span class="share__bar" style="width:' + share +
      '%"></span><span class="share__pct">' + share + "%</span></td></tr>";
  }).join("");
}

function renderBreakdown() {
  const out = byCategory("expense"), inc = byCategory("income");
  const outTotal = out.reduce((s, r) => s + r.amount, 0);
  const inTotal = inc.reduce((s, r) => s + r.amount, 0);
  els.outBody.innerHTML = breakdownRows(out, outTotal);
  els.inBody.innerHTML = breakdownRows(inc, inTotal);
  els.outTotal.textContent = fmt(outTotal);
  els.inTotal.textContent = fmt(inTotal);
  els.breakdownLede.textContent = state.pinnedMonth === null
    ? "Costs first, then where the income came from. Each bar is a share of its own side."
    : MONTHS[state.pinnedMonth] + " only. Each bar is a share of its own side.";
}

function visibleEntries() {
  const q = state.search.trim().toLowerCase();
  return state.entries
    .filter(inPeriod)
    .filter((e) => state.filter === "all" || e.type === state.filter)
    .filter((e) => !q || (e.description + " " + e.category).toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date) || String(b.id).localeCompare(String(a.id)));
}

function renderLedger() {
  const period = state.entries.filter(inPeriod);
  for (const key of ["all", "income", "expense"]) {
    const el = els.typeFilter.querySelector('[data-count="' + key + '"]');
    if (el) el.textContent = key === "all"
      ? period.length
      : period.filter((e) => e.type === key).length;
  }
  els.ledgerLede.textContent = state.pinnedMonth === null
    ? "Every line in the " + YEAR + " books, newest first."
    : "Lines from " + MONTHS[state.pinnedMonth] + ", newest first.";

  const rows = visibleEntries();
  const shown = state.showAll ? rows : rows.slice(0, PAGE_SIZE);
  if (rows.length === 0) {
    els.ledgerBody.innerHTML = '<tr class="is-empty"><td colspan="5">' +
      (state.entries.length === 0
        ? "No entries yet. The form on the right starts the book."
        : "No lines match this filter.") + "</td></tr>";
  } else {
    els.ledgerBody.innerHTML = shown.map((e) => {
      const d = new Date(e.date + "T12:00:00");
      const dateLabel = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
      const sign = e.type === "income" ? "+" : "−";
      return "<tr>" +
        '<td class="col-date"><time datetime="' + e.date + '">' + dateLabel + "</time></td>" +
        '<td class="col-desc">' + esc(e.description) + "</td>" +
        '<td class="col-cat">' + esc(e.category) + "</td>" +
        '<td class="col-amount amount amount--' + e.type + '">' + sign + " " + fmt(e.amount) + "</td>" +
        '<td class="col-action"><button type="button" class="row-remove" data-remove="' +
          esc(e.id) + '" aria-label="Remove ' + esc(e.description) + '">Remove</button></td>' +
        "</tr>";
    }).join("");
    els.ledgerBody.querySelectorAll("[data-remove]").forEach((btn) => {
      btn.addEventListener("click", () => removeEntry(btn.dataset.remove));
    });
  }
  els.ledgerCount.textContent = rows.length === 0
    ? ""
    : "Showing " + shown.length + " of " + rows.length +
      (rows.length === 1 ? " line" : " lines") + ".";
  els.ledgerToggle.hidden = rows.length <= PAGE_SIZE;
  els.ledgerToggle.textContent = state.showAll ? "Show fewer lines" : "Show all " + rows.length + " lines";
  els.ledgerToggle.setAttribute("aria-expanded", String(state.showAll));
}

/* ---------- actions ---------- */

function pinMonth(m) {
  state.pinnedMonth = state.pinnedMonth === m ? null : m;
  state.chartMonth = m;
  state.showAll = false;
  render();
  announce(state.pinnedMonth === null
    ? "Full year " + YEAR
    : MONTHS[m] + " pinned across the dashboard");
}

function announce(msg) {
  els.live.textContent = msg;
}

let toastTimer = null;
function toast(message, undo) {
  els.toastMessage.textContent = message;
  els.toast.hidden = false;
  els.toastAction.hidden = !undo;
  els.toastAction.onclick = undo ? () => { undo(); hideToast(); } : null;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 6000);
}
function hideToast() {
  els.toast.hidden = true;
  clearTimeout(toastTimer);
}

function removeEntry(id) {
  const idx = state.entries.findIndex((e) => String(e.id) === String(id));
  if (idx < 0) return;
  const [removed] = state.entries.splice(idx, 1);
  state.isSample = false;
  save(); render();
  toast("Removed “" + removed.description + "”.", () => {
    state.entries.splice(idx, 0, removed);
    save(); render();
  });
}

/* ---------- form ---------- */

function setCategoryOptions(type) {
  els.category.innerHTML = CATEGORIES[type]
    .map((c) => '<option value="' + esc(c) + '">' + esc(c) + "</option>").join("");
}

function fieldError(name, message) {
  const err = $(name + "-error");
  const input = $("entry-" + name);
  if (err) { err.textContent = message || ""; err.hidden = !message; }
  if (input) input.setAttribute("aria-invalid", message ? "true" : "false");
  return !message;
}

function parseAmount(raw) {
  const cleaned = String(raw).replace(/\s/g, "").replace(",", ".");
  const value = Number(cleaned);
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null;
}

function onSubmit(ev) {
  ev.preventDefault();
  const type = els.form.querySelector('input[name="type"]:checked').value;
  const description = $("entry-description").value.trim();
  const amount = parseAmount($("entry-amount").value);
  const date = $("entry-date").value;

  let ok = true;
  ok = fieldError("description", description ? "" : "Give the line a short description.") && ok;
  ok = fieldError("amount", amount ? "" : "Enter an amount above zero, for example 1 200,50.") && ok;
  ok = fieldError("date",
    date && date.startsWith(YEAR + "-") ? "" : "Pick a date in " + YEAR + ".") && ok;
  if (!ok) {
    els.form.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }

  const entry = {
    id: "e-" + Date.now().toString(36),
    date, type, amount,
    category: els.category.value,
    description,
  };
  state.entries.push(entry);
  state.isSample = false;
  save();
  if (state.pinnedMonth !== null && monthOf(entry) !== state.pinnedMonth) {
    state.pinnedMonth = null;
  }
  state.chartMonth = monthOf(entry);
  render();
  els.form.reset();
  setCategoryOptions("income");
  $("entry-date").value = new Date().toISOString().slice(0, 10).startsWith(YEAR + "-")
    ? new Date().toISOString().slice(0, 10) : YEAR + "-12-16";
  toast("Added " + (type === "income" ? "+" : "−") + " " + fmt(amount) +
    " · " + description + ".", () => removeEntrySilent(entry.id));
  announce("Entry added: " + description + ", " + fmt(amount));
}

function removeEntrySilent(id) {
  state.entries = state.entries.filter((e) => e.id !== id);
  save(); render();
}

/* ---------- wiring ---------- */

function init() {
  load();
  els.chartFrame.tabIndex = 0;
  els.chartFrame.setAttribute("aria-label",
    "Monthly chart. Arrow keys read a month, Enter pins it, Escape returns to the full year.");

  els.clearMonth.addEventListener("click", () => pinMonth(state.pinnedMonth));

  els.chartFrame.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
      ev.preventDefault();
      state.chartMonth = Math.min(11, Math.max(0,
        state.chartMonth + (ev.key === "ArrowRight" ? 1 : -1)));
      renderChart();
    } else if (ev.key === "Enter") {
      ev.preventDefault();
      pinMonth(state.chartMonth);
    } else if (ev.key === "Escape" && state.pinnedMonth !== null) {
      ev.preventDefault();
      pinMonth(state.pinnedMonth);
    }
  });

  // pointer: click a month's slot (bar, label or empty plot) to pin it
  const chartMonthAt = (clientX) => {
    const rect = els.chartCanvas.getBoundingClientRect();
    if (!rect.width) return null;
    const padL = CHART.padL, padR = CHART.padR;
    const slot = (rect.width - padL - padR) / 12;
    const m = Math.floor((clientX - rect.left - padL) / slot);
    return m >= 0 && m < 12 ? m : null;
  };
  els.chartCanvas.addEventListener("click", (ev) => {
    const m = chartMonthAt(ev.clientX);
    if (m !== null) pinMonth(m);
  });
  els.chartCanvas.addEventListener("pointermove", (ev) => {
    const m = chartMonthAt(ev.clientX);
    els.chartCanvas.style.cursor = m === null ? "" : "pointer";
    if (m !== null && m !== state.chartMonth) {
      state.chartMonth = m;
      renderChart();
    }
  });
  els.chartCanvas.addEventListener("pointerleave", () => {
    els.chartCanvas.style.cursor = "";
  });

  // redraw when the canvas changes size (rotation, window resize, fonts). No
  // transition is drawn, so reduced-motion settings need no special case here.
  let resizeTimer = null;
  const scheduleChartRedraw = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderChart, 120);
  };
  window.addEventListener("resize", scheduleChartRedraw);
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(scheduleChartRedraw).observe(els.chartCanvas.parentElement);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => renderChart());
  }

  els.typeFilter.addEventListener("click", (ev) => {
    const btn = ev.target.closest("[data-filter]");
    if (!btn) return;
    state.filter = btn.dataset.filter;
    state.showAll = false;
    els.typeFilter.querySelectorAll("[data-filter]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b === btn)));
    renderLedger();
  });

  els.search.addEventListener("input", () => {
    state.search = els.search.value;
    state.showAll = false;
    renderLedger();
  });

  els.ledgerToggle.addEventListener("click", () => {
    state.showAll = !state.showAll;
    renderLedger();
  });

  els.form.addEventListener("submit", onSubmit);
  els.form.querySelectorAll('input[name="type"]').forEach((radio) => {
    radio.addEventListener("change", () => setCategoryOptions(radio.value));
  });
  setCategoryOptions("income");
  const today = new Date().toISOString().slice(0, 10);
  $("entry-date").value = today.startsWith(YEAR + "-") ? today : YEAR + "-12-16";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll('[data-action="focus-form"]').forEach((btn) => {
    btn.addEventListener("click", () => {
      $("add-entry").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      setTimeout(() => $("entry-description").focus({ preventScroll: true }), reduceMotion ? 0 : 350);
    });
  });

  document.querySelector('[data-action="reset"]').addEventListener("click", () => {
    const previous = state.entries;
    const wasSample = state.isSample;
    state.entries = SAMPLE.slice();
    state.isSample = true;
    state.pinnedMonth = null;
    save(); render();
    toast("Sample ledger restored.", () => {
      state.entries = previous;
      state.isSample = wasSample;
      save(); render();
    });
  });

  // warn before leaving with a half-filled entry (values are cleared on submit)
  els.form.addEventListener("input", () => {
    const fd = new FormData(els.form);
    const hasUnsaved = ["description", "amount"].some((name) =>
      String(fd.get(name) || "").trim() !== "");
    els.form.dataset.dirty = hasUnsaved ? "true" : "";
  });
  window.addEventListener("beforeunload", (ev) => {
    if (els.form.dataset.dirty === "true") {
      ev.preventDefault();
    }
  });

  document.querySelector('[data-action="clear"]').addEventListener("click", () => {
    if (typeof els.dialog.showModal === "function") els.dialog.showModal();
  });
  els.dialog.addEventListener("close", () => {
    if (els.dialog.returnValue !== "confirm") return;
    const previous = state.entries;
    state.entries = [];
    state.isSample = false;
    state.pinnedMonth = null;
    save(); render();
    toast("Ledger cleared.", () => {
      state.entries = previous;
      save(); render();
    });
  });

  render();
}

document.addEventListener("DOMContentLoaded", init);
