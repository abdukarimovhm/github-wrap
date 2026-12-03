/**
 * Theme 1 (Flagship): Festival Bento (`bento`)
 * Inspired by bold neo-brutalist Spotify / Git Wrapped color-blocked bento cards:
 * Solid Acid Lime (#C8FF2E) commits tile with inline 12-month bar chart,
 * Hot Pink (#FF45A8) streak tile with streak dots, Soft Lavender (#C4A7FF) best month,
 * Vivid Tangerine (#FF6B1A) peak hour/day, Electric Cobalt (#2A52FF) stars tile with 4-point sparkle,
 * squircle avatar, stacked multi-color language bar, AI Archetype power bar, and glowing emerald heatmap.
 *
 * Supports colorways: "ink" (Festival on Ink) | "cream" (Festival on Cream) | "green" (Commit Green)
 */

import {
  esc,
  fmtNum,
  formatHour12,
  getDimensions,
  renderHeatmap,
  truncate,
} from "./shared.mjs";

const FONT_BLACK = "'Archivo Black', 'Space Grotesk', 'Helvetica Neue', 'Arial Black', system-ui, sans-serif";
const FONT_DISPLAY = "'Space Grotesk', 'Helvetica Neue', system-ui, sans-serif";
const FONT_MONO = "'JetBrains Mono', 'SF Mono', ui-monospace, Menlo, monospace";

const COLORWAYS = {
  ink: {
    canvas: "#0A0A0C",
    text: "#FFFFFF",
    muted: "#9A9AA8",
    tileBorder: "#0A0A0C",
    panelBg: "#121216",
    panelBorder: "#2A2A34",
    pillBg: "#FFFFFF",
    pillText: "#0A0A0C",
    heatmap: ["#141E17", "#144D29", "#1F8A44", "#2DD45B", "#7CFF6B"],
    tiles: {
      lime: "#C8FF2E",
      pink: "#FF45A8",
      lavender: "#C4A7FF",
      orange: "#FF6B1A",
      blue: "#2A52FF",
    },
  },
  cream: {
    canvas: "#F7F5EE",
    text: "#0A0A0C",
    muted: "#57554E",
    tileBorder: "#0A0A0C",
    panelBg: "#FFFFFF",
    panelBorder: "#0A0A0C",
    pillBg: "#0A0A0C",
    pillText: "#C8FF2E",
    heatmap: ["#E5E3DA", "#9BE9A8", "#40C463", "#30A14E", "#196127"],
    tiles: {
      lime: "#C8FF2E",
      pink: "#FF45A8",
      lavender: "#C4A7FF",
      orange: "#FF6B1A",
      blue: "#2A52FF",
    },
  },
  green: {
    canvas: "#22C55E",
    text: "#07130A",
    muted: "#0B3318",
    tileBorder: "#07130A",
    panelBg: "#16A34A",
    panelBorder: "#07130A",
    pillBg: "#07130A",
    pillText: "#C8FF2E",
    heatmap: ["#15803D", "#14532D", "#0E3B1F", "#0A2815", "#05140A"],
    tiles: {
      lime: "#D9FF4D",
      pink: "#FF5CB3",
      lavender: "#D0B8FF",
      orange: "#FF7A2F",
      blue: "#1D4ED8",
    },
  },
};

function renderSquircleAvatar(user, { x, y, size, borderColor = "#FFFFFF", bgColor = "#1F2029", clipId = "sqAv" }) {
  const r = Math.round(size * 0.24);
  const initials = (user.name || user.login || "GH")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (user.avatarDataUri) {
    return `
    <g>
      <defs>
        <clipPath id="${clipId}">
          <rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${r}" />
        </clipPath>
      </defs>
      <rect x="${x - 3}" y="${y - 3}" width="${size + 6}" height="${size + 6}" rx="${r + 3}" fill="${borderColor}" />
      <rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${r}" fill="${bgColor}" />
      <image href="${user.avatarDataUri}" x="${x}" y="${y}" width="${size}" height="${size}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice" />
    </g>`;
  }

  return `
  <g>
    <rect x="${x - 3}" y="${y - 3}" width="${size + 6}" height="${size + 6}" rx="${r + 3}" fill="${borderColor}" />
    <rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${r}" fill="${bgColor}" />
    <text x="${x + size / 2}" y="${y + size * 0.63}" text-anchor="middle" font-family="${FONT_BLACK}" font-size="${Math.round(size * 0.42)}" fill="#FFFFFF">${esc(initials)}</text>
  </g>`;
}

