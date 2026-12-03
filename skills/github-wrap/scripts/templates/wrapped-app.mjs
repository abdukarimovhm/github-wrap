/**
 * Generates the self-contained Neo-Brutalist Profile Hub + 4-Card Gallery
 * (with per-card live color swatches, global 4:5 / 9:16 / 16:9 ratio toggle,
 * 2x HD PNG & SVG download, X/LinkedIn/README copy bar) + Fullscreen 8-Slide
 * Spotify-style Story Player Modal.
 */

import { esc, fmtNum, formatDateShort, formatHour12 } from "./posters/shared.mjs";

function safeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}

function compactNum(n) {
  const num = Number(n) || 0;
  if (num >= 100000) return `${Math.round(num / 1000)}k`;
  if (num >= 10000) return `${(num / 1000).toFixed(1)}k`;
  return fmtNum(num);
}

export function renderWrappedHtml(data, persona, posterMap) {
  const user = data.user;
  const totals = data.totals;
  const cal = data.calendar;
  const commits = data.commits || {};
  const arch = persona.archetype;
  const year = data.year;
  const topLang = data.languages?.[0]?.name || "Code";

  const avatarHtml = user.avatarDataUri
    ? `<img src="${user.avatarDataUri}" alt="@${esc(user.login)}" class="hero-avatar-img" />`
    : `<div class="hero-avatar-fallback">${esc((user.name || user.login).slice(0, 2).toUpperCase())}</div>`;

  const maxWeekday = Math.max(1, ...(cal.weekdays || []).map((d) => d.count));
  const weekdayBarsHtml = (cal.weekdays || [])
    .map((d) => {
      const pct = Math.max(8, Math.round((d.count / maxWeekday) * 100));
      const isPeak = d.day === cal.busiestWeekday?.day;
      return `
      <div class="bar-col ${isPeak ? "is-peak" : ""}">
        <div class="bar-track"><div class="bar-fill" style="--h:${pct}%"></div></div>
        <span class="bar-lbl">${esc(d.day)}</span>
      </div>`;
    })
    .join("");

  const hourly = commits.hourly || Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  const maxHour = Math.max(1, ...hourly.map((h) => h.count));
  const hourlyBarsHtml = hourly
    .map((h) => {
      const pct = Math.max(6, Math.round((h.count / maxHour) * 100));
      const isPeak = h.hour === commits.peakHour;
      return `<div class="hour-bar ${isPeak ? "is-peak" : ""}" style="height:${pct}%" title="${String(h.hour).padStart(2, "0")}:00 — ${h.count} commits"></div>`;
    })
    .join("");

  const weeks = (cal.heatmapWeeks || []).slice(-52);
  const maxCell = Math.max(1, ...weeks.flat());
  const heatCellsHtml = weeks
    .map((week) => {
      const cells = (week || [])
        .map((val) => {
          let lvl = 0;
          if (val > 0) {
            const ratio = val / maxCell;
            if (ratio > 0.72) lvl = 4;
            else if (ratio > 0.45) lvl = 3;
            else if (ratio > 0.2) lvl = 2;
            else lvl = 1;
          }
          return `<span class="hm-cell l${lvl}" title="${val} contributions"></span>`;
        })
        .join("");
      return `<div class="hm-col">${cells}</div>`;
    })
    .join("");

  const languagesHtml = (data.languages || [])
    .slice(0, 6)
    .map(
      (l) => `
      <div class="lang-row">
        <div class="lang-head">
          <span class="lang-name"><i class="dot" style="background:${esc(l.color)}"></i>${esc(l.name)}</span>
          <span class="lang-meta">${l.repos} repos · <strong>${l.percent}%</strong></span>
        </div>
        <div class="lang-track"><div class="lang-fill" style="width:${l.percent}%; background:${esc(l.color)}"></div></div>
      </div>`
    )
    .join("");

  const erasHtml = (persona.eras || [])
    .slice(0, 4)
    .map(
      (e, i) => `
      <div class="era-card era-c${i}">
        <div class="era-top">
          <span>${esc(e.quarter)} · ${esc(e.months)}</span>
          <span>${esc(e.dominantLang)}</span>
        </div>
        <h3>${esc(e.title)}</h3>
        <p>${esc(e.vibe)}</p>
        <div class="era-repo">↳ ${esc(e.anchorRepo)}</div>
      </div>`
    )
    .join("");

  const reposHtml = (data.topRepos || [])
    .slice(0, 5)
    .map(
      (r, i) => `
      <div class="repo-row">
        <div class="repo-rank">0${i + 1}</div>
        <div class="repo-main">
          <div class="repo-name">${esc(r.name)} ${r.isPrivate ? '<span class="pill-mini">PRIVATE</span>' : ""}</div>
          <div class="repo-desc">${esc(r.description || r.language)}</div>
        </div>
        <div class="repo-stats">
          <div class="repo-cmts">${fmtNum(r.commits)} cmts</div>
          <div class="repo-sub">${esc(r.language)}${r.stars > 0 ? ` · ★ ${fmtNum(r.stars)}` : ""}</div>
        </div>
      </div>`
    )
    .join("");

  const awardsHtml = (persona.superlatives || [])
    .slice(0, 3)
    .map(
      (s) => `
      <div class="award-card">
        <span class="award-lbl">${esc(s.label)}</span>
        <div class="award-val">${esc(s.value)}</div>
      </div>`
    )
    .join("");

  const readmeSnippet = `[![@${user.login}'s GitHub Wrap ${year}](./posters/poster-bento-16x9.png)](https://github.com/${user.login})`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>@${esc(user.login)}'s ${year} GitHub Wrap</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700;800&family=Space+Grotesk:wght@600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --paper: #F7F5EE;
      --ink: #0A0A0C;
      --muted: #5C5A52;
      --rule: rgba(10, 10, 12, 0.14);
      --lime: #C8FF2E;
      --pink: #FF45A8;
      --lavender: #C4A7FF;
      --orange: #FF6B1A;
      --blue: #2A52FF;
      --green: #22C55E;
      --font-black: 'Archivo Black', 'Space Grotesk', system-ui, sans-serif;
      --font-display: 'Space Grotesk', system-ui, sans-serif;
      --font-sans: 'Inter', system-ui, sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, monospace;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      background: var(--paper);
      color: var(--ink);
      font-family: var(--font-sans);
      line-height: 1.45;
      overflow-x: hidden;
    }

    /* Top Nav */
    .topnav {
      max-width: 1240px;
      margin: 0 auto;
      padding: 22px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }

    .brand-lockup {
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-display);
      font-weight: 800;
      font-size: 16px;
    }

    .brand-badge {
      width: 30px;
      height: 30px;
      border-radius: 9px;
      background: var(--lime);
      border: 2px solid var(--ink);
      box-shadow: 2px 2px 0 var(--ink);
      display: grid;
      place-items: center;
      font-family: var(--font-mono);
      font-size: 14px;
      font-weight: 800;
    }

    .brand-year { font-family: var(--font-mono); font-size: 13px; color: var(--muted); font-weight: 700; }

    .nav-links { display: flex; align-items: center; gap: 18px; }
    .nav-link {
      font-family: var(--font-mono);
      font-size: 12.5px;
      font-weight: 800;
      text-decoration: none;
      color: var(--ink);
      letter-spacing: 0.06em;
      cursor: pointer;
      background: none;
      border: none;
    }

    /* Hero Section */
    .hero {
      max-width: 900px;
      margin: 18px auto 72px;
      padding: 0 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .hero-avatar {
      width: 108px;
      height: 108px;
      border-radius: 26px;
      border: 2.5px solid var(--ink);
      box-shadow: 5px 5px 0 var(--ink);
      overflow: hidden;
      background: #141418;
      margin-bottom: 18px;
    }

    .hero-avatar-img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .hero-avatar-fallback {
      width: 100%; height: 100%; display: grid; place-items: center;
      color: var(--lime); font-family: var(--font-black); font-size: 36px;
    }

    .hero-eyebrow {
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.16em;
      color: var(--muted);
      margin-bottom: 10px;
    }

    .hero h1 {
      font-family: var(--font-black);
      font-size: clamp(2.4rem, 6vw, 4.4rem);
      line-height: 1.02;
      letter-spacing: -0.035em;
      margin-bottom: 14px;
    }

    .hero-meta {
      font-size: 17px;
      color: var(--muted);
      font-weight: 500;
      margin-bottom: 28px;
    }

    /* 4 Candy Neo-Brutalist KPI Tiles */
    .candy-kpis {
      display: grid;
      grid-template-columns: repeat(4, minmax(135px, 165px));
      gap: 14px;
      justify-content: center;
      margin-bottom: 30px;
      width: 100%;
    }

    @media (max-width: 680px) {
      .candy-kpis { grid-template-columns: repeat(2, minmax(130px, 1fr)); }
    }

    .candy-tile {
      border: 2px solid var(--ink);
      border-radius: 20px;
      box-shadow: 4px 4px 0 var(--ink);
      padding: 20px 14px 16px;
      text-align: center;
      transition: transform 0.15s ease;
    }
    .candy-tile:hover { transform: translate(-2px, -2px); }
    .candy-tile.lime { background: var(--lime); }
    .candy-tile.pink { background: var(--pink); }
    .candy-tile.lavender { background: var(--lavender); }
    .candy-tile.orange { background: var(--orange); }

    .candy-val {
      font-family: var(--font-black);
      font-size: 2.1rem;
      line-height: 1;
      letter-spacing: -0.04em;
      color: var(--ink);
    }

    .candy-lbl {
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.1em;
      margin-top: 8px;
      color: var(--ink);
      opacity: 0.78;
    }

    /* Dual Pill CTAs */
    .cta-row { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }

    .pill-btn {
      font-family: var(--font-display);
      font-size: 15px;
      font-weight: 800;
      padding: 14px 26px;
      border-radius: 999px;
      border: 2px solid var(--ink);
      cursor: pointer;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      transition: transform 0.14s ease, box-shadow 0.14s ease;
    }
    .pill-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 16px rgba(10,10,12,0.14); }
    .pill-btn.solid { background: var(--ink); color: var(--lime); }
    .pill-btn.outline { background: transparent; color: var(--ink); }

    /* Section Headers */
    .section {
      max-width: 1240px;
      margin: 0 auto 84px;
      padding: 0 24px;
    }

    .section-head {
      text-align: center;
      margin-bottom: 28px;
    }

    .section-head h2 {
      font-family: var(--font-black);
      font-size: clamp(2rem, 4.4vw, 3.1rem);
      letter-spacing: -0.03em;
      margin-bottom: 8px;
    }

    .section-head p {
      color: var(--muted);
      font-size: 16px;
      max-width: 540px;
      margin: 0 auto;
    }

    /* Aspect Ratio Switcher */
    .ratio-switcher {
      display: flex;
      justify-content: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }

    .ratio-pill {
      font-family: var(--font-display);
      font-size: 14px;
      font-weight: 800;
      padding: 10px 20px;
      border-radius: 999px;
      border: 2px solid var(--ink);
      background: transparent;
      color: var(--ink);
      cursor: pointer;
    }

    .ratio-pill.active { background: var(--ink); color: #FFFFFF; }
    .ratio-pill span { font-family: var(--font-mono); font-size: 12px; opacity: 0.7; margin-left: 4px; }
    .ratio-caption {
      text-align: center;
      font-family: var(--font-mono);
      font-size: 12.5px;
      color: var(--muted);
      margin-bottom: 28px;
    }

    /* 4-Card Gallery */
    .card-gallery {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 20px;
      align-items: start;
    }

    @media (max-width: 1080px) { .card-gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 600px) { .card-gallery { grid-template-columns: 1fr; } }

    .gallery-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
    }

    .card-preview {
      width: 100%;
      border-radius: 20px;
      overflow: hidden;
      border: 2px solid var(--ink);
      box-shadow: 5px 5px 0 var(--ink);
      background: #0A0A0C;
      cursor: pointer;
      transition: transform 0.16s ease;
    }
    .card-preview:hover { transform: translateY(-3px); }
    .card-preview svg { display: block; width: 100%; height: auto; }

    .card-label {
      font-family: var(--font-mono);
      font-size: 11.5px;
      font-weight: 800;
      letter-spacing: 0.12em;
      color: var(--muted);
      text-transform: uppercase;
    }

    .swatches { display: flex; gap: 8px; align-items: center; min-height: 28px; }
    .swatch {
      width: 24px;
      height: 24px;
      border-radius: 999px;
      border: 2px solid var(--ink);
      cursor: pointer;
      position: relative;
      transition: transform 0.15s ease;
    }
    .swatch:hover { transform: scale(1.12); }
    .swatch.active { box-shadow: 0 0 0 2px var(--paper), 0 0 0 4.5px var(--ink); }

    .card-actions { display: flex; gap: 8px; width: 100%; }
    .dl-btn {
      flex: 1;
      font-family: var(--font-display);
      font-size: 13.5px;
      font-weight: 800;
      padding: 11px 14px;
      border-radius: 999px;
      border: 2px solid var(--ink);
      background: var(--ink);
      color: var(--lime);
      cursor: pointer;
    }
    .dl-btn.secondary {
      flex: 0 0 auto;
      background: transparent;
      color: var(--ink);
      padding: 11px 14px;
      font-family: var(--font-mono);
      font-size: 12px;
    }

    /* Embed / Share Section */
    .embed-box {
      max-width: 820px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 18px;
    }

    .wide-preview {
      width: 100%;
      border-radius: 22px;
      overflow: hidden;
      border: 2.5px solid var(--ink);
      box-shadow: 6px 6px 0 var(--ink);
      background: #0A0A0C;
    }
    .wide-preview svg { display: block; width: 100%; height: auto; }

    .snippet-tabs { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
    .tab-pill {
      font-family: var(--font-display);
      font-size: 13.5px;
      font-weight: 800;
      padding: 8px 18px;
      border-radius: 999px;
      border: 2px solid var(--ink);
      background: transparent;
      color: var(--ink);
      cursor: pointer;
    }
    .tab-pill.active { background: var(--ink); color: #FFFFFF; }

    .code-pill {
      width: 100%;
      background: var(--ink);
      color: #E4E4EA;
      border-radius: 999px;
      padding: 8px 8px 8px 22px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .code-pill code {
      font-family: var(--font-mono);
      font-size: 13px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .copy-pill {
      flex-shrink: 0;
      font-family: var(--font-display);
      font-size: 14px;
      font-weight: 800;
      background: var(--lime);
      color: var(--ink);
      border: none;
      border-radius: 999px;
      padding: 10px 22px;
      cursor: pointer;
    }

    /* Editorial Summary Table + AI Eras */
    .summary-grid {
      max-width: 920px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      gap: 48px;
    }

    .stat-table { border-top: 2px solid var(--ink); }
    .stat-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 16px;
      padding: 15px 4px;
      border-bottom: 1px solid var(--rule);
      font-size: 16px;
    }
    .stat-row .k { color: var(--muted); font-weight: 600; }
    .stat-row .v { font-weight: 800; text-align: right; font-family: var(--font-display); }

    .eras-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    @media (max-width: 680px) { .eras-grid { grid-template-columns: 1fr; } }

    .era-card {
      border: 2px solid var(--ink);
      border-radius: 18px;
      box-shadow: 4px 4px 0 var(--ink);
      padding: 18px 20px;
      background: #FFFFFF;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .era-top { display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 11px; font-weight: 800; color: var(--muted); }
    .era-card h3 { font-family: var(--font-black); font-size: 1.2rem; }
    .era-card p { font-size: 14px; color: var(--muted); }
    .era-repo { font-family: var(--font-mono); font-size: 12px; font-weight: 800; color: var(--blue); }

    .haiku-banner {
      background: var(--ink);
      color: #FFFFFF;
      border-radius: 26px;
      padding: 36px 28px;
      text-align: center;
      display: flex;
      flex-direction: column;
      gap: 12px;
      align-items: center;
    }
    .haiku-banner .eyebrow { font-family: var(--font-mono); font-size: 12px; font-weight: 800; color: var(--lime); letter-spacing: 0.16em; }
    .haiku-banner .lines { font-family: var(--font-display); font-size: clamp(1.25rem, 2.6vw, 1.8rem); font-weight: 700; line-height: 1.45; }
    .haiku-banner .roast { font-family: var(--font-mono); font-size: 13.5px; color: #A8A8BC; max-width: 640px; }

    /* Fullscreen Story Modal */
    .story-modal {
      position: fixed;
      inset: 0;
      background: #09090D;
      color: #FFFFFF;
      z-index: 100;
      display: none;
      flex-direction: column;
      padding: 20px;
    }
    .story-modal.open { display: flex; }

    .story-inner {
      max-width: 960px;
      width: 100%;
      margin: 0 auto;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 16px;
      min-height: 0;
    }

    .story-top { display: flex; align-items: center; gap: 14px; }
    .progress-bar { flex: 1; display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; }
    .prog-seg { height: 5px; border-radius: 99px; background: rgba(255,255,255,0.22); cursor: pointer; overflow: hidden; }
    .prog-seg .fill { width: 0%; height: 100%; background: var(--lime); transition: width 0.3s ease; }
    .prog-seg.done .fill, .prog-seg.active .fill { width: 100%; }

    .close-story {
      background: rgba(255,255,255,0.12);
      border: 1px solid rgba(255,255,255,0.2);
      color: #FFFFFF;
      font-family: var(--font-mono);
      font-size: 13px;
      font-weight: 800;
      padding: 7px 14px;
      border-radius: 999px;
      cursor: pointer;
    }

    .slide {
      display: none;
      flex: 1;
      background: #13131C;
      border: 1.5px solid rgba(255,255,255,0.12);
      border-radius: 28px;
      padding: 34px 36px;
      overflow-y: auto;
      animation: fadeSlide 0.35s ease;
    }
    .slide.active { display: flex; flex-direction: column; justify-content: space-between; gap: 22px; }
    @keyframes fadeSlide { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }

    .s-eyebrow { font-family: var(--font-mono); font-size: 12px; font-weight: 800; letter-spacing: 0.16em; color: var(--lime); }
    .s-title { font-family: var(--font-black); font-size: clamp(1.8rem, 4vw, 3rem); line-height: 1.05; letter-spacing: -0.03em; margin-top: 8px; }
    .s-lead { color: #B4B4CC; font-size: 17px; max-width: 640px; margin-top: 8px; }
    .s-giant { font-family: var(--font-black); font-size: clamp(4.2rem, 12vw, 8rem); line-height: 0.94; color: var(--lime); letter-spacing: -0.05em; }

    .s-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; }
    .s-kpi { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 18px; padding: 16px; }
    .s-kpi .kl { font-family: var(--font-mono); font-size: 11px; color: #9A9AB4; font-weight: 700; }
    .s-kpi .kv { font-family: var(--font-black); font-size: 1.9rem; margin-top: 4px; }
    .s-kpi .ks { font-family: var(--font-mono); font-size: 12px; color: #9A9AB4; margin-top: 4px; }

    .hm-wrap {
      display: grid; grid-template-columns: repeat(52, minmax(0, 1fr)); gap: 3px;
      padding: 14px; border-radius: 16px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1);
    }
    .hm-col { display: grid; grid-template-rows: repeat(7, 1fr); gap: 3px; }
    .hm-cell { aspect-ratio: 1; border-radius: 2px; min-width: 5px; }
    .hm-cell.l0 { background: #191E1A; }
    .hm-cell.l1 { background: #144D29; }
    .hm-cell.l2 { background: #1F8A44; }
    .hm-cell.l3 { background: #2DD45B; }
    .hm-cell.l4 { background: #C8FF2E; }

    .rhythm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    @media (max-width: 700px) { .rhythm-grid { grid-template-columns: 1fr; } }
    .chart-box { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 18px; padding: 16px; }
    .weekday-bars { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; height: 108px; align-items: end; margin-top: 10px; }
    .bar-col { display: flex; flex-direction: column; align-items: center; height: 100%; gap: 6px; }
    .bar-track { flex: 1; width: 100%; display: flex; align-items: flex-end; }
    .bar-fill { width: 100%; height: var(--h); border-radius: 6px; background: rgba(255,255,255,0.28); }
    .bar-col.is-peak .bar-fill { background: var(--lime); }
    .bar-lbl { font-family: var(--font-mono); font-size: 11px; color: #9A9AB4; font-weight: 700; }
    .hourly-bars { display: grid; grid-template-columns: repeat(24, 1fr); gap: 3px; height: 96px; align-items: end; margin-top: 12px; }
    .hour-bar { border-radius: 3px 3px 0 0; background: #00F5D4; opacity: 0.4; }
    .hour-bar.is-peak { background: var(--pink); opacity: 1; }

    .lang-list { display: flex; flex-direction: column; gap: 14px; }
    .lang-head { display: flex; justify-content: space-between; font-size: 15px; margin-bottom: 6px; }
    .lang-name { font-weight: 700; display: flex; align-items: center; gap: 8px; }
    .lang-name .dot { width: 10px; height: 10px; border-radius: 99px; display: inline-block; }
    .lang-meta { font-family: var(--font-mono); font-size: 13px; color: #A8A8C0; }
    .lang-track { height: 14px; border-radius: 99px; background: rgba(255,255,255,0.1); overflow: hidden; }
    .lang-fill { height: 100%; border-radius: 99px; }

    .repo-list { display: flex; flex-direction: column; gap: 10px; }
    .repo-row { display: flex; align-items: center; gap: 14px; padding: 12px 16px; border-radius: 16px; background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); }
    .repo-rank { font-family: var(--font-mono); font-weight: 800; color: var(--lime); min-width: 30px; }
    .repo-main { flex: 1; min-width: 0; }
    .repo-name { font-family: var(--font-display); font-weight: 800; font-size: 1.05rem; }
    .repo-desc { font-size: 13px; color: #9A9AB4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .repo-stats { text-align: right; font-family: var(--font-mono); }
    .repo-cmts { font-weight: 800; color: var(--lime); font-size: 14px; }
    .repo-sub { font-size: 12px; color: #9A9AB4; }
    .pill-mini { font-family: var(--font-mono); font-size: 10px; padding: 2px 6px; border-radius: 99px; border: 1px solid rgba(255,255,255,0.25); color: #B4B4CC; }

    .awards-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
    .award-card { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; padding: 16px; }
    .award-lbl { font-family: var(--font-mono); font-size: 11px; font-weight: 800; color: var(--pink); letter-spacing: 0.12em; }
    .award-val { margin-top: 6px; font-weight: 600; font-size: 15px; }

    .story-nav { display: flex; justify-content: space-between; align-items: center; }
    .s-btn {
      font-family: var(--font-mono); font-size: 13px; font-weight: 800;
      padding: 10px 20px; border-radius: 999px; border: 1.5px solid rgba(255,255,255,0.22);
      background: transparent; color: #FFFFFF; cursor: pointer;
    }
    .s-btn.primary { background: var(--lime); color: var(--ink); border-color: transparent; }

    .site-footer {
      max-width: 1240px;
      margin: 0 auto;
      padding: 24px;
      border-top: 1px solid var(--rule);
      display: flex;
      justify-content: space-between;
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--muted);
    }

    .toast {
      position: fixed;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%) translateY(24px);
      background: var(--ink);
      color: var(--lime);
      border: 2px solid var(--lime);
      font-family: var(--font-mono);
      font-size: 13px;
      font-weight: 800;
      padding: 10px 22px;
      border-radius: 999px;
      opacity: 0;
      pointer-events: none;
      transition: all 0.22s ease;
      z-index: 200;
    }
    .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
  </style>
</head>
<body>
  <header class="topnav">
    <div class="brand-lockup">
      <span class="brand-badge">GW</span>
      <span>GitHub Wrap</span>
      <span class="brand-year">${year}</span>
    </div>
    <div class="nav-links">
      <button class="nav-link" id="topStoryBtn">WATCH STORY →</button>
      <a class="nav-link" href="#cards">CARDS</a>
      <a class="nav-link" href="#summary">STATS</a>
    </div>
  </header>

  <!-- Hero Profile Banner -->
  <section class="hero">
    <div class="hero-avatar">${avatarHtml}</div>
    <div class="hero-eyebrow">GITHUB WRAP ${year}</div>
    <h1>@${esc(user.login)}'s ${year} in code</h1>
    <p class="hero-meta">${esc(arch.percentileLabel)} · ${esc(arch.title)} · mostly ${esc(topLang)}</p>

    <div class="candy-kpis">
      <div class="candy-tile lime">
        <div class="candy-val">${esc(compactNum(totals.contributions))}</div>
        <div class="candy-lbl">CONTRIBUTIONS</div>
      </div>
      <div class="candy-tile pink">
        <div class="candy-val">${cal.longestStreak?.days || 0}d</div>
        <div class="candy-lbl">LONGEST STREAK</div>
      </div>
      <div class="candy-tile lavender">
        <div class="candy-val">${esc(compactNum(totals.starsOnActiveRepos || totals.totalStars))}</div>
        <div class="candy-lbl">STARS</div>
      </div>
      <div class="candy-tile orange">
        <div class="candy-val">${esc(cal.busiestMonth?.label || "Aug")}</div>
        <div class="candy-lbl">BEST MONTH</div>
      </div>
    </div>

    <div class="cta-row">
      <button class="pill-btn solid" id="openStoryBtn">Watch @${esc(user.login)}'s story →</button>
      <a class="pill-btn outline" href="#cards">Download the cards ↓</a>
    </div>
  </section>

  <!-- 4-Card Gallery Section -->
  <section class="section" id="cards">
    <div class="section-head">
      <h2>Download the cards</h2>
      <p>Four art-directed styles. Pick a colourway and a size, then save crisp 2× HD PNGs or vector SVGs.</p>
    </div>

    <div class="ratio-switcher" role="tablist">
      <button class="ratio-pill active" data-ratio="4x5">Poster <span>4:5</span></button>
      <button class="ratio-pill" data-ratio="9x16">Story <span>9:16</span></button>
      <button class="ratio-pill" data-ratio="16x9">Wide <span>16:9</span></button>
    </div>
    <div class="ratio-caption" id="ratioCaption">1200 × 1500 px · X, LinkedIn, Bluesky & Instagram feeds</div>

    <div class="card-gallery">
      <!-- Card 1: Festival Bento -->
      <div class="gallery-item" data-card="bento">
        <div class="card-preview" id="preview-bento"></div>
        <div class="card-label" id="label-bento">BENTO · FESTIVAL ON INK</div>
        <div class="swatches">
          <button class="swatch active" data-swatch="bento:ink" style="background:#0A0A0C" title="Festival on Ink"></button>
          <button class="swatch" data-swatch="bento:cream" style="background:#F7F5EE" title="Festival on Cream"></button>
          <button class="swatch" data-swatch="bento:green" style="background:#22C55E" title="Commit Green"></button>
        </div>
        <div class="card-actions">
          <button class="dl-btn" data-dl-png="bento">Download PNG ↓</button>
          <button class="dl-btn secondary" data-dl-svg="bento">SVG</button>
        </div>
      </div>

      <!-- Card 2: Headline Ink -->
      <div class="gallery-item" data-card="neon">
        <div class="card-preview" id="preview-neon"></div>
        <div class="card-label" id="label-neon">HEADLINE · INK × LIME</div>
        <div class="swatches">
          <button class="swatch active" data-swatch="neon:lime" style="background:#C8FF2E" title="Ink × Lime"></button>
          <button class="swatch" data-swatch="neon:pink" style="background:#FF45A8" title="Ink × Hot Pink"></button>
          <button class="swatch" data-swatch="neon:cyan" style="background:#00F5D4" title="Ink × Cyan"></button>
        </div>
        <div class="card-actions">
          <button class="dl-btn" data-dl-png="neon">Download PNG ↓</button>
          <button class="dl-btn secondary" data-dl-svg="neon">SVG</button>
        </div>
      </div>

      <!-- Card 3: Swiss Editorial Print -->
      <div class="gallery-item" data-card="swiss">
        <div class="card-preview" id="preview-swiss"></div>
        <div class="card-label">SWISS · ARCHIVAL PRINT</div>
        <div class="swatches">
          <button class="swatch active" style="background:#E63B2E" title="Archival Vermilion"></button>
        </div>
        <div class="card-actions">
          <button class="dl-btn" data-dl-png="swiss">Download PNG ↓</button>
          <button class="dl-btn secondary" data-dl-svg="swiss">SVG</button>
        </div>
      </div>

      <!-- Card 4: Terminal Receipt -->
      <div class="gallery-item" data-card="receipt">
        <div class="card-preview" id="preview-receipt"></div>
        <div class="card-label">RECEIPT · THERMAL SLIP</div>
        <div class="swatches">
          <button class="swatch active" style="background:#FBFBF5" title="Thermal Paper"></button>
        </div>
        <div class="card-actions">
          <button class="dl-btn" data-dl-png="receipt">Download PNG ↓</button>
          <button class="dl-btn secondary" data-dl-svg="receipt">SVG</button>
        </div>
      </div>
    </div>
  </section>

  <!-- Share & Embed Section -->
  <section class="section">
    <div class="section-head">
      <h2>Share or embed anywhere</h2>
      <p>Drop the wide card in your GitHub Profile README, or grab your AI-written launch caption.</p>
    </div>

    <div class="embed-box">
      <div class="wide-preview" id="widePreview"></div>
      <div class="snippet-tabs">
        <button class="tab-pill active" data-snippet="x">X / Twitter Post</button>
        <button class="tab-pill" data-snippet="linkedin">LinkedIn Post</button>
        <button class="tab-pill" data-snippet="readme">README (Markdown)</button>
      </div>
      <div class="code-pill">
        <code id="snippetText"></code>
        <button class="copy-pill" id="copySnippetBtn">Copy</button>
      </div>
      <button class="nav-link" id="downloadWideBtn">Download this wide banner (1600 × 900) ↓</button>
    </div>
  </section>

  <!-- Plaintext Summary + Coding Eras + Haiku -->
  <section class="section" id="summary">
    <div class="summary-grid">
      <div>
        <div class="section-head" style="margin-bottom:24px;">
          <h2>${esc(user.name)}'s ${year} on GitHub</h2>
        </div>
        <div class="stat-table">
          <div class="stat-row"><span class="k">Total contributions</span><span class="v">${fmtNum(totals.contributions)} (${cal.activeDays} active days · ${cal.activePercent}%)</span></div>
          <div class="stat-row"><span class="k">Longest streak</span><span class="v">${cal.longestStreak?.days || 0} days (${esc(formatDateShort(cal.longestStreak?.startDate))} – ${esc(formatDateShort(cal.longestStreak?.endDate))})</span></div>
          <div class="stat-row"><span class="k">Most productive month</span><span class="v">${esc(cal.busiestMonth?.label || "Aug")} (${fmtNum(cal.busiestMonth?.count || 0)} contributions)</span></div>
          <div class="stat-row"><span class="k">Peak clock & weekday</span><span class="v">${esc(formatHour12(commits.peakHour ?? 1))} (${esc(commits.chronotype || "Builder")}) · ${esc(cal.busiestWeekday?.day || "Wed")}s</span></div>
          <div class="stat-row"><span class="k">Pull requests & reviews</span><span class="v">${fmtNum(totals.pullRequests)} PRs · ${fmtNum(totals.prReviews)} reviews</span></div>
          <div class="stat-row"><span class="k">Top languages</span><span class="v">${esc((data.languages || []).slice(0, 5).map((l) => `${l.name} ${l.percent}%`).join(", "))}</span></div>
          <div class="stat-row"><span class="k">Archetype & standing</span><span class="v">${esc(arch.title)} · ${esc(arch.percentileLabel)}</span></div>
        </div>
      </div>

      <div>
        <div class="section-head" style="margin-bottom:20px;">
          <h2>Your ${year} Coding Eras</h2>
          <p>Quarterly chapters synthesized from your actual repo and language shifts.</p>
        </div>
        <div class="eras-grid">${erasHtml}</div>
      </div>

      <div class="haiku-banner">
        <div class="eyebrow">AI CREATIVE DIRECTOR // YEAR HAIKU</div>
        <div class="lines">${(persona.haiku || []).map((l) => `<div>${esc(l)}</div>`).join("")}</div>
        <div class="roast">“${esc(persona.commitRoast || "")}”</div>
      </div>
    </div>
  </section>

  <footer class="site-footer">
    <span>GITHUB WRAP ${year} · LOCAL-FIRST OPEN SOURCE</span>
    <span>github.com/${esc(user.login)}</span>
  </footer>

  <!-- Fullscreen 8-Slide Interactive Story Player Modal -->
  <div class="story-modal" id="storyModal" aria-hidden="true">
    <div class="story-inner">
      <div class="story-top">
        <div class="progress-bar">
          ${Array.from({ length: 8 }, (_, i) => `<div class="prog-seg ${i === 0 ? "active" : ""}" data-goto="${i}"><div class="fill"></div></div>`).join("")}
        </div>
        <button class="close-story" id="closeStoryBtn">✕ Close</button>
      </div>

      <!-- Slide 1 -->
      <section class="slide active" data-slide="0">
        <div style="text-align:center; margin:auto; display:flex; flex-direction:column; align-items:center; gap:16px;">
          <span class="s-eyebrow">${esc(persona.headline?.eyebrow || `YOUR ${year} IN CODE`)}</span>
          <div class="hero-avatar" style="border-color:var(--lime); box-shadow:0 0 0 4px rgba(200,255,46,0.2);">${avatarHtml}</div>
          <div class="s-title">${esc(user.name)}</div>
          <div style="font-family:var(--font-mono); color:var(--lime); font-weight:700;">@${esc(user.login)} · ${esc(arch.badge)}</div>
          <p class="s-lead">${esc(persona.headline?.opener || "")}</p>
        </div>
      </section>

      <!-- Slide 2 -->
      <section class="slide" data-slide="1">
        <div>
          <span class="s-eyebrow">01 // THE HEADLINE NUMBERS</span>
          <div class="s-giant" style="margin-top:14px;">${fmtNum(totals.contributions)}</div>
          <div class="s-title">contributions shipped in ${year}.</div>
          <p class="s-lead">${esc(persona.headline?.subline || "")}</p>
        </div>
        <div class="s-kpis">
          <div class="s-kpi"><div class="kl">ACTIVE DAYS</div><div class="kv">${cal.activeDays}</div><div class="ks">${cal.activePercent}% of year</div></div>
          <div class="s-kpi"><div class="kl">COMMITS</div><div class="kv">${fmtNum(totals.commits)}</div><div class="ks">${totals.activeRepos} active repos</div></div>
          <div class="s-kpi"><div class="kl">PRS / REVIEWS</div><div class="kv">${fmtNum(totals.pullRequests)} / ${fmtNum(totals.prReviews)}</div><div class="ks">team velocity</div></div>
          <div class="s-kpi"><div class="kl">BUSIEST DAY</div><div class="kv">${fmtNum(cal.busiestDay?.count || 0)}</div><div class="ks">${esc(formatDateShort(cal.busiestDay?.date))}</div></div>
        </div>
      </section>

      <!-- Slide 3 -->
      <section class="slide" data-slide="2">
        <div>
          <span class="s-eyebrow">02 // YOUR CODING RHYTHM</span>
          <div class="s-title">Peak power hit at ${esc(formatHour12(commits.peakHour ?? 1))} — classic ${esc(commits.chronotype || "Builder")}.</div>
        </div>
        <div class="hm-wrap">${heatCellsHtml}</div>
        <div class="rhythm-grid">
          <div class="chart-box">
            <div class="s-eyebrow">WEEKDAY CADENCE · PEAK ${esc((cal.busiestWeekday?.day || "WED").toUpperCase())}</div>
            <div class="weekday-bars">${weekdayBarsHtml}</div>
          </div>
          <div class="chart-box">
            <div class="s-eyebrow">24-HOUR CLOCK · ${cal.longestStreak?.days || 0}D STREAK</div>
            <div class="hourly-bars">${hourlyBarsHtml}</div>
          </div>
        </div>
      </section>

      <!-- Slide 4 -->
      <section class="slide" data-slide="3">
        <div>
          <span class="s-eyebrow">03 // LANGUAGE DNA</span>
          <div class="s-title">${esc(topLang)} led the stack at ${data.languages?.[0]?.percent || 100}%.</div>
          <p class="s-lead">Weighted across the repositories you actively shipped to in ${year}.</p>
        </div>
        <div class="lang-list">${languagesHtml}</div>
      </section>

      <!-- Slide 5 -->
      <section class="slide" data-slide="4">
        <div>
          <span class="s-eyebrow">04 // QUARTERLY CODING ERAS</span>
          <div class="s-title">Four seasons. One trajectory.</div>
        </div>
        <div class="eras-grid" style="color:var(--ink);">${erasHtml}</div>
      </section>

      <!-- Slide 6 -->
      <section class="slide" data-slide="5">
        <div>
          <span class="s-eyebrow">05 // TOP REPOSITORIES</span>
          <div class="s-title">Where your commits actually landed.</div>
        </div>
        <div class="repo-list">${reposHtml}</div>
      </section>

      <!-- Slide 7 -->
      <section class="slide" data-slide="6">
        <div>
          <span class="s-eyebrow">06 // COMMIT CONFESSIONS</span>
          <div class="s-title">We read your git log so you didn't have to.</div>
          <p class="s-lead" style="color:#FFFFFF;">“${esc(persona.commitRoast || "")}”</p>
        </div>
        <div class="awards-grid">${awardsHtml}</div>
        <div class="s-kpis">
          <div class="s-kpi"><div class="kl">FEAT : FIX RATIO</div><div class="kv">${commits.featFixRatio ?? 1}x</div><div class="ks">${commits.conventionalPercent || 0}% conventional</div></div>
          <div class="s-kpi"><div class="kl">SHORTEST COMMIT</div><div class="kv" style="font-size:1.3rem; font-family:var(--font-mono);">"${esc(commits.shortestCommit?.message || "wip")}"</div><div class="ks">${esc(commits.shortestCommit?.repo || "")}</div></div>
          <div class="s-kpi"><div class="kl">LATEST NIGHT PUSH</div><div class="kv" style="font-size:1.45rem;">${esc(commits.latestNightCommit?.time || "01:00")}</div><div class="ks">${esc((commits.latestNightCommit?.message || "").slice(0, 34))}</div></div>
        </div>
      </section>

      <!-- Slide 8 -->
      <section class="slide" data-slide="7">
        <div style="text-align:center; margin:auto; display:flex; flex-direction:column; align-items:center; gap:16px;">
          <span class="s-eyebrow">07 // YOUR DEVELOPER ARCHETYPE</span>
          <div class="s-title" style="color:var(--lime);">${esc(arch.title)}</div>
          <p class="s-lead">${esc(arch.tagline)}</p>
          <div style="font-family:var(--font-mono); color:var(--pink); font-weight:800;">AURA: ${esc(arch.aura?.vibe || "")} · ${esc(arch.percentileLabel)}</div>
          <button class="s-btn primary" id="storyToCardsBtn" style="margin-top:8px; padding:14px 28px;">Download My Posters →</button>
        </div>
      </section>

      <div class="story-nav">
        <button class="s-btn" id="prevSlideBtn">← Prev</button>
        <span style="font-family:var(--font-mono); font-size:12px; color:#9A9AB4;" id="slideCounter">1 / 8 · Use ← → keys</span>
        <button class="s-btn primary" id="nextSlideBtn">Next →</button>
      </div>
    </div>
  </div>

  <div class="toast" id="toast">Copied!</div>

  <script>
    const POSTERS = ${safeJsonForScript(posterMap)};
    const META = ${safeJsonForScript({
      login: user.login,
      year,
      snippets: {
        x: persona.shareCopy?.x || "",
        linkedin: persona.shareCopy?.linkedin || "",
        readme: readmeSnippet,
      },
    })};

    const RATIO_CAPTIONS = {
      "4x5": "1200 × 1500 px · X, LinkedIn, Bluesky & Instagram feeds",
      "9x16": "1080 × 1920 px · Instagram, TikTok & X vertical stories",
      "16x9": "1600 × 900 px · GitHub Profile README & Open Graph banners",
    };

    const SWATCH_LABELS = {
      "bento:ink": "BENTO · FESTIVAL ON INK",
      "bento:cream": "BENTO · FESTIVAL ON CREAM",
      "bento:green": "BENTO · COMMIT GREEN",
      "neon:lime": "HEADLINE · INK × LIME",
      "neon:pink": "HEADLINE · INK × HOT PINK",
      "neon:cyan": "HEADLINE · INK × CYAN",
    };

    let currentRatio = "4x5";
    const activeSwatch = { bento: "ink", neon: "lime", swiss: "default", receipt: "default" };
    let currentSnippet = "x";

    const toast = document.getElementById("toast");
    function showToast(msg) {
      toast.textContent = msg;
      toast.classList.add("show");
      setTimeout(() => toast.classList.remove("show"), 2200);
    }

    function posterKey(theme, ratio) {
      const sw = activeSwatch[theme];
      if (sw && sw !== "default") {
        const k = theme + "-" + sw + "-" + ratio;
        if (POSTERS[k]) return k;
      }
      return theme + "-" + ratio;
    }

    function renderGallery() {
      ["bento", "neon", "swiss", "receipt"].forEach((theme) => {
        const key = posterKey(theme, currentRatio);
        const el = document.getElementById("preview-" + theme);
        if (el) el.innerHTML = POSTERS[key] || "";
      });
      const wideKey = posterKey("bento", "16x9");
      document.getElementById("widePreview").innerHTML = POSTERS[wideKey] || "";
      document.getElementById("ratioCaption").textContent = RATIO_CAPTIONS[currentRatio] || "";
    }

    function downloadSvg(svgText, filename) {
      const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Saved " + filename);
    }

    function downloadPng(svgText, filename) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgText, "image/svg+xml");
      const svgEl = doc.querySelector("svg");
      const w = Number(svgEl?.getAttribute("width") || 1200);
      const h = Number(svgEl?.getAttribute("height") || 1500);
      const scale = 2;

      const blob = new Blob([svgText], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = w * scale;
        canvas.height = h * scale;
        const ctx = canvas.getContext("2d");
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        canvas.toBlob((pngBlob) => {
          const pngUrl = URL.createObjectURL(pngBlob);
          const a = document.createElement("a");
          a.href = pngUrl;
          a.download = filename;
          a.click();
          URL.revokeObjectURL(pngUrl);
          showToast("Saved HD PNG!");
        }, "image/png");
      };
      img.src = url;
    }

    // Ratio toggles
    document.querySelectorAll("[data-ratio]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentRatio = btn.getAttribute("data-ratio");
        document.querySelectorAll("[data-ratio]").forEach((b) => b.classList.toggle("active", b === btn));
        renderGallery();
      });
    });

    // Swatch toggles
    document.querySelectorAll("[data-swatch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [theme, sw] = btn.getAttribute("data-swatch").split(":");
        activeSwatch[theme] = sw;
        btn.parentElement.querySelectorAll(".swatch").forEach((s) => s.classList.toggle("active", s === btn));
        const lbl = document.getElementById("label-" + theme);
        if (lbl && SWATCH_LABELS[theme + ":" + sw]) lbl.textContent = SWATCH_LABELS[theme + ":" + sw];
        renderGallery();
      });
    });

    // Per-card downloads
    document.querySelectorAll("[data-dl-png]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const theme = btn.getAttribute("data-dl-png");
        const key = posterKey(theme, currentRatio);
        downloadPng(POSTERS[key], "github-wrap-" + META.login + "-" + META.year + "-" + key + ".png");
      });
    });
    document.querySelectorAll("[data-dl-svg]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const theme = btn.getAttribute("data-dl-svg");
        const key = posterKey(theme, currentRatio);
        downloadSvg(POSTERS[key], "github-wrap-" + META.login + "-" + META.year + "-" + key + ".svg");
      });
    });
    document.getElementById("downloadWideBtn").addEventListener("click", () => {
      const key = posterKey("bento", "16x9");
      downloadPng(POSTERS[key], "github-wrap-" + META.login + "-" + META.year + "-" + key + ".png");
    });

    // Snippet tabs
    const snippetEl = document.getElementById("snippetText");
    function renderSnippet() {
      snippetEl.textContent = META.snippets[currentSnippet] || "";
    }
    document.querySelectorAll("[data-snippet]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentSnippet = btn.getAttribute("data-snippet");
        document.querySelectorAll("[data-snippet]").forEach((b) => b.classList.toggle("active", b === btn));
        renderSnippet();
      });
    });
    document.getElementById("copySnippetBtn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(META.snippets[currentSnippet] || "");
        showToast("Copied to clipboard!");
      } catch {
        showToast("Copy manually from box");
      }
    });

    // Fullscreen Story Player
    const modal = document.getElementById("storyModal");
    const slides = [...modal.querySelectorAll(".slide")];
    const segs = [...modal.querySelectorAll(".prog-seg")];
    const slideCounter = document.getElementById("slideCounter");
    let currentSlide = 0;

    function goSlide(idx) {
      currentSlide = Math.max(0, Math.min(slides.length - 1, idx));
      slides.forEach((s, i) => s.classList.toggle("active", i === currentSlide));
      segs.forEach((s, i) => {
        s.classList.toggle("done", i < currentSlide);
        s.classList.toggle("active", i === currentSlide);
      });
      slideCounter.textContent = (currentSlide + 1) + " / " + slides.length + " · Use ← → keys";
      document.getElementById("prevSlideBtn").disabled = currentSlide === 0;
      document.getElementById("nextSlideBtn").textContent = currentSlide === slides.length - 1 ? "Replay ↺" : "Next →";
    }

    function openStory() {
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      goSlide(0);
    }
    function closeStory() {
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    document.getElementById("openStoryBtn").addEventListener("click", openStory);
    document.getElementById("topStoryBtn").addEventListener("click", openStory);
    document.getElementById("closeStoryBtn").addEventListener("click", closeStory);
    document.getElementById("storyToCardsBtn").addEventListener("click", () => {
      closeStory();
      document.getElementById("cards").scrollIntoView({ behavior: "smooth" });
    });
    document.getElementById("prevSlideBtn").addEventListener("click", () => goSlide(currentSlide - 1));
    document.getElementById("nextSlideBtn").addEventListener("click", () => {
      if (currentSlide === slides.length - 1) goSlide(0);
      else goSlide(currentSlide + 1);
    });
    segs.forEach((seg) => seg.addEventListener("click", () => goSlide(Number(seg.getAttribute("data-goto")))));

    document.addEventListener("keydown", (e) => {
      if (!modal.classList.contains("open")) return;
      if (e.key === "Escape") closeStory();
      else if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        if (currentSlide < slides.length - 1) goSlide(currentSlide + 1);
      } else if (e.key === "ArrowLeft") {
        if (currentSlide > 0) goSlide(currentSlide - 1);
      }
    });

    renderGallery();
    renderSnippet();
  </script>
</body>
</html>
`;
}
