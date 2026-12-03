/**
 * Generates the self-contained Neo-Brutalist Profile Hub + 4-Card Gallery
 * + Fullscreen Kinetic 8-Slide Spotify-style Story Player (each slide has its own
 * full-bleed color world, film-grain print texture, animated count-ups, tilted zine
 * stickers, rubber-stamp slam, auto-advance progress bars, and canvas confetti finale).
 *
 * Works both statically (local wrapped.html) and dynamically (hosted web app at /u/:username).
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

export function renderWrappedHtml(data, persona, posterMap, options = {}) {
  const hosted = Boolean(options.hosted);
  const baseUrl = (options.baseUrl || "").replace(/\/$/, "");
  const authEnabled = Boolean(options.authEnabled);
  const viewerLogin = options.viewerLogin || null;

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
    .map((d, i) => {
      const pct = Math.max(10, Math.round((d.count / maxWeekday) * 100));
      const isPeak = d.day === cal.busiestWeekday?.day;
      return `
      <div class="bar-col ${isPeak ? "is-peak" : ""}" style="--d:${i * 55}ms">
        <div class="bar-track"><div class="bar-fill" style="--h:${pct}%"></div></div>
        <span class="bar-lbl">${esc(d.day.toUpperCase())}</span>
      </div>`;
    })
    .join("");

  const hourly = commits.hourly || Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  const maxHour = Math.max(1, ...hourly.map((h) => h.count));
  const hourlyBarsHtml = hourly
    .map((h) => {
      const pct = Math.max(8, Math.round((h.count / maxHour) * 100));
      const isPeak = h.hour === commits.peakHour;
      return `<div class="hour-bar ${isPeak ? "is-peak" : ""}" style="--h:${pct}%" title="${String(h.hour).padStart(2, "0")}:00 — ${h.count} commits"></div>`;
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

  const langColors = ["#C8FF2E", "#0A0A0C", "#C4A7FF", "#FF6B1A", "#2A52FF", "#FFFFFF"];
  const languagesHtml = (data.languages || [])
    .slice(0, 5)
    .map((l, idx) => {
      const barFill = langColors[idx % langColors.length];
      const darkText = barFill === "#C8FF2E" || barFill === "#C4A7FF" || barFill === "#FFFFFF";
      return `
      <div class="brut-lang-row" style="--d:${idx * 90}ms">
        <div class="brut-lang-head">
          <span class="brut-lang-name"><span class="rank-tag">#${idx + 1}</span> ${esc(l.name)}</span>
          <span class="brut-lang-pct">${l.percent}%</span>
        </div>
        <div class="brut-lang-track">
          <div class="brut-lang-fill" style="--w:${Math.max(8, l.percent)}%; background:${barFill}; color:${darkText ? "#0A0A0C" : "#FFFFFF"}">
            ${l.repos} repo${l.repos === 1 ? "" : "s"}
          </div>
        </div>
      </div>`;
    })
    .join("");

  const eraPalette = ["#C8FF2E", "#FF45A8", "#C4A7FF", "#FF6B1A"];
  const eraTilts = ["-1.4deg", "1.3deg", "0.9deg", "-1.2deg"];
  const storyErasHtml = (persona.eras || [])
    .slice(0, 4)
    .map(
      (e, i) => `
      <div class="zine-era" style="--tilt:${eraTilts[i % 4]}; --d:${i * 110}ms; --accent:${eraPalette[i % 4]}">
        <div class="zine-tape"></div>
        <div class="zine-top">
          <span class="zine-q">${esc(e.quarter)} // ${esc(e.months)}</span>
          <span class="zine-lang">${esc(e.dominantLang)}</span>
        </div>
        <h3>${esc(e.title)}</h3>
        <p>${esc(e.vibe)}</p>
        <div class="zine-repo">↳ ${esc(e.anchorRepo)}</div>
      </div>`
    )
    .join("");

  const hubErasHtml = (persona.eras || [])
    .slice(0, 4)
    .map(
      (e, i) => `
      <div class="era-card" style="--accent:${eraPalette[i % 4]}">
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

  const lineupReposHtml = (data.topRepos || [])
    .slice(0, 5)
    .map(
      (r, i) => `
      <div class="lineup-row ${i === 0 ? "headliner" : ""}" style="--d:${i * 90}ms">
        <div class="lineup-rank">0${i + 1}</div>
        <div class="lineup-main">
          <div class="lineup-name">${esc(r.name)} ${r.isPrivate ? '<span class="lineup-priv">STEALTH</span>' : ""}</div>
          <div class="lineup-meta">${esc(r.language)}${r.stars > 0 ? ` · ★ ${fmtNum(r.stars)}` : ""}${r.description ? ` — ${esc(r.description.slice(0, 52))}` : ""}</div>
        </div>
        <div class="lineup-badge">${fmtNum(r.commits)} CMTS</div>
      </div>`
    )
    .join("");

  const dossierAwardsHtml = (persona.superlatives || [])
    .slice(0, 3)
    .map(
      (s, i) => `
      <div class="dossier-item" style="--d:${i * 100}ms">
        <span class="dossier-tag">${esc(s.label)}</span>
        <div class="dossier-val">${esc(s.value)}</div>
      </div>`
    )
    .join("");

  const cardUrl = hosted && baseUrl
    ? `${baseUrl}/api/card?user=${encodeURIComponent(user.login)}&theme=bento&ratio=16x9&year=${year}`
    : `./posters/poster-bento-16x9.png`;

  const readmeSnippet = `[![@${user.login}'s GitHub Wrap ${year}](${cardUrl})](${hosted && baseUrl ? `${baseUrl}/u/${encodeURIComponent(user.login)}` : `https://github.com/${user.login}`})`;
  const htmlSnippet = `<a href="${hosted && baseUrl ? `${baseUrl}/u/${encodeURIComponent(user.login)}` : `https://github.com/${user.login}`}"><img src="${cardUrl}" alt="@${user.login}'s GitHub Wrap ${year}" width="800" /></a>`;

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
      --red: #E63B2E;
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
      text-decoration: none;
      color: var(--ink);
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
      font-size: 13px;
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

    .hero-meta { font-size: 17px; color: var(--muted); font-weight: 500; margin-bottom: 28px; }

    /* 4 Candy Neo-Brutalist KPI Tiles */
    .candy-kpis {
      display: grid;
      grid-template-columns: repeat(4, minmax(135px, 165px));
      gap: 14px;
      justify-content: center;
      margin-bottom: 30px;
      width: 100%;
    }
    @media (max-width: 680px) { .candy-kpis { grid-template-columns: repeat(2, minmax(130px, 1fr)); } }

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
    .candy-val { font-family: var(--font-black); font-size: 2.1rem; line-height: 1; letter-spacing: -0.04em; color: var(--ink); }
    .candy-lbl { font-family: var(--font-mono); font-size: 11px; font-weight: 800; letter-spacing: 0.1em; margin-top: 8px; color: var(--ink); opacity: 0.78; }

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
    .section { max-width: 1240px; margin: 0 auto 84px; padding: 0 24px; }
    .section-head { text-align: center; margin-bottom: 28px; }
    .section-head h2 { font-family: var(--font-black); font-size: clamp(2rem, 4.4vw, 3.1rem); letter-spacing: -0.03em; margin-bottom: 8px; }
    .section-head p { color: var(--muted); font-size: 16px; max-width: 540px; margin: 0 auto; }

    .ratio-switcher { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
    .ratio-pill { font-family: var(--font-display); font-size: 14px; font-weight: 800; padding: 10px 20px; border-radius: 999px; border: 2px solid var(--ink); background: transparent; color: var(--ink); cursor: pointer; }
    .ratio-pill.active { background: var(--ink); color: #FFFFFF; }
    .ratio-pill span { font-family: var(--font-mono); font-size: 12px; opacity: 0.7; margin-left: 4px; }
    .ratio-caption { text-align: center; font-family: var(--font-mono); font-size: 12.5px; color: var(--muted); margin-bottom: 28px; }

    /* 4-Card Gallery */
    .card-gallery { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; align-items: start; }
    @media (max-width: 1080px) { .card-gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 600px) { .card-gallery { grid-template-columns: 1fr; } }

    .gallery-item { display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .card-preview { width: 100%; border-radius: 20px; overflow: hidden; border: 2px solid var(--ink); box-shadow: 5px 5px 0 var(--ink); background: #0A0A0C; cursor: pointer; transition: transform 0.16s ease; }
    .card-preview:hover { transform: translateY(-3px); }
    .card-preview svg { display: block; width: 100%; height: auto; }
    .card-label { font-family: var(--font-mono); font-size: 11.5px; font-weight: 800; letter-spacing: 0.12em; color: var(--muted); text-transform: uppercase; }
    .swatches { display: flex; gap: 8px; align-items: center; min-height: 28px; }
    .swatch { width: 24px; height: 24px; border-radius: 999px; border: 2px solid var(--ink); cursor: pointer; transition: transform 0.15s ease; }
    .swatch:hover { transform: scale(1.12); }
    .swatch.active { box-shadow: 0 0 0 2px var(--paper), 0 0 0 4.5px var(--ink); }
    .card-actions { display: flex; gap: 8px; width: 100%; }
    .dl-btn { flex: 1; font-family: var(--font-display); font-size: 13.5px; font-weight: 800; padding: 11px 14px; border-radius: 999px; border: 2px solid var(--ink); background: var(--ink); color: var(--lime); cursor: pointer; }
    .dl-btn.secondary { flex: 0 0 auto; background: transparent; color: var(--ink); padding: 11px 14px; font-family: var(--font-mono); font-size: 12px; }

    /* Embed / Share */
    .embed-box { max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 18px; }
    .wide-preview { width: 100%; border-radius: 22px; overflow: hidden; border: 2.5px solid var(--ink); box-shadow: 6px 6px 0 var(--ink); background: #0A0A0C; }
    .wide-preview svg { display: block; width: 100%; height: auto; }
    .snippet-tabs { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
    .tab-pill { font-family: var(--font-display); font-size: 13.5px; font-weight: 800; padding: 8px 18px; border-radius: 999px; border: 2px solid var(--ink); background: transparent; color: var(--ink); cursor: pointer; }
    .tab-pill.active { background: var(--ink); color: #FFFFFF; }
    .code-pill { width: 100%; background: var(--ink); color: #E4E4EA; border-radius: 999px; padding: 8px 8px 8px 22px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .code-pill code { font-family: var(--font-mono); font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .copy-pill { flex-shrink: 0; font-family: var(--font-display); font-size: 14px; font-weight: 800; background: var(--lime); color: var(--ink); border: none; border-radius: 999px; padding: 10px 22px; cursor: pointer; }

    /* Summary Table & Eras */
    .summary-grid { max-width: 920px; margin: 0 auto; display: flex; flex-direction: column; gap: 48px; }
    .stat-table { border-top: 2px solid var(--ink); }
    .stat-row { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 15px 4px; border-bottom: 1px solid var(--rule); font-size: 16px; }
    .stat-row .k { color: var(--muted); font-weight: 600; }
    .stat-row .v { font-weight: 800; text-align: right; font-family: var(--font-display); }
    .eras-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    @media (max-width: 680px) { .eras-grid { grid-template-columns: 1fr; } }
    .era-card { border: 2px solid var(--ink); border-radius: 18px; box-shadow: 4px 4px 0 var(--ink); padding: 18px 20px; background: #FFFFFF; display: flex; flex-direction: column; gap: 8px; border-top: 8px solid var(--accent); }
    .era-top { display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 11px; font-weight: 800; color: var(--muted); }
    .era-card h3 { font-family: var(--font-black); font-size: 1.2rem; }
    .era-card p { font-size: 14px; color: var(--muted); }
    .era-repo { font-family: var(--font-mono); font-size: 12px; font-weight: 800; color: var(--blue); }

    /* Viral Conversion Banner */
    .cta-banner {
      background: var(--ink);
      color: #FFFFFF;
      padding: 68px 24px;
      text-align: center;
      margin-top: 32px;
    }
    .cta-banner .eyebrow { font-family: var(--font-mono); font-size: 12px; font-weight: 800; color: var(--lime); letter-spacing: 0.18em; margin-bottom: 12px; }
    .cta-banner h2 { font-family: var(--font-black); font-size: clamp(2rem, 5vw, 3.3rem); letter-spacing: -0.03em; margin-bottom: 24px; }
    .unwrap-form {
      max-width: 520px;
      margin: 0 auto 18px;
      background: #FFFFFF;
      border-radius: 999px;
      padding: 6px 6px 6px 22px;
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .unwrap-form input {
      flex: 1;
      border: none;
      outline: none;
      font-family: var(--font-mono);
      font-size: 15px;
      font-weight: 700;
      color: var(--ink);
      background: transparent;
    }
    .unwrap-form button {
      border: none;
      border-radius: 999px;
      background: var(--ink);
      color: var(--lime);
      font-family: var(--font-display);
      font-size: 14px;
      font-weight: 800;
      padding: 13px 22px;
      cursor: pointer;
    }
    .auth-link {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-mono);
      font-size: 13px;
      font-weight: 700;
      color: var(--lime);
      text-decoration: underline;
      text-underline-offset: 4px;
    }

    /* ============================================================
       FULLSCREEN KINETIC 8-SLIDE SPOTIFY-STYLE STORY PLAYER
       Each slide has its OWN bold full-bleed color world & motion!
       ============================================================ */
    .story-modal {
      position: fixed;
      inset: 0;
      background: #060608;
      z-index: 150;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .story-modal.open { display: flex; }

    .story-shell {
      position: relative;
      width: min(520px, 100%);
      height: min(860px, calc(100vh - 32px));
      border-radius: 34px;
      overflow: hidden;
      border: 3px solid rgba(255,255,255,0.18);
      box-shadow: 0 32px 90px rgba(0, 0, 0, 0.78);
      display: flex;
      flex-direction: column;
      background: #0A0A0C;
      user-select: none;
    }

    @media (max-width: 560px) {
      .story-modal { padding: 0; }
      .story-shell { width: 100%; height: 100vh; border-radius: 0; border: none; }
    }

    /* Subtle risograph / film grain overlay across the whole story stage */
    .story-grain {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 30;
      opacity: 0.085;
      background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
      mix-blend-mode: overlay;
    }

    #confettiCanvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 25;
    }

    /* Floating Top Story Chrome */
    .story-chrome {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      padding: 16px 18px 10px;
      z-index: 40;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: linear-gradient(180deg, rgba(0,0,0,0.42) 0%, transparent 100%);
    }

    .progress-bar { display: grid; grid-template-columns: repeat(8, 1fr); gap: 5px; }
    .prog-seg { height: 4px; border-radius: 99px; background: rgba(255,255,255,0.28); overflow: hidden; cursor: pointer; }
    .prog-seg .fill { height: 100%; width: 0%; background: #FFFFFF; border-radius: 99px; }
    .prog-seg.done .fill { width: 100%; transition: none; }
    .prog-seg.active .fill { width: 100%; transition: width 6.5s linear; }
    .story-shell.paused .prog-seg.active .fill { transition: none; }

    .chrome-row { display: flex; justify-content: space-between; align-items: center; }
    .chrome-user {
      display: flex; align-items: center; gap: 8px;
      font-family: var(--font-mono); font-size: 12px; font-weight: 800;
      color: #FFFFFF; text-shadow: 0 1px 4px rgba(0,0,0,0.45);
    }
    .chrome-btns { display: flex; gap: 6px; }
    .chrome-btn {
      background: rgba(10, 10, 12, 0.52);
      backdrop-filter: blur(8px);
      border: 1.5px solid rgba(255,255,255,0.28);
      color: #FFFFFF;
      font-family: var(--font-mono);
      font-size: 11.5px;
      font-weight: 800;
      padding: 5px 12px;
      border-radius: 999px;
      cursor: pointer;
    }

    /* Tap Zones (Left / Right) */
    .tap-zone {
      position: absolute;
      top: 72px;
      bottom: 78px;
      width: 24%;
      z-index: 35;
      cursor: pointer;
    }
    .tap-zone.left { left: 0; }
    .tap-zone.right { right: 0; }

    /* Story Slides Base */
    .slide {
      position: relative;
      display: none;
      flex: 1;
      padding: 78px 26px 86px;
      overflow: hidden;
      flex-direction: column;
      justify-content: space-between;
    }
    .slide.active { display: flex; }

    @keyframes popIn {
      0% { opacity: 0; transform: translateY(28px) scale(0.92); }
      100% { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes slamSticker {
      0% { opacity: 0; transform: scale(1.7) rotate(-14deg); }
      70% { opacity: 1; transform: scale(0.96) rotate(-4deg); }
      100% { opacity: 1; transform: scale(1) rotate(-5deg); }
    }
    @keyframes marqueeScroll {
      0% { transform: translateX(0); }
      100% { transform: translateX(-50%); }
    }
    @keyframes floatOrb {
      0%, 100% { transform: translate(0, 0) scale(1); }
      50% { transform: translate(16px, -22px) scale(1.08); }
    }
    @keyframes riseBar {
      from { transform: scaleY(0); }
      to { transform: scaleY(1); }
    }
    @keyframes growX {
      from { width: 0%; }
      to { width: var(--w); }
    }

    .anim-pop { opacity: 0; animation: popIn 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; animation-delay: var(--d, 0ms); }

    /* ---- SLIDE 1: ACID LIME KINETIC MARQUEE OPENER ---- */
    .slide-s1 {
      background: var(--lime);
      color: var(--ink);
      justify-content: center;
      align-items: center;
      text-align: center;
      gap: 18px;
    }
    .marquee-band {
      position: absolute;
      left: -20%;
      width: 140%;
      background: var(--ink);
      color: var(--lime);
      font-family: var(--font-black);
      font-size: 14px;
      letter-spacing: 0.14em;
      padding: 8px 0;
      overflow: hidden;
      white-space: nowrap;
      pointer-events: none;
    }
    .marquee-band.top { top: 88px; transform: rotate(-4deg); }
    .marquee-band.bottom { bottom: 92px; transform: rotate(-4deg); background: var(--pink); color: #FFFFFF; }
    .marquee-track { display: inline-block; animation: marqueeScroll 14s linear infinite; }
    .s1-avatar {
      width: 122px; height: 122px; border-radius: 30px;
      border: 3.5px solid var(--ink); box-shadow: 7px 7px 0 var(--ink);
      overflow: hidden; background: var(--ink); transform: rotate(-3deg);
    }
    .s1-title { font-family: var(--font-black); font-size: clamp(2.5rem, 9vw, 3.6rem); line-height: 0.96; letter-spacing: -0.04em; }
    .s1-sticker {
      display: inline-block; background: var(--ink); color: var(--lime);
      font-family: var(--font-mono); font-size: 13px; font-weight: 800;
      padding: 8px 18px; border-radius: 999px; transform: rotate(2deg);
      box-shadow: 4px 4px 0 var(--pink);
    }
    .s1-lead { font-family: var(--font-display); font-size: 18px; font-weight: 700; max-width: 380px; line-height: 1.3; }

    /* ---- SLIDE 2: INK × NEON SLAM COUNTER + FLYING CANDY STICKERS ---- */
    .slide-s2 {
      background: #0A0A0D;
      color: #FFFFFF;
    }
    .bg-watermark {
      position: absolute;
      right: -24px;
      top: 60px;
      font-family: var(--font-black);
      font-size: 210px;
      line-height: 0.85;
      color: rgba(200, 255, 46, 0.06);
      pointer-events: none;
      letter-spacing: -0.06em;
    }
    .s2-giant {
      font-family: var(--font-black);
      font-size: clamp(4.6rem, 17vw, 6.8rem);
      line-height: 0.88;
      letter-spacing: -0.06em;
      color: var(--lime);
      margin-top: 8px;
    }
    .s2-sub { font-family: var(--font-black); font-size: 1.85rem; line-height: 1.05; letter-spacing: -0.03em; margin-top: 8px; }
    .sticker-deck {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-top: 16px;
    }
    .pop-tile {
      border: 2.5px solid #0A0A0C;
      border-radius: 22px;
      padding: 16px;
      color: var(--ink);
      box-shadow: 5px 5px 0 rgba(255,255,255,0.16);
      transform: rotate(var(--r, 0deg));
    }
    .pop-tile .pl { font-family: var(--font-mono); font-size: 10.5px; font-weight: 800; opacity: 0.72; letter-spacing: 0.1em; }
    .pop-tile .pv { font-family: var(--font-black); font-size: 2rem; line-height: 1; margin-top: 6px; letter-spacing: -0.04em; }
    .pop-tile .ps { font-family: var(--font-mono); font-size: 11px; font-weight: 700; margin-top: 6px; opacity: 0.82; }

    /* ---- SLIDE 3: ELECTRIC TANGERINE CODING RHYTHM ---- */
    .slide-s3 {
      background: var(--orange);
      color: var(--ink);
    }
    .s3-clock-badge {
      display: inline-flex; align-items: baseline; gap: 10px;
      background: var(--ink); color: var(--lime);
      padding: 10px 20px; border-radius: 18px;
      box-shadow: 5px 5px 0 #FFFFFF;
      transform: rotate(-2deg);
      margin-top: 10px;
    }
    .s3-clock-badge strong { font-family: var(--font-black); font-size: 2.6rem; letter-spacing: -0.04em; }
    .s3-clock-badge span { font-family: var(--font-mono); font-size: 12px; font-weight: 800; color: #FFFFFF; }
    .s3-panel {
      background: #FFFBF2;
      border: 2.5px solid var(--ink);
      border-radius: 20px;
      box-shadow: 5px 5px 0 var(--ink);
      padding: 14px;
    }
    .s3-panel-lbl { font-family: var(--font-mono); font-size: 10.5px; font-weight: 800; letter-spacing: 0.12em; margin-bottom: 8px; }
    .hm-wrap { display: grid; grid-template-columns: repeat(52, minmax(0, 1fr)); gap: 2px; }
    .hm-col { display: grid; grid-template-rows: repeat(7, 1fr); gap: 2px; }
    .hm-cell { aspect-ratio: 1; border-radius: 1.5px; }
    .hm-cell.l0 { background: #E9E2D4; }
    .hm-cell.l1 { background: #FFB07C; }
    .hm-cell.l2 { background: #FF7828; }
    .hm-cell.l3 { background: #D9381E; }
    .hm-cell.l4 { background: #0A0A0C; }
    .weekday-bars { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; height: 94px; align-items: end; }
    .bar-col { display: flex; flex-direction: column; align-items: center; height: 100%; gap: 4px; }
    .bar-track { flex: 1; width: 100%; display: flex; align-items: flex-end; }
    .bar-fill { width: 100%; height: var(--h); border-radius: 6px; background: rgba(10,10,12,0.22); transform-origin: bottom; animation: riseBar 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; animation-delay: var(--d, 0ms); }
    .bar-col.is-peak .bar-fill { background: var(--ink); }
    .bar-lbl { font-family: var(--font-mono); font-size: 10px; font-weight: 800; }
    .hourly-bars { display: grid; grid-template-columns: repeat(24, 1fr); gap: 2px; height: 64px; align-items: end; }
    .hour-bar { height: var(--h); border-radius: 2px 2px 0 0; background: rgba(10,10,12,0.25); transform-origin: bottom; animation: riseBar 0.55s ease forwards; }
    .hour-bar.is-peak { background: var(--pink); }

    /* ---- SLIDE 4: HOT PINK BRUTALIST LANGUAGE DNA ---- */
    .slide-s4 {
      background: var(--pink);
      color: var(--ink);
    }
    .s4-hero { font-family: var(--font-black); font-size: clamp(2.1rem, 8vw, 3.1rem); line-height: 0.96; letter-spacing: -0.04em; margin-top: 8px; }
    .brut-lang-list { display: flex; flex-direction: column; gap: 12px; }
    .brut-lang-row { opacity: 0; animation: popIn 0.45s ease forwards; animation-delay: var(--d, 0ms); }
    .brut-lang-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 5px; font-family: var(--font-display); font-weight: 800; font-size: 16px; }
    .rank-tag { font-family: var(--font-mono); font-size: 12px; background: var(--ink); color: var(--lime); padding: 2px 7px; border-radius: 6px; margin-right: 4px; }
    .brut-lang-pct { font-family: var(--font-black); font-size: 20px; }
    .brut-lang-track { height: 34px; background: rgba(10,10,12,0.16); border: 2.5px solid var(--ink); border-radius: 12px; overflow: hidden; box-shadow: 4px 4px 0 var(--ink); }
    .brut-lang-fill { height: 100%; width: var(--w); display: flex; align-items: center; padding-left: 12px; font-family: var(--font-mono); font-size: 11px; font-weight: 800; white-space: nowrap; animation: growX 0.75s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

    /* ---- SLIDE 5: RISOGRAPH ZINE ERAS ---- */
    .slide-s5 {
      background: #F4EFE6;
      color: var(--ink);
    }
    .zine-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .zine-era {
      position: relative;
      background: #FFFFFF;
      border: 2.5px solid var(--ink);
      border-top: 10px solid var(--accent);
      border-radius: 14px;
      padding: 14px 13px 12px;
      box-shadow: 4px 4px 0 var(--ink);
      transform: rotate(var(--tilt));
      opacity: 0;
      animation: popIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      animation-delay: var(--d, 0ms);
    }
    .zine-tape {
      position: absolute; top: -15px; left: 50%; transform: translateX(-50%) rotate(-2deg);
      width: 44px; height: 12px; background: rgba(200, 255, 46, 0.72); border: 1px solid rgba(10,10,12,0.2);
    }
    .zine-top { display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 9.5px; font-weight: 800; color: var(--muted); }
    .zine-era h3 { font-family: var(--font-black); font-size: 1rem; line-height: 1.1; margin: 6px 0 4px; }
    .zine-era p { font-size: 12px; color: #3C3A34; line-height: 1.32; }
    .zine-repo { font-family: var(--font-mono); font-size: 10px; font-weight: 800; color: var(--blue); margin-top: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* ---- SLIDE 6: COMMIT GREEN FESTIVAL LINEUP ---- */
    .slide-s6 {
      background: var(--green);
      color: var(--ink);
    }
    .lineup-list { display: flex; flex-direction: column; gap: 10px; }
    .lineup-row {
      display: flex; align-items: center; gap: 12px;
      background: #FFFFFF; border: 2.5px solid var(--ink); border-radius: 16px;
      box-shadow: 4px 4px 0 var(--ink); padding: 12px 14px;
      opacity: 0; animation: popIn 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; animation-delay: var(--d, 0ms);
    }
    .lineup-row.headliner { background: var(--ink); color: #FFFFFF; box-shadow: 5px 5px 0 var(--lime); }
    .lineup-rank { font-family: var(--font-black); font-size: 20px; min-width: 30px; color: var(--pink); }
    .lineup-row.headliner .lineup-rank { color: var(--lime); }
    .lineup-main { flex: 1; min-width: 0; }
    .lineup-name { font-family: var(--font-black); font-size: 1rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .lineup-meta { font-family: var(--font-mono); font-size: 11px; opacity: 0.72; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
    .lineup-badge { font-family: var(--font-mono); font-size: 11.5px; font-weight: 800; background: var(--lime); color: var(--ink); padding: 5px 10px; border-radius: 999px; border: 1.5px solid var(--ink); flex-shrink: 0; }
    .lineup-priv { font-size: 9px; background: var(--lavender); color: var(--ink); padding: 2px 5px; border-radius: 4px; margin-left: 4px; }

    /* ---- SLIDE 7: CRIME-SCENE RED COMMIT CONFESSIONS DOSSIER ---- */
    .slide-s7 {
      background: var(--red);
      color: #FFFFFF;
    }
    .dossier-paper {
      position: relative;
      background: #FBFBF5;
      color: var(--ink);
      border: 2.5px solid var(--ink);
      box-shadow: 6px 6px 0 var(--ink);
      padding: 20px 18px;
      border-radius: 6px;
      transform: rotate(-1deg);
      font-family: var(--font-mono);
    }
    .stamp-slam {
      position: absolute;
      top: -16px;
      right: 12px;
      border: 3px solid var(--red);
      color: var(--red);
      background: #FBFBF5;
      font-family: var(--font-black);
      font-size: 13px;
      letter-spacing: 0.1em;
      padding: 5px 12px;
      border-radius: 6px;
      opacity: 0;
      animation: slamSticker 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) 0.35s forwards;
    }
    .dossier-roast { font-family: var(--font-display); font-weight: 800; font-size: 17px; line-height: 1.3; margin-bottom: 14px; border-bottom: 2px dashed rgba(10,10,12,0.28); padding-bottom: 12px; }
    .dossier-list { display: flex; flex-direction: column; gap: 10px; }
    .dossier-item { opacity: 0; animation: popIn 0.45s ease forwards; animation-delay: var(--d, 0ms); }
    .dossier-tag { font-size: 10px; font-weight: 800; color: var(--red); letter-spacing: 0.14em; }
    .dossier-val { font-size: 13px; font-weight: 700; margin-top: 2px; line-height: 1.35; }
    .evidence-strip { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 12px; }
    .ev-pill { background: var(--ink); color: var(--lime); padding: 12px; border-radius: 14px; border: 2px solid #FFFFFF; min-width: 0; }
    .ev-pill small { display: block; font-family: var(--font-mono); font-size: 9.5px; color: #B4B4CC; letter-spacing: 0.1em; }
    .ev-pill strong { display: block; font-family: var(--font-mono); font-size: 14px; margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* ---- SLIDE 8: ELECTRIC COBALT + AURA FINALE ---- */
    .slide-s8 {
      background: radial-gradient(circle at 20% 20%, #7B2CBF 0%, #2A52FF 48%, #090912 100%);
      color: #FFFFFF;
      text-align: center;
      justify-content: center;
      align-items: center;
      gap: 16px;
    }
    .aura-orb {
      position: absolute;
      width: 280px;
      height: 280px;
      border-radius: 999px;
      background: radial-gradient(circle, rgba(200,255,46,0.65) 0%, rgba(255,69,168,0.45) 55%, transparent 72%);
      filter: blur(28px);
      animation: floatOrb 5s ease-in-out infinite;
      pointer-events: none;
    }
    .s8-card {
      position: relative;
      z-index: 2;
      background: rgba(10, 10, 14, 0.72);
      backdrop-filter: blur(16px);
      border: 2.5px solid var(--lime);
      border-radius: 28px;
      padding: 26px 22px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.5);
      width: 100%;
    }
    .s8-title { font-family: var(--font-black); font-size: clamp(2rem, 8vw, 2.9rem); line-height: 1; color: var(--lime); letter-spacing: -0.04em; margin: 10px 0; }
    .s8-haiku { font-family: var(--font-mono); font-size: 12.5px; color: #D4D4E8; line-height: 1.65; margin: 14px 0 18px; padding-top: 12px; border-top: 1px dashed rgba(255,255,255,0.22); }
    .s8-cta {
      width: 100%; border: none; border-radius: 999px; background: var(--lime); color: var(--ink);
      font-family: var(--font-black); font-size: 16px; padding: 15px 24px; cursor: pointer;
      box-shadow: 4px 4px 0 var(--pink);
    }

    /* Bottom Floating Story Controls */
    .story-footer {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 12px 18px 18px;
      z-index: 40;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: linear-gradient(0deg, rgba(0,0,0,0.45) 0%, transparent 100%);
    }
    .s-nav-btn {
      background: rgba(10,10,12,0.68);
      backdrop-filter: blur(8px);
      border: 1.5px solid rgba(255,255,255,0.3);
      color: #FFFFFF;
      font-family: var(--font-mono);
      font-size: 12px;
      font-weight: 800;
      padding: 9px 16px;
      border-radius: 999px;
      cursor: pointer;
    }
    .s-nav-btn.primary { background: var(--lime); color: var(--ink); border-color: var(--ink); }
    .s-count { font-family: var(--font-mono); font-size: 11.5px; font-weight: 800; color: #FFFFFF; text-shadow: 0 1px 4px rgba(0,0,0,0.6); }

    .site-footer { max-width: 1240px; margin: 0 auto; padding: 24px; border-top: 1px solid var(--rule); display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 12px; color: var(--muted); }

    .toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%) translateY(24px); background: var(--ink); color: var(--lime); border: 2px solid var(--lime); font-family: var(--font-mono); font-size: 13px; font-weight: 800; padding: 10px 22px; border-radius: 999px; opacity: 0; pointer-events: none; transition: all 0.22s ease; z-index: 250; }
    .toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
  </style>
</head>
<body>
  <header class="topnav">
    <a class="brand-lockup" href="${hosted ? "/" : "#top"}">
      <span class="brand-badge">GW</span>
      <span>GitHub Wrap</span>
      <span class="brand-year">${year}</span>
    </a>
    <div class="nav-links">
      <button class="nav-link" id="topStoryBtn">WATCH STORY →</button>
      <a class="nav-link" href="#cards">CARDS</a>
      ${hosted ? `<a class="nav-link" href="/">GET YOURS →</a>` : `<a class="nav-link" href="#summary">STATS</a>`}
      ${hosted && authEnabled && !viewerLogin ? `<a class="nav-link" href="/api/auth/login">SIGN IN</a>` : ""}
      ${hosted && viewerLogin ? `<a class="nav-link" href="/api/auth/logout">@${esc(viewerLogin)} (OUT)</a>` : ""}
    </div>
  </header>

  <!-- Hero Profile Banner -->
  <section class="hero" id="top">
    <div class="hero-avatar">${avatarHtml}</div>
    <div class="hero-eyebrow">GITHUB WRAP ${year}${data.privacyMode === "anonymized-private" && totals.restrictedContributions > 0 ? " · INCLUDES PRIVATE STATS" : ""}</div>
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
      <button class="pill-btn solid" id="openStoryBtn">▶ Watch @${esc(user.login)}'s story →</button>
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
      <p>${hosted ? "Live SVG card endpoint — paste into your GitHub Profile README, blog, or portfolio." : "Drop the wide card in your GitHub Profile README, or grab your launch caption."}</p>
    </div>

    <div class="embed-box">
      <div class="wide-preview" id="widePreview"></div>
      <div class="snippet-tabs">
        <button class="tab-pill active" data-snippet="readme">README (Markdown)</button>
        <button class="tab-pill" data-snippet="html">HTML</button>
        <button class="tab-pill" data-snippet="x">X / Twitter</button>
        <button class="tab-pill" data-snippet="linkedin">LinkedIn</button>
      </div>
      <div class="code-pill">
        <code id="snippetText"></code>
        <button class="copy-pill" id="copySnippetBtn">Copy</button>
      </div>
      <button class="nav-link" id="downloadWideBtn">Download this wide banner (1600 × 900) ↓</button>
    </div>
  </section>

  <!-- Plaintext Summary + Coding Eras -->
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
        <div class="eras-grid">${hubErasHtml}</div>
      </div>
    </div>
  </section>

  ${
    hosted
      ? `<section class="cta-banner">
    <div class="eyebrow">FREE · INSTANT · OPEN SOURCE</div>
    <h2>Get your GitHub Wrap ${year}</h2>
    <form class="unwrap-form" id="unwrapForm" action="/u" method="GET">
      <input type="text" name="user" placeholder="@github-username" required autocomplete="off" />
      <button type="submit">Unwrap ${year} →</button>
    </form>
    ${authEnabled ? `<a class="auth-link" href="/api/auth/login">Or sign in with GitHub to include private contributions →</a>` : `<div style="font-family:var(--font-mono); font-size:12px; color:#9A9AB4;">Want private stats too? Run locally via the github-wrap CLI or Agent Skill.</div>`}
  </section>`
      : ""
  }

  <footer class="site-footer">
    <span>GITHUB WRAP ${year} · OPEN SOURCE CLI + AGENT SKILL</span>
    <span>github.com/${esc(user.login)}</span>
  </footer>

  <!-- Fullscreen Kinetic 8-Slide Story Player Modal -->
  <div class="story-modal" id="storyModal" aria-hidden="true">
    <div class="story-shell" id="storyShell">
      <div class="story-grain"></div>
      <canvas id="confettiCanvas"></canvas>

      <div class="story-chrome">
        <div class="progress-bar">
          ${Array.from({ length: 8 }, (_, i) => `<div class="prog-seg ${i === 0 ? "active" : ""}" data-goto="${i}"><div class="fill"></div></div>`).join("")}
        </div>
        <div class="chrome-row">
          <div class="chrome-user">@${esc(user.login)} · WRAP ${year}</div>
          <div class="chrome-btns">
            <button class="chrome-btn" id="pauseBtn">❚❚</button>
            <button class="chrome-btn" id="closeStoryBtn">✕</button>
          </div>
        </div>
      </div>

      <div class="tap-zone left" id="tapLeft" title="Previous slide"></div>
      <div class="tap-zone right" id="tapRight" title="Next slide"></div>

      <!-- SLIDE 1: ACID LIME MARQUEE OPENER -->
      <section class="slide slide-s1 active" data-slide="0">
        <div class="marquee-band top"><span class="marquee-track">GITHUB WRAP ${year} ✦ YEAR IN CODE ✦ NO MERCY ✦ GITHUB WRAP ${year} ✦ YEAR IN CODE ✦ NO MERCY ✦ GITHUB WRAP ${year} ✦ </span></div>
        <div class="s1-avatar anim-pop" style="--d:60ms">${avatarHtml}</div>
        <div class="s1-sticker anim-pop" style="--d:160ms">${esc(arch.badge)}</div>
        <h2 class="s1-title anim-pop" style="--d:240ms">${esc(user.name)}</h2>
        <p class="s1-lead anim-pop" style="--d:340ms">${esc(persona.headline?.opener || `Let's unpack what you actually shipped in ${year}.`)}</p>
        <div class="marquee-band bottom"><span class="marquee-track">@${esc(user.login.toUpperCase())} ✦ ${esc(topLang.toUpperCase())} ✦ ${fmtNum(totals.contributions)} CONTRIBUTIONS ✦ @${esc(user.login.toUpperCase())} ✦ ${esc(topLang.toUpperCase())} ✦ </span></div>
      </section>

      <!-- SLIDE 2: INK × NEON SLAM COUNTER + FLYING CANDY STICKERS -->
      <section class="slide slide-s2" data-slide="1">
        <div class="bg-watermark">${year}</div>
        <div>
          <div style="font-family:var(--font-mono); font-size:11.5px; font-weight:800; color:var(--pink); letter-spacing:0.16em;">01 // DAMAGE REPORT</div>
          <div class="s2-giant anim-pop" id="countUpTotal" data-target="${totals.contributions}">0</div>
          <div class="s2-sub anim-pop" style="--d:160ms">contributions shipped.</div>
          <p class="anim-pop" style="--d:240ms; font-family:var(--font-mono); font-size:12.5px; color:#A8A8C0; margin-top:8px;">${esc(persona.headline?.subline || "")}</p>
        </div>
        <div class="sticker-deck">
          <div class="pop-tile anim-pop" style="background:var(--pink); --r:-2deg; --d:260ms">
            <div class="pl">ACTIVE DAYS</div>
            <div class="pv">${cal.activeDays}</div>
            <div class="ps">${cal.activePercent}% of ${year}</div>
          </div>
          <div class="pop-tile anim-pop" style="background:var(--lavender); --r:1.8deg; --d:340ms">
            <div class="pl">BUSIEST DAY</div>
            <div class="pv">${fmtNum(cal.busiestDay?.count || 0)}</div>
            <div class="ps">${esc(formatDateShort(cal.busiestDay?.date))}</div>
          </div>
          <div class="pop-tile anim-pop" style="background:var(--orange); --r:1.4deg; --d:420ms">
            <div class="pl">PRS / REVIEWS</div>
            <div class="pv">${fmtNum(totals.pullRequests)}/${fmtNum(totals.prReviews)}</div>
            <div class="ps">merged & reviewed</div>
          </div>
          <div class="pop-tile anim-pop" style="background:var(--lime); --r:-1.6deg; --d:500ms">
            <div class="pl">ACTIVE REPOS</div>
            <div class="pv">${fmtNum(totals.activeRepos)}</div>
            <div class="ps">★ ${fmtNum(totals.starsOnActiveRepos || totals.totalStars)} earned</div>
          </div>
        </div>
      </section>

      <!-- SLIDE 3: ELECTRIC TANGERINE CODING RHYTHM -->
      <section class="slide slide-s3" data-slide="2">
        <div>
          <div style="font-family:var(--font-mono); font-size:11.5px; font-weight:800; letter-spacing:0.16em;">02 // BIOLOGICAL CLOCK</div>
          <h2 style="font-family:var(--font-black); font-size:2.1rem; line-height:1; letter-spacing:-0.04em; margin-top:6px;">Peak power hit at</h2>
          <div class="s3-clock-badge anim-pop" style="--d:120ms">
            <strong>${esc(formatHour12(commits.peakHour ?? 1))}</strong>
            <span>${esc((commits.chronotype || "BUILDER").toUpperCase())}</span>
          </div>
        </div>

        <div class="s3-panel anim-pop" style="--d:220ms">
          <div class="s3-panel-lbl">52-WEEK HEATMAP · ${cal.longestStreak?.days || 0}D STREAK</div>
          <div class="hm-wrap">${heatCellsHtml}</div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <div class="s3-panel anim-pop" style="--d:320ms">
            <div class="s3-panel-lbl">PEAK: ${esc((cal.busiestWeekday?.day || "TUE").toUpperCase())}</div>
            <div class="weekday-bars">${weekdayBarsHtml}</div>
          </div>
          <div class="s3-panel anim-pop" style="--d:400ms">
            <div class="s3-panel-lbl">24H PULSE</div>
            <div class="hourly-bars">${hourlyBarsHtml}</div>
            <div style="display:flex; justify-content:space-between; font-family:var(--font-mono); font-size:9px; font-weight:800; margin-top:6px;"><span>00</span><span>12</span><span>23</span></div>
          </div>
        </div>
      </section>

      <!-- SLIDE 4: HOT PINK BRUTALIST LANGUAGE DNA -->
      <section class="slide slide-s4" data-slide="3">
        <div>
          <div style="font-family:var(--font-mono); font-size:11.5px; font-weight:800; letter-spacing:0.16em;">03 // LANGUAGE DNA</div>
          <h2 class="s4-hero anim-pop">${esc(topLang)} ran your ${year}.</h2>
          <p class="anim-pop" style="--d:120ms; font-family:var(--font-mono); font-size:12px; font-weight:700; margin-top:6px;">${data.languages?.[0]?.percent || 100}% of your active codebase gravity.</p>
        </div>
        <div class="brut-lang-list">${languagesHtml}</div>
      </section>

      <!-- SLIDE 5: RISOGRAPH ZINE ERAS -->
      <section class="slide slide-s5" data-slide="4">
        <div>
          <div style="font-family:var(--font-mono); font-size:11.5px; font-weight:800; color:var(--red); letter-spacing:0.16em;">04 // SEASONAL EVOLUTION</div>
          <h2 style="font-family:var(--font-black); font-size:2.2rem; line-height:0.98; letter-spacing:-0.04em; margin-top:6px;">Your 4 Coding Eras.</h2>
        </div>
        <div class="zine-grid">${storyErasHtml}</div>
      </section>

      <!-- SLIDE 6: COMMIT GREEN FESTIVAL LINEUP -->
      <section class="slide slide-s6" data-slide="5">
        <div>
          <div style="font-family:var(--font-mono); font-size:11.5px; font-weight:800; letter-spacing:0.16em;">05 // FESTIVAL LINEUP</div>
          <h2 style="font-family:var(--font-black); font-size:2.15rem; line-height:0.98; letter-spacing:-0.04em; margin-top:6px;">Top Repos of ${year}</h2>
        </div>
        <div class="lineup-list">${lineupReposHtml}</div>
      </section>

      <!-- SLIDE 7: CRIME-SCENE RED COMMIT CONFESSIONS -->
      <section class="slide slide-s7" data-slide="6">
        <div>
          <div style="font-family:var(--font-mono); font-size:11.5px; font-weight:800; color:var(--lime); letter-spacing:0.16em;">06 // GIT LOG CONFESSIONS</div>
          <h2 style="font-family:var(--font-black); font-size:2.1rem; line-height:0.98; letter-spacing:-0.04em; margin-top:6px;">Caught in 4K.</h2>
        </div>

        <div class="dossier-paper anim-pop" style="--d:120ms">
          <div class="stamp-slam">${commits.featFixRatio ?? 1}× BUILDER</div>
          <div class="dossier-roast">“${esc(persona.commitRoast || "Clean commits by day, chaos by night.")}”</div>
          <div class="dossier-list">${dossierAwardsHtml}</div>
        </div>

        <div class="evidence-strip anim-pop" style="--d:320ms">
          <div class="ev-pill">
            <small>SHORTEST COMMIT</small>
            <strong>"${esc(commits.shortestCommit?.message || "wip")}"</strong>
          </div>
          <div class="ev-pill">
            <small>LATEST NIGHT PUSH</small>
            <strong>${esc(commits.latestNightCommit?.time || "01:00")} · ${esc(commits.latestNightCommit?.repo || "")}</strong>
          </div>
        </div>
      </section>

      <!-- SLIDE 8: HOLOGRAPHIC AURA + CONFETTI FINALE -->
      <section class="slide slide-s8" data-slide="7">
        <div class="aura-orb"></div>
        <div class="s8-card anim-pop" style="--d:80ms">
          <div style="font-family:var(--font-mono); font-size:11px; font-weight:800; color:var(--pink); letter-spacing:0.16em;">YOUR ${year} ARCHETYPE</div>
          <div class="s8-title">${esc(arch.title)}</div>
          <p style="font-family:var(--font-display); font-size:15.5px; color:#E4E4F2; line-height:1.4;">${esc(arch.tagline)}</p>
          <div style="display:inline-block; margin-top:12px; font-family:var(--font-mono); font-size:11px; font-weight:800; background:rgba(255,69,168,0.22); border:1.5px solid var(--pink); color:#FFFFFF; padding:6px 14px; border-radius:999px;">
            ✦ AURA: ${esc(arch.aura?.vibe || "High Velocity")} · ${esc(arch.percentileLabel)}
          </div>
          <div class="s8-haiku">${(persona.haiku || []).map((l) => `<div>${esc(l)}</div>`).join("")}</div>
          <button class="s8-cta" id="storyToCardsBtn">Grab My 4 Posters →</button>
        </div>
      </section>

      <div class="story-footer">
        <button class="s-nav-btn" id="prevSlideBtn">← Prev</button>
        <span class="s-count" id="slideCounter">1 / 8</span>
        <button class="s-nav-btn primary" id="nextSlideBtn">Next →</button>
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
        readme: readmeSnippet,
        html: htmlSnippet,
        x: persona.shareCopy?.x || "",
        linkedin: persona.shareCopy?.linkedin || "",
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
    let currentSnippet = "readme";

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

    document.querySelectorAll("[data-ratio]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentRatio = btn.getAttribute("data-ratio");
        document.querySelectorAll("[data-ratio]").forEach((b) => b.classList.toggle("active", b === btn));
        renderGallery();
      });
    });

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

    const snippetEl = document.getElementById("snippetText");
    function renderSnippet() { snippetEl.textContent = META.snippets[currentSnippet] || ""; }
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
      } catch { showToast("Copy manually from box"); }
    });

    // Hosted username form redirect
    const unwrapForm = document.getElementById("unwrapForm");
    if (unwrapForm) {
      unwrapForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const raw = (unwrapForm.querySelector("input")?.value || "").trim().replace(/^@/, "");
        if (raw) window.location.href = "/u/" + encodeURIComponent(raw);
      });
    }

    // ---- Kinetic Story Player + Count-Up + Confetti ----
    const modal = document.getElementById("storyModal");
    const shell = document.getElementById("storyShell");
    const slides = [...modal.querySelectorAll(".slide")];
    const segs = [...modal.querySelectorAll(".prog-seg")];
    const slideCounter = document.getElementById("slideCounter");
    const pauseBtn = document.getElementById("pauseBtn");
    const confettiCanvas = document.getElementById("confettiCanvas");

    let currentSlide = 0;
    let autoTimer = null;
    let isPaused = false;
    let confettiAnim = null;

    function animateCountUp() {
      const el = document.getElementById("countUpTotal");
      if (!el) return;
      const target = Number(el.getAttribute("data-target")) || 0;
      const start = performance.now();
      const dur = 900;
      function tick(now) {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString("en-US");
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }

    function burstConfetti() {
      if (!confettiCanvas) return;
      const ctx = confettiCanvas.getContext("2d");
      const rect = shell.getBoundingClientRect();
      confettiCanvas.width = rect.width;
      confettiCanvas.height = rect.height;
      const colors = ["#C8FF2E", "#FF45A8", "#C4A7FF", "#FF6B1A", "#00F5D4", "#FFFFFF"];
      const pieces = Array.from({ length: 75 }, () => ({
        x: rect.width / 2 + (Math.random() - 0.5) * 140,
        y: rect.height * 0.35,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 10 - 3,
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.25,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
      }));
      cancelAnimationFrame(confettiAnim);
      function frame() {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        let alive = false;
        for (const p of pieces) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.28;
          p.rot += p.vr;
          p.life -= 0.012;
          if (p.life > 0 && p.y < confettiCanvas.height + 20) {
            alive = true;
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
            ctx.restore();
          }
        }
        if (alive) confettiAnim = requestAnimationFrame(frame);
      }
      confettiAnim = requestAnimationFrame(frame);
    }

    function scheduleAuto() {
      clearTimeout(autoTimer);
      if (isPaused || !modal.classList.contains("open") || currentSlide >= slides.length - 1) return;
      autoTimer = setTimeout(() => goSlide(currentSlide + 1), 6500);
    }

    function goSlide(idx) {
      currentSlide = Math.max(0, Math.min(slides.length - 1, idx));
      slides.forEach((s, i) => {
        s.classList.remove("active");
        if (i === currentSlide) {
          void s.offsetWidth; // restart CSS keyframe choreography
          s.classList.add("active");
        }
      });
      segs.forEach((s, i) => {
        s.classList.remove("done", "active");
        if (i < currentSlide) s.classList.add("done");
        else if (i === currentSlide) {
          void s.offsetWidth;
          s.classList.add("active");
        }
      });
      slideCounter.textContent = (currentSlide + 1) + " / " + slides.length;
      document.getElementById("prevSlideBtn").disabled = currentSlide === 0;
      document.getElementById("nextSlideBtn").textContent = currentSlide === slides.length - 1 ? "Replay ↺" : "Next →";

      if (currentSlide === 1) animateCountUp();
      if (currentSlide === slides.length - 1) burstConfetti();
      else {
        cancelAnimationFrame(confettiAnim);
        confettiCanvas?.getContext("2d")?.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      }
      scheduleAuto();
    }

    function openStory() {
      isPaused = false;
      shell.classList.remove("paused");
      pauseBtn.textContent = "❚❚";
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.style.overflow = "hidden";
      goSlide(0);
    }
    function closeStory() {
      clearTimeout(autoTimer);
      cancelAnimationFrame(confettiAnim);
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.style.overflow = "";
    }

    pauseBtn.addEventListener("click", () => {
      isPaused = !isPaused;
      shell.classList.toggle("paused", isPaused);
      pauseBtn.textContent = isPaused ? "▶" : "❚❚";
      if (isPaused) clearTimeout(autoTimer);
      else scheduleAuto();
    });

    document.getElementById("openStoryBtn").addEventListener("click", openStory);
    document.getElementById("topStoryBtn").addEventListener("click", openStory);
    document.getElementById("closeStoryBtn").addEventListener("click", closeStory);
    document.getElementById("tapLeft").addEventListener("click", () => goSlide(currentSlide - 1));
    document.getElementById("tapRight").addEventListener("click", () => {
      if (currentSlide < slides.length - 1) goSlide(currentSlide + 1);
    });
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
