/**
 * Shared SVG primitives, text layout utilities, and fallback persona builder.
 */

export const RATIOS = {
  "9x16": { w: 1080, h: 1920, label: "9:16 Story" },
  "4x5": { w: 1200, h: 1500, label: "4:5 Poster" },
  "16x9": { w: 1600, h: 900, label: "16:9 Banner" },
};

export function getDimensions(ratio = "4x5") {
  return RATIOS[ratio] || RATIOS["4x5"];
}

export function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function fmtNum(n) {
  const num = Number(n) || 0;
  return num.toLocaleString("en-US");
}

export function truncate(str, max) {
  const s = String(str ?? "").trim();
  if (s.length <= max) return s;
  return s.slice(0, Math.max(1, max - 1)).trimEnd() + "…";
}

export function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxChars ? truncate(word, maxChars) : word;
      if (lines.length === maxLines - 1) {
        // Fill remaining into final line and truncate
        const idx = words.indexOf(word);
        const rest = words.slice(idx).join(" ");
        lines.push(truncate(rest, maxChars));
        return lines;
      }
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

export function formatDateShort(iso) {
  if (!iso) return "—";
  const parts = iso.split("-");
  if (parts.length < 3) return iso;
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const m = Number.parseInt(parts[1], 10) - 1;
  return `${months[m] || parts[1]} ${parts[2]}`;
}

export function formatHour12(hour) {
  const h = Number(hour) || 0;
  if (h === 0) return "12 AM";
  if (h < 12) return `${h} AM`;
  if (h === 12) return "12 PM";
  return `${h - 12} PM`;
}

export function renderAvatar(user, { cx, cy, r, ringColor = "#D4FF00", ringWidth = 4, bgColor = "#1F2029", textColor = "#FFFFFF", clipId = "avatarClip" }) {
  const initials = (user.name || user.login || "GH")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const imgSrc = user.avatarDataUri || "";
  if (imgSrc) {
    return `
    <g>
      <defs>
        <clipPath id="${clipId}">
          <circle cx="${cx}" cy="${cy}" r="${r}" />
        </clipPath>
      </defs>
      <circle cx="${cx}" cy="${cy}" r="${r + ringWidth}" fill="${ringColor}" />
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${bgColor}" />
      <image href="${imgSrc}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice" />
    </g>`;
  }

  return `
  <g>
    <circle cx="${cx}" cy="${cy}" r="${r + ringWidth}" fill="${ringColor}" />
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${bgColor}" />
    <text x="${cx}" y="${cy + r * 0.34}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="${Math.round(r * 0.85)}" fill="${textColor}">${esc(initials)}</text>
  </g>`;
}

export function renderHeatmap(weeks, { x, y, width, height, palette, radius = 3, gap = 3 }) {
  const safeWeeks = Array.isArray(weeks) && weeks.length ? weeks.slice(-52) : Array.from({ length: 52 }, () => [0, 0, 0, 0, 0, 0, 0]);
  const cols = safeWeeks.length;
  const rows = 7;

  const cellW = (width - gap * (cols - 1)) / cols;
  const cellH = (height - gap * (rows - 1)) / rows;
  const size = Math.max(2, Math.min(cellW, cellH));
  const actualW = cols * size + (cols - 1) * gap;
  const offsetX = x + (width - actualW) / 2;

  const allVals = safeWeeks.flat().filter((v) => v > 0);
  const maxVal = allVals.length ? Math.max(...allVals) : 1;

  const rects = [];
  for (let c = 0; c < cols; c++) {
    const col = safeWeeks[c] || [];
    for (let r = 0; r < rows; r++) {
      const val = col[r] || 0;
      let lvl = 0;
      if (val > 0) {
        const ratio = val / maxVal;
        if (ratio > 0.72) lvl = 4;
        else if (ratio > 0.45) lvl = 3;
        else if (ratio > 0.2) lvl = 2;
        else lvl = 1;
      }
      const rx = (offsetX + c * (size + gap)).toFixed(1);
      const ry = (y + r * (size + gap)).toFixed(1);
      rects.push(
        `<rect x="${rx}" y="${ry}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" rx="${radius}" fill="${palette[lvl]}" />`
      );
    }
  }
  return `<g>${rects.join("")}</g>`;
}

export function renderMonthlyBars(months, { x, y, width, height, barColor, peakColor, labelColor, fontFamily }) {
  const list = Array.isArray(months) && months.length === 12
    ? months
    : ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"].map((l, i) => ({ label: l, count: i + 1 }));
  const maxVal = Math.max(1, ...list.map((m) => m.count));
  const gap = 8;
  const barW = (width - gap * 11) / 12;
  const chartH = height - 22;

  const parts = [];
  list.forEach((m, i) => {
    const h = Math.max(4, (m.count / maxVal) * chartH);
    const bx = x + i * (barW + gap);
    const by = y + chartH - h;
    const isPeak = m.count === maxVal && maxVal > 0;
    parts.push(
      `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${isPeak ? peakColor : barColor}" />`
    );
    parts.push(
      `<text x="${(bx + barW / 2).toFixed(1)}" y="${(y + height - 2).toFixed(1)}" text-anchor="middle" font-family="${fontFamily}" font-size="11" font-weight="600" fill="${labelColor}">${esc(m.label.slice(0, 1))}</text>`
    );
  });
  return `<g>${parts.join("")}</g>`;
}