function renderInlineMonthBars(months, { x, y, width, height }) {
  const list = Array.isArray(months) && months.length === 12
    ? months
    : Array.from({ length: 12 }, (_, i) => ({ count: i + 1 }));
  const maxVal = Math.max(1, ...list.map((m) => m.count));
  const gap = 6;
  const barW = (width - gap * 11) / 12;

  return list
    .map((m, i) => {
      const h = Math.max(6, (m.count / maxVal) * height);
      const bx = x + i * (barW + gap);
      const by = y + height - h;
      const isPeak = m.count === maxVal && maxVal > 0;
      return `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="#0A0A0C" fill-opacity="${isPeak ? "1" : "0.26"}" />`;
    })
    .join("");
}

function renderStreakDots(streakDays, { x, y, width, count = 8 }) {
  const filled = Math.min(count, Math.max(2, Math.round((Math.min(streakDays, 60) / 60) * count)));
  const gap = 7;
  const dotW = (width - gap * (count - 1)) / count;
  const h = Math.min(18, Math.max(12, dotW * 0.55));
  return Array.from({ length: count }, (_, i) => {
    const dx = x + i * (dotW + gap);
    return `<rect x="${dx.toFixed(1)}" y="${y}" width="${dotW.toFixed(1)}" height="${h.toFixed(1)}" rx="${(h / 2).toFixed(1)}" fill="#0A0A0C" fill-opacity="${i < filled ? "0.92" : "0.22"}" />`;
  }).join("");
}

function renderSparkle(cx, cy, r = 18, fill = "#FFFFFF") {
  return `<path d="M ${cx} ${cy - r} Q ${cx} ${cy} ${cx + r} ${cy} Q ${cx} ${cy} ${cx} ${cy + r} Q ${cx} ${cy} ${cx - r} ${cy} Q ${cx} ${cy} ${cx} ${cy - r} Z" fill="${fill}" />`;
}

function renderStackedLanguages(languages, { x, y, width, barH = 22, textColor, mutedColor }) {
  const langs = (languages || []).slice(0, 5);
  const total = langs.reduce((s, l) => s + l.percent, 0) || 100;
  const palette = ["#C8FF2E", "#FF45A8", "#C4A7FF", "#FF6B1A", "#2A52FF"];
  let cx = x;
  const segs = [];
  const legend = [];

  langs.forEach((l, i) => {
    const segW = Math.max(14, (l.percent / total) * width);
    const color = palette[i % palette.length];
    const isFirst = i === 0;
    const isLast = i === langs.length - 1;
    segs.push(
      `<rect x="${cx.toFixed(1)}" y="${y}" width="${Math.min(segW, x + width - cx).toFixed(1)}" height="${barH}" rx="${isFirst || isLast ? 6 : 0}" fill="${color}" />`
    );
    cx += segW;
    legend.push({ name: l.name, percent: l.percent, color });
  });

  const legendItems = legend
    .map((l, i) => {
      const lx = x + i * Math.floor(width / Math.max(1, legend.length));
      return `
      <g>
        <rect x="${lx}" y="${y + barH + 14}" width="11" height="11" rx="3" fill="${l.color}" />
        <text x="${lx + 17}" y="${y + barH + 24}" font-family="${FONT_MONO}" font-size="14" font-weight="700" fill="${textColor}">${esc(truncate(l.name, 10))} <tspan fill="${mutedColor}">${l.percent}%</tspan></text>
      </g>`;
    })
    .join("");

  return `
  <clipPath id="langBarClip_${x}_${y}">
    <rect x="${x}" y="${y}" width="${width}" height="${barH}" rx="${Math.round(barH / 2)}" />
  </clipPath>
  <g clip-path="url(#langBarClip_${x}_${y})">${segs.join("")}</g>
  ${legendItems}`;
}

