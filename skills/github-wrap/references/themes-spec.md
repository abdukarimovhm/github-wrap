# Visual Design Specs — `github-wrap` Themes

All four themes share the exact same `wrap-data.json` + `persona.json` inputs and support three canonical poster aspect ratios:

- **`4x5`** (`1200 × 1500`) — X / LinkedIn / Bluesky / Instagram Feed Poster (default)
- **`9x16`** (`1080 × 1920`) — Instagram / TikTok / X / Discord Vertical Story
- **`16x9`** (`1600 × 900`) — GitHub Profile README & Social Open Graph Banner

---

## 1. `bento` — Festival Bento *(Flagship)*

- **Mood:** High-energy neo-brutalist color-blocked bento cards on pure ink (with `ink`, `cream`, and `green` live colorways).
- **Palette:**
  - Canvas: `#0A0A0C` (Festival on Ink) / `#F7F5EE` (Festival on Cream) / `#22C55E` (Commit Green)
  - Solid Candy Tiles: Acid Lime `#C8FF2E` (Contributions + inline 12-month bar chart), Hot Pink `#FF45A8` (Streak + streak pill dots), Soft Lavender `#C4A7FF` (Best Month), Vivid Tangerine `#FF6B1A` (Peak Clock), Electric Cobalt `#2A52FF` (Stars + 4-point sparkle `✦`)
- **Motifs:** Rounded squircle avatar, heavy condensed display numerals, stacked rainbow language bar, AI Archetype power bar, glowing emerald 52-week contribution heatmap.

## 2. `neon` — Headline Ink × Lime

- **Mood:** Monumental editorial statement poster (`"This year I shipped 2,184 contributions."`) with `lime`, `pink`, and `cyan` live colorways.
- **Motifs:** Massive oversized headline numeral, alternating solid neon accent tiles and sharp outlined dark tiles, commit confession card, and glowing monochrome-accent heatmap.

## 3. `swiss` — Swiss Editorial Print

- **Mood:** International Typographic Style × Risograph exhibition gallery poster.
- **Palette:** Archival paper `#F4EFE6` with subtle SVG paper grain, matte charcoal `#141413`, vermilion `#E63B2E`, deep cobalt `#1D3557`.
- **Motifs:** Registration corner crosshairs, hairline rules, strict asymmetric grid, vermilion-to-black matrix, museum colophon footer with haiku & barcode.

## 4. `receipt` — Terminal Receipt

- **Mood:** Receiptify × thermal point-of-sale slip × hacker monospace artifact.
- **Palette:** Dark studio desk `#0E1015`, crisp off-white thermal paper roll `#FBFBF5` with serrated zig-zag top/bottom tear edges, red rubber stamp seal (`#DC2626`).
- **Motifs:** Tabular itemized Top Repos & Language Mix with block bars, 52-week activity strip, checkout totals, haiku receipt note, barcode footer, and a twin-slip studio spread for `16:9`.
