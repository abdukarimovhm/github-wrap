/**
 * Neo-Brutalist Landing Page for hosted github-wrap.
 * Lets any visitor enter a GitHub username, sign in with GitHub OAuth (for private stats),
 * or jump into live examples and the demo showcase.
 */

import { esc } from "../skills/github-wrap/scripts/templates/posters/shared.mjs";

export function renderLandingHtml({ year, authEnabled, viewerLogin, errorMessage, demoCards = {} }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GitHub Wrap ${year} — Your Year in Code</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700;800&family=Space+Grotesk:wght@600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --paper: #F7F5EE;
      --ink: #0A0A0C;
      --muted: #5C5A52;
      --lime: #C8FF2E;
      --pink: #FF45A8;
      --lavender: #C4A7FF;
      --orange: #FF6B1A;
      --font-black: 'Archivo Black', 'Space Grotesk', system-ui, sans-serif;
      --font-display: 'Space Grotesk', system-ui, sans-serif;
      --font-sans: 'Inter', system-ui, sans-serif;
      --font-mono: 'JetBrains Mono', ui-monospace, monospace;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: var(--paper); color: var(--ink); font-family: var(--font-sans); overflow-x: hidden; }

    .topnav {
      max-width: 1200px; margin: 0 auto; padding: 22px 24px;
      display: flex; justify-content: space-between; align-items: center;
    }
    .brand { display: flex; align-items: center; gap: 10px; font-family: var(--font-display); font-weight: 800; font-size: 16px; text-decoration: none; color: var(--ink); }
    .badge { width: 32px; height: 32px; border-radius: 10px; background: var(--lime); border: 2px solid var(--ink); box-shadow: 2px 2px 0 var(--ink); display: grid; place-items: center; font-family: var(--font-mono); font-size: 13px; font-weight: 800; }
    .nav-right { display: flex; align-items: center; gap: 16px; }
    .nav-link { font-family: var(--font-mono); font-size: 12.5px; font-weight: 800; text-decoration: none; color: var(--ink); }

    .hero {
      max-width: 920px; margin: 36px auto 68px; padding: 0 24px; text-align: center;
      display: flex; flex-direction: column; align-items: center;
    }
    .eyebrow-pill {
      display: inline-block; background: var(--lime); border: 2px solid var(--ink); box-shadow: 3px 3px 0 var(--ink);
      font-family: var(--font-mono); font-size: 12px; font-weight: 800; letter-spacing: 0.14em;
      padding: 6px 16px; border-radius: 999px; transform: rotate(-1.5deg); margin-bottom: 20px;
    }
    h1 {
      font-family: var(--font-black);
      font-size: clamp(2.8rem, 7.5vw, 5.4rem);
      line-height: 0.96;
      letter-spacing: -0.045em;
      margin-bottom: 18px;
    }
    .highlight { background: var(--lime); padding: 0 12px; border-radius: 14px; display: inline-block; transform: rotate(-1deg); border: 2.5px solid var(--ink); }
    .lead { font-size: clamp(1rem, 2vw, 1.25rem); color: var(--muted); max-width: 600px; margin-bottom: 32px; }

    .err-banner {
      background: #FFE4E6; border: 2px solid #DC2626; color: #991B1B;
      font-family: var(--font-mono); font-size: 13px; font-weight: 700;
      padding: 12px 18px; border-radius: 14px; margin-bottom: 20px; max-width: 560px;
    }

    .search-form {
      width: 100%; max-width: 580px; background: #FFFFFF;
      border: 2.5px solid var(--ink); border-radius: 999px; box-shadow: 6px 6px 0 var(--ink);
      padding: 7px 7px 7px 24px; display: flex; align-items: center; gap: 10px; margin-bottom: 18px;
    }
    .search-form input {
      flex: 1; border: none; outline: none; font-family: var(--font-mono);
      font-size: 16px; font-weight: 700; color: var(--ink); background: transparent;
    }
    .search-form button {
      border: 2px solid var(--ink); border-radius: 999px; background: var(--ink); color: var(--lime);
      font-family: var(--font-display); font-size: 15px; font-weight: 800;
      padding: 14px 24px; cursor: pointer; white-space: nowrap;
    }
    .search-form button:hover { background: var(--pink); color: #FFFFFF; }

    .auth-row { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; align-items: center; margin-bottom: 24px; }
    .gh-auth-btn {
      display: inline-flex; align-items: center; gap: 8px;
      font-family: var(--font-display); font-size: 14px; font-weight: 800;
      padding: 11px 20px; border-radius: 999px; border: 2px solid var(--ink);
      background: #FFFFFF; color: var(--ink); text-decoration: none;
      box-shadow: 3px 3px 0 var(--ink);
    }
    .gh-auth-btn:hover { transform: translate(-1px, -1px); background: var(--lavender); }

    .examples { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; align-items: center; font-family: var(--font-mono); font-size: 12px; color: var(--muted); }
    .ex-pill {
      text-decoration: none; color: var(--ink); font-weight: 800;
      border: 1.5px solid var(--ink); border-radius: 999px; padding: 5px 12px; background: #FFFFFF;
    }
    .ex-pill:hover { background: var(--lime); }

    .showcase { max-width: 1200px; margin: 0 auto 80px; padding: 0 24px; }
    .showcase-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; }
    @media (max-width: 980px) { .showcase-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 560px) { .showcase-grid { grid-template-columns: 1fr; } }
    .mini-card {
      border: 2px solid var(--ink); border-radius: 20px; overflow: hidden;
      box-shadow: 5px 5px 0 var(--ink); background: #0A0A0C;
      transition: transform 0.16s ease;
    }
    .mini-card:hover { transform: translateY(-4px); }
    .mini-card svg { display: block; width: 100%; height: auto; }
    .mini-lbl { text-align: center; font-family: var(--font-mono); font-size: 11px; font-weight: 800; color: var(--muted); margin-top: 10px; letter-spacing: 0.12em; }

    .cli-strip {
      max-width: 820px; margin: 0 auto 72px; padding: 28px;
      background: var(--ink); color: #FFFFFF; border-radius: 26px; text-align: center;
    }
    .cli-strip .ey { font-family: var(--font-mono); font-size: 11px; font-weight: 800; color: var(--lime); letter-spacing: 0.16em; margin-bottom: 10px; }
    .cli-strip h3 { font-family: var(--font-black); font-size: 1.6rem; margin-bottom: 12px; }
    .cli-strip pre {
      background: #171720; border: 1px solid rgba(255,255,255,0.14); border-radius: 14px;
      padding: 14px 18px; font-family: var(--font-mono); font-size: 13px; color: var(--lime);
      overflow-x: auto; text-align: left;
    }

    footer { max-width: 1200px; margin: 0 auto; padding: 24px; border-top: 1px solid rgba(10,10,12,0.14); display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 12px; color: var(--muted); }
  </style>
