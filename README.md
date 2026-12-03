# github-wrap

> **Spotify Wrapped for GitHub** — a neo-brutalist Profile Hub, fullscreen 8-slide Story Player, and museum-grade downloadable posters (**SVG & 2x HD PNG**) in **four signature themes** with live colorways, packaged as a **zero-dependency CLI** and **universal Agent Skill (`SKILL.md`)**.

<p align="center">
  <a href="#themes">Themes</a> ·
  <a href="#host-it-yourself-web-app--oauth">Host as Web App</a> ·
  <a href="#install-as-an-agent-skill">Agent Skill</a> ·
  <a href="#run-via-cli-zero-dependencies">CLI</a> ·
  <a href="#privacy-first">Privacy</a>
</p>

---

## Themes

Every run builds a warm neo-brutalist **Profile Hub + 4-Card Gallery + Fullscreen Story Player** (`wrapped.html`) with live colorway swatches AND exports standalone vector SVGs + HD PNGs across **4 themes** × **3 aspect ratios** (`4:5` Feed Poster, `9:16` Vertical Story, `16:9` Wide Banner):

<table>
  <tr>
    <td align="center" width="25%">
      <img src="./docs/previews/poster-bento-4x5.png" alt="Festival Bento theme" /><br />
      <strong>🎨 Festival Bento</strong><br />
      <sub>Solid candy tiles, inline month chart & emerald matrix (Ink / Cream / Commit Green)</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/previews/poster-neon-4x5.png" alt="Headline Ink x Lime theme" /><br />
      <strong>⚡ Headline Ink × Lime</strong><br />
      <sub>Monumental statement typography & alternating neon blocks (Lime / Pink / Cyan)</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/previews/poster-swiss-4x5.png" alt="Swiss Editorial Print theme" /><br />
      <strong>◼ Swiss Editorial Print</strong><br />
      <sub>Archival paper grain, strict grid & museum colophon</sub>
    </td>
    <td align="center" width="25%">
      <img src="./docs/previews/poster-receipt-4x5.png" alt="Terminal Receipt theme" /><br />
      <strong>🧾 Terminal Receipt</strong><br />
      <sub>Serrated thermal roll, rubber stamp & barcode</sub>
    </td>
  </tr>
</table>

<p align="center">
  <img src="./docs/previews/poster-bento-16x9.png" alt="16:9 Festival Bento Wide Banner" width="90%" /><br />
  <sub><strong>16:9 Wide Banner Mode</strong> — built for GitHub Profile READMEs, X, LinkedIn, and Open Graph cards</sub>
</p>

---

## Why an Agent Skill?

Most GitHub Wrapped web apps force OAuth scopes, hit shared GraphQL rate limits, or output generic stat tables. **`github-wrap`** flips the model:

- **Agent-as-Creative-Director (Zero Extra API Keys):** Your coding agent (Antigravity, Claude Code, Cursor, Codex, etc.) reads your extracted telemetry (`wrap-data.json`) and synthesizes a custom **Developer Archetype**, **Coding Aura**, **4 Quarterly Coding Eras**, **Commit Confessions**, a **Year Haiku**, and ready-to-post **X / LinkedIn captions**.
- **100% Local & Privacy-First:** Uses your existing `gh` CLI session (or `GITHUB_TOKEN`). Never sends private repo names or source code to third-party servers.
- **Zero `npm install`:** Pure Node 18+ ESM scripts. Generates crisp vector SVGs natively, renders 2x HD PNGs automatically via local headless Chrome/Chromium when available, and includes one-click client-side HD PNG download inside `wrapped.html`.

---

## Host It Yourself (Web App + OAuth)

Deploy `github-wrap` as a public web app so **anyone can enter their GitHub username** (or sign in with GitHub OAuth to include private contributions) and get their interactive 8-slide Story Player, 4-card gallery, and live embeddable README cards.

### Run the Web App Locally
```bash
npm start
# Opens http://localhost:3000
#   /                         -> Landing page (username input + GitHub OAuth)
#   /u/<username>             -> Live Profile Hub, Story Player & 4-card gallery
#   /api/card?user=<username> -> Live SVG embed for GitHub READMEs
```

### Deploy to Vercel (1 Command, Zero Dependencies)
```bash
npx vercel --prod
```
Set these environment variables in Vercel / Railway / Render (see [`.env.example`](./.env.example)):
- **`GITHUB_TOKEN`** *(recommended)* — GitHub PAT (`read:user`) so any public username gets a full 365-day GraphQL contribution heatmap & streak.
- **`GITHUB_CLIENT_ID`** & **`GITHUB_CLIENT_SECRET`** *(optional)* — enables **"Sign in with GitHub"** OAuth so users can include private contributions (stored in an AES-256-GCM encrypted HTTP-only cookie). Set OAuth callback URL to `https://<your-domain>/api/auth/callback`.
- **`SESSION_SECRET`** *(recommended with OAuth)* — random 32+ character string for session cookie encryption.

