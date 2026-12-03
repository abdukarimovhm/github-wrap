#!/usr/bin/env node
/**
 * github-wrap — Unified zero-dependency CLI.
 *
 * Examples:
 *   npx github-wrap demo
 *   npx github-wrap octocat --year 2026
 *   npx github-wrap fetch --user octocat --year 2026 --out ./output/octocat-2026/wrap-data.json
 *   npx github-wrap build --data ./output/octocat-2026/wrap-data.json --persona ./output/octocat-2026/persona.json
 *   npx github-wrap render --dir ./output/octocat-2026/posters --ratio 4x5
 */

import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { runBuild } from "./build_wrap.mjs";
import { runFetch } from "./fetch_github.mjs";
import { runRenderPng } from "./render_png.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

function printHelp() {
  console.log(`github-wrap — Spotify Wrapped for GitHub (CLI + Universal Agent Skill)

Usage:
  github-wrap demo [--out ./output/demo-2026] [--all-png]
  github-wrap <username> [--year 2026] [--anonymize-private | --public-only | --include-private-names] [--out <dir>]
  github-wrap fetch [options]
  github-wrap build --data <wrap-data.json> [--persona <persona.json>] [--out <dir>]
  github-wrap render --dir <posters-dir> [--ratio 4x5|9x16|16x9 | --all]

Themes generated automatically:
  • bento    — Festival Bento (solid color-blocked tiles + inline month chart)
  • neon     — Headline Ink × Lime (monumental statement poster)
  • swiss    — Swiss Editorial Print (archival paper + museum grid)
  • receipt  — Terminal Receipt (thermal roll + stamp + barcode)

Aspect ratios generated automatically:
  • 4x5   (1200×1500)  Feed Poster
  • 9x16  (1080×1920)  Vertical Story
  • 16x9  (1600×900)   Social / README Banner`);
}

function flagValue(args, names, fallback = null) {
  for (let i = 0; i < args.length; i++) {
    if (names.includes(args[i]) && args[i + 1]) return args[i + 1];
  }
  return fallback;
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd || cmd === "--help" || cmd === "-h") {
    printHelp();
    process.exit(0);
  }

  if (cmd === "demo") {
    const outDir = resolve(flagValue(args, ["--out", "-o"], "./output/demo-2026"));
    const allPng = args.includes("--all-png") || args.includes("--all");
    mkdirSync(outDir, { recursive: true });

    const dataOut = resolve(outDir, "wrap-data.json");
    const personaOut = resolve(outDir, "persona.json");
    await runFetch({ demo: true, year: 2026, out: dataOut });
    copyFileSync(resolve(__dirname, "fixtures/demo-persona.json"), personaOut);

    const built = runBuild({ data: dataOut, persona: personaOut, out: outDir });
    const png = runRenderPng({ dir: built.postersDir, ratio: "4x5", all: allPng, scale: 2 });

    console.log(`\n✨ GitHub Wrap demo built in ${outDir}`);
    console.log(`   Interactive Deck: ${built.htmlPath}`);
    console.log(`   Vector Posters:   ${built.writtenPosters.length} SVGs in ${built.postersDir}`);
    if (png.rendered.length) {
      console.log(`   HD PNG Posters:   ${png.rendered.length} PNGs via ${png.engine}`);
    } else {
      console.log(`   HD PNG Export:    Open wrapped.html and click 'Download HD PNG (2x)'`);
    }
    return;
  }

  if (cmd === "fetch") {
    const opts = {
      user: flagValue(args, ["--user", "-u"]),
      year: Number.parseInt(flagValue(args, ["--year", "-y"], String(new Date().getFullYear())), 10),
      out: flagValue(args, ["--out", "-o"]),
      demo: args.includes("--demo"),
      publicOnly: args.includes("--public-only"),
      anonymizePrivate: !args.includes("--public-only") && !args.includes("--include-private-names"),
      includePrivateNames: args.includes("--include-private-names"),
      tzOffsetMinutes: -new Date().getTimezoneOffset(),
    };
    const { payload, outPath } = await runFetch(opts);
    console.log(`[github-wrap] Saved ${payload.year} telemetry for @${payload.user.login} -> ${outPath}`);
    return;
  }

  if (cmd === "build") {
    const res = runBuild({
      data: flagValue(args, ["--data", "-d"]),
      persona: flagValue(args, ["--persona", "-p"]),
      out: flagValue(args, ["--out", "-o"]),
    });
    console.log(`[github-wrap] Built interactive deck: ${res.htmlPath}`);
    console.log(`[github-wrap] Built ${res.writtenPosters.length} SVG posters in: ${res.postersDir}`);
    return;
  }

  if (cmd === "render") {
    const res = runRenderPng({
      dir: flagValue(args, ["--dir", "-d"]),
      ratio: flagValue(args, ["--ratio", "-r"], "4x5"),
      all: args.includes("--all"),
      scale: Number(flagValue(args, ["--scale"], "2")),
    });
    if (res.rendered.length) {
      console.log(`[github-wrap] Rendered ${res.rendered.length} PNGs via ${res.engine}`);
    } else {
      console.log(`[github-wrap] Skipped PNG render: ${res.skippedReason}`);
    }
    return;
  }

  // Shorthand: `github-wrap <username> [--year 2026]`
  const username = cmd.startsWith("-") ? flagValue(args, ["--user", "-u"]) : cmd;
  const year = Number.parseInt(flagValue(args, ["--year", "-y"], String(new Date().getFullYear())), 10);
  const outDir = resolve(flagValue(args, ["--out", "-o"], `./output/${username || "me"}-${year}`));
  const dataOut = resolve(outDir, "wrap-data.json");

  const { payload } = await runFetch({
    user: username,
    year,
    out: dataOut,
    demo: false,
    publicOnly: args.includes("--public-only"),
    anonymizePrivate: !args.includes("--public-only") && !args.includes("--include-private-names"),
    includePrivateNames: args.includes("--include-private-names"),
    tzOffsetMinutes: -new Date().getTimezoneOffset(),
  });

  const finalOut = resolve(flagValue(args, ["--out", "-o"], `./output/${payload.user.login}-${payload.year}`));
  const built = runBuild({ data: dataOut, persona: null, out: finalOut });
  const png = runRenderPng({ dir: built.postersDir, ratio: "4x5", all: args.includes("--all"), scale: 2 });

  console.log(`\n✨ GitHub Wrap ${payload.year} ready for @${payload.user.login}!`);
  console.log(`   Interactive Deck: ${built.htmlPath}`);
  console.log(`   Vector Posters:   ${built.writtenPosters.length} SVGs in ${built.postersDir}`);
  if (png.rendered.length) {
    console.log(`   HD PNG Posters:   ${png.rendered.length} PNGs via ${png.engine}`);
  }
}

main().catch((err) => {
  console.error(`[github-wrap] Error: ${err.message}`);
  process.exit(1);
});
