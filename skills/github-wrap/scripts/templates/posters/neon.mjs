/**
 * Theme 2: Headline Ink × Lime (`neon`)
 * Bold editorial statement poster inspired by high-impact Spotify/Git Wrapped Headline cards:
 * Massive "This year I shipped [2,184] contributions." hero + alternating solid neon accent tiles
 * and crisp bordered dark tiles + glowing heatmap + AI Archetype & Eras.
 *
 * Supports colorways: "lime" (Ink × Lime) | "pink" (Ink × Hot Pink) | "cyan" (Ink × Electric Cyan)
 */

import {
  esc,
  fmtNum,
  formatDateShort,
  formatHour12,
  getDimensions,
  renderAvatar,
  renderHeatmap,
  truncate,
} from "./shared.mjs";

const FONT_BLACK = "'Archivo Black', 'Space Grotesk', 'Helvetica Neue', 'Arial Black', system-ui, sans-serif";
const FONT_DISPLAY = "'Space Grotesk', 'Helvetica Neue', system-ui, sans-serif";
const FONT_MONO = "'JetBrains Mono', 'SF Mono', ui-monospace, Menlo, monospace";

const COLORWAYS = {
  lime: {
    bg: "#0A0A0D",
    accent: "#C8FF2E",
    accentInk: "#0A0A0D",
    border: "#C8FF2E",
    heatmap: ["#161A10", "#384E14", "#669118", "#97D61E", "#C8FF2E"],
  },
  pink: {
    bg: "#0B090E",
    accent: "#FF45A8",
    accentInk: "#0B090E",
    border: "#FF45A8",
    heatmap: ["#1E121A", "#571A3C", "#962462", "#D9328A", "#FF5BB4"],
  },
  cyan: {
    bg: "#070B10",
    accent: "#00F5D4",
    accentInk: "#070B10",
    border: "#00F5D4",
    heatmap: ["#0E1C20", "#114A4D", "#127D7B", "#0BB6A8", "#00F5D4"],
  },
};

