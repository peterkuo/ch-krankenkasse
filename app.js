'use strict';

const el = id => document.getElementById(id);
const storageKey = 'ch-krankenkasse.language';
const stateKey = 'ch-krankenkasse.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  expectedSpend: 1500,
  p300: 460,
  p2500: 340,
  customAll: false,
  quotes: { 300: 460, 500: 449, 1000: 422, 1500: 395, 2000: 367, 2500: 340 },
  inspectFranchise: 2500
});

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatChf(amount, decimals = 0) {
  const num = Number(amount) || 0;
  const fixed = decimals > 0 ? num.toFixed(decimals) : String(Math.round(num));
  const [intPart, decPart] = fixed.split('.');
  const sep = currentLang() === 'de' ? "'" : ',';
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return 'CHF ' + (decPart ? grouped + '.' + decPart : grouped);
}

function formatNum(amount) {
  const sep = currentLang() === 'de' ? "'" : ',';
  return String(Math.round(Number(amount) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  const moreApps = el('moreApps');
  if (moreApps && t.moreAppsAria) moreApps.setAttribute('aria-label', t.moreAppsAria);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'ch-krankenkasse', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

function renderChart(analysis) {
  const svg = el('kvgSvg');
  if (!svg) return;
  const W = 640;
  const H = 246;
  const pad = { top: 24, right: 20, bottom: 30, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const { curve, optimal } = analysis;
  const rawMin = Math.floor(curve.minCost / 500) * 500;
  const rawMax = Math.ceil(curve.maxCost / 500) * 500;
  const minY = Math.max(0, rawMin - 500);
  const maxY = Math.max(minY + 1500, rawMax + 500);

  const xOf = s => pad.left + (Math.min(CHART_MAX_SPEND, Math.max(0, s)) / CHART_MAX_SPEND) * plotW;
  const yOf = c => pad.top + (1 - (Math.min(maxY, Math.max(minY, c)) - minY) / (maxY - minY)) * plotH;

  const nodes = [];

  // Horizontal gridlines (4 steps)
  const yStep = Math.max(500, Math.round((maxY - minY) / 4 / 500) * 500);
  for (let val = minY; val <= maxY; val += yStep) {
    const y = yOf(val);
    nodes.push(svgEl('line', {
      x1: pad.left, y1: y, x2: W - pad.right, y2: y,
      stroke: '#e2e0d5', 'stroke-width': 1
    }));
    nodes.push(svgEl('text', {
      x: pad.left - 8, y: y + 4,
      'text-anchor': 'end', fill: '#5b665e', 'font-size': 11
    }, formatNum(val)));
  }

  // X-axis grid & labels (0, 2000, 4000, 6000, 8000, 10000)
  for (let val = 0; val <= CHART_MAX_SPEND; val += 2000) {
    const x = xOf(val);
    nodes.push(svgEl('text', {
      x, y: H - 8, 'text-anchor': 'middle', fill: '#5b665e', 'font-size': 11
    }, val === 0 ? '0' : (val / 1000) + 'k'));
  }

  // Break-even vertical line
  const be = curve.breakEven;
  if (Number.isFinite(be.spend) && be.spend > 0 && be.spend < CHART_MAX_SPEND) {
    const bx = xOf(be.spend);
    const beEval = evaluateFranchise(be.spend, 2500, analysis.config.p2500);
    const by = yOf(beEval.totalCost);
    nodes.push(svgEl('line', {
      x1: bx, y1: pad.top, x2: bx, y2: H - pad.bottom,
      stroke: '#9a5b13', 'stroke-width': 1.5, 'stroke-dasharray': '4 4'
    }));
    nodes.push(svgEl('circle', {
      cx: bx, cy: by, r: 4.5,
      fill: '#fbf2e1', stroke: '#9a5b13', 'stroke-width': 2
    }));
    nodes.push(svgEl('text', {
      x: bx, y: pad.top - 7,
      'text-anchor': bx > W - 80 ? 'end' : bx < pad.left + 60 ? 'start' : 'middle',
      fill: '#9a5b13', 'font-size': 11, 'font-weight': 700
    }, formatChf(be.spend)));
  }

  // Intermediate franchise faint curve if user picked/won an intermediate one
  if (optimal.franchise !== 300 && optimal.franchise !== 2500) {
    const ptsMid = curve.series[optimal.franchise].map(p => `${xOf(p.spend).toFixed(1)},${yOf(p.totalCost).toFixed(1)}`).join(' ');
    nodes.push(svgEl('polyline', {
      fill: 'none', stroke: '#9a5b13', 'stroke-width': 2, 'stroke-dasharray': '5 3',
      points: ptsMid
    }));
  }

  // CHF 300 curve
  const pts300 = curve.series[300].map(p => `${xOf(p.spend).toFixed(1)},${yOf(p.totalCost).toFixed(1)}`).join(' ');
  nodes.push(svgEl('polyline', {
    fill: 'none', stroke: '#4f6478', 'stroke-width': 2.5,
    'stroke-linejoin': 'round', points: pts300
  }));

  // CHF 2,500 curve
  const pts2500 = curve.series[2500].map(p => `${xOf(p.spend).toFixed(1)},${yOf(p.totalCost).toFixed(1)}`).join(' ');
  nodes.push(svgEl('polyline', {
    fill: 'none', stroke: '#2f5746', 'stroke-width': 2.8,
    'stroke-linejoin': 'round', points: pts2500
  }));

  // Current expected spend crosshair + optimal dot
  const clampedSpend = Math.min(CHART_MAX_SPEND, Math.max(0, analysis.config.expectedSpend));
  const sx = xOf(clampedSpend);
  nodes.push(svgEl('line', {
    x1: sx, y1: pad.top, x2: sx, y2: H - pad.bottom,
    stroke: '#252f28', 'stroke-width': 1.2, 'stroke-opacity': 0.4
  }));
  const optAtSpend = evaluateFranchise(clampedSpend, optimal.franchise, analysis.config.quotes[optimal.franchise]);
  nodes.push(svgEl('circle', {
    cx: sx, cy: yOf(optAtSpend.totalCost), r: 6,
    fill: '#fffef9', stroke: '#252f28', 'stroke-width': 2.5
  }));

  svg.replaceChildren(...nodes);
}

function renderFranchiseRows(analysis, t) {
  const container = el('franchiseList');
  if (!container) return;
  const rows = analysis.rows;
  const optF = analysis.optimal.franchise;
  const inspF = analysis.inspected.franchise;

  const nodes = rows.map(row => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fr-row' + (row.franchise === optF ? ' is-best' : '');
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(row.franchise === inspF));

    const head = document.createElement('div');
    head.className = 'fr-head';
    const title = document.createElement('span');
    title.dir = 'ltr';
    title.textContent = formatChf(row.franchise);
    head.append(title);
    if (row.franchise === optF) {
      const badge = document.createElement('span');
      badge.className = 'best-tag';
      badge.textContent = t.bestBadge;
      head.append(badge);
    }

    const colPrem = document.createElement('div');
    colPrem.className = 'fr-col fr-col-prem';
    const colPremLbl = document.createElement('small');
    colPremLbl.textContent = t.colPremium;
    const colPremVal = document.createElement('strong');
    colPremVal.dir = 'ltr';
    colPremVal.textContent = formatNum(row.annualPremium);
    colPrem.append(colPremLbl, colPremVal);

    const colOop = document.createElement('div');
    colOop.className = 'fr-col';
    const colOopLbl = document.createElement('small');
    colOopLbl.textContent = t.colOop;
    const colOopVal = document.createElement('strong');
    colOopVal.dir = 'ltr';
    colOopVal.textContent = formatNum(row.outOfPocket);
    colOop.append(colOopLbl, colOopVal);

    const colTotal = document.createElement('div');
    colTotal.className = 'fr-col';
    const colTotalLbl = document.createElement('small');
    colTotalLbl.textContent = t.colTotal;
    const colTotalVal = document.createElement('strong');
    colTotalVal.dir = 'ltr';
    colTotalVal.textContent = formatChf(row.totalCost);
    colTotal.append(colTotalLbl, colTotalVal);

    btn.append(head, colPrem, colOop, colTotal);
    btn.onclick = () => {
      state = normalizeConfig({ ...state, inspectFranchise: row.franchise });
      saveState();
      render();
    };
    return btn;
  });

  container.replaceChildren(...nodes);
}

function render() {
  const code = currentLang();
  const t = messages[code];
  const analysis = analyzeKvg(state);
  state = analysis.config;

  // Hero card
  const pill = el('statusPill');
  const statusMap = {
    opt2500: t.statusOpt2500,
    opt300: t.statusOpt300,
    optMid: t.statusOptMid,
    breakeven: t.statusBreakeven
  };
  pill.dataset.status = analysis.status;
  pill.textContent = statusMap[analysis.status];

  el('optimalFranchise').textContent = formatChf(analysis.optimal.franchise);
  el('heroSub').textContent = t.heroSub
    .replace('{total}', formatChf(analysis.optimal.totalCost))
    .replace('{save}', formatChf(analysis.savingsVsAlt))
    .replace('{alt}', formatNum(analysis.vsAlt.franchise));

  const be = analysis.breakEven;
  let beText;
  if (be.regime === 'always300') beText = t.breakEvenAlways300;
  else if (be.regime === 'always2500') beText = t.breakEvenAlways2500;
  else beText = formatChf(be.spend) + ' / yr';
  el('breakEvenValue').textContent = beText;

  // Sync inputs without clobbering active typing
  const spendInput = el('spend');
  if (document.activeElement !== spendInput) spendInput.value = String(state.expectedSpend);
  el('spendRange').value = String(Math.min(10000, state.expectedSpend));

  for (const btn of document.querySelectorAll('[data-spend]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.spend) === state.expectedSpend));
  }

  const p300Input = el('p300');
  if (document.activeElement !== p300Input) p300Input.value = String(state.p300);
  const p2500Input = el('p2500');
  if (document.activeElement !== p2500Input) p2500Input.value = String(state.p2500);

const midInputIds = Object.freeze({ 500: 'p500', 1000: 'p1000', 1500: 'p1500', 2000: 'p2000' });

  for (const [f, id] of Object.entries(midInputIds)) {
    const inp = el(id);
    if (inp && document.activeElement !== inp) inp.value = String(Math.round(state.quotes[f]));
  }

  const capWarn = el('capWarning');
  if (analysis.exceedsStatutoryCap) {
    capWarn.hidden = false;
    capWarn.textContent = t.capWarning.replace('{diff}', formatNum(12 * (state.p300 - state.p2500)));
  } else {
    capWarn.hidden = true;
  }

  const toggleBtn = el('toggleAllQuotes');
  const midPanel = el('midQuotesPanel');
  const autoHint = el('autoHint');
  toggleBtn.setAttribute('aria-expanded', String(state.customAll));
  toggleBtn.textContent = state.customAll ? t.toggleAllClose : t.toggleAllOpen;
  midPanel.hidden = !state.customAll;
  autoHint.hidden = state.customAll;

  renderChart(analysis);
  renderFranchiseRows(analysis, t);

  // Breakdown
  const insp = analysis.inspected;
  el('inspectHeading').textContent = t.inspectHeading.replace('{f}', formatNum(insp.franchise));
  el('bdPremium').textContent = formatChf(insp.annualPremium);
  el('bdDeductible').textContent = formatChf(insp.deductiblePaid);
  el('bdSelbstbehalt').textContent = formatChf(insp.selbstbehalt);
  el('bdTotal').textContent = formatChf(insp.totalCost);
}

// Event wiring
function updateConfig(patch) {
  state = normalizeConfig({ ...state, ...patch });
  saveState();
  render();
}

el('spendDown').onclick = () => updateConfig({ expectedSpend: Math.max(0, state.expectedSpend - 200) });
el('spendUp').onclick = () => updateConfig({ expectedSpend: Math.min(50000, state.expectedSpend + 200) });
el('spend').oninput = () => {
  const v = Number(el('spend').value);
  if (Number.isFinite(v) && v >= 0) updateConfig({ expectedSpend: v });
};
el('spend').onblur = () => { el('spend').value = String(state.expectedSpend); };
el('spendRange').oninput = () => updateConfig({ expectedSpend: Number(el('spendRange').value) });

for (const btn of document.querySelectorAll('[data-spend]')) {
  btn.onclick = () => updateConfig({ expectedSpend: Number(btn.dataset.spend) });
}

el('p300Down').onclick = () => updateConfig({ p300: Math.max(100, state.p300 - 10) });
el('p300Up').onclick = () => updateConfig({ p300: Math.min(1500, state.p300 + 10) });
el('p300').oninput = () => {
  const v = Number(el('p300').value);
  if (Number.isFinite(v) && v >= 100) updateConfig({ p300: v });
};
el('p300').onblur = () => { el('p300').value = String(state.p300); };

el('p2500Down').onclick = () => updateConfig({ p2500: Math.max(50, state.p2500 - 10) });
el('p2500Up').onclick = () => updateConfig({ p2500: Math.min(state.p300, state.p2500 + 10) });
el('p2500').oninput = () => {
  const v = Number(el('p2500').value);
  if (Number.isFinite(v) && v >= 50) updateConfig({ p2500: v });
};
el('p2500').onblur = () => { el('p2500').value = String(state.p2500); };

el('toggleAllQuotes').onclick = () => {
  updateConfig({ customAll: !state.customAll });
};

for (const [fStr, id] of Object.entries({ 500: 'p500', 1000: 'p1000', 1500: 'p1500', 2000: 'p2000' })) {
  const f = Number(fStr);
  const inp = el(id);
  if (!inp) continue;
  inp.oninput = () => {
    const v = Number(inp.value);
    if (Number.isFinite(v) && v >= 50) {
      updateConfig({ customAll: true, quotes: { ...state.quotes, [f]: v } });
    }
  };
  inp.onblur = () => { inp.value = String(Math.round(state.quotes[f])); };
}

// Click/scrub directly on the SVG chart to adjust expected medical spend
function scrubChart(clientX) {
  const svg = el('kvgSvg');
  if (!svg) return;
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const svgX = ((clientX - rect.left) / rect.width) * 640;
  const t = Math.max(0, Math.min(1, (svgX - 60) / (640 - 60 - 20)));
  const spend = Math.round((t * CHART_MAX_SPEND) / 100) * 100;
  updateConfig({ expectedSpend: spend });
}

el('kvgSvg').addEventListener('pointerdown', e => {
  scrubChart(e.clientX);
});

el('shareResult').onclick = async () => {
  const code = currentLang();
  const t = messages[code];
  const analysis = analyzeKvg(state);
  const be = analysis.breakEven;
  const beText = be.regime === 'always300' ? t.breakEvenAlways300
    : be.regime === 'always2500' ? t.breakEvenAlways2500
    : formatChf(be.spend) + '/yr';
  const summary = t.summaryTemplate
    .replace('{spend}', formatNum(state.expectedSpend))
    .replace('{p300}', formatNum(state.p300))
    .replace('{p2500}', formatNum(state.p2500))
    .replace('{opt}', formatNum(analysis.optimal.franchise))
    .replace('{total}', formatNum(analysis.optimal.totalCost))
    .replace('{save}', formatNum(analysis.savingsVsAlt))
    .replace('{alt}', formatNum(analysis.vsAlt.franchise))
    .replace('{be}', beText);

  if (navigator.share && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: t.summaryTitle, text: summary });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(summary);
      showToast(t.shareCopied);
    } else {
      showToast(t.shareFailed);
    }
  } catch {
    showToast(t.shareFailed);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state, quotes: { ...state.quotes } };
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

// Global keyboard shortcut '?' to open Help when not typing in an input
document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
