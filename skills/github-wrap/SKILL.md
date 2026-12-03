---
name: github-wrap
description: >-
  Generate a Spotify Wrapped-style GitHub Year-in-Review Profile Hub, 8-slide
  interactive story player, and downloadable high-resolution posters (SVG + HD
  PNG) in four signature themes (Festival Bento, Headline Ink × Lime, Swiss
  Editorial Print, Terminal Receipt) with live colorways. Runs locally via gh
  CLI or GITHUB_TOKEN with zero external dependencies, and uses the AI agent as
  Creative Director to craft a personalized developer archetype, Coding Aura,
  quarterly Coding Eras, commit confessions, and share copy.
  Use when the user asks for a GitHub Wrapped, GitHub Year in Review, coding
  wrap-up poster, or developer year-end recap.
---

# GitHub Wrap (`github-wrap`)

Create a personalized, Spotify Wrapped-style GitHub Year-in-Review experience:
an **8-slide interactive HTML story deck** (`wrapped.html`) plus **three
art-directed vector/PNG posters** (`neon`, `swiss`, `receipt`) across `9:16`
Story, `4:5` Portrait Poster, and `16:9` Social/README Banner formats.

Everything in this skill runs locally with Node 18+ and zero `npm install`.

---

## Workflow

### Step 1 — Clarify Scope (Fast, Non-Intrusive)

Determine:
- **Username**: Default to the authenticated `gh` user if omitted, or use the requested GitHub username.
- **Year**: Default to the current calendar year (e.g., `2026`).
- **Privacy**:
  - Default when wrapping the user's own account: `--anonymize-private` (keeps real contribution totals, streaks, languages, and commit cadence, while replacing private repo names with sleek codenames like `Project Obsidian` and omitting private commit text).
  - Use `--public-only` if they only want public GitHub activity.
  - Use `--include-private-names` ONLY if the user explicitly wants private repo names shown.
- **Demo Mode**: If the user wants to preview the tool without GitHub auth, use `--demo`.

### Step 2 — Collect GitHub Telemetry

Run the zero-dependency collector script from this skill directory:

```bash
node <skill-dir>/scripts/fetch_github.mjs \
  --user <username> \
  --year <year> \
  --anonymize-private \
  --out ./output/<username>-<year>/wrap-data.json
```

Notes:
- Auth priority: `gh auth token` (via GitHub CLI) -> `GITHUB_TOKEN` / `GH_TOKEN` env var -> unauthenticated public REST API fallback (limited to public stats).
- If running inside a sandboxed environment where `gh` config or network is blocked, request elevated execution for the single `fetch_github.mjs` call, then keep all build and render steps local.
- To test with realistic sample data instead:
  ```bash
  node <skill-dir>/scripts/fetch_github.mjs --demo --out ./output/demo-2026/wrap-data.json
  ```

### Step 3 — Act as Creative Director (Synthesize `persona.json`)

**Do NOT skip this step** — this is what separates a viral Wrapped from a dry stat dump.

1. Read `./output/<username>-<year>/wrap-data.json`.
2. Read [references/persona-schema.md](./references/persona-schema.md) for the exact JSON schema and creative writing rules.
3. Study the user's actual signals:
   - Total contributions, streak length, busiest day, active days %
   - Peak coding hour & day-of-week rhythm (night owl vs. early bird, weekend warrior vs. weekday grinder)
   - Language DNA & quarterly shifts (`quarters.Q1` through `quarters.Q4`)
   - Top repos & descriptions
   - Commit forensics (`fix` vs `feat` ratio, average commit length, shortest/longest/latest-night commit, top vocabulary)
   - PR & review ratio (solo shipper vs. team unblocker)
4. Write `./output/<username>-<year>/persona.json` matching the schema in `references/persona-schema.md`.
   - Ground every joke, compliment, and era name in **real data** from `wrap-data.json`.
   - Tone: witty, celebratory, dev-native, zero corporate fluff, slightly cheeky like Spotify Wrapped.

### Step 4 — Build Interactive Deck & Vector Posters

Run the builder script:

```bash
node <skill-dir>/scripts/build_wrap.mjs \
  --data ./output/<username>-<year>/wrap-data.json \
  --persona ./output/<username>-<year>/persona.json \
  --out ./output/<username>-<year>
```

This generates:
- `wrapped.html` — Neo-brutalist Profile Hub + 4-Card Gallery (with live colorways, aspect-ratio switcher, 2x HD PNG/SVG download, X/LinkedIn/README copy bar) + fullscreen 8-slide interactive Spotify-style Story Player.
- `posters/poster-bento-{4x5,9x16,16x9}.svg` (Festival Bento)
- `posters/poster-neon-{4x5,9x16,16x9}.svg` (Headline Ink × Lime)
- `posters/poster-swiss-{4x5,9x16,16x9}.svg` (Swiss Editorial Print)
- `posters/poster-receipt-{4x5,9x16,16x9}.svg` (Terminal Receipt)

### Step 5 — Render High-Res PNG Posters (Optional / When Chrome Is Available)

Run the zero-dependency headless Chrome/Chromium rasterizer to produce crisp PNG files directly on disk:

```bash
node <skill-dir>/scripts/render_png.mjs \
  --dir ./output/<username>-<year>/posters \
  --ratio 4x5
```

- Pass `--all` to render all 9 SVG variants (`neon`, `swiss`, `receipt` x `9x16`, `4x5`, `16x9`).
- If no local Chrome/Chromium/Edge binary is found, skip gracefully — the user still gets crisp vector SVGs and one-click 3x HD PNG export inside `wrapped.html`.

### Step 6 — Visual Check & Present

1. If PNGs were rendered, inspect at least one poster visually to verify there is no text clipping, broken avatar, or overlap.
2. Share clickable paths to:
   - `wrapped.html` (interactive story deck + Poster Studio)
   - Generated PNG/SVG posters in `posters/`
   - The user's Developer Archetype, Coding Aura, and ready-to-paste social caption!
