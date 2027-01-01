# LAW-SPEC: Switzerland KVG Health Insurance Franchise & 10% Selbstbehalt (`ch-krankenkasse`)

## 1. Metadata & Effective Window
- **App Slug**: `ch-krankenkasse`
- **Jurisdiction**: Switzerland (CH — Bundesamt für Gesundheit / BAG)
- **Statute / Scheme**: KVG Art. 64 & KVV Art. 93 / Art. 103 / Art. 104 — Adult Franchises (CHF 300–2,500) + 10% Selbstbehalt Capped at CHF 700/yr; Child Franchises (CHF 0–600) + 10% Selbstbehalt Capped at CHF 350/yr; Optional CHF 15/day Adult Hospital Contribution (*Spitalbeitrag*)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: CHF (Rappen, 2 decimal places); rounded `HALF_UP` to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Bundesamt für Gesundheit (BAG / Admin.ch) | Krankenversicherung: Franchise und Selbstbehalt (CHF 300–2,500 Erwachsene / CHF 700 Max; CHF 0–600 Kinder / CHF 350 Max; CHF 15/Tag Spitalbeitrag) | https://www.bag.admin.ch/bag/de/home/versicherungen/krankenversicherung/krankenversicherung-versicherte-mit-wohnsitz-in-der-schweiz/praemien-kostenbeteiligung/kostenbeteiligung.html |
| S2 | Swiss Confederation (ch.ch) | Health Insurance Deductible (Franchise), 10% Co-Payment (Selbstbehalt), & CHF 15/Day Hospital Contribution | https://www.ch.ch/en/health/health-insurance/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `insuredType` | enum | `adult` \| `child` | `adult` | `adult` (`>=18`) Selbstbehalt cap = `CHF 700`; `child` (`<18`) cap = `CHF 350`. |
| `franchiseChf` | enum | `0` \| `100` \| `200` \| `300` \| `400` \| `500` \| `600` \| `1000` \| `1500` \| `2000` \| `2500` | `300` | Annual deductible (*Jahresfranchise*, Art. 93 KVV): adults must choose from `{300, 500, 1000, 1500, 2000, 2500}`; children (`<18`) must choose from `{0, 100, 200, 300, 400, 500, 600}`. Cross-tier mismatches are rejected. |
| `annualMedicalCostsChf` | money | `0.00` .. `500000.00` | `2000.00` | Total KVG-covered annual medical bills in CHF (ungrouped, `<=2` decimals). |
| `monthlyPremiumChf` | money | `0.00` .. `5000.00` | `420.00` | Optional monthly basic KVG premium (*Monatsprämie*) for total annual cost summary (`0.00` if omitted). |
| `hospitalDays` | integer | `0` .. `365` | `0` | Optional inpatient hospital days; CHF 15/day for adults (Art. 64 Abs. 5 KVG / Art. 104 KVV), CHF 0/day for children (`<18`). |

### 3.2 Core Statutory Constants (KVG / KVV, S1, S2)
1. **Franchise Paid**: `min(annualMedicalCostsChf, franchiseChf)`.
2. **Selbstbehalt (10% Co-Payment)**: `min(cap, roundHalfUp(max(0, annualMedicalCostsChf - franchiseChf) * 0.10))` where `cap = CHF 700.00` (adult) or `CHF 350.00` (child).
3. **Total Annual Out-of-Pocket (excl. premiums & CHF 15/day hospital fee)**: `franchisePaidChf + selbstbehaltChf`.
4. **Maximum Annual Out-of-Pocket (Franchise + Cap)**: `franchiseChf + cap`.
5. **Cap Threshold Spend**: `franchiseChf + cap * 10` (annual spend at which 10% Selbstbehalt hits statutory cap: e.g. CHF 7,300 for adult CHF 300, CHF 9,500 for adult CHF 2,500, CHF 3,500 for child CHF 0, CHF 4,100 for child CHF 600).
6. **Hospital Contribution (*Spitalbeitrag*)**: `0` for `child`; `hospitalDays * CHF 15.00` for `adult` (note: young adults `<26` in education and maternity stays are exempt per Art. 104 KVV; user sets `hospitalDays = 0` when exempt).
7. **Total Annual Cost (incl. Premiums & Hospital Contribution)**: `12 * monthlyPremiumChf + totalOutOfPocketChf + hospitalContributionChf`.

