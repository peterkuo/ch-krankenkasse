/* Auto-generated single-engine calc.js by webapp-kit/tools/compile-calc.mjs (v1.2).
 * Source of truth: tools/calculator-kit/descriptor.json -> calc-descriptor.js + calc-kit.js.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.chKrankenkasseCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, (root) => {
  'use strict';

  const CK = (typeof module === 'object' && module.exports)
    ? require('./calc-kit.js')
    : root.CalculatorKit;
  const DESC = (typeof module === 'object' && module.exports)
    ? require('./calc-descriptor.js')
    : root.CalculatorDescriptor;

  if (!CK || !DESC) {
    throw new Error('ch-krankenkasse: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
  }

  const engine = CK.createCalculatorEngine(DESC);

  const LAW_META = Object.freeze({
    ruleSetId: "ch-kvg-kostenbeteiligung-2026",
    region: "CH",
    taxYear: 2026,
    effectiveFrom: "2026-01-01",
    effectiveTo: "2026-12-31",
    reviewDue: "2027-01-15",
    authority: "Bundesamt für Gesundheit (BAG / Admin.ch) & ch.ch",
    officialUrl: "https://www.bag.admin.ch/bag/de/home/versicherungen/krankenversicherung/krankenversicherung-versicherte-mit-wohnsitz-in-der-schweiz/praemien-kostenbeteiligung/kostenbeteiligung.html",
    currency: "CHF",
    timeZone: "Europe/Zurich"
  });

  const STORAGE_KEYS = Object.freeze({
    stateV2: 'ch-krankenkasse-state-v2',
    mirrorV2: 'ch-krankenkasse-mirror-v2',
    optIn: 'ch-krankenkasse-optin-v2',
    optInGen: 'ch-krankenkasse-optingen-v2',
    lang: 'ch-krankenkasse-lang-v1'
  });

  const DEFAULTS = Object.freeze({
  "insuredType": "adult",
  "franchiseChf": "300",
  "annualMedicalCostsChf": "2000.00",
  "monthlyPremiumChf": "420.00",
  "hospitalDays": "0"
});

  const PRESETS = Object.freeze({
  "adult300": {
    "insuredType": "adult",
    "franchiseChf": "300",
    "annualMedicalCostsChf": "2000.00",
    "monthlyPremiumChf": "420.00",
    "hospitalDays": "0"
  },
  "adult2500Low": {
    "insuredType": "adult",
    "franchiseChf": "2500",
    "annualMedicalCostsChf": "2000.00",
    "monthlyPremiumChf": "310.00",
    "hospitalDays": "0"
  },
  "adult2500High": {
    "insuredType": "adult",
    "franchiseChf": "2500",
    "annualMedicalCostsChf": "15000.00",
    "monthlyPremiumChf": "310.00",
    "hospitalDays": "3"
  },
  "child0": {
    "insuredType": "child",
    "franchiseChf": "0",
    "annualMedicalCostsChf": "5000.00",
    "monthlyPremiumChf": "115.00",
    "hospitalDays": "0"
  }
});

  const DEFAULT_EVAL_DATE = '2026-06-01';

  function createDefaultRuntimeState() {
    return { ...DEFAULTS };
  }

  function normalizeOutputVal(v) {
    if (typeof v === 'bigint') {
      const n = Number(v);
      return Number.isSafeInteger(n) ? n : v.toString();
    }
    return v;
  }

  function evaluate(input, options) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return { ok: false, reason: 'invalid-input', errorField: null, errors: [] };
    }
    const evalDate = (options && Object.prototype.hasOwnProperty.call(options, 'evaluationDate') && options.evaluationDate !== undefined)
      ? options.evaluationDate
      : DEFAULT_EVAL_DATE;

    const res = engine.evaluate(input, { evaluationDate: evalDate });
    if (!res || !res.actionsAllowed) {
      const firstErr = Array.isArray(res?.errors) && res.errors.length ? res.errors[0] : null;
      return {
        ok: false,
        reason: res?.reason || firstErr?.code || 'validation-error',
        errorField: res?.errorField || firstErr?.field || (res?.reason === 'invalid-evaluation-date' ? 'evaluationDate' : null),
        errors: res?.errors || []
      };
    }

    const out = {
      ok: true,
      ruleSetId: res.snapshot.ruleSetId,
      evaluationDate: res.snapshot.evaluationDate
    };
    for (const [k, v] of Object.entries(res.snapshot.outputs || {})) {
      out[k] = normalizeOutputVal(v);
    }
    return out;
  }

  function evaluateRuntimeWithDrafts(state, drafts, options) {
    const merged = { ...(state || DEFAULTS), ...(drafts || {}) };
    return evaluate(merged, options);
  }

  function isValidStateV2(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
    for (const k of Object.keys(DEFAULTS)) {
      if (!Object.prototype.hasOwnProperty.call(raw, k)) return false;
      if (typeof raw[k] !== 'string' && typeof raw[k] !== 'number') return false;
    }
    return evaluate(raw).ok === true;
  }

  return Object.freeze({
    LAW_META,
    STORAGE_KEYS,
    DEFAULTS,
    PRESETS,
    DEFAULT_EVAL_DATE,
    createDefaultRuntimeState,
    isValidStateV2,
    compute: evaluate,
    computeChKrankenkasse: evaluate,
    evaluateRuntimeWithDrafts
  });
});
