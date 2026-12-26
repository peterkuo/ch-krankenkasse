'use strict';

// Swiss mandatory KVG (Grundversicherung) adult constants (Art. 64 KVG, Art. 93/95/103 KVV).
const FRANCHISES = Object.freeze([300, 500, 1000, 1500, 2000, 2500]);
const SELBSTBEHALT_RATE = 0.10;
const SELBSTBEHALT_CAP = 700;
const MAX_DISCOUNT_RATIO = 0.70;
const CHART_MAX_SPEND = 10000;

function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function interpolateMonthlyPremium(franchise, p300, p2500) {
  if (franchise === 300) return p300;
  if (franchise === 2500) return p2500;
  const annualSpread = Math.max(0, 12 * (p300 - p2500));
  const ratio = (franchise - 300) / (2500 - 300);
  const annualDisc = Math.min(MAX_DISCOUNT_RATIO * (franchise - 300), ratio * annualSpread);
  return Math.round((p300 - annualDisc / 12) * 100) / 100;
}

function normalizeConfig(raw = {}) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const expectedSpend = Math.round(clampNumber(input.expectedSpend, 0, 50000, 1500));
  const p300 = Math.round(clampNumber(input.p300 ?? input.quotes?.[300], 100, 1500, 460));
  const p2500 = Math.round(clampNumber(input.p2500 ?? input.quotes?.[2500], 50, p300, Math.min(340, p300)));
  const customAll = Boolean(input.customAll);
  const quotes = {};
  for (const f of FRANCHISES) {
    if (f === 300) quotes[300] = p300;
    else if (f === 2500) quotes[2500] = p2500;
    else if (customAll && input.quotes && Number.isFinite(Number(input.quotes[f]))) {
      quotes[f] = Math.round(clampNumber(input.quotes[f], 50, 1500, interpolateMonthlyPremium(f, p300, p2500)) * 10) / 10;
    } else {
      quotes[f] = interpolateMonthlyPremium(f, p300, p2500);
    }
  }
  const insp = Number(input.inspectFranchise);
  const inspectFranchise = FRANCHISES.includes(insp) ? insp : 2500;
  return {
    schemaVersion: 1,
    expectedSpend,
    p300,
    p2500,
    customAll,
    quotes,
    inspectFranchise
  };
}

function evaluateFranchise(spend, franchise, monthlyPremium) {
  const m = Math.max(0, Number(spend) || 0);
  const f = Number(franchise);
  const p = Math.max(0, Number(monthlyPremium) || 0);
  const deductiblePaid = Math.min(m, f);
  const excess = Math.max(0, m - f);
  const selbstbehalt = Math.min(SELBSTBEHALT_CAP, excess * SELBSTBEHALT_RATE);
  const outOfPocket = deductiblePaid + selbstbehalt;
  const annualPremium = p * 12;
  const totalCost = annualPremium + outOfPocket;
  return {
    franchise: f,
    monthlyPremium: p,
    annualPremium,
    deductiblePaid,
    selbstbehalt,
    outOfPocket,
    totalCost
  };
}

function computeBreakEven300vs2500(p300, p2500) {
  const annualSaving = 12 * (p300 - p2500);
  if (annualSaving <= 0) return { spend: 0, regime: 'always300', annualSaving };
  if (annualSaving < 1980) {
    return { spend: (annualSaving + 270) / 0.9, regime: 'standard', annualSaving };
  }
  if (Math.abs(annualSaving - 1980) < 1e-6) {
    return { spend: 2500, regime: 'plateau', annualSaving };
  }
  if (annualSaving < 2200) {
    return { spend: (annualSaving - 1250) / 0.1, regime: 'upper', annualSaving };
  }
  return { spend: Infinity, regime: 'always2500', annualSaving };
}

function buildCurve(config) {
  const knots = new Set([0, 300, 500, 1000, 1500, 2000, 2500, 7300, 9500, CHART_MAX_SPEND]);
  for (let s = 0; s <= CHART_MAX_SPEND; s += 500) knots.add(s);
  const be = computeBreakEven300vs2500(config.p300, config.p2500);
  if (Number.isFinite(be.spend) && be.spend > 0 && be.spend < CHART_MAX_SPEND) {
    knots.add(Math.round(be.spend));
  }
  const spends = [...knots].sort((a, b) => a - b);
  const series = {};
  let minCost = Infinity;
  let maxCost = -Infinity;
  for (const f of FRANCHISES) {
    series[f] = spends.map(spend => {
      const ev = evaluateFranchise(spend, f, config.quotes[f]);
      if (f === 300 || f === 2500) {
        if (ev.totalCost < minCost) minCost = ev.totalCost;
        if (ev.totalCost > maxCost) maxCost = ev.totalCost;
      }
      return { spend, totalCost: ev.totalCost };
    });
  }
  return { spends, series, minCost, maxCost, breakEven: be };
}

function analyzeKvg(rawConfig) {
  const config = normalizeConfig(rawConfig);
  const rows = FRANCHISES.map(f => evaluateFranchise(config.expectedSpend, f, config.quotes[f]));
  const sorted = [...rows].sort((a, b) => (a.totalCost - b.totalCost) || (a.franchise - b.franchise));
  const optimal = sorted[0];
  const row300 = rows.find(r => r.franchise === 300);
  const row2500 = rows.find(r => r.franchise === 2500);
  const runnerUp = sorted[1];
  const vsAlt = optimal.franchise === 300 ? row2500 : row300;
  const savingsVsAlt = Math.max(0, vsAlt.totalCost - optimal.totalCost);
  const savingsVsRunnerUp = Math.max(0, runnerUp.totalCost - optimal.totalCost);
  const breakEven = computeBreakEven300vs2500(config.p300, config.p2500);
  const maxLegalAnnualSaving = MAX_DISCOUNT_RATIO * (2500 - 300); // CHF 1,540
  const exceedsStatutoryCap = 12 * (config.p300 - config.p2500) > maxLegalAnnualSaving + 0.01;
  const inspected = rows.find(r => r.franchise === config.inspectFranchise) || optimal;
  const curve = buildCurve(config);

  let status = 'opt2500';
  if (Math.abs(row300.totalCost - row2500.totalCost) < 15) status = 'breakeven';
  else if (optimal.franchise === 300) status = 'opt300';
  else if (optimal.franchise !== 2500) status = 'optMid';

  return {
    config,
    rows,
    optimal,
    runnerUp,
    vsAlt,
    savingsVsAlt,
    savingsVsRunnerUp,
    breakEven,
    exceedsStatutoryCap,
    inspected,
    curve,
    status
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    FRANCHISES,
    SELBSTBEHALT_RATE,
    SELBSTBEHALT_CAP,
    MAX_DISCOUNT_RATIO,
    CHART_MAX_SPEND,
    normalizeConfig,
    evaluateFranchise,
    computeBreakEven300vs2500,
    analyzeKvg
  };
}
