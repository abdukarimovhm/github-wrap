/**
 * Theme 2: Swiss Editorial Print (`swiss`)
 * International Typographic Style × Risograph Exhibition Poster.
 * Archival warm paper (#F4EFE6), matte ink (#141413), vermilion red (#E63B2E), cobalt blue (#1D3557).
 * Bespoke editorial layouts for 9x16, 4x5, and 16x9.
 */

import {
  esc,
  fmtNum,
  formatDateShort,
  formatHour12,
  getDimensions,
  renderAvatar,
  renderBarcode,
  renderHeatmap,
  truncate,
  wrapText,
} from "./shared.mjs";

const FONT_DISPLAY = "'Helvetica Neue', 'Space Grotesk', 'Arial', system-ui, sans-serif";
const FONT_MONO = "'JetBrains Mono', 'SF Mono', ui-monospace, Menlo, monospace";

const SWISS_HEATMAP = ["#E5DDD0", "#D1A99E", "#E67E66", "#E63B2E", "#141413"];

function swissPaperBg(w, h) {
  return `
  <defs>
    <filter id="paperGrain" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" result="noise" />
      <feColorMatrix type="saturate" values="0" in="noise" result="monoNoise" />
      <feComponentTransfer in="monoNoise" result="softNoise">
        <feFuncA type="table" tableValues="0 0.045" />
      </feComponentTransfer>
    </filter>
  </defs>
  <rect width="${w}" height="${h}" fill="#F4EFE6" />
  <rect width="${w}" height="${h}" filter="url(#paperGrain)" />
  <!-- Registration corner marks -->
  <g stroke="#141413" stroke-width="1.2" opacity="0.45">
    <line x1="28" y1="36" x2="44" y2="36" /><line x1="36" y1="28" x2="36" y2="44" />
    <line x1="${w - 44}" y1="36" x2="${w - 28}" y2="36" /><line x1="${w - 36}" y1="28" x2="${w - 36}" y2="44" />
    <line x1="28" y1="${h - 36}" x2="44" y2="${h - 36}" /><line x1="36" y1="${h - 44}" x2="36" y2="${h - 28}" />
    <line x1="${w - 44}" y1="${h - 36}" x2="${w - 28}" y2="${h - 36}" /><line x1="${w - 36}" y1="${h - 44}" x2="${w - 36}" y2="${h - 28}" />
  </g>
  `;
}

function renderSwissLangRows(languages, x, y, width, rowGap = 40, limit = 5) {
  const langs = (languages || []).slice(0, limit);
  const barMax = width - 220;
  return langs
    .map((l, i) => {
      const ry = y + i * rowGap;
      const bw = Math.max(8, (l.percent / 100) * barMax);
      const fill = i === 0 ? "#E63B2E" : i === 1 ? "#1D3557" : "#141413";
      return `
      <g>
        <text x="${x}" y="${ry}" font-family="${FONT_DISPLAY}" font-size="18" font-weight="700" fill="#141413">${esc(truncate(l.name, 14))}</text>
        <rect x="${x + 150}" y="${ry - 14}" width="${barMax}" height="14" fill="#E3DACB" />
        <rect x="${x + 150}" y="${ry - 14}" width="${bw.toFixed(1)}" height="14" fill="${fill}" />
        <text x="${x + width}" y="${ry}" text-anchor="end" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#141413">${String(l.percent).padStart(2, "0")}%</text>
      </g>`;
    })
    .join("");
}