function compactNum(n) {
  const num = Number(n) || 0;
  if (num >= 100000) return `${Math.round(num / 1000)}K`;
  if (num >= 10000) return `${(num / 1000).toFixed(1)}K`;
  return fmtNum(num);
}

function renderBento4x5(data, persona, colorway = "ink") {
  const { w, h } = getDimensions("4x5"); // 1200 x 1500
  const pal = COLORWAYS[colorway] || COLORWAYS.ink;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topLang = data.languages?.[0]?.name || "Code";
  const isLight = colorway !== "ink";
  const borderW = isLight ? 3 : 0;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${pal.canvas}" />

  <!-- Top Identity Row -->
  ${renderSquircleAvatar(user, { x: 64, y: 58, size: 124, borderColor: isLight ? "#0A0A0C" : "#FFFFFF", clipId: "bnAv45" })}
  <text x="218" y="124" font-family="${FONT_BLACK}" font-size="68" font-weight="900" fill="${pal.text}" letter-spacing="-2.5">My ${data.year}</text>
  <text x="220" y="166" font-family="${FONT_MONO}" font-size="24" font-weight="700" fill="${pal.muted}">@${esc(user.login)}</text>

  <!-- Percentile Pill -->
  <rect x="860" y="64" width="276" height="50" rx="25" fill="${pal.pillBg}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="998" y="96" text-anchor="middle" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="${pal.pillText}">${esc(truncate(arch.percentileLabel, 20))}</text>
  <text x="1136" y="156" text-anchor="end" font-family="${FONT_DISPLAY}" font-size="22" font-weight="800" fill="${pal.text}">${esc(truncate(arch.title, 26))}</text>

  <!-- Row 1: Giant Acid Lime CONTRIBUTIONS (Left) + Hot Pink STREAK (Right) -->
  <rect x="64" y="218" width="668" height="332" rx="34" fill="${pal.tiles.lime}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="100" y="264" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="#0A0A0C" opacity="0.72" letter-spacing="2">CONTRIBUTIONS</text>
  <text x="100" y="390" font-family="${FONT_BLACK}" font-size="126" font-weight="900" fill="#0A0A0C" letter-spacing="-5">${fmtNum(totals.contributions)}</text>
  ${renderInlineMonthBars(cal.months, { x: 100, y: 432, width: 596, height: 84 })}

  <rect x="756" y="218" width="380" height="332" rx="34" fill="${pal.tiles.pink}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="792" y="264" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="#0A0A0C" opacity="0.72" letter-spacing="2">STREAK</text>
  <text x="792" y="394" font-family="${FONT_BLACK}" font-size="128" font-weight="900" fill="#0A0A0C" letter-spacing="-5">${cal.longestStreak?.days || 0}</text>
  <text x="794" y="438" font-family="${FONT_DISPLAY}" font-size="30" font-weight="800" fill="#0A0A0C">days in a row</text>
  ${renderStreakDots(cal.longestStreak?.days || 0, { x: 792, y: 478, width: 308, count: 8 })}

  <!-- Row 2: 3 Candy Bento Tiles (Lavender BEST MONTH, Tangerine PEAK HOUR/DAY, Cobalt STARS) -->
  <rect x="64" y="574" width="340" height="248" rx="32" fill="${pal.tiles.lavender}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="96" y="618" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="#0A0A0C" opacity="0.7" letter-spacing="1.5">BEST MONTH</text>
  <text x="96" y="742" font-family="${FONT_BLACK}" font-size="66" font-weight="900" fill="#0A0A0C" letter-spacing="-2">${esc(cal.busiestMonth?.label || "Aug")}</text>
  <text x="96" y="786" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="#0A0A0C" opacity="0.75">${fmtNum(cal.busiestMonth?.count || 0)} contributions</text>

  <rect x="428" y="574" width="344" height="248" rx="32" fill="${pal.tiles.orange}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="460" y="618" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="#0A0A0C" opacity="0.7" letter-spacing="1.5">PEAK CLOCK</text>
  <text x="460" y="742" font-family="${FONT_BLACK}" font-size="74" font-weight="900" fill="#0A0A0C" letter-spacing="-3">${esc(formatHour12(data.commits?.peakHour ?? 1))}</text>
  <text x="460" y="786" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="#0A0A0C" opacity="0.8">${esc(cal.busiestWeekday?.day || "Wed")}s · ${esc(truncate(data.commits?.chronotype || "Night Owl", 14))}</text>

  <rect x="796" y="574" width="340" height="248" rx="32" fill="${pal.tiles.blue}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="828" y="618" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="#FFFFFF" opacity="0.82" letter-spacing="1.5">STARS EARNED</text>
  ${renderSparkle(1086, 622, 24, "#FFFFFF")}
  <text x="828" y="742" font-family="${FONT_BLACK}" font-size="76" font-weight="900" fill="#FFFFFF" letter-spacing="-3">${esc(compactNum(totals.starsOnActiveRepos || totals.totalStars))}</text>
  <text x="828" y="786" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="#FFFFFF" opacity="0.85">${fmtNum(totals.pullRequests)} PRs · ${fmtNum(totals.prReviews)} reviews</text>

  <!-- Row 3: Languages Band -->
  <text x="64" y="876" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${pal.muted}" letter-spacing="2">TOP LANGUAGES</text>
  <text x="1136" y="876" text-anchor="end" font-family="${FONT_BLACK}" font-size="26" font-weight="900" fill="${pal.text}">${esc(topLang)} · ${esc(truncate(arch.aura?.vibe || "High Velocity", 20))}</text>
  ${renderStackedLanguages(data.languages, { x: 64, y: 896, width: 1072, barH: 26, textColor: pal.text, mutedColor: pal.muted })}

  <!-- Row 4: Archetype Power Bar -->
  <rect x="64" y="996" width="1072" height="92" rx="24" fill="${pal.panelBg}" stroke="${pal.panelBorder}" stroke-width="2" />
  <text x="98" y="1034" font-family="${FONT_MONO}" font-size="14" font-weight="800" fill="${pal.muted}" letter-spacing="2">DEVELOPER ARCHETYPE</text>
  <text x="98" y="1066" font-family="${FONT_MONO}" font-size="15.5" font-weight="700" fill="${isLight ? "#0A0A0C" : pal.tiles.lime}">${esc(truncate(arch.tagline, 46))}</text>
  <text x="1102" y="1054" text-anchor="end" font-family="${FONT_BLACK}" font-size="${arch.title.length > 19 ? 28 : 34}" font-weight="900" fill="${pal.text}">${esc(truncate(arch.title, 24))}</text>

  <!-- Row 5: Glowing 52-Week Contribution Matrix -->
  <rect x="64" y="1114" width="1072" height="278" rx="28" fill="${pal.panelBg}" stroke="${pal.panelBorder}" stroke-width="2" />
  <text x="98" y="1152" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="${pal.muted}" letter-spacing="1.8">52-WEEK COMMIT MATRIX</text>
  <text x="1102" y="1152" text-anchor="end" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="${pal.text}">${cal.activeDays} ACTIVE DAYS (${cal.activePercent}%) · TOP REPO: ${esc(truncate(data.topRepos?.[0]?.name || "", 18))}</text>
  ${renderHeatmap(cal.heatmapWeeks, { x: 96, y: 1176, width: 1008, height: 186, palette: pal.heatmap, radius: 4, gap: 4 })}

  <!-- Footer -->
  <rect x="64" y="1426" width="18" height="18" rx="4" fill="${pal.tiles.lime}" />
  <text x="94" y="1441" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="${pal.text}">github.com/${esc(user.login)}</text>
  <text x="1136" y="1441" text-anchor="end" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="${pal.muted}">GITHUB WRAP ${data.year}</text>
</svg>`;
}

function renderBento9x16(data, persona, colorway = "ink") {
  const { w, h } = getDimensions("9x16"); // 1080 x 1920
  const pal = COLORWAYS[colorway] || COLORWAYS.ink;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topLang = data.languages?.[0]?.name || "Code";
  const topRepos = (data.topRepos || []).slice(0, 3);
  const isLight = colorway !== "ink";
  const borderW = isLight ? 3 : 0;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${pal.canvas}" />

  <!-- Top Header -->
  ${renderSquircleAvatar(user, { x: 56, y: 66, size: 132, borderColor: isLight ? "#0A0A0C" : "#FFFFFF", clipId: "bnAv916" })}
  <text x="216" y="132" font-family="${FONT_BLACK}" font-size="74" font-weight="900" fill="${pal.text}" letter-spacing="-3">My ${data.year}</text>
  <text x="218" y="176" font-family="${FONT_MONO}" font-size="25" font-weight="700" fill="${pal.muted}">@${esc(user.login)}</text>
  <rect x="752" y="146" width="272" height="44" rx="22" fill="${pal.pillBg}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="888" y="174" text-anchor="middle" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${pal.pillText}">${esc(truncate(arch.percentileLabel, 20))}</text>

  <!-- Row 1: Lime Commits + Pink Streak -->
  <rect x="56" y="236" width="582" height="356" rx="34" fill="${pal.tiles.lime}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="90" y="282" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="#0A0A0C" opacity="0.72" letter-spacing="2">CONTRIBUTIONS</text>
  <text x="90" y="410" font-family="${FONT_BLACK}" font-size="122" font-weight="900" fill="#0A0A0C" letter-spacing="-5">${fmtNum(totals.contributions)}</text>
  ${renderInlineMonthBars(cal.months, { x: 90, y: 454, width: 514, height: 102 })}

  <rect x="660" y="236" width="364" height="356" rx="34" fill="${pal.tiles.pink}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="694" y="282" font-family="${FONT_MONO}" font-size="18" font-weight="800" fill="#0A0A0C" opacity="0.72" letter-spacing="2">STREAK</text>
  <text x="694" y="418" font-family="${FONT_BLACK}" font-size="132" font-weight="900" fill="#0A0A0C" letter-spacing="-5">${cal.longestStreak?.days || 0}</text>
  <text x="696" y="464" font-family="${FONT_DISPLAY}" font-size="30" font-weight="800" fill="#0A0A0C">days in a row</text>
  ${renderStreakDots(cal.longestStreak?.days || 0, { x: 694, y: 510, width: 296, count: 8 })}

  <!-- Row 2: 3 Candy Bento Tiles -->
  <rect x="56" y="614" width="308" height="278" rx="32" fill="${pal.tiles.lavender}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="86" y="658" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="#0A0A0C" opacity="0.7" letter-spacing="1.5">BEST MONTH</text>
  <text x="86" y="790" font-family="${FONT_BLACK}" font-size="68" font-weight="900" fill="#0A0A0C" letter-spacing="-2">${esc(cal.busiestMonth?.label || "Aug")}</text>
  <text x="86" y="842" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="#0A0A0C" opacity="0.75">${fmtNum(cal.busiestMonth?.count || 0)} total</text>

  <rect x="386" y="614" width="308" height="278" rx="32" fill="${pal.tiles.orange}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="416" y="658" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="#0A0A0C" opacity="0.7" letter-spacing="1.5">PEAK CLOCK</text>
  <text x="416" y="790" font-family="${FONT_BLACK}" font-size="72" font-weight="900" fill="#0A0A0C" letter-spacing="-3">${esc(formatHour12(data.commits?.peakHour ?? 1))}</text>
  <text x="416" y="842" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="#0A0A0C" opacity="0.8">${esc(cal.busiestWeekday?.day || "Wed")}s · ${esc(truncate(data.commits?.chronotype || "Owl", 11))}</text>

  <rect x="716" y="614" width="308" height="278" rx="32" fill="${pal.tiles.blue}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="746" y="658" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="#FFFFFF" opacity="0.82" letter-spacing="1.5">STARS</text>
  ${renderSparkle(974, 662, 24, "#FFFFFF")}
  <text x="746" y="790" font-family="${FONT_BLACK}" font-size="74" font-weight="900" fill="#FFFFFF" letter-spacing="-3">${esc(compactNum(totals.starsOnActiveRepos || totals.totalStars))}</text>
  <text x="746" y="842" font-family="${FONT_MONO}" font-size="18" font-weight="700" fill="#FFFFFF" opacity="0.85">${fmtNum(totals.pullRequests)} PRs</text>

  <!-- Row 3: Languages -->
  <text x="56" y="950" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${pal.muted}" letter-spacing="2">LANGUAGES</text>
  <text x="1024" y="950" text-anchor="end" font-family="${FONT_BLACK}" font-size="28" font-weight="900" fill="${pal.text}">${esc(topLang)}</text>
  ${renderStackedLanguages(data.languages, { x: 56, y: 970, width: 968, barH: 28, textColor: pal.text, mutedColor: pal.muted })}

  <!-- Row 4: Archetype Power Bar -->
  <rect x="56" y="1076" width="968" height="148" rx="28" fill="${pal.panelBg}" stroke="${pal.panelBorder}" stroke-width="2" />
  <text x="90" y="1116" font-family="${FONT_MONO}" font-size="14" font-weight="800" fill="${pal.muted}" letter-spacing="2">POWER LEVEL // DEVELOPER ARCHETYPE</text>
  <text x="90" y="1174" font-family="${FONT_BLACK}" font-size="48" font-weight="900" fill="${pal.text}" letter-spacing="-1.5">${esc(truncate(arch.title, 24))}</text>
  <text x="90" y="1206" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="${pal.tiles.lime}">${esc(truncate(arch.tagline, 58))}</text>

  <!-- Row 5: Top 3 Repos Compact Strip -->
  <rect x="56" y="1248" width="968" height="252" rx="28" fill="${pal.panelBg}" stroke="${pal.panelBorder}" stroke-width="2" />
  <text x="90" y="1288" font-family="${FONT_MONO}" font-size="14" font-weight="800" fill="${pal.muted}" letter-spacing="2">TOP REPOSITORIES OF ${data.year}</text>
  ${topRepos
    .map((r, i) => {
      const ry = 1344 + i * 62;
      const chip = [pal.tiles.lime, pal.tiles.pink, pal.tiles.lavender][i % 3];
      return `
      <rect x="90" y="${ry - 28}" width="38" height="38" rx="10" fill="${chip}" />
      <text x="109" y="${ry - 3}" text-anchor="middle" font-family="${FONT_MONO}" font-size="17" font-weight="800" fill="#0A0A0C">0${i + 1}</text>
      <text x="148" y="${ry - 4}" font-family="${FONT_DISPLAY}" font-size="26" font-weight="800" fill="${pal.text}">${esc(truncate(r.name, 26))}</text>
      <text x="148" y="${ry + 18}" font-family="${FONT_MONO}" font-size="14" fill="${pal.muted}">${esc(r.language)}${r.stars > 0 ? ` · ★ ${fmtNum(r.stars)}` : ""}</text>
      <text x="990" y="${ry}" text-anchor="end" font-family="${FONT_BLACK}" font-size="24" font-weight="900" fill="${chip}">${fmtNum(r.commits)} cmts</text>`;
    })
    .join("")}

  <!-- Row 6: Contribution Heatmap -->
  <rect x="56" y="1524" width="968" height="286" rx="28" fill="${pal.panelBg}" stroke="${pal.panelBorder}" stroke-width="2" />
  <text x="90" y="1564" font-family="${FONT_MONO}" font-size="14" font-weight="800" fill="${pal.muted}" letter-spacing="2">52-WEEK CONTRIBUTION MATRIX</text>
  <text x="990" y="1564" text-anchor="end" font-family="${FONT_MONO}" font-size="14" font-weight="800" fill="${pal.text}">${cal.activeDays} ACTIVE DAYS (${cal.activePercent}%)</text>
  ${renderHeatmap(cal.heatmapWeeks, { x: 88, y: 1588, width: 904, height: 196, palette: pal.heatmap, radius: 4, gap: 3.5 })}

  <!-- Footer -->
  <rect x="56" y="1854" width="18" height="18" rx="4" fill="${pal.tiles.lime}" />
  <text x="86" y="1870" font-family="${FONT_MONO}" font-size="19" font-weight="800" fill="${pal.text}">github.com/${esc(user.login)}</text>
  <text x="1024" y="1870" text-anchor="end" font-family="${FONT_MONO}" font-size="19" font-weight="800" fill="${pal.muted}">WRAPPED ${data.year}</text>
</svg>`;
}

