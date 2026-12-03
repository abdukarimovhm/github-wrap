/**
 * Theme 3: Terminal Receipt (`receipt`)
 * Receiptify × Thermal Point-of-Sale Slip × Hacker Monospace Artifact.
 * Crisp thermal paper roll (#FBFBF5) with serrated zig-zag tear edges on a dark studio desk (#0E1015).
 * Bespoke layouts for 4x5, 9x16, and 16x9 (twin-slip desk spread!).
 */

import {
  esc,
  fmtNum,
  formatDateShort,
  formatHour12,
  getDimensions,
  renderBarcode,
  renderHeatmap,
  truncate,
} from "./shared.mjs";

const FONT_MONO = "'JetBrains Mono', 'SF Mono', ui-monospace, 'Courier New', monospace";
const RECEIPT_HEATMAP = ["#ECECE3", "#C5C5B8", "#8C8C80", "#454540", "#141414"];

function serratedPaperPath(x, y, w, h, toothW = 20, toothH = 12) {
  const count = Math.floor(w / toothW);
  const actualTooth = w / count;
  let d = `M ${x} ${y + toothH}`;
  for (let i = 0; i < count; i++) {
    const mid = x + i * actualTooth + actualTooth / 2;
    const end = x + (i + 1) * actualTooth;
    d += ` L ${mid.toFixed(1)} ${y} L ${end.toFixed(1)} ${y + toothH}`;
  }
  d += ` L ${x + w} ${y + h - toothH}`;
  for (let i = count - 1; i >= 0; i--) {
    const mid = x + i * actualTooth + actualTooth / 2;
    const start = x + i * actualTooth;
    d += ` L ${mid.toFixed(1)} ${y + h} L ${start.toFixed(1)} ${y + h - toothH}`;
  }
  d += " Z";
  return d;
}

function receiptBackdrop(w, h) {
  return `
  <defs>
    <radialGradient id="deskGlow" cx="50%" cy="40%" r="70%">
      <stop offset="0%" stop-color="#1E2330" />
      <stop offset="100%" stop-color="#0B0D12" />
    </radialGradient>
    <filter id="paperShadow" x="-10%" y="-6%" width="120%" height="116%">
      <feDropShadow dx="0" dy="20" stdDeviation="24" flood-color="#000000" flood-opacity="0.6" />
    </filter>
    <filter id="thermalGrain" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" result="n" />
      <feColorMatrix type="saturate" values="0" in="n" result="m" />
      <feComponentTransfer in="m">
        <feFuncA type="table" tableValues="0 0.03" />
      </feComponentTransfer>
    </filter>
    <pattern id="deskGrid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#FFFFFF" stroke-opacity="0.03" stroke-width="1" />
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#deskGlow)" />
  <rect width="${w}" height="${h}" fill="url(#deskGrid)" />
  `;
}

function dashedLine(x1, x2, y) {
  return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#27272A" stroke-width="1.5" stroke-dasharray="6 6" opacity="0.55" />`;
}

function doubleRule(x1, x2, y) {
  return `
    <line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="#18181B" stroke-width="1.5" />
    <line x1="${x1}" y1="${y + 4}" x2="${x2}" y2="${y + 4}" stroke="#18181B" stroke-width="1.5" />
  `;
}

function rubberStamp(cx, cy, topText, bottomText, color = "#DC2626") {
  return `
  <g transform="translate(${cx}, ${cy}) rotate(-7)">
    <rect x="-112" y="-30" width="224" height="60" rx="6" fill="none" stroke="${color}" stroke-width="3" opacity="0.82" />
    <rect x="-106" y="-24" width="212" height="48" rx="3" fill="none" stroke="${color}" stroke-width="1.2" opacity="0.7" />
    <text x="0" y="-4" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="800" fill="${color}" letter-spacing="1.5" opacity="0.88">${esc(truncate(topText, 19))}</text>
    <text x="0" y="15" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="${color}" letter-spacing="1" opacity="0.82">${esc(truncate(bottomText, 22))}</text>
  </g>`;
}