function renderSwiss4x5(data, persona) {
  const { w, h } = getDimensions("4x5"); // 1200 x 1500
  const year = data.year;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topRepos = (data.topRepos || []).slice(0, 5);
  const taglineLines = wrapText(arch.tagline, 36, 2);

  const repoRows = topRepos
    .map((r, i) => {
      const ry = 958 + i * 48;
      return `
      <g>
        <text x="642" y="${ry}" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#E63B2E">0${i + 1}.</text>
        <text x="682" y="${ry}" font-family="${FONT_DISPLAY}" font-size="20" font-weight="800" fill="#141413">${esc(truncate(r.name, 22))}</text>
        <text x="990" y="${ry}" font-family="${FONT_MONO}" font-size="13" fill="#5C5850">${esc(truncate(r.language, 11))}</text>
        <text x="1136" y="${ry}" text-anchor="end" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#141413">${fmtNum(r.commits)}</text>
        <line x1="642" y1="${ry + 14}" x2="1136" y2="${ry + 14}" stroke="#D2C8B8" stroke-width="1" />
      </g>`;
    })
    .join("");

  const erasRows = (persona.eras || [])
    .slice(0, 4)
    .map((e, i) => {
      const ex = 64 + i * 274;
      return `
      <g>
        <text x="${ex}" y="1246" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#E63B2E">${esc(e.quarter)} // ${esc(e.months)}</text>
        <text x="${ex}" y="1274" font-family="${FONT_DISPLAY}" font-size="19" font-weight="800" fill="#141413">${esc(truncate(e.title, 22))}</text>
        <text x="${ex}" y="1298" font-family="${FONT_DISPLAY}" font-size="13.5" fill="#4A4740">${esc(truncate(e.vibe, 32))}</text>
        <text x="${ex}" y="1320" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#1D3557">${esc(e.dominantLang.toUpperCase())}</text>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  ${swissPaperBg(w, h)}

  <!-- Top Editorial Masthead -->
  <line x1="64" y1="68" x2="1136" y2="68" stroke="#141413" stroke-width="3" />
  <text x="64" y="102" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#141413" letter-spacing="2">EXHIBITION ARCHIVE // NO. ${year}</text>
  <text x="600" y="102" text-anchor="middle" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#E63B2E" letter-spacing="2">ANNUAL CODE MONOGRAPH</text>
  <text x="1136" y="102" text-anchor="end" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#141413">@${esc(user.login.toUpperCase())}</text>
  <line x1="64" y1="120" x2="1136" y2="120" stroke="#141413" stroke-width="1.2" />

  <!-- Giant Swiss Hero Grid -->
  <text x="60" y="294" font-family="${FONT_DISPLAY}" font-size="184" font-weight="900" fill="#141413" letter-spacing="-8">${fmtNum(totals.contributions)}</text>
  <rect x="64" y="320" width="224" height="32" fill="#E63B2E" />
  <text x="76" y="341" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#F4EFE6" letter-spacing="1.5">TOTAL CONTRIBUTIONS</text>
  <text x="308" y="342" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#141413">${cal.activeDays} ACTIVE DAYS (${cal.activePercent}%) · ${fmtNum(totals.pullRequests)} PRS · ${fmtNum(totals.prReviews)} REVIEWS</text>

  <!-- Right Top Identity Block -->
  <line x1="766" y1="120" x2="766" y2="372" stroke="#141413" stroke-width="1.2" />
  ${renderAvatar(user, { cx: 822, cy: 186, r: 36, ringColor: "#E63B2E", ringWidth: 3, bgColor: "#141413", textColor: "#F4EFE6", clipId: "swAv45" })}
  <text x="876" y="180" font-family="${FONT_DISPLAY}" font-size="${user.name.length > 15 ? 21 : 27}" font-weight="800" fill="#141413">${esc(truncate(user.name, 24))}</text>
  <text x="876" y="208" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#1D3557">@${esc(user.login)}</text>
  <rect x="790" y="244" width="346" height="40" fill="#141413" />
  <text x="963" y="270" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#F4EFE6" letter-spacing="1.4">${esc(truncate(arch.badge, 24))}</text>
  <text x="790" y="314" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#E63B2E">STANDING: ${esc(truncate(arch.percentileLabel, 22).toUpperCase())}</text>
  <text x="790" y="340" font-family="${FONT_MONO}" font-size="13" fill="#4A4740">AURA: ${esc(truncate(arch.aura?.vibe || "", 26).toUpperCase())}</text>

  <line x1="64" y1="372" x2="1136" y2="372" stroke="#141413" stroke-width="2" />

  <!-- Section 01: Archetype & Key KPIs -->
  <text x="64" y="406" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#E63B2E" letter-spacing="1.5">01 // ARCHETYPE CLASSIFICATION</text>
  <text x="64" y="472" font-family="${FONT_DISPLAY}" font-size="${arch.title.length > 19 ? 48 : 58}" font-weight="900" fill="#141413" letter-spacing="-1.8">${esc(truncate(arch.title, 25))}</text>
  <text x="64" y="514" font-family="${FONT_DISPLAY}" font-size="22" font-weight="500" fill="#3D3A34">${esc(taglineLines[0] || "")}</text>
  ${taglineLines[1] ? `<text x="64" y="544" font-family="${FONT_DISPLAY}" font-size="22" font-weight="500" fill="#3D3A34">${esc(taglineLines[1])}</text>` : ""}

  <!-- Right 3-stack Metric Table -->
  <line x1="766" y1="372" x2="766" y2="574" stroke="#141413" stroke-width="1.2" />
  <text x="790" y="406" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#5C5850">LONGEST STREAK</text>
  <text x="1136" y="410" text-anchor="end" font-family="${FONT_DISPLAY}" font-size="34" font-weight="900" fill="#E63B2E">${cal.longestStreak?.days || 0} DAYS</text>
  <line x1="790" y1="430" x2="1136" y2="430" stroke="#D2C8B8" stroke-width="1" />

  <text x="790" y="472" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#5C5850">PEAK CODING HOUR</text>
  <text x="1136" y="476" text-anchor="end" font-family="${FONT_DISPLAY}" font-size="34" font-weight="900" fill="#1D3557">${esc(formatHour12(data.commits?.peakHour ?? 1))}</text>
  <line x1="790" y1="496" x2="1136" y2="496" stroke="#D2C8B8" stroke-width="1" />

  <text x="790" y="538" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#5C5850">BUSIEST DAY (${esc(formatDateShort(cal.busiestDay?.date))})</text>
  <text x="1136" y="542" text-anchor="end" font-family="${FONT_DISPLAY}" font-size="34" font-weight="900" fill="#141413">${fmtNum(cal.busiestDay?.count || 0)}</text>

  <line x1="64" y1="574" x2="1136" y2="574" stroke="#141413" stroke-width="1.5" />

  <!-- Section 02: 52-Week Activity Matrix -->
  <text x="64" y="608" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#E63B2E" letter-spacing="1.5">02 // 52-WEEK CONTRIBUTION MATRIX</text>
  <text x="1136" y="608" text-anchor="end" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#141413">PEAK MONTH: ${esc((cal.busiestMonth?.label || "AUG").toUpperCase())} (${fmtNum(cal.busiestMonth?.count || 0)}) · WEEKEND: ${cal.weekendPercent || 0}%</text>
  ${renderHeatmap(cal.heatmapWeeks, { x: 64, y: 630, width: 1072, height: 152, palette: SWISS_HEATMAP, radius: 1, gap: 4 })}

  <line x1="64" y1="806" x2="1136" y2="806" stroke="#141413" stroke-width="1.5" />

  <!-- Section 03 & 04: Two-column Languages + Top Repositories -->
  <text x="64" y="840" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#E63B2E" letter-spacing="1.5">03 // LANGUAGE DISTRIBUTION</text>
  ${renderSwissLangRows(data.languages, 64, 892, 518, 44, 5)}

  <!-- Commit Note box under Languages -->
  <rect x="64" y="1104" width="518" height="72" fill="#EAE2D3" stroke="#141413" stroke-width="1" />
  <text x="82" y="1130" font-family="${FONT_MONO}" font-size="11.5" font-weight="700" fill="#E63B2E">EDITORIAL NOTE // COMMIT STYLE</text>
  <text x="82" y="1156" font-family="${FONT_DISPLAY}" font-size="15" font-weight="600" fill="#141413">${esc(truncate(persona.commitRoast || "", 56))}</text>

  <line x1="612" y1="806" x2="612" y2="1202" stroke="#141413" stroke-width="1.2" />
  <text x="642" y="840" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#1D3557" letter-spacing="1.5">04 // TOP REPOSITORIES (BY COMMITS)</text>
  <text x="642" y="906" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#7A7469">IDX</text>
  <text x="682" y="906" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#7A7469">REPOSITORY</text>
  <text x="990" y="906" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#7A7469">STACK</text>
  <text x="1136" y="906" text-anchor="end" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#7A7469">COMMITS</text>
  <line x1="642" y1="918" x2="1136" y2="918" stroke="#141413" stroke-width="1.5" />
  ${repoRows}

  <line x1="64" y1="1202" x2="1136" y2="1202" stroke="#141413" stroke-width="1.5" />

  <!-- Section 05: Seasonal Eras -->
  ${erasRows}

  <!-- Museum Colophon Footer -->
  <line x1="64" y1="1352" x2="1136" y2="1352" stroke="#141413" stroke-width="2.5" />
  <text x="64" y="1386" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#E63B2E">YEAR HAIKU</text>
  <text x="64" y="1410" font-family="${FONT_DISPLAY}" font-size="16" font-style="italic" font-weight="600" fill="#141413">${esc((persona.haiku || []).join(" / "))}</text>
  <text x="64" y="1442" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#5C5850">GITHUB.COM/${esc(user.login.toUpperCase())} · PRINTED VIA GITHUB-WRAP (${year})</text>
  ${renderBarcode(`SWISS-${year}-${user.login}`, { x: 924, y: 1372, width: 212, height: 52, color: "#141413" })}
  <text x="1030" y="1442" text-anchor="middle" font-family="${FONT_MONO}" font-size="11" font-weight="700" fill="#141413">CAT. ${year}-${esc(user.login.slice(0, 6).toUpperCase())}</text>
</svg>`;
}

function renderSwiss9x16(data, persona) {
  const { w, h } = getDimensions("9x16"); // 1080 x 1920
  const year = data.year;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topRepos = (data.topRepos || []).slice(0, 5);
  const taglineLines = wrapText(arch.tagline, 42, 2);

  const repoRows = topRepos
    .map((r, i) => {
      const ry = 1272 + i * 50;
      return `
      <g>
        <text x="64" y="${ry}" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#E63B2E">0${i + 1}.</text>
        <text x="114" y="${ry}" font-family="${FONT_DISPLAY}" font-size="23" font-weight="800" fill="#141413">${esc(truncate(r.name, 26))}</text>
        <text x="720" y="${ry}" font-family="${FONT_MONO}" font-size="15" fill="#5C5850">${esc(r.language)}</text>
        <text x="1016" y="${ry}" text-anchor="end" font-family="${FONT_MONO}" font-size="19" font-weight="800" fill="#141413">${fmtNum(r.commits)} cmts</text>
        <line x1="64" y1="${ry + 16}" x2="1016" y2="${ry + 16}" stroke="#D2C8B8" stroke-width="1" />
      </g>`;
    })
    .join("");

  const erasGrid = (persona.eras || [])
    .slice(0, 4)
    .map((e, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const ex = 64 + col * 490;
      const ey = 1568 + row * 98;
      return `
      <g>
        <text x="${ex}" y="${ey}" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#E63B2E">${esc(e.quarter)} // ${esc(e.months)} · ${esc(e.dominantLang.toUpperCase())}</text>
        <text x="${ex}" y="${ey + 28}" font-family="${FONT_DISPLAY}" font-size="22" font-weight="800" fill="#141413">${esc(truncate(e.title, 26))}</text>
        <text x="${ex}" y="${ey + 54}" font-family="${FONT_DISPLAY}" font-size="15" fill="#4A4740">${esc(truncate(e.vibe, 44))}</text>
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  ${swissPaperBg(w, h)}

  <!-- Masthead -->
  <line x1="64" y1="68" x2="1016" y2="68" stroke="#141413" stroke-width="3" />
  <text x="64" y="102" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#141413" letter-spacing="2">EXHIBITION // ${year}</text>
  <text x="1016" y="102" text-anchor="end" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#E63B2E">@${esc(user.login.toUpperCase())}</text>
  <line x1="64" y1="120" x2="1016" y2="120" stroke="#141413" stroke-width="1.2" />

  <!-- Profile Bar -->
  ${renderAvatar(user, { cx: 108, cy: 184, r: 40, ringColor: "#E63B2E", ringWidth: 3, bgColor: "#141413", textColor: "#F4EFE6", clipId: "swAv916" })}
  <text x="170" y="178" font-family="${FONT_DISPLAY}" font-size="34" font-weight="800" fill="#141413">${esc(truncate(user.name, 22))}</text>
  <text x="170" y="210" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="#1D3557">@${esc(user.login)} · ${esc(truncate(arch.percentileLabel, 22))}</text>
  <rect x="700" y="156" width="316" height="44" fill="#141413" />
  <text x="858" y="184" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#F4EFE6">${esc(truncate(arch.badge, 24))}</text>

  <line x1="64" y1="248" x2="1016" y2="248" stroke="#141413" stroke-width="1.5" />

  <!-- Giant Contributions Monument -->
  <text x="60" y="428" font-family="${FONT_DISPLAY}" font-size="196" font-weight="900" fill="#141413" letter-spacing="-9">${fmtNum(totals.contributions)}</text>
  <rect x="64" y="454" width="244" height="34" fill="#E63B2E" />
  <text x="78" y="477" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="#F4EFE6" letter-spacing="1.5">TOTAL CONTRIBUTIONS</text>
  <text x="328" y="477" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#141413">${cal.activeDays} ACTIVE DAYS (${cal.activePercent}%) · ${fmtNum(totals.pullRequests)} PRS</text>

  <line x1="64" y1="514" x2="1016" y2="514" stroke="#141413" stroke-width="2" />

  <!-- 01 Archetype -->
  <text x="64" y="548" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#E63B2E" letter-spacing="1.5">01 // ARCHETYPE CLASSIFICATION</text>
  <text x="64" y="618" font-family="${FONT_DISPLAY}" font-size="62" font-weight="900" fill="#141413" letter-spacing="-2">${esc(truncate(arch.title, 22))}</text>
  <text x="64" y="658" font-family="${FONT_DISPLAY}" font-size="24" font-weight="500" fill="#3D3A34">${esc(taglineLines[0] || "")}</text>
  ${taglineLines[1] ? `<text x="64" y="690" font-family="${FONT_DISPLAY}" font-size="24" font-weight="500" fill="#3D3A34">${esc(taglineLines[1])}</text>` : ""}

  <!-- 3 KPI Columns -->
  <line x1="64" y1="718" x2="1016" y2="718" stroke="#141413" stroke-width="1.2" />
  <text x="64" y="750" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#5C5850">LONGEST STREAK</text>
  <text x="64" y="798" font-family="${FONT_DISPLAY}" font-size="46" font-weight="900" fill="#E63B2E">${cal.longestStreak?.days || 0} DAYS</text>

  <line x1="382" y1="718" x2="382" y2="824" stroke="#141413" stroke-width="1.2" />
  <text x="408" y="750" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#5C5850">PEAK HOUR</text>
  <text x="408" y="798" font-family="${FONT_DISPLAY}" font-size="46" font-weight="900" fill="#1D3557">${esc(formatHour12(data.commits?.peakHour ?? 1))}</text>

  <line x1="700" y1="718" x2="700" y2="824" stroke="#141413" stroke-width="1.2" />
  <text x="726" y="750" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#5C5850">BUSIEST DAY</text>
  <text x="726" y="798" font-family="${FONT_DISPLAY}" font-size="46" font-weight="900" fill="#141413">${fmtNum(cal.busiestDay?.count || 0)} <tspan font-size="20" fill="#5C5850">${esc(formatDateShort(cal.busiestDay?.date))}</tspan></text>

  <line x1="64" y1="824" x2="1016" y2="824" stroke="#141413" stroke-width="1.5" />

  <!-- 02 Heatmap -->
  <text x="64" y="858" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#E63B2E" letter-spacing="1.5">02 // 52-WEEK CONTRIBUTION MATRIX</text>
  ${renderHeatmap(cal.heatmapWeeks, { x: 64, y: 878, width: 952, height: 112, palette: SWISS_HEATMAP, radius: 1, gap: 3.5 })}

  <line x1="64" y1="1010" x2="1016" y2="1010" stroke="#141413" stroke-width="1.5" />

  <!-- 03 Languages -->
  <text x="64" y="1044" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#1D3557" letter-spacing="1.5">03 // LANGUAGE DISTRIBUTION</text>
  ${renderSwissLangRows(data.languages, 64, 1084, 952, 34, 4)}

  <line x1="64" y1="1208" x2="1016" y2="1208" stroke="#141413" stroke-width="1.5" />

  <!-- 04 Top Repos -->
  <text x="64" y="1238" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#E63B2E" letter-spacing="1.5">04 // TOP REPOSITORIES</text>
  ${repoRows}

  <line x1="64" y1="1526" x2="1016" y2="1526" stroke="#141413" stroke-width="1.5" />

  <!-- 05 Eras -->
  ${erasGrid}

  <!-- Colophon Footer -->
  <line x1="64" y1="1768" x2="1016" y2="1768" stroke="#141413" stroke-width="3" />
  <text x="64" y="1806" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#E63B2E">YEAR HAIKU</text>
  <text x="64" y="1834" font-family="${FONT_DISPLAY}" font-size="18" font-style="italic" font-weight="600" fill="#141413">${esc((persona.haiku || []).join(" / "))}</text>
  <text x="64" y="1868" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#5C5850">GITHUB.COM/${esc(user.login.toUpperCase())} · GITHUB-WRAP</text>
  ${renderBarcode(`SWISS916-${year}-${user.login}`, { x: 804, y: 1790, width: 212, height: 60, color: "#141413" })}
</svg>`;
}

function renderSwiss16x9(data, persona) {
  const { w, h } = getDimensions("16x9"); // 1600 x 900
  const year = data.year;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topRepos = (data.topRepos || []).slice(0, 4);

  const repoRows = topRepos
    .map((r, i) => {
      const ry = 556 + i * 50;
      return `
      <g>
        <text x="860" y="${ry}" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#E63B2E">0${i + 1}.</text>
        <text x="898" y="${ry}" font-family="${FONT_DISPLAY}" font-size="21" font-weight="800" fill="#141413">${esc(truncate(r.name, 22))}</text>
        <text x="1310" y="${ry}" font-family="${FONT_MONO}" font-size="13" fill="#5C5850">${esc(r.language)}</text>
        <text x="1540" y="${ry}" text-anchor="end" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="#141413">${fmtNum(r.commits)}</text>
        <line x1="860" y1="${ry + 15}" x2="1540" y2="${ry + 15}" stroke="#D2C8B8" stroke-width="1" />
      </g>`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  ${swissPaperBg(w, h)}

  <!-- Top Bar -->
  <line x1="56" y1="54" x2="1544" y2="54" stroke="#141413" stroke-width="3" />
  <text x="56" y="84" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#141413" letter-spacing="2">EXHIBITION ARCHIVE // NO. ${year}</text>
  <text x="800" y="84" text-anchor="middle" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#E63B2E" letter-spacing="2">ANNUAL CODE MONOGRAPH</text>
  <text x="1544" y="84" text-anchor="end" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#141413">@${esc(user.login.toUpperCase())}</text>
  <line x1="56" y1="100" x2="1544" y2="100" stroke="#141413" stroke-width="1.2" />

  <!-- Left Half: Identity + Giant Number + Archetype + Heatmap -->
  ${renderAvatar(user, { cx: 96, cy: 158, r: 34, ringColor: "#E63B2E", ringWidth: 3, bgColor: "#141413", textColor: "#F4EFE6", clipId: "swAv169" })}
  <text x="148" y="152" font-family="${FONT_DISPLAY}" font-size="30" font-weight="800" fill="#141413">${esc(truncate(user.name, 22))}</text>
  <text x="148" y="180" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#1D3557">@${esc(user.login)} · ${esc(truncate(arch.percentileLabel, 22))}</text>
  <rect x="526" y="136" width="276" height="38" fill="#141413" />
  <text x="664" y="160" text-anchor="middle" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#F4EFE6">${esc(truncate(arch.badge, 24))}</text>

  <text x="52" y="346" font-family="${FONT_DISPLAY}" font-size="168" font-weight="900" fill="#141413" letter-spacing="-7">${fmtNum(totals.contributions)}</text>
  <rect x="56" y="366" width="218" height="30" fill="#E63B2E" />
  <text x="68" y="386" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#F4EFE6">TOTAL CONTRIBUTIONS</text>
  <text x="290" y="386" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="#141413">${cal.activeDays} DAYS (${cal.activePercent}%) · ${fmtNum(totals.pullRequests)} PRS</text>

  <line x1="56" y1="418" x2="804" y2="418" stroke="#141413" stroke-width="1.5" />
  <text x="56" y="448" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#E63B2E">01 // DEVELOPER ARCHETYPE</text>
  <text x="56" y="502" font-family="${FONT_DISPLAY}" font-size="48" font-weight="900" fill="#141413" letter-spacing="-1.5">${esc(truncate(arch.title, 24))}</text>
  <text x="56" y="536" font-family="${FONT_DISPLAY}" font-size="18.5" fill="#3D3A34">${esc(truncate(arch.tagline, 72))}</text>

  <line x1="56" y1="566" x2="804" y2="566" stroke="#141413" stroke-width="1.5" />
  <text x="56" y="596" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#E63B2E">02 // 52-WEEK CONTRIBUTION MATRIX</text>
  ${renderHeatmap(cal.heatmapWeeks, { x: 56, y: 616, width: 748, height: 154, palette: SWISS_HEATMAP, radius: 1, gap: 3 })}

  <!-- Center Vertical Divider -->
  <line x1="832" y1="100" x2="832" y2="796" stroke="#141413" stroke-width="1.5" />

  <!-- Right Half: 3 KPIs + Languages + Top Repos -->
  <text x="860" y="138" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#5C5850">LONGEST STREAK</text>
  <text x="860" y="182" font-family="${FONT_DISPLAY}" font-size="40" font-weight="900" fill="#E63B2E">${cal.longestStreak?.days || 0} DAYS</text>

  <text x="1100" y="138" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#5C5850">PEAK HOUR</text>
  <text x="1100" y="182" font-family="${FONT_DISPLAY}" font-size="40" font-weight="900" fill="#1D3557">${esc(formatHour12(data.commits?.peakHour ?? 1))}</text>

  <text x="1336" y="138" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#5C5850">BUSIEST DAY</text>
  <text x="1336" y="182" font-family="${FONT_DISPLAY}" font-size="40" font-weight="900" fill="#141413">${fmtNum(cal.busiestDay?.count || 0)} <tspan font-size="18" fill="#5C5850">${esc(formatDateShort(cal.busiestDay?.date))}</tspan></text>

  <line x1="860" y1="208" x2="1540" y2="208" stroke="#141413" stroke-width="1.5" />
  <text x="860" y="238" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#1D3557">03 // LANGUAGE DISTRIBUTION</text>
  ${renderSwissLangRows(data.languages, 860, 282, 680, 42, 4)}

  <line x1="860" y1="454" x2="1540" y2="454" stroke="#141413" stroke-width="1.5" />
  <text x="860" y="484" font-family="${FONT_MONO}" font-size="12" font-weight="700" fill="#E63B2E">04 // TOP REPOSITORIES</text>
  <line x1="860" y1="516" x2="1540" y2="516" stroke="#141413" stroke-width="1.2" />
  ${repoRows}

  <!-- Bottom Colophon -->
  <line x1="56" y1="796" x2="1544" y2="796" stroke="#141413" stroke-width="2.5" />
  <text x="56" y="832" font-family="${FONT_DISPLAY}" font-size="17" font-style="italic" font-weight="600" fill="#141413">${esc((persona.haiku || []).join(" / "))}</text>
  <text x="56" y="862" font-family="${FONT_MONO}" font-size="13" font-weight="700" fill="#5C5850">GITHUB.COM/${esc(user.login.toUpperCase())} · PRINTED VIA GITHUB-WRAP (${year})</text>
  ${renderBarcode(`SWISS169-${year}-${user.login}`, { x: 1320, y: 812, width: 224, height: 50, color: "#141413" })}
</svg>`;
}

export function renderSwissPoster(data, persona, ratio = "4x5") {
  if (ratio === "9x16") return renderSwiss9x16(data, persona);
  if (ratio === "16x9") return renderSwiss16x9(data, persona);
  return renderSwiss4x5(data, persona);
}
