# CH KVG Franchise Optimizer (`ch-krankenkasse`)

**Live App**: https://peterkuo.github.io/ch-krankenkasse/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable Swiss mandatory basic health insurance (`KVG / LAMal`, `CH` region only) deductible optimizer. Compares all 6 statutory adult Franchises (**CHF 300 / 500 / 1,000 / 1,500 / 2,000 / 2,500**) plus **10% Selbstbehalt** (capped at **CHF 700/year**) and plots the exact break-even medical spend curve.

> **Disclaimer**: For local estimation reference only — not official insurance, tax, financial, or legal advice. Models Swiss adult KVG / KVV 2025–2026 statutory deductibles (Art. 93 KVV), 10% coinsurance up to CHF 700/yr (Art. 64 KVG, Art. 103 KVV), and the 70% maximum deductible discount rule (Art. 95 KVV). Does not cover supplementary insurance (VVG), cantonal premium subsidies, or 40% original-drug retention (Art. 38a KLV). Verify tariffs at Priminfo.admin.ch.

## Features

- **Optimal Franchise & Break-Even Spend**: Enter expected annual medical spend (or tap a quick preset) and your monthly premiums for CHF 300 and CHF 2,500 to instantly see the optimal Franchise, annual savings, and exact break-even point.
- **Total Annual Cost Curve (SVG)**: Interactive chart from CHF 0 to CHF 10,000 medical spend comparing CHF 300 vs. CHF 2,500 (plus any winning intermediate Franchise) with the break-even intersection highlighted.
- **All 6 Statutory Franchises + Custom Quotes**: Inspect annual premiums, out-of-pocket medical costs, and total annual cost for every tier (`300 / 500 / 1,000 / 1,500 / 2,000 / 2,500`), or expand the custom quote editor to enter exact insurer offers for CHF 500–2,000.
- **100% Local & Offline**: Preferences and numbers remain in browser `localStorage` on your device. Zero runtime CDN dependencies, zero input tracking.
- **Languages**: Supports German (`de`) and English (`en`) UI per `(A)`-class Beta region-specific rules (`CH`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/ch-krankenkasse/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