function renderBento16x9(data, persona, colorway = "ink") {
  // Directly inspired by git-wrapped.com's iconic 1200x630 / 16:9 Festival Bento wide card!
  const { w, h } = getDimensions("16x9"); // 1600 x 900
  const pal = COLORWAYS[colorway] || COLORWAYS.ink;
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const arch = persona.archetype;
  const topLang = data.languages?.[0]?.name || "Code";
  const isLight = colorway !== "ink";
  const borderW = isLight ? 3 : 0;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <rect width="${w}" height="${h}" fill="${pal.canvas}" />

  <!-- Left Identity Column -->
  ${renderSquircleAvatar(user, { x: 60, y: 60, size: 138, borderColor: isLight ? "#0A0A0C" : "#FFFFFF", clipId: "bnAv169" })}
  <rect x="220" y="96" width="234" height="48" rx="24" fill="${pal.pillBg}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="337" y="126" text-anchor="middle" font-family="${FONT_MONO}" font-size="17" font-weight="800" fill="${pal.pillText}">${esc(truncate(arch.percentileLabel, 19))}</text>

  <text x="60" y="316" font-family="${FONT_BLACK}" font-size="96" font-weight="900" fill="${pal.text}" letter-spacing="-4">My</text>
  <text x="60" y="408" font-family="${FONT_BLACK}" font-size="96" font-weight="900" fill="${pal.text}" letter-spacing="-4">${data.year}</text>
  <text x="64" y="468" font-family="${FONT_MONO}" font-size="28" font-weight="700" fill="${pal.muted}">@${esc(user.login)}</text>
  <text x="64" y="514" font-family="${FONT_DISPLAY}" font-size="26" font-weight="800" fill="${pal.tiles.lime}">${esc(truncate(arch.title, 26))}</text>
  <text x="64" y="548" font-family="${FONT_MONO}" font-size="16" fill="${pal.muted}">${esc(truncate(arch.aura?.vibe || "", 32))}</text>

  <!-- Bottom Left Heatmap -->
  ${renderHeatmap(cal.heatmapWeeks, { x: 60, y: 632, width: 472, height: 158, palette: pal.heatmap, radius: 2.5, gap: 2.5 })}

  <!-- Footer Left -->
  <rect x="60" y="828" width="16" height="16" rx="4" fill="${pal.tiles.lime}" />
  <text x="88" y="842" font-family="${FONT_MONO}" font-size="17" font-weight="800" fill="${pal.text}">github.com/${esc(user.login)}</text>
  <text x="532" y="842" text-anchor="end" font-family="${FONT_MONO}" font-size="17" font-weight="800" fill="${pal.muted}">WRAPPED ${data.year}</text>

  <!-- Right Side: 2x3 Solid Candy Bento Grid -->
  <!-- Top Row: Lime Contributions + Pink Streak -->
  <rect x="572" y="58" width="584" height="310" rx="34" fill="${pal.tiles.lime}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="606" y="102" font-family="${FONT_MONO}" font-size="17" font-weight="800" fill="#0A0A0C" opacity="0.72" letter-spacing="2">CONTRIBUTIONS</text>
  <text x="606" y="218" font-family="${FONT_BLACK}" font-size="112" font-weight="900" fill="#0A0A0C" letter-spacing="-5">${fmtNum(totals.contributions)}</text>
  ${renderInlineMonthBars(cal.months, { x: 606, y: 256, width: 516, height: 84 })}

  <rect x="1178" y="58" width="364" height="310" rx="34" fill="${pal.tiles.pink}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="1212" y="102" font-family="${FONT_MONO}" font-size="17" font-weight="800" fill="#0A0A0C" opacity="0.72" letter-spacing="2">STREAK</text>
  <text x="1212" y="226" font-family="${FONT_BLACK}" font-size="118" font-weight="900" fill="#0A0A0C" letter-spacing="-5">${cal.longestStreak?.days || 0}</text>
  <text x="1214" y="270" font-family="${FONT_DISPLAY}" font-size="28" font-weight="800" fill="#0A0A0C">days in a row</text>
  ${renderStreakDots(cal.longestStreak?.days || 0, { x: 1212, y: 304, width: 296, count: 8 })}

  <!-- Middle Row: Lavender Best Month + Tangerine Peak Clock + Cobalt Stars -->
  <rect x="572" y="390" width="320" height="232" rx="32" fill="${pal.tiles.lavender}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="602" y="432" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="#0A0A0C" opacity="0.72" letter-spacing="1.5">BEST MONTH</text>
  <text x="602" y="544" font-family="${FONT_BLACK}" font-size="62" font-weight="900" fill="#0A0A0C" letter-spacing="-2">${esc(cal.busiestMonth?.label || "Aug")}</text>
  <text x="602" y="588" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#0A0A0C" opacity="0.78">${fmtNum(cal.busiestMonth?.count || 0)} total</text>

  <rect x="914" y="390" width="296" height="232" rx="32" fill="${pal.tiles.orange}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="944" y="432" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="#0A0A0C" opacity="0.72" letter-spacing="1.5">PEAK CLOCK</text>
  <text x="944" y="544" font-family="${FONT_BLACK}" font-size="68" font-weight="900" fill="#0A0A0C" letter-spacing="-3">${esc(formatHour12(data.commits?.peakHour ?? 1))}</text>
  <text x="944" y="588" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#0A0A0C" opacity="0.8">${esc(cal.busiestWeekday?.day || "Wed")}s · ${esc(truncate(data.commits?.chronotype || "Owl", 12))}</text>

  <rect x="1232" y="390" width="310" height="232" rx="32" fill="${pal.tiles.blue}" stroke="${pal.tileBorder}" stroke-width="${borderW}" />
  <text x="1262" y="432" font-family="${FONT_MONO}" font-size="15" font-weight="800" fill="#FFFFFF" opacity="0.82" letter-spacing="1.5">STARS</text>
  ${renderSparkle(1494, 434, 22, "#FFFFFF")}
  <text x="1262" y="544" font-family="${FONT_BLACK}" font-size="68" font-weight="900" fill="#FFFFFF" letter-spacing="-3">${esc(compactNum(totals.starsOnActiveRepos || totals.totalStars))}</text>
  <text x="1262" y="588" font-family="${FONT_MONO}" font-size="16" font-weight="700" fill="#FFFFFF" opacity="0.85">${fmtNum(totals.pullRequests)} PRs · ${fmtNum(totals.prReviews)} rev</text>

  <!-- Bottom Right: Languages Stacked Bar -->
  <text x="572" y="692" font-family="${FONT_MONO}" font-size="16" font-weight="800" fill="${pal.muted}" letter-spacing="2">LANGUAGES</text>
  <text x="1542" y="692" text-anchor="end" font-family="${FONT_BLACK}" font-size="26" font-weight="900" fill="${pal.text}">${esc(topLang)} · ${esc(truncate(arch.badge, 20))}</text>
  ${renderStackedLanguages(data.languages, { x: 572, y: 714, width: 970, barH: 30, textColor: pal.text, mutedColor: pal.muted })}
</svg>`;
}

export function renderBentoPoster(data, persona, ratio = "4x5", colorway = "ink") {
  if (ratio === "9x16") return renderBento9x16(data, persona, colorway);
  if (ratio === "16x9") return renderBento16x9(data, persona, colorway);
  return renderBento4x5(data, persona, colorway);
}