function renderReceiptSingle(data, persona, ratio) {
  const { w, h } = getDimensions(ratio);
  const isStory = ratio === "9x16";
  const paperW = isStory ? 920 : 960;
  const paperH = isStory ? 1780 : 1380;
  const px = Math.round((w - paperW) / 2);
  const py = Math.round((h - paperH) / 2);
  const pad = 64;
  const left = px + pad;
  const right = px + paperW - pad;
  const center = px + paperW / 2;
  const innerW = paperW - pad * 2;

  const year = data.year;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topRepos = (data.topRepos || []).slice(0, 5);
  const langs = (data.languages || []).slice(0, 5);

  const yHeader = py + (isStory ? 96 : 80);
  const yMeta = yHeader + (isStory ? 96 : 82);
  const yReposTitle = yMeta + (isStory ? 144 : 112);
  const repoGap = isStory ? 54 : 42;
  const yLangTitle = yReposTitle + 54 + topRepos.length * repoGap + (isStory ? 28 : 16);
  const langGap = isStory ? 44 : 34;
  const yHeatTitle = yLangTitle + 46 + langs.length * langGap + (isStory ? 26 : 16);
  const heatH = isStory ? 132 : 104;
  const yTotals = yHeatTitle + 36 + heatH + (isStory ? 34 : 24);
  const yNote = yTotals + (isStory ? 248 : 188);
  const yBarcode = py + paperH - (isStory ? 168 : 136);

  const repoLines = topRepos
    .map((r, i) => {
      const y = yReposTitle + 48 + i * repoGap;
      return `
      <text x="${left}" y="${y}" font-family="${FONT_MONO}" font-size="${isStory ? 20 : 18}" font-weight="700" fill="#18181B">0${i + 1} ${esc(truncate(r.name, 22).toUpperCase())}</text>
      <text x="${left + Math.round(innerW * 0.62)}" y="${y}" font-family="${FONT_MONO}" font-size="${isStory ? 17 : 15}" fill="#52525B">${esc(truncate(r.language, 11).toUpperCase())}</text>
      <text x="${right}" y="${y}" text-anchor="end" font-family="${FONT_MONO}" font-size="${isStory ? 20 : 18}" font-weight="700" fill="#18181B">${fmtNum(r.commits)} CMT</text>`;
    })
    .join("");

  const langLines = langs
    .map((l, i) => {
      const y = yLangTitle + 42 + i * langGap;
      const blocks = Math.max(1, Math.round(l.percent / 5));
      const bar = "█".repeat(Math.min(18, blocks)) + "░".repeat(Math.max(0, 18 - blocks));
      return `
      <text x="${left}" y="${y}" font-family="${FONT_MONO}" font-size="${isStory ? 18 : 16}" font-weight="700" fill="#18181B">${esc(truncate(l.name, 14).toUpperCase())}</text>
      <text x="${left + 210}" y="${y}" font-family="${FONT_MONO}" font-size="${isStory ? 16 : 14}" fill="#3F3F46" letter-spacing="1">${bar}</text>
      <text x="${right}" y="${y}" text-anchor="end" font-family="${FONT_MONO}" font-size="${isStory ? 18 : 16}" font-weight="700" fill="#18181B">${String(l.percent).padStart(2, "0")}%</text>`;
    })
    .join("");

  const totalRowGap = isStory ? 38 : 30;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  ${receiptBackdrop(w, h)}

  <!-- Thermal Paper Roll -->
  <path d="${serratedPaperPath(px, py, paperW, paperH, 24, 14)}" fill="#FBFBF5" filter="url(#paperShadow)" />
  <path d="${serratedPaperPath(px, py, paperW, paperH, 24, 14)}" filter="url(#thermalGrain)" />

  <!-- Store Header -->
  <text x="${center}" y="${yHeader}" text-anchor="middle" font-family="${FONT_MONO}" font-size="${isStory ? 44 : 38}" font-weight="800" fill="#18181B" letter-spacing="5">GITHUB WRAP</text>
  <text x="${center}" y="${yHeader + 30}" text-anchor="middle" font-family="${FONT_MONO}" font-size="16" font-weight="600" fill="#52525B" letter-spacing="2">ANNUAL COMMIT RECEIPT // FISCAL YEAR ${year}</text>
  <text x="${center}" y="${yHeader + 54}" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" fill="#71717A">LOCAL-FIRST EDITION · TERMINAL #0${String(year).slice(-2)}</text>

  ${doubleRule(left, right, yMeta - 14)}

  <!-- Customer Metadata -->
  <text x="${left}" y="${yMeta + 18}" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#18181B">DEV:      @${esc(user.login)} (${esc(truncate(user.name, 20))})</text>
  <text x="${left}" y="${yMeta + 46}" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#18181B">CLASS:    ${esc(truncate(arch.title, 28).toUpperCase())}</text>
  <text x="${left}" y="${yMeta + 74}" font-family="${FONT_MONO}" font-size="15" fill="#52525B">AURA:     ${esc(truncate(arch.aura?.vibe || "High Velocity", 26).toUpperCase())} · PEAK ${esc(formatHour12(data.commits?.peakHour ?? 1))}</text>

  <!-- Rubber Stamp -->
  ${rubberStamp(right - 122, yMeta + 44, arch.percentileLabel || "VERIFIED SHIPPER", `${cal.longestStreak?.days || 0}D STREAK`, "#DC2626")}

  ${dashedLine(left, right, yReposTitle - 18)}

  <!-- Itemized Top Repositories -->
  <text x="${left}" y="${yReposTitle + 8}" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#71717A">QTY REPOSITORY</text>
  <text x="${left + Math.round(innerW * 0.62)}" y="${yReposTitle + 8}" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#71717A">STACK</text>
  <text x="${right}" y="${yReposTitle + 8}" text-anchor="end" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#71717A">AMT</text>
  ${dashedLine(left, right, yReposTitle + 20)}
  ${repoLines}

  ${dashedLine(left, right, yLangTitle - 16)}

  <!-- Language Breakdown -->
  <text x="${left}" y="${yLangTitle + 8}" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#71717A">LANGUAGE MIX</text>
  <text x="${right}" y="${yLangTitle + 8}" text-anchor="end" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#71717A">SHARE</text>
  ${langLines}

  ${dashedLine(left, right, yHeatTitle - 14)}

  <!-- Thermal Contribution Graph -->
  <text x="${left}" y="${yHeatTitle + 10}" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#71717A">52-WEEK ACTIVITY STRIP</text>
  <text x="${right}" y="${yHeatTitle + 10}" text-anchor="end" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#18181B">ACTIVE: ${cal.activeDays}d (${cal.activePercent}%)</text>
  ${renderHeatmap(cal.heatmapWeeks, { x: left, y: yHeatTitle + 24, width: innerW, height: heatH, palette: RECEIPT_HEATMAP, radius: 1, gap: 2.5 })}

  ${doubleRule(left, right, yTotals - 14)}

  <!-- Subtotal / Totals Block -->
  <text x="${left}" y="${yTotals + 20}" font-family="${FONT_MONO}" font-size="17" fill="#3F3F46">COMMITS AUTHORED</text>
  <text x="${right}" y="${yTotals + 20}" text-anchor="end" font-family="${FONT_MONO}" font-size="17" font-weight="700" fill="#18181B">${fmtNum(totals.commits)}</text>

  <text x="${left}" y="${yTotals + 20 + totalRowGap}" font-family="${FONT_MONO}" font-size="17" fill="#3F3F46">PULL REQUESTS / REVIEWS</text>
  <text x="${right}" y="${yTotals + 20 + totalRowGap}" text-anchor="end" font-family="${FONT_MONO}" font-size="17" font-weight="700" fill="#18181B">${fmtNum(totals.pullRequests)} / ${fmtNum(totals.prReviews)}</text>

  <text x="${left}" y="${yTotals + 20 + totalRowGap * 2}" font-family="${FONT_MONO}" font-size="17" fill="#3F3F46">LONGEST STREAK / BUSIEST DAY</text>
  <text x="${right}" y="${yTotals + 20 + totalRowGap * 2}" text-anchor="end" font-family="${FONT_MONO}" font-size="17" font-weight="700" fill="#18181B">${cal.longestStreak?.days || 0}d / ${fmtNum(cal.busiestDay?.count || 0)} (${esc(formatDateShort(cal.busiestDay?.date))})</text>

  ${dashedLine(left, right, yTotals + 32 + totalRowGap * 2 + 12)}

  <text x="${left}" y="${yTotals + 32 + totalRowGap * 3 + 22}" font-family="${FONT_MONO}" font-size="${isStory ? 30 : 26}" font-weight="800" fill="#18181B">TOTAL CONTRIBUTIONS</text>
  <text x="${right}" y="${yTotals + 32 + totalRowGap * 3 + 22}" text-anchor="end" font-family="${FONT_MONO}" font-size="${isStory ? 36 : 32}" font-weight="800" fill="#18181B">${fmtNum(totals.contributions)}</text>

  ${dashedLine(left, right, yNote - 24)}

  <!-- Haiku / Receipt Note -->
  <text x="${center}" y="${yNote + 2}" text-anchor="middle" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#18181B">${esc(truncate(persona.receiptNote || "THANK YOU FOR SHIPPING. NO REFUNDS ON TECH DEBT.", 54))}</text>
  <text x="${center}" y="${yNote + 28}" text-anchor="middle" font-family="${FONT_MONO}" font-size="13.5" fill="#52525B">"${esc((persona.haiku || []).join(" / "))}"</text>

  <!-- Barcode Footer -->
  ${renderBarcode(`RCPT-${year}-${user.login}-${totals.contributions}`, { x: center - 240, y: yBarcode, width: 480, height: 68, color: "#18181B" })}
  <text x="${center}" y="${yBarcode + 90}" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#52525B" letter-spacing="3">TXN-${year}-${esc(user.login.toUpperCase())} · GITHUB.COM/${esc(user.login.toUpperCase())}</text>
</svg>`;
}

function renderReceipt16x9(data, persona) {
  // Twin-Slip Studio Desk Spread: Left receipt = Itemized Repos & Languages; Right receipt = Heatmap, Eras, Totals & Barcode!
  const { w, h } = getDimensions("16x9"); // 1600 x 900
  const year = data.year;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topRepos = (data.topRepos || []).slice(0, 5);
  const langs = (data.languages || []).slice(0, 4);

  const slipW = 700;
  const slipH = 816;
  const lx = 72;
  const rx = 828;
  const py = 42;
  const pad = 48;

  const repoLines = topRepos
    .map((r, i) => {
      const y = 326 + i * 42;
      return `
      <text x="${lx + pad}" y="${y}" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#18181B">0${i + 1} ${esc(truncate(r.name, 20).toUpperCase())}</text>
      <text x="${lx + 425}" y="${y}" font-family="${FONT_MONO}" font-size="14" fill="#52525B">${esc(truncate(r.language, 10).toUpperCase())}</text>
      <text x="${lx + slipW - pad}" y="${y}" text-anchor="end" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#18181B">${fmtNum(r.commits)}</text>`;
    })
    .join("");

  const langLines = langs
    .map((l, i) => {
      const y = 602 + i * 36;
      const blocks = Math.max(1, Math.round(l.percent / 6));
      const bar = "█".repeat(Math.min(16, blocks)) + "░".repeat(Math.max(0, 16 - blocks));
      return `
      <text x="${lx + pad}" y="${y}" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#18181B">${esc(truncate(l.name, 12).toUpperCase())}</text>
      <text x="${lx + 210}" y="${y}" font-family="${FONT_MONO}" font-size="14" fill="#3F3F46">${bar}</text>
      <text x="${lx + slipW - pad}" y="${y}" text-anchor="end" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#18181B">${String(l.percent).padStart(2, "0")}%</text>`;
    })
    .join("");

  const eraLines = (persona.eras || [])
    .slice(0, 4)
    .map((e, i) => {
      const y = 316 + i * 38;
      return `
      <text x="${rx + pad}" y="${y}" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#18181B">${esc(e.quarter)}  ${esc(truncate(e.title, 26).toUpperCase())}</text>
      <text x="${rx + slipW - pad}" y="${y}" text-anchor="end" font-family="${FONT_MONO}" font-size="14" fill="#52525B">${esc(e.dominantLang.toUpperCase())}</text>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  ${receiptBackdrop(w, h)}

  <!-- Left Slip: Customer + Top Repos + Language Mix -->
  <path d="${serratedPaperPath(lx, py, slipW, slipH, 20, 12)}" fill="#FBFBF5" filter="url(#paperShadow)" />
  <text x="${lx + slipW / 2}" y="106" text-anchor="middle" font-family="${FONT_MONO}" font-size="32" font-weight="800" fill="#18181B" letter-spacing="4">GITHUB WRAP</text>
  <text x="${lx + slipW / 2}" y="132" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" fill="#52525B" letter-spacing="1.5">ITEMIZED CODE RECEIPT // ${year}</text>
  ${doubleRule(lx + pad, lx + slipW - pad, 150)}

  <text x="${lx + pad}" y="184" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#18181B">DEV:   @${esc(user.login)} (${esc(truncate(user.name, 14))})</text>
  <text x="${lx + pad}" y="210" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#18181B">CLASS: ${esc(truncate(arch.title, 22).toUpperCase())}</text>
  <text x="${lx + pad}" y="236" font-family="${FONT_MONO}" font-size="14" fill="#52525B">AURA:  ${esc(truncate(arch.aura?.vibe || "", 20).toUpperCase())}</text>
  ${rubberStamp(lx + slipW - 156, 204, arch.percentileLabel || "VERIFIED", `${year} EDITION`, "#DC2626")}
  ${dashedLine(lx + pad, lx + slipW - pad, 256)}

  <text x="${lx + pad}" y="282" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#71717A">TOP REPOSITORIES</text>
  <text x="${lx + slipW - pad}" y="282" text-anchor="end" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#71717A">CMTS</text>
  ${dashedLine(lx + pad, lx + slipW - pad, 294)}
  ${repoLines}

  ${dashedLine(lx + pad, lx + slipW - pad, 540)}
  <text x="${lx + pad}" y="566" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#71717A">LANGUAGE DNA</text>
  <text x="${lx + slipW - pad}" y="566" text-anchor="end" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#71717A">SHARE</text>
  ${langLines}

  ${dashedLine(lx + pad, lx + slipW - pad, 756)}
  <text x="${lx + slipW / 2}" y="792" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#18181B">${esc(truncate(persona.receiptNote || "", 48))}</text>
  <text x="${lx + slipW / 2}" y="818" text-anchor="middle" font-family="${FONT_MONO}" font-size="12" fill="#52525B">SLIP 1 OF 2 · GITHUB.COM/${esc(user.login.toUpperCase())}</text>

  <!-- Right Slip: Activity Strip + Quarterly Eras + Totals + Barcode -->
  <path d="${serratedPaperPath(rx, py, slipW, slipH, 20, 12)}" fill="#FBFBF5" filter="url(#paperShadow)" />
  <text x="${rx + pad}" y="106" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#71717A">52-WEEK ACTIVITY PULSE</text>
  <text x="${rx + slipW - pad}" y="106" text-anchor="end" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#18181B">${cal.activeDays}d (${cal.activePercent}%)</text>
  ${renderHeatmap(cal.heatmapWeeks, { x: rx + pad, y: 122, width: slipW - pad * 2, height: 112, palette: RECEIPT_HEATMAP, radius: 1, gap: 2 })}

  ${dashedLine(rx + pad, rx + slipW - pad, 254)}
  <text x="${rx + pad}" y="280" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#71717A">QUARTERLY CODING ERAS</text>
  ${eraLines}

  ${doubleRule(rx + pad, rx + slipW - pad, 468)}
  <text x="${rx + pad}" y="504" font-family="${FONT_MONO}" font-size="15" fill="#3F3F46">LONGEST STREAK</text>
  <text x="${rx + slipW - pad}" y="504" text-anchor="end" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#18181B">${cal.longestStreak?.days || 0} DAYS</text>
  <text x="${rx + pad}" y="534" font-family="${FONT_MONO}" font-size="15" fill="#3F3F46">PEAK HOUR / BUSIEST DAY</text>
  <text x="${rx + slipW - pad}" y="534" text-anchor="end" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#18181B">${esc(formatHour12(data.commits?.peakHour ?? 1))} / ${fmtNum(cal.busiestDay?.count || 0)}</text>
  <text x="${rx + pad}" y="564" font-family="${FONT_MONO}" font-size="15" fill="#3F3F46">PULL REQUESTS / REVIEWS</text>
  <text x="${rx + slipW - pad}" y="564" text-anchor="end" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#18181B">${fmtNum(totals.pullRequests)} / ${fmtNum(totals.prReviews)}</text>

  ${dashedLine(rx + pad, rx + slipW - pad, 584)}
  <text x="${rx + pad}" y="632" font-family="${FONT_MONO}" font-size="22" font-weight="800" fill="#18181B">TOTAL CONTRIBUTIONS</text>
  <text x="${rx + slipW - pad}" y="634" text-anchor="end" font-family="${FONT_MONO}" font-size="34" font-weight="800" fill="#18181B">${fmtNum(totals.contributions)}</text>

  ${dashedLine(rx + pad, rx + slipW - pad, 658)}
  <text x="${rx + slipW / 2}" y="688" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" fill="#52525B">"${esc((persona.haiku || []).join(" / "))}"</text>

  ${renderBarcode(`RCPT169-${year}-${user.login}`, { x: rx + slipW / 2 - 210, y: 710, width: 420, height: 64, color: "#18181B" })}
  <text x="${rx + slipW / 2}" y="796" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#52525B" letter-spacing="2.5">SLIP 2 OF 2 · TXN-${year}-${esc(user.login.toUpperCase())}</text>
</svg>`;
}

export function renderReceiptPoster(data, persona, ratio = "4x5") {
  if (ratio === "16x9") return renderReceipt16x9(data, persona);
  return renderReceiptSingle(data, persona, ratio);
}