function renderHeadline4x5(data, persona, colorway = "lime") {
  const { w, h } = getDimensions("4x5"); // 1200 x 1500
  const c = COLORWAYS[colorway] || COLORWAYS.lime;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topLang = data.languages?.[0]?.name || "Code";
  const otherLangs = (data.languages || []).slice(1, 5).map((l) => l.name.toUpperCase()).join(" · ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${c.bg}" />

  <!-- Minimal Top Header -->
  ${renderAvatar(user, { cx: 92, cy: 84, r: 28, ringColor: c.accent, ringWidth: 3, clipId: "hlAv45" })}
  <text x="138" y="92" font-family="${FONT_MONO}" font-size="22" font-weight="700" fill="#FFFFFF">@${esc(user.login)}</text>
  <text x="1136" y="92" text-anchor="end" font-family="${FONT_MONO}" font-size="22" font-weight="800" fill="${c.accent}">${data.year}</text>

  <!-- Monumental Headline Statement -->
  <text x="64" y="184" font-family="${FONT_DISPLAY}" font-size="42" font-weight="800" fill="#FFFFFF" letter-spacing="-1">This year I shipped</text>
  <text x="58" y="362" font-family="${FONT_BLACK}" font-size="192" font-weight="900" fill="${c.accent}" letter-spacing="-8">${fmtNum(totals.contributions)}</text>
  <text x="64" y="432" font-family="${FONT_BLACK}" font-size="50" font-weight="900" fill="#FFFFFF" letter-spacing="-1.5">contributions. ${esc(truncate(arch.percentileLabel, 22))}.</text>
  <text x="64" y="476" font-family="${FONT_MONO}" font-size="20" font-weight="700" fill="#9A9AB0">${cal.activeDays} active days (${cal.activePercent}%) · ${fmtNum(totals.pullRequests)} PRs · ${fmtNum(totals.prReviews)} reviews</text>

  <!-- 2x3 Alternating Solid Accent / Crisp Outlined Stat Grid -->
  <!-- Row 1 -->
  <rect x="64" y="518" width="522" height="176" rx="28" fill="${c.accent}" />
  <text x="98" y="562" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accentInk}" opacity="0.72" letter-spacing="2">LONGEST STREAK</text>
  <text x="98" y="654" font-family="${FONT_BLACK}" font-size="78" font-weight="900" fill="${c.accentInk}" letter-spacing="-3">${cal.longestStreak?.days || 0} days</text>

  <rect x="614" y="518" width="522" height="176" rx="28" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="648" y="562" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accent}" letter-spacing="2">PEAK CODING HOUR</text>
  <text x="648" y="654" font-family="${FONT_BLACK}" font-size="78" font-weight="900" fill="#FFFFFF" letter-spacing="-3">${esc(formatHour12(data.commits?.peakHour ?? 1))}</text>
  <text x="1102" y="650" text-anchor="end" font-family="${FONT_MONO}" font-size="20" font-weight="700" fill="${c.accent}">${esc(truncate(data.commits?.chronotype || "Night Owl", 14))}</text>

  <!-- Row 2 -->
  <rect x="64" y="718" width="522" height="176" rx="28" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="98" y="762" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accent}" letter-spacing="2">BEST MONTH</text>
  <text x="98" y="854" font-family="${FONT_BLACK}" font-size="74" font-weight="900" fill="#FFFFFF" letter-spacing="-2">${esc(cal.busiestMonth?.label || "Aug")}</text>
  <text x="552" y="850" text-anchor="end" font-family="${FONT_MONO}" font-size="20" font-weight="700" fill="#9A9AB0">${fmtNum(cal.busiestMonth?.count || 0)} total</text>

  <rect x="614" y="718" width="522" height="176" rx="28" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="648" y="762" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accent}" letter-spacing="2">BUSIEST DAY</text>
  <text x="648" y="854" font-family="${FONT_BLACK}" font-size="74" font-weight="900" fill="#FFFFFF" letter-spacing="-2">${fmtNum(cal.busiestDay?.count || 0)}</text>
  <text x="1102" y="850" text-anchor="end" font-family="${FONT_MONO}" font-size="22" font-weight="700" fill="${c.accent}">${esc(formatDateShort(cal.busiestDay?.date))}</text>

  <!-- Row 3 -->
  <rect x="64" y="918" width="522" height="176" rx="28" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="98" y="962" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accent}" letter-spacing="2">TOP LANGUAGE</text>
  <text x="98" y="1050" font-family="${FONT_BLACK}" font-size="${topLang.length > 13 ? 38 : topLang.length > 9 ? 50 : 66}" font-weight="900" fill="#FFFFFF" letter-spacing="-1.5">${esc(truncate(topLang, 17))}</text>
  <text x="552" y="1050" text-anchor="end" font-family="${FONT_MONO}" font-size="22" font-weight="800" fill="${c.accent}">${data.languages?.[0]?.percent || 100}%</text>

  <rect x="614" y="918" width="522" height="176" rx="28" fill="${c.accent}" />
  <text x="648" y="962" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accentInk}" opacity="0.72" letter-spacing="2">ARCHETYPE</text>
  <text x="648" y="1034" font-family="${FONT_BLACK}" font-size="${arch.title.length > 18 ? 34 : 42}" font-weight="900" fill="${c.accentInk}" letter-spacing="-1">${esc(truncate(arch.title, 24))}</text>
  <text x="648" y="1072" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="${c.accentInk}" opacity="0.8">${esc(truncate(arch.aura?.vibe || "", 28))}</text>

  <!-- Secondary Languages Line -->
  <text x="64" y="1142" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#8C8CA4" letter-spacing="1.5">ALSO SHIPPED: ${esc(otherLangs || "MULTI-STACK")} · TOP REPO: ${esc(truncate(data.topRepos?.[0]?.name || "", 20).toUpperCase())}</text>

  <!-- Glowing Heatmap -->
  ${renderHeatmap(cal.heatmapWeeks, { x: 64, y: 1170, width: 1072, height: 212, palette: c.heatmap, radius: 4, gap: 4 })}

  <!-- Footer -->
  <rect x="64" y="1426" width="16" height="16" rx="4" fill="${c.accent}" />
  <text x="92" y="1440" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="#FFFFFF">github.com/${esc(user.login)}</text>
  <text x="1136" y="1440" text-anchor="end" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="${c.accent}">GITHUB WRAP ${data.year}</text>