</head>
<body>
  <header class="topnav">
    <a class="brand" href="/">
      <span class="badge">GW</span>
      <span>GitHub Wrap</span>
      <span style="font-family:var(--font-mono); font-size:12px; color:var(--muted);">${year}</span>
    </a>
    <div class="nav-right">
      <a class="nav-link" href="/demo">LIVE DEMO</a>
      ${viewerLogin ? `<a class="nav-link" href="/u/${esc(viewerLogin)}">@${esc(viewerLogin)}</a><a class="nav-link" href="/api/auth/logout">SIGN OUT</a>` : authEnabled ? `<a class="nav-link" href="/api/auth/login">SIGN IN WITH GITHUB →</a>` : `<a class="nav-link" href="https://github.com/abdukarimovhm/github-wrap" target="_blank">GITHUB ↗</a>`}
    </div>
  </header>

  <main class="hero">
    <span class="eyebrow-pill">SPOTIFY WRAPPED FOR DEVELOPERS // ${year}</span>
    <h1>Your ${year} in code, <span class="highlight">wrapped.</span></h1>
    <p class="lead">Enter any GitHub username (or sign in to include private stats) to unlock an interactive 8-slide story and 4 art-directed HD posters.</p>

    ${errorMessage ? `<div class="err-banner">${esc(errorMessage)}</div>` : ""}

    <form class="search-form" id="landingForm" action="/u" method="GET">
      <input type="text" name="user" placeholder="@github-username" required autocomplete="off" autofocus />
      <button type="submit">Unwrap ${year} →</button>
    </form>

    <div class="auth-row">
      ${
        authEnabled
          ? `<a class="gh-auth-btn" href="/api/auth/login">⚡ Sign in with GitHub (Include Private Contributions)</a>`
          : `<a class="gh-auth-btn" href="/demo">✨ Preview Full Interactive Demo</a>`
      }
    </div>

    <div class="examples">
      <span>Try:</span>
      <a class="ex-pill" href="/u/abdukarimovhm">@abdukarimovhm</a>
      <a class="ex-pill" href="/u/poteto">@poteto</a>
      <a class="ex-pill" href="/u/torvalds">@torvalds</a>
      <a class="ex-pill" href="/demo">Demo (@novadev)</a>
    </div>
  </main>

  <section class="showcase">
    <div class="showcase-grid">
      <div><div class="mini-card">${demoCards.bento || ""}</div><div class="mini-lbl">FESTIVAL BENTO</div></div>
      <div><div class="mini-card">${demoCards.neon || ""}</div><div class="mini-lbl">HEADLINE INK × LIME</div></div>
      <div><div class="mini-card">${demoCards.swiss || ""}</div><div class="mini-lbl">SWISS ARCHIVAL PRINT</div></div>
      <div><div class="mini-card">${demoCards.receipt || ""}</div><div class="mini-lbl">TERMINAL RECEIPT</div></div>
    </div>
  </section>

  <section class="cli-strip">
    <div class="ey">ALSO A ZERO-DEP CLI + UNIVERSAL AGENT SKILL</div>
    <h3>Want AI-written Coding Eras & Commit Roasts?</h3>
    <pre>git clone https://github.com/abdukarimovhm/github-wrap.git
cd github-wrap && node skills/github-wrap/scripts/cli.mjs &lt;username&gt;</pre>
  </section>

  <footer>
    <span>© ${year} GITHUB WRAP · MIT OPEN SOURCE</span>
    <span><a href="https://github.com/abdukarimovhm/github-wrap" style="color:inherit; text-decoration:none;">github.com/abdukarimovhm/github-wrap</a></span>
  </footer>

  <script>
    const form = document.getElementById("landingForm");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const btn = form.querySelector("button");
      const raw = (form.querySelector("input").value || "").trim().replace(/^@/, "");
      if (!raw) return;
      btn.textContent = "Unwrapping...";
      btn.disabled = true;
      window.location.href = "/u/" + encodeURIComponent(raw);
    });
  </script>
</body>
</html>`;
}
