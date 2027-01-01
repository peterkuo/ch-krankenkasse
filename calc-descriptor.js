'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "ch-krankenkasse",
  "revision": "1.2.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "CH",
    "jurisdiction": "Switzerland (BAG / KVG Art. 64 & KVV Art. 93, 103, 104)",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "Bundesamt für Gesundheit (BAG / Admin.ch) & ch.ch",
    "officialUrl": "https://www.bag.admin.ch/bag/de/home/versicherungen/krankenversicherung/krankenversicherung-versicherte-mit-wohnsitz-in-der-schweiz/praemien-kostenbeteiligung/kostenbeteiligung.html",
    "checkedAt": "2027-01-01",
    "timeZone": "Europe/Zurich",
    "sources": [
      "Bundesamt für Gesundheit (BAG) — Krankenversicherung: Kostenbeteiligung (KVG Art. 64, KVV Art. 93 & 103): Adult franchises CHF 300/500/1,000/1,500/2,000/2,500 with 10% Selbstbehalt capped at CHF 700/yr; Child (<18) franchises CHF 0/100/200/300/400/500/600 with 10% Selbstbehalt capped at CHF 350/yr.",
      "Swiss Confederation (ch.ch) & KVV Art. 104 — CHF 15/day hospital stay contribution (Spitalbeitrag) for adults (children <18 exempt)."
    ],
    "exclusions": [
      "Does not model multi-child family Selbstbehalt cap (CHF 1,000/yr for 3+ children with same insurer under KVV Art. 103 Abs. 3), 40% co-payment on brand-name drugs with cheaper generics (KLV Art. 38a), cantonal premium subsidies (Prämienverbilligung), or supplementary VVG plans."
    ],
    "assumptions": [
      "All CHF amounts are calculated in exact integer Rappen (1 CHF = 100 Rappen, BigInt) with HALF_UP rounding to 2 decimal places.",
      "Young adults (<26) in education and maternity hospital stays are exempt from the CHF 15/day hospital fee; leave hospital days at 0 when exempt."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "ch-kvg-kostenbeteiligung-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "ch2026"
    }
  ],
  "format": {
    "currency": "CHF",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "insuredType",
      "type": "enum",
      "options": [
        "adult",
        "child"
      ],
      "default": "adult",
      "privacy": "private",
      "required": true
    },
    {
      "id": "franchiseChf",
      "type": "enum",
      "options": [
        "0",
        "100",
        "200",
        "300",
        "400",
        "500",
        "600",
        "1000",
        "1500",
        "2000",
        "2500"
      ],
      "default": "300",
      "privacy": "private",
      "required": true
    },
    {
      "id": "annualMedicalCostsChf",
      "type": "money",
      "min": "0",
      "max": "50000000",
      "default": "2000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthlyPremiumChf",
      "type": "money",
      "min": "0",
      "max": "500000",
      "default": "420.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "hospitalDays",
      "type": "integer",
      "min": "0",
      "max": "365",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "ch2026": {
      "zero": "0",
      "ten": "10",
      "twelve": "12",
      "hundred": "100",
      "tenThousand": "10000",
      "adultCapRappen": "70000",
      "childCapRappen": "35000",
      "hospitalDailyRappen": "1500",
      "adultFranchiseValidTable": {
        "0": "0",
        "100": "0",
        "200": "0",
        "300": "1",
        "400": "0",
        "500": "1",
        "600": "0",
        "1000": "1",
        "1500": "1",
        "2000": "1",
        "2500": "1"
      },
      "childFranchiseValidTable": {
        "0": "1",
        "100": "1",
        "200": "1",
        "300": "1",
        "400": "1",
        "500": "1",
        "600": "1",
        "1000": "0",
        "1500": "0",
        "2000": "0",
        "2500": "0"
      },
      "franchiseRappenTable": {
        "0": "0",
        "100": "10000",
        "200": "20000",
        "300": "30000",
        "400": "40000",
        "500": "50000",
        "600": "60000",
        "1000": "100000",
        "1500": "150000",
        "2000": "200000",
        "2500": "250000"
      }
    }
  },
  "nodes": [
    {
      "id": "guardCosts",
      "op": "round.clamp",
      "args": [
        "$in.annualMedicalCostsChf"
      ],
      "hardMin": "0",
      "hardMax": "50000000",
      "errorField": "annualMedicalCostsChf"
    },
    {
      "id": "guardPremium",
      "op": "round.clamp",
      "args": [
        "$in.monthlyPremiumChf"
      ],
      "hardMin": "0",
      "hardMax": "500000",
      "errorField": "monthlyPremiumChf"
    },
    {
      "id": "guardHospitalDays",
      "op": "round.clamp",
      "args": [
        "$in.hospitalDays"
      ],
      "hardMin": "0",
      "hardMax": "365",
      "errorField": "hospitalDays"
    },
    {
      "id": "isChild",
      "op": "logic.eq",
      "args": [
        "$in.insuredType",
        {
          "literal": "child"
        }
      ]
    },
    {
      "id": "adultFranchiseValid",
      "op": "lookup.exact",
      "args": [
        "$p.adultFranchiseValidTable",
        "$in.franchiseChf"
      ]
    },
    {
      "id": "childFranchiseValid",
      "op": "lookup.exact",
      "args": [
        "$p.childFranchiseValidTable",
        "$in.franchiseChf"
      ]
    },
    {
      "id": "franchiseValidFlag",
      "op": "logic.if",
      "args": [
        "$n.isChild",
        "$n.childFranchiseValid",
        "$n.adultFranchiseValid"
      ]
    },
    {
      "id": "guardFranchiseTier",
      "op": "round.clamp",
      "args": [
        "$n.franchiseValidFlag"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "franchiseChf"
    },
    {
      "id": "franchiseRappen",
      "op": "lookup.exact",
      "args": [
        "$p.franchiseRappenTable",
        "$in.franchiseChf"
      ],
      "requires": [
        "$n.guardFranchiseTier"
      ]
    },
    {
      "id": "zeroVal",
      "op": "math.add",
      "args": [
        "$p.zero",
        "$p.zero"
      ]
    },
    {
      "id": "adultCapVal",
      "op": "math.add",
      "args": [
        "$p.adultCapRappen",
        "$p.zero"
      ]
    },
    {
      "id": "childCapVal",
      "op": "math.add",
      "args": [
        "$p.childCapRappen",
        "$p.zero"
      ]
    },
    {
      "id": "selbstbehaltCapChf",
      "op": "logic.if",
      "args": [
        "$n.isChild",
        "$n.childCapVal",
        "$n.adultCapVal"
      ]
    },
    {
      "id": "franchisePaidChf",
      "op": "math.min",
      "args": [
        "$n.guardCosts",
        "$n.franchiseRappen"
      ]
    },
    {
      "id": "rawExcess",
      "op": "math.sub",
      "args": [
        "$n.guardCosts",
        "$n.franchiseRappen"
      ]
    },
    {
      "id": "excessOverFranchiseChf",
      "op": "math.max",
      "args": [
        "$p.zero",
        "$n.rawExcess"
      ]
    },
    {
      "id": "rawSelbstbehalt",
      "op": "math.mulDivRound",
      "args": [
        "$n.excessOverFranchiseChf",
        "$p.ten",
        "$p.hundred"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "selbstbehaltChf",
      "op": "math.min",
      "args": [
        "$n.selbstbehaltCapChf",
        "$n.rawSelbstbehalt"
      ]
    },
    {
      "id": "capReached",
      "op": "logic.gte",
      "args": [
        "$n.rawSelbstbehalt",
        "$n.selbstbehaltCapChf"
      ]
    },
    {
      "id": "totalOutOfPocketChf",
      "op": "math.add",
      "args": [
        "$n.franchisePaidChf",
        "$n.selbstbehaltChf"
      ]
    },
    {
      "id": "maxOutOfPocketChf",
      "op": "math.add",
      "args": [
        "$n.franchiseRappen",
        "$n.selbstbehaltCapChf"
      ]
    },
    {
      "id": "insurerReimbursedChf",
      "op": "math.sub",
      "args": [
        "$n.guardCosts",
        "$n.totalOutOfPocketChf"
      ]
    },
    {
      "id": "capSpendExcessNeeded",
      "op": "math.mul",
      "args": [
        "$n.selbstbehaltCapChf",
        "$p.ten"
      ]
    },
    {
      "id": "capThresholdSpendChf",
      "op": "math.add",
      "args": [
        "$n.franchiseRappen",
        "$n.capSpendExcessNeeded"
      ]
    },
    {
      "id": "annualPremiumChf",
      "op": "math.mul",
      "args": [
        "$n.guardPremium",
        "$p.twelve"
      ]
    },
    {
      "id": "adultHospitalFee",
      "op": "math.mul",
      "args": [
        "$n.guardHospitalDays",
        "$p.hospitalDailyRappen"
      ]
    },
    {
      "id": "hospitalContributionChf",
      "op": "logic.if",
      "args": [
        "$n.isChild",
        "$n.zeroVal",
        "$n.adultHospitalFee"
      ]
    },
    {
      "id": "oopPlusHospital",
      "op": "math.add",
      "args": [
        "$n.totalOutOfPocketChf",
        "$n.hospitalContributionChf"
      ]
    },
    {
      "id": "totalAnnualCostChf",
      "op": "math.add",
      "args": [
        "$n.annualPremiumChf",
        "$n.oopPlusHospital"
      ]
    },
    {
      "id": "hasCosts",
      "op": "logic.gt",
      "args": [
        "$n.guardCosts",
        "$p.zero"
      ]
    },
    {
      "id": "safeCostDenom",
      "op": "logic.if",
      "args": [
        "$n.hasCosts",
        "$n.guardCosts",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "rawCopayRateBps",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalOutOfPocketChf",
        "$p.tenThousand",
        "$n.safeCostDenom"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "effectiveCopayRateBps",
      "op": "logic.if",
      "args": [
        "$n.hasCosts",
        "$n.rawCopayRateBps",
        "$n.zeroVal"
      ]
    }
  ],
  "outputs": [
    {
      "id": "franchisePaidChf",
      "ref": "$n.franchisePaidChf",
      "type": "money",
      "primary": false
    },
    {
      "id": "excessOverFranchiseChf",
      "ref": "$n.excessOverFranchiseChf",
      "type": "money",
      "primary": false
    },
    {
      "id": "selbstbehaltChf",
      "ref": "$n.selbstbehaltChf",
      "type": "money",
      "primary": false
    },
    {
      "id": "selbstbehaltCapChf",
      "ref": "$n.selbstbehaltCapChf",
      "type": "money",
      "primary": false
    },
    {
      "id": "capReached",
      "ref": "$n.capReached",
      "type": "boolean",
      "primary": false
    },
    {
      "id": "totalOutOfPocketChf",
      "ref": "$n.totalOutOfPocketChf",
      "type": "money",
      "primary": true
    },
    {
      "id": "maxOutOfPocketChf",
      "ref": "$n.maxOutOfPocketChf",
      "type": "money",
      "primary": false
    },
    {
      "id": "insurerReimbursedChf",
      "ref": "$n.insurerReimbursedChf",
      "type": "money",
      "primary": false
    },
    {
      "id": "capThresholdSpendChf",
      "ref": "$n.capThresholdSpendChf",
      "type": "money",
      "primary": false
    },
    {
      "id": "annualPremiumChf",
      "ref": "$n.annualPremiumChf",
      "type": "money",
      "primary": false
    },
    {
      "id": "hospitalContributionChf",
      "ref": "$n.hospitalContributionChf",
      "type": "money",
      "primary": false
    },
    {
      "id": "totalAnnualCostChf",
      "ref": "$n.totalAnnualCostChf",
      "type": "money",
      "primary": false
    },
    {
      "id": "effectiveCopayRateBps",
      "ref": "$n.effectiveCopayRateBps",
      "type": "integer",
      "primary": false
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "kpi"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ]
  },
  "oracles": {
    "file": "tools/oracles/index.json"
  },
  "acceptance": {
    "desktopMaxWidth": 1280,
    "mobileMinWidth": 360,
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ]
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