</svg>`;
}

function renderHeadline9x16(data, persona, colorway = "lime") {
  const { w, h } = getDimensions("9x16"); // 1080 x 1920
  const c = COLORWAYS[colorway] || COLORWAYS.lime;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topLang = data.languages?.[0]?.name || "Code";
  const otherLangs = (data.languages || []).slice(1, 5).map((l) => l.name.toUpperCase()).join(" · ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${c.bg}" />

  ${renderAvatar(user, { cx: 88, cy: 96, r: 30, ringColor: c.accent, ringWidth: 3, clipId: "hlAv916" })}
  <text x="136" y="105" font-family="${FONT_MONO}" font-size="24" font-weight="700" fill="#FFFFFF">@${esc(user.login)}</text>
  <text x="1024" y="105" text-anchor="end" font-family="${FONT_MONO}" font-size="24" font-weight="800" fill="${c.accent}">${data.year}</text>

  <!-- Monumental Headline -->
  <text x="56" y="218" font-family="${FONT_DISPLAY}" font-size="48" font-weight="800" fill="#FFFFFF" letter-spacing="-1">This year I shipped</text>
  <text x="50" y="410" font-family="${FONT_BLACK}" font-size="206" font-weight="900" fill="${c.accent}" letter-spacing="-9">${fmtNum(totals.contributions)}</text>
  <text x="56" y="488" font-family="${FONT_BLACK}" font-size="56" font-weight="900" fill="#FFFFFF" letter-spacing="-2">contributions.</text>
  <text x="56" y="550" font-family="${FONT_BLACK}" font-size="48" font-weight="900" fill="#FFFFFF" letter-spacing="-1.5">${esc(truncate(arch.percentileLabel, 24))}.</text>

  <!-- 2x3 Alternating Stat Grid -->
  <rect x="56" y="608" width="468" height="214" rx="30" fill="${c.accent}" />
  <text x="88" y="656" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accentInk}" opacity="0.72" letter-spacing="2">STREAK</text>
  <text x="88" y="766" font-family="${FONT_BLACK}" font-size="84" font-weight="900" fill="${c.accentInk}" letter-spacing="-3">${cal.longestStreak?.days || 0}d</text>
  <text x="88" y="800" font-family="${FONT_MONO}" font-size="17" font-weight="700" fill="${c.accentInk}" opacity="0.78">longest streak</text>

  <rect x="556" y="608" width="468" height="214" rx="30" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="588" y="656" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accent}" letter-spacing="2">PEAK HOUR</text>
  <text x="588" y="766" font-family="${FONT_BLACK}" font-size="80" font-weight="900" fill="#FFFFFF" letter-spacing="-3">${esc(formatHour12(data.commits?.peakHour ?? 1))}</text>
  <text x="588" y="800" font-family="${FONT_MONO}" font-size="17" font-weight="700" fill="${c.accent}">${esc(truncate(data.commits?.chronotype || "Night Owl", 18))}</text>

  <rect x="56" y="848" width="468" height="214" rx="30" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="88" y="896" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accent}" letter-spacing="2">BEST MONTH</text>
  <text x="88" y="1004" font-family="${FONT_BLACK}" font-size="76" font-weight="900" fill="#FFFFFF" letter-spacing="-2">${esc(cal.busiestMonth?.label || "Aug")}</text>
  <text x="88" y="1038" font-family="${FONT_MONO}" font-size="17" font-weight="700" fill="#9A9AB0">${fmtNum(cal.busiestMonth?.count || 0)} contributions</text>

  <rect x="556" y="848" width="468" height="214" rx="30" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="588" y="896" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accent}" letter-spacing="2">BUSIEST DAY</text>
  <text x="588" y="1004" font-family="${FONT_BLACK}" font-size="78" font-weight="900" fill="#FFFFFF" letter-spacing="-2">${fmtNum(cal.busiestDay?.count || 0)}</text>
  <text x="588" y="1038" font-family="${FONT_MONO}" font-size="17" font-weight="700" fill="${c.accent}">${esc(formatDateShort(cal.busiestDay?.date))}</text>

  <rect x="56" y="1088" width="468" height="214" rx="30" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="88" y="1136" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accent}" letter-spacing="2">TOP LANGUAGE</text>
  <text x="88" y="1244" font-family="${FONT_BLACK}" font-size="64" font-weight="900" fill="#FFFFFF" letter-spacing="-2">${esc(truncate(topLang, 11))}</text>
  <text x="88" y="1278" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="${c.accent}">${data.languages?.[0]?.percent || 100}% share</text>

  <rect x="556" y="1088" width="468" height="214" rx="30" fill="${c.accent}" />
  <text x="588" y="1136" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${c.accentInk}" opacity="0.72" letter-spacing="2">POWER LEVEL</text>
  <text x="588" y="1220" font-family="${FONT_BLACK}" font-size="40" font-weight="900" fill="${c.accentInk}" letter-spacing="-1">${esc(truncate(arch.title, 20))}</text>
  <text x="588" y="1268" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="${c.accentInk}" opacity="0.82">${esc(truncate(arch.aura?.vibe || "", 24))}</text>

  <!-- Commit Roast Quote -->
  <text x="56" y="1364" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#9A9AB0">ALSO: ${esc(otherLangs || "POLYGLOT")}</text>
  <rect x="56" y="1392" width="968" height="106" rx="22" fill="#14141B" stroke="#262632" stroke-width="1.5" />
  <text x="84" y="1430" font-family="${FONT_MONO}" font-size="13" font-weight="800" fill="${c.accent}" letter-spacing="1.5">COMMIT CONFESSION</text>
  <text x="84" y="1466" font-family="${FONT_DISPLAY}" font-size="21" font-weight="600" fill="#FFFFFF">${esc(truncate(persona.commitRoast || "", 62))}</text>

  <!-- Heatmap -->
  ${renderHeatmap(cal.heatmapWeeks, { x: 56, y: 1534, width: 968, height: 244, palette: c.heatmap, radius: 4, gap: 4 })}

  <!-- Footer -->
  <rect x="56" y="1844" width="18" height="18" rx="4" fill="${c.accent}" />
  <text x="88" y="1860" font-family="${FONT_MONO}" font-size="20" font-weight="800" fill="#FFFFFF">github.com/${esc(user.login)}</text>
  <text x="1024" y="1860" text-anchor="end" font-family="${FONT_MONO}" font-size="20" font-weight="800" fill="${c.accent}">WRAPPED ${data.year}</text>
</svg>`;
}

