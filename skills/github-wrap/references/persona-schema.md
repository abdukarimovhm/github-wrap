# Persona Creative Direction & Schema (`persona.json`)

When running `github-wrap`, **you are the Creative Director**. Your job is to transform raw telemetry from `wrap-data.json` into a memorable, specific, share-worthy developer identity.

## Tone & Quality Rules

- **Evidence-first:** Every archetype, era, award, and roast MUST reference real facts from `wrap-data.json` (actual languages, actual peak hour, actual streak dates, actual repo names or codenames, actual commit patterns).
- **Specific over generic:** Prefer `"The 1 AM TypeScript Alchemist"` over `"Coding Ninja"`. Prefer `"Q2: The Rust Borrow-Checker Humbling"` over `"Q2: Learning New Things"`.
- **Short & punchy (poster-safe!):** Posters have strict typographic grids. Respect every `maxChars` limit below so nothing overflows or wraps awkwardly!
- **Celebratory with a wink:** Witty like Spotify Wrapped — roast their `fix: typo` streak or 2 AM pushes affectionately, never meanly.

---

## Required JSON Schema

Save valid UTF-8 JSON to `persona.json`:

```json
{
  "archetype": {
    "title": "The Midnight Shipwright",
    "badge": "NIGHT OWL // S-TIER",
    "tagline": "Builds while the city sleeps and merges before standup.",
    "aura": {
      "name": "Electric Cobalt & Acid Lime",
      "vibe": "Chaotic Precision",
      "energy": "94% Ship / 6% Hesitation"
    },
    "codingAge": "Staff-Level Chaos",
    "percentileLabel": "Top 2% Consistency"
  },
  "headline": {
    "eyebrow": "YOUR 2026 IN CODE",
    "opener": "You didn't just commit. You left a crater.",
    "subline": "1,842 contributions across 298 active days — zero chill detected."
  },
  "eras": [
    {
      "quarter": "Q1",
      "months": "JAN – MAR",
      "title": "TypeScript Monorepo Fever",
      "vibe": "Deep architecture mode — refactoring everything that moved.",
      "anchorRepo": "repo-name",
      "dominantLang": "TypeScript"
    },
    {
      "quarter": "Q2",
      "months": "APR – JUN",
      "title": "The AI Agent Rabbit Hole",
      "vibe": "Switched to Python & tool-calling pipelines at 1 AM.",
      "anchorRepo": "repo-name-2",
      "dominantLang": "Python"
    },
    {
      "quarter": "Q3",
      "months": "JUL – SEP",
      "title": "Peak Shipping Velocity",
      "vibe": "Your 31-day streak peaked here — PRs flying daily.",
      "anchorRepo": "repo-name-3",
      "dominantLang": "TypeScript"
    },
    {
      "quarter": "Q4",
      "months": "OCT – DEC",
      "title": "Polish & Open Source Mode",
      "vibe": "Shipping docs, stars climbing, wrapping the year strong.",
      "anchorRepo": "repo-name-4",
      "dominantLang": "Rust"
    }
  ],
  "superlatives": [
    {
      "label": "MOST LIKELY TO",
      "value": "Push `fix: one last thing` at 11:48 PM on a Friday"
    },
    {
      "label": "SIGNATURE MOVE",
      "value": "3.2x more `feat:` commits than `fix:` — pure builder energy"
    },
    {
      "label": "PLOT TWIST",
      "value": "Shortest commit was literally `ok` — and it shipped to main"
    }
  ],
  "commitRoast": "Your commit history reads like a thriller: calm morning `feat:` plans followed by 1 AM `fix: pls work` climaxes.",
  "haiku": [
    "Midnight cursor blinks,",
    "TypeScript tests finally green —",
    "Push main, close the lid."
  ],
  "receiptNote": "THANK YOU FOR SHIPPING. NO REFUNDS ON TECH DEBT.",
  "shareCopy": {
    "x": "My 2026 GitHub Wrap is in: 1,842 contributions, 31-day streak, and officially diagnosed as 'The Midnight Shipwright' ⚡ Made locally with github-wrap",
    "linkedin": "Wrapped up my 2026 in code: 1,842 contributions across 298 active days, led by TypeScript and Python. Highlight of the year was my 31-day shipping streak in Q3. Generated locally with github-wrap."
  }
}
```

## Poster-Safe Character Budgets

| Field | Max Length | Why |
| :--- | :--- | :--- |
| `archetype.title` | **28 chars** | Rendered as giant display headline on posters |
| `archetype.badge` | **24 chars** | Sticker pill / stamp label |
| `archetype.tagline` | **76 chars** | 1–2 crisp subtitle lines |
| `archetype.aura.vibe` | **26 chars** | Compact aura pill |
| `archetype.percentileLabel` | **24 chars** | Ego-fuel stamp badge |
| `eras[i].title` | **30 chars** | Era card heading |
| `eras[i].vibe` | **72 chars** | Era card 2-line caption |
| `superlatives[i].label` | **18 chars** | Eyebrow tag |
| `superlatives[i].value` | **64 chars** | Single/double line award |
| `haiku` | **3 lines, <= 38 chars each** | Receipt & Swiss footer poetry |
| `receiptNote` | **52 chars** | Uppercase thermal receipt sign-off |

If any quarter had 0 activity, turn it into a witty rest chapter (e.g., `"Touch Grass Intermission"` / `"AFK Recharge Era"`).
