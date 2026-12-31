# LAW-SPEC: Switzerland KVG Health Insurance Franchise & 10% Selbstbehalt (`ch-krankenkasse`)

## 1. Metadata & Effective Window
- **App Slug**: `ch-krankenkasse`
- **Jurisdiction**: Switzerland (CH — Bundesamt für Gesundheit / BAG)
- **Statute / Scheme**: KVG Art. 64 & KVV Art. 103 — Adult Franchises (CHF 300–2,500) + 10% Selbstbehalt Capped at CHF 700/yr; Child Franchise (CHF 0–600) + 10% Selbstbehalt Capped at CHF 350/yr
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: CHF; rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `DRAFT`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Bundesamt für Gesundheit (BAG / Admin.ch) | Krankenversicherung: Franchise und Selbstbehalt (CHF 300–2,500 Erwachsene / CHF 700 Max; CHF 0–600 Kinder / CHF 350 Max) | https://www.bag.admin.ch/bag/de/home/versicherungen/krankenversicherung/krankenversicherung-versicherte-mit-wohnsitz-in-der-schweiz/praemien-kostenbeteiligung/kostenbeteiligung.html |
| S2 | Swiss Confederation (ch.ch) | Health Insurance Deductible (Franchise), 10% Co-Payment (Selbstbehalt), & CHF 15/Day Hospital Contribution | https://www.ch.ch/en/health/health-insurance/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `insuredType` | enum | `adult` \| `child` | `adult` | `adult` (`>=18`) Selbstbehalt cap = `CHF 700`; `child` (`<18`) cap = `CHF 350`. |
| `franchiseChf` | enum | `0` \| `300` \| `500` \| `1000` \| `1500` \| `2000` \| `2500` | `300` | Annual deductible (*Jahresfranchise*; `300–2,500` for adults, `0–600` for children). |
| `annualMedicalCostsChf` | number | `>= 0` | `2000` | Total KVG-covered annual medical bills in CHF. |

### 3.2 Core Statutory Constants (KVG / KVV, S1, S2)
1. **Franchise Paid**: `min(annualMedicalCostsChf, franchiseChf)`.
2. **Selbstbehalt (10% Co-Payment)**: `min(cap, max(0, annualMedicalCostsChf - franchiseChf) * 0.10)` where `cap = 700` (adult) or `350` (child).
3. **Total Annual Out-of-Pocket (excl. premiums & CHF 15/day hospital fee)**: `franchisePaid + selbstbehaltPaid`.

### 3.3 Exact Calculation Algorithm
```text
cap = (insuredType == 'child') ? 350 : 700
franchisePaidChf = round2(min(annualMedicalCostsChf, franchiseChf))
selbstbehaltChf = round2(min(cap, max(0, annualMedicalCostsChf - franchiseChf) * 0.10))
totalOutOfPocketChf = round2(franchisePaidChf + selbstbehaltChf)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Adult CHF 300 franchise, CHF 2,000 costs -> CHF 300 + CHF 170 = CHF 470.00)**: `insuredType=adult, franchiseChf=300, annualMedicalCostsChf=2000, franchisePaidChf=300, selbstbehaltChf=170, totalOutOfPocketChf=470` (S1).
2. **Case 2 (Adult CHF 2,500 franchise, CHF 2,000 costs -> CHF 2,000.00 out-of-pocket, CHF 0 Selbstbehalt)**: `insuredType=adult, franchiseChf=2500, annualMedicalCostsChf=2000, totalOutOfPocketChf=2000` (S1).
3. **Case 3 (Adult CHF 2,500 franchise, CHF 15,000 costs -> CHF 2,500 + CHF 700 cap = CHF 3,200.00)**: `insuredType=adult, franchiseChf=2500, annualMedicalCostsChf=15000, totalOutOfPocketChf=3200` (S1).
4. **Case 4 (Adult CHF 300 franchise, CHF 10,000 costs -> CHF 300 + CHF 700 cap = CHF 1,000.00)**: `insuredType=adult, franchiseChf=300, annualMedicalCostsChf=10000, totalOutOfPocketChf=1000` (S1).
5. **Case 5 (Child CHF 0 franchise, CHF 5,000 costs -> CHF 0 + CHF 350 child cap = CHF 350.00)**: `insuredType=child, franchiseChf=0, annualMedicalCostsChf=5000, totalOutOfPocketChf=350` (S1, S2).

## 5. Uncertainties & Open Questions
- Runtime audit (`MISMATCH`, `MED`): Adult Cases 1-4 match (`CHF 470`, `CHF 2,000`, `CHF 3,200`, `CHF 1,000` at `calc.js` lines 4-6, 51-67), but Case 5 child tier (`franchise 0`, Selbstbehalt cap `CHF 350`) is unsupported (`FRANCHISES` only `[300..2500]` and adult cap `CHF 700`).

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Switzerland KVG health insurance franchises (CHF 300-2,500 adult / CHF 0 child) and 10% Selbstbehalt caps (CHF 700 / CHF 350) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `implementation-bug` | R0 runtime audit found MISMATCH (MED): calc.js matches adult Cases 1-4 but omits child tier (CHF 0 franchise, CHF 350 Selbstbehalt cap in Case 5). | S1, S2 |