function renderHeadline16x9(data, persona, colorway = "lime") {
  const { w, h } = getDimensions("16x9"); // 1600 x 900
  const c = COLORWAYS[colorway] || COLORWAYS.lime;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topLang = data.languages?.[0]?.name || "Code";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${c.bg}" />

  <!-- Left Half: Giant Statement + Heatmap -->
  ${renderAvatar(user, { cx: 88, cy: 86, r: 28, ringColor: c.accent, ringWidth: 3, clipId: "hlAv169" })}
  <text x="132" y="94" font-family="${FONT_MONO}" font-size="22" font-weight="700" fill="#FFFFFF">@${esc(user.login)}</text>
  <text x="760" y="94" text-anchor="end" font-family="${FONT_MONO}" font-size="22" font-weight="800" fill="${c.accent}">${data.year}</text>

  <text x="58" y="188" font-family="${FONT_DISPLAY}" font-size="40" font-weight="800" fill="#FFFFFF" letter-spacing="-1">This year I shipped</text>
  <text x="52" y="362" font-family="${FONT_BLACK}" font-size="186" font-weight="900" fill="${c.accent}" letter-spacing="-8">${fmtNum(totals.contributions)}</text>
  <text x="58" y="430" font-family="${FONT_BLACK}" font-size="44" font-weight="900" fill="#FFFFFF" letter-spacing="-1.5">contributions. ${esc(truncate(arch.percentileLabel, 22))}.</text>
  <text x="58" y="472" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="#9A9AB0">${cal.activeDays} active days (${cal.activePercent}%) · ${fmtNum(totals.pullRequests)} PRs · ${fmtNum(totals.prReviews)} reviews</text>

  ${renderHeatmap(cal.heatmapWeeks, { x: 58, y: 522, width: 704, height: 244, palette: c.heatmap, radius: 3, gap: 3 })}

  <rect x="58" y="830" width="16" height="16" rx="4" fill="${c.accent}" />
  <text x="86" y="844" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="#FFFFFF">github.com/${esc(user.login)}</text>

  <!-- Right Half: 2x3 Alternating Stat Grid -->
  <rect x="814" y="58" width="352" height="236" rx="28" fill="${c.accent}" />
  <text x="844" y="102" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="${c.accentInk}" opacity="0.72" letter-spacing="2">STREAK</text>
  <text x="844" y="216" font-family="${FONT_BLACK}" font-size="88" font-weight="900" fill="${c.accentInk}" letter-spacing="-4">${cal.longestStreak?.days || 0}d</text>
  <text x="844" y="256" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="${c.accentInk}" opacity="0.8">longest streak</text>

  <rect x="1190" y="58" width="352" height="236" rx="28" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="1220" y="102" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="${c.accent}" letter-spacing="2">PEAK HOUR</text>
  <text x="1220" y="216" font-family="${FONT_BLACK}" font-size="82" font-weight="900" fill="#FFFFFF" letter-spacing="-3">${esc(formatHour12(data.commits?.peakHour ?? 1))}</text>
  <text x="1220" y="256" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="${c.accent}">${esc(truncate(data.commits?.chronotype || "Night Owl", 18))}</text>

  <rect x="814" y="318" width="352" height="236" rx="28" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="844" y="362" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="${c.accent}" letter-spacing="2">BEST MONTH</text>
  <text x="844" y="474" font-family="${FONT_BLACK}" font-size="76" font-weight="900" fill="#FFFFFF" letter-spacing="-2">${esc(cal.busiestMonth?.label || "Aug")}</text>
  <text x="844" y="514" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#9A9AB0">${fmtNum(cal.busiestMonth?.count || 0)} contributions</text>

  <rect x="1190" y="318" width="352" height="236" rx="28" fill="none" stroke="${c.border}" stroke-width="2.5" />
  <text x="1220" y="362" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="${c.accent}" letter-spacing="2">TOP LANGUAGE</text>
  <text x="1220" y="474" font-family="${FONT_BLACK}" font-size="56" font-weight="900" fill="#FFFFFF" letter-spacing="-2">${esc(truncate(topLang, 11))}</text>
  <text x="1220" y="514" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="${c.accent}">${data.languages?.[0]?.percent || 100}% share</text>

  <rect x="814" y="578" width="728" height="214" rx="28" fill="${c.accent}" />
  <text x="848" y="622" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="${c.accentInk}" opacity="0.72" letter-spacing="2">DEVELOPER ARCHETYPE</text>
  <text x="848" y="704" font-family="${FONT_BLACK}" font-size="60" font-weight="900" fill="${c.accentInk}" letter-spacing="-2">${esc(truncate(arch.title, 24))}</text>
  <text x="848" y="754" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="${c.accentInk}" opacity="0.82">${esc(truncate(arch.tagline, 62))}</text>

  <text x="1542" y="844" text-anchor="end" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="${c.accent}">GITHUB WRAP ${data.year}</text>
</svg>`;
}

export function renderNeonPoster(data, persona, ratio = "4x5", colorway = "lime") {
  if (ratio === "9x16") return renderHeadline9x16(data, persona, colorway);
  if (ratio === "16x9") return renderHeadline16x9(data, persona, colorway);
  return renderHeadline4x5(data, persona, colorway);
}