### 3.3 Exact Calculation Algorithm
```text
cap = (insuredType == 'child') ? 350.00 : 700.00
franchisePaidChf = round2(min(annualMedicalCostsChf, franchiseChf))
excessOverFranchiseChf = max(0, annualMedicalCostsChf - franchiseChf)
selbstbehaltChf = round2(min(cap, excessOverFranchiseChf * 0.10))
totalOutOfPocketChf = round2(franchisePaidChf + selbstbehaltChf)
maxOutOfPocketChf = round2(franchiseChf + cap)
insurerReimbursedChf = round2(annualMedicalCostsChf - totalOutOfPocketChf)
annualPremiumChf = round2(monthlyPremiumChf * 12)
hospitalContributionChf = (insuredType == 'child') ? 0.00 : round2(hospitalDays * 15.00)
totalAnnualCostChf = round2(annualPremiumChf + totalOutOfPocketChf + hospitalContributionChf)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Adult CHF 300 franchise, CHF 2,000 costs -> CHF 300 + CHF 170 = CHF 470.00)**: `insuredType=adult, franchiseChf=300, annualMedicalCostsChf=2000.00, franchisePaidChf=300.00, selbstbehaltChf=170.00, totalOutOfPocketChf=470.00` (S1).
2. **Case 2 (Adult CHF 2,500 franchise, CHF 2,000 costs -> CHF 2,000.00 out-of-pocket, CHF 0 Selbstbehalt)**: `insuredType=adult, franchiseChf=2500, annualMedicalCostsChf=2000.00, franchisePaidChf=2000.00, selbstbehaltChf=0.00, totalOutOfPocketChf=2000.00` (S1).
3. **Case 3 (Adult CHF 2,500 franchise, CHF 15,000 costs -> CHF 2,500 + CHF 700 cap = CHF 3,200.00)**: `insuredType=adult, franchiseChf=2500, annualMedicalCostsChf=15000.00, franchisePaidChf=2500.00, selbstbehaltChf=700.00, totalOutOfPocketChf=3200.00` (S1).
4. **Case 4 (Adult CHF 300 franchise, CHF 10,000 costs -> CHF 300 + CHF 700 cap = CHF 1,000.00)**: `insuredType=adult, franchiseChf=300, annualMedicalCostsChf=10000.00, franchisePaidChf=300.00, selbstbehaltChf=700.00, totalOutOfPocketChf=1000.00` (S1).
5. **Case 5 (Child CHF 0 franchise, CHF 5,000 costs -> CHF 0 + CHF 350 child cap = CHF 350.00)**: `insuredType=child, franchiseChf=0, annualMedicalCostsChf=5000.00, franchisePaidChf=0.00, selbstbehaltChf=350.00, totalOutOfPocketChf=350.00` (S1, S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Switzerland KVG health insurance franchises (CHF 300-2,500 adult / CHF 0 child) and 10% Selbstbehalt caps (CHF 700 / CHF 350) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `implementation-bug` | R0 runtime audit found MISMATCH (MED): calc.js matches adult Cases 1-4 but omits child tier (CHF 0 franchise, CHF 350 Selbstbehalt cap in Case 5). | S1, S2 |
| 2027-01-01 | t2-upgrade-v1.2 | `verified-enacted-in-force` | Resolved MISMATCH in v004: implemented full adult (CHF 300–2,500 / CHF 700 cap) and child (CHF 0–600 / CHF 350 cap) KVG/KVV rules in `calculator-kit v1.2` descriptor engine + 34 independent Oracles; documented exclusions (3+ child family cap, 40% brand-drug copay, cantonal subsidies, VVG). | S1, S2 |