---

## Install as an Agent Skill

Everything the skill needs lives self-contained inside [`skills/github-wrap/`](./skills/github-wrap/).

### Antigravity
```bash
git clone https://github.com/abdukarimovhm/github-wrap.git /tmp/github-wrap
cp -r /tmp/github-wrap/skills/github-wrap ~/.gemini/config/skills/github-wrap
```
*(Or clone this repo directly — `.agents/skills/github-wrap` is already wired for workspace discovery.)*

### Claude Code
```bash
git clone https://github.com/abdukarimovhm/github-wrap.git /tmp/github-wrap
cp -r /tmp/github-wrap/skills/github-wrap ~/.claude/skills/github-wrap
```

### Cursor / GitHub Copilot / Codex
```bash
mkdir -p .github/skills
cp -r /tmp/github-wrap/skills/github-wrap .github/skills/github-wrap
```

Then just ask your agent:
> *"Generate my 2026 GitHub Wrap!"*

---

## Run via CLI (Zero Dependencies)

Requires **Node.js 18+** and optionally the [GitHub CLI (`gh`)](https://cli.github.com/) authenticated via `gh auth login`.

### 1. Instant Offline Demo (No Auth Needed)
```bash
npm run demo
# or render PNGs for all 9 theme × aspect ratio variants:
node skills/github-wrap/scripts/cli.mjs demo --all-png
```
Open `output/demo-2026/wrapped.html` in your browser!

### 2. Generate Your Own GitHub Wrap
```bash
# Uses your authenticated `gh` user & current year (anonymizes private repo names by default)
node skills/github-wrap/scripts/cli.mjs <your-github-username> --year 2026

# Public repositories only
node skills/github-wrap/scripts/cli.mjs <your-github-username> --year 2026 --public-only

# Include real private repository names
node skills/github-wrap/scripts/cli.mjs <your-github-username> --year 2026 --include-private-names
```

### 3. Modular Pipeline (Used by the Agent Skill)
```bash
# Step 1 — Fetch telemetry (GraphQL + commit forensics)
node skills/github-wrap/scripts/cli.mjs fetch --user <username> --year 2026 --anonymize-private --out ./output/me/wrap-data.json

# Step 2 — (Agent writes ./output/me/persona.json following skills/github-wrap/references/persona-schema.md)

# Step 3 — Build interactive wrapped.html + 9 vector SVG posters
node skills/github-wrap/scripts/cli.mjs build --data ./output/me/wrap-data.json --persona ./output/me/persona.json --out ./output/me

# Step 4 — Render 2x HD PNGs on disk (optional; uses local Chrome/Chromium or resvg/rsvg-convert)
node skills/github-wrap/scripts/cli.mjs render --dir ./output/me/posters --ratio 4x5
```

---

## Privacy First

| Flag | Private Contribution Totals | Private Repo Names | Private Commit Messages |
| :--- | :---: | :---: | :---: |
| `--anonymize-private` *(default)* | Included | Masked (`Project Obsidian`, `Project Meridian`, …) | Excluded |
| `--public-only` | Excluded from repo list | Excluded | Excluded |
| `--include-private-names` | Included | Shown | Included |

---

## How It Works

```text
github-wrap/
├── package.json
├── .agents/skills/github-wrap -> ../../skills/github-wrap
└── skills/github-wrap/
    ├── SKILL.md                         # Universal Agent Skill playbook
    ├── references/
    │   ├── persona-schema.md            # Creative direction & JSON schema for AI personas
    │   └── themes-spec.md               # Palette, typography & grid specs
    └── scripts/
        ├── cli.mjs                      # Unified zero-dep CLI (demo / fetch / build / render)
        ├── fetch_github.mjs             # GitHub GraphQL + REST collector & commit forensics
        ├── build_wrap.mjs               # Generates wrapped.html + 9 SVG posters
        ├── render_png.mjs               # Zero-dep headless Chrome / resvg PNG rasterizer
        ├── fixtures/                    # Built-in offline demo dataset & persona
        └── templates/
            ├── wrapped-app.mjs          # 8-slide interactive Spotify-style story deck & Poster Studio
            └── posters/
                ├── shared.mjs           # Heatmap, barcode, avatar & text wrapping primitives
                ├── neon.mjs             # Spotify Neon Pop SVG composer
                ├── swiss.mjs            # Swiss Editorial Print SVG composer
                └── receipt.mjs          # Terminal Receipt SVG composer
```

---

## License

MIT © 2026 `github-wrap` contributors