export function renderBarcode(seedStr, { x, y, width, height, color = "#18181B" }) {
  // Deterministic hash-driven barcode bars
  let hash = 2166136261;
  const str = String(seedStr || "GITHUB-WRAP-2026");
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const rects = [];
  let cursor = 0;
  let step = 0;
  while (cursor < width - 3) {
    hash = Math.imul(hash ^ (step * 2654435761), 1597334677) >>> 0;
    const barW = 1.5 + (hash % 4) * 1.4;
    const gapW = 1.5 + ((hash >>> 4) % 3) * 1.4;
    if (cursor + barW <= width) {
      rects.push(
        `<rect x="${(x + cursor).toFixed(1)}" y="${y}" width="${barW.toFixed(1)}" height="${height}" fill="${color}" />`
      );
    }
    cursor += barW + gapW;
    step++;
  }
  return `<g>${rects.join("")}</g>`;
}

export function buildDefaultPersona(data) {
  const year = data.year || new Date().getFullYear();
  const total = data.totals?.contributions || 0;
  const streak = data.calendar?.longestStreak?.days || 0;
  const activeDays = data.calendar?.activeDays || 0;
  const topLang = data.languages?.[0]?.name || "Code";
  const secondLang = data.languages?.[1]?.name || "Shell";
  const chronotype = data.commits?.chronotype || "Midnight Builder";
  const peakHour = formatHour12(data.commits?.peakHour ?? 22);
  const topRepo = data.topRepos?.[0]?.name || "main";

  const shortLang =
    topLang === "Jupyter Notebook"
      ? "Jupyter"
      : topLang === "Objective-C"
      ? "Obj-C"
      : topLang.length > 12
      ? topLang.split(/\s+/)[0]
      : topLang;

  const archetypeTitle =
    chronotype === "Night Owl"
      ? `The ${peakHour} ${shortLang} Owl`
      : chronotype === "Early Bird"
      ? `The Dawn ${shortLang} Builder`
      : streak >= 30
      ? "The Relentless Shipwright"
      : (data.totals?.prReviews || 0) > (data.totals?.pullRequests || 0)
      ? "The PR Guardian"
      : `The ${shortLang} Architect`;

  const percentile =
    total >= 2000 ? "Top 2% Consistency" : total >= 1000 ? "Top 5% Builders" : total >= 400 ? "Top 15% Shippers" : "Certified Builder";

  const eras = (data.quarters || []).map((q, idx) => {
    const labels = [
      `${q.topLanguage} Ignition`,
      `Deep in ${truncate(q.topRepo, 16)}`,
      "Peak Shipping Velocity",
      "Year-End Polish",
    ];
    return {
      quarter: q.quarter,
      months: q.months,
      title: q.contributions > 0 ? labels[idx] : "AFK Recharge Era",
      vibe:
        q.contributions > 0
          ? `${fmtNum(q.contributions)} contributions anchored by ${truncate(q.topRepo, 22)}.`
          : "Touched grass and reloaded for the next sprint.",
      anchorRepo: q.topRepo,
      dominantLang: q.topLanguage,
    };
  });

  const featFix = data.commits?.featFixRatio ?? 1.2;
  const shortest = data.commits?.shortestCommit?.message || "wip";

  return {
    archetype: {
      title: truncate(archetypeTitle, 28),
      badge: `${chronotype.toUpperCase()} // ${year}`,
      tagline: truncate(`Shipping ${topLang} & ${secondLang} with ${streak}-day unstoppable streaks.`, 74),
      aura: {
        name: "Acid Lime & Cobalt",
        vibe: "High-Velocity Craft",
        energy: `${data.calendar?.activePercent || 50}% Active / Pure Focus`,
      },
      codingAge: "Senior Chaos",
      percentileLabel: percentile,
    },
    headline: {
      eyebrow: `YOUR ${year} IN CODE`,
      opener: "You didn't just commit. You shipped.",
      subline: `${fmtNum(total)} contributions across ${activeDays} active days.`,
    },
    eras,
    superlatives: [
      {
        label: "PEAK VELOCITY",
        value: `Peak coding power hits at ${peakHour} (${chronotype})`,
      },
      {
        label: "SIGNATURE MOVE",
        value: `${featFix}x feat-to-fix ratio led by ${topLang}`,
      },
      {
        label: "CROWN JEWEL",
        value: `Most active repo: ${truncate(topRepo, 28)}`,
      },
    ],
    commitRoast: `Shortest commit was "${truncate(shortest, 24)}" — maximum impact, minimum keystrokes.`,
    haiku: [
      `${topLang} cursor glows,`,
      `${streak} days of unbroken craft —`,
      "Push main, ship the dream.",
    ],
    receiptNote: "THANK YOU FOR SHIPPING. NO REFUNDS ON TECH DEBT.",
    shareCopy: {
      x: `My ${year} GitHub Wrap: ${fmtNum(total)} contributions, ${streak}-day streak, top language ${topLang} — archetype: "${archetypeTitle}" ⚡ Generated locally with github-wrap`,
      linkedin: `Wrapped up my ${year} in code: ${fmtNum(total)} contributions across ${activeDays} active days, led by ${topLang} and ${secondLang}, with a ${streak}-day longest streak. Generated locally with github-wrap.`,
    },
  };
}
