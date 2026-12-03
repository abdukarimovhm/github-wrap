#!/usr/bin/env node
/**
 * github-wrap — Builds wrapped.html (Neo-Brutalist Profile Hub + 4-Card Gallery +
 * Fullscreen 8-Slide Story Player) and standalone vector SVG posters for all 4 themes
 * (`bento`, `neon`, `swiss`, `receipt`) × 3 aspect ratios (`4x5`, `9x16`, `16x9`),
 * plus live colorway swatches embedded into wrapped.html.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { renderBentoPoster } from "./templates/posters/bento.mjs";
import { renderNeonPoster } from "./templates/posters/neon.mjs";
import { renderReceiptPoster } from "./templates/posters/receipt.mjs";
import { buildDefaultPersona, RATIOS } from "./templates/posters/shared.mjs";
import { renderSwissPoster } from "./templates/posters/swiss.mjs";
import { renderWrappedHtml } from "./templates/wrapped-app.mjs";

const THEME_SPECS = [
  { name: "bento", renderer: renderBentoPoster, defaultSwatch: "ink", swatches: ["ink", "cream", "green"] },
  { name: "neon", renderer: renderNeonPoster, defaultSwatch: "lime", swatches: ["lime", "pink", "cyan"] },
  { name: "swiss", renderer: renderSwissPoster, defaultSwatch: null, swatches: [] },
  { name: "receipt", renderer: renderReceiptPoster, defaultSwatch: null, swatches: [] },
];

function parseArgs(argv) {
  const opts = { data: null, persona: null, out: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--data" || arg === "-d") opts.data = argv[++i];
    else if (arg === "--persona" || arg === "-p") opts.persona = argv[++i];
    else if (arg === "--out" || arg === "-o") opts.out = argv[++i];
    else if (arg === "--help" || arg === "-h") {
      console.log(`Usage: node build_wrap.mjs --data <wrap-data.json> [--persona <persona.json>] [--out <dir>]`);
      process.exit(0);
    }
  }
  return opts;
}

export function buildPosterMap(data, persona) {
  const posterMap = {};
  for (const spec of THEME_SPECS) {
    for (const ratioKey of Object.keys(RATIOS)) {
      const defaultSvg = spec.renderer(data, persona, ratioKey, spec.defaultSwatch || undefined);
      posterMap[`${spec.name}-${ratioKey}`] = defaultSvg;
      for (const sw of spec.swatches) {
        posterMap[`${spec.name}-${sw}-${ratioKey}`] =
          sw === spec.defaultSwatch ? defaultSvg : spec.renderer(data, persona, ratioKey, sw);
      }
    }
  }
  return posterMap;
}

export function renderSingleCard(data, persona, { theme = "bento", ratio = "16x9", swatch = null } = {}) {
  const spec = THEME_SPECS.find((s) => s.name === theme) || THEME_SPECS[0];
  const validRatio = RATIOS[ratio] ? ratio : "16x9";
  const validSwatch = swatch && spec.swatches.includes(swatch) ? swatch : spec.defaultSwatch || undefined;
  return spec.renderer(data, persona, validRatio, validSwatch);
}

export function runBuild(opts) {
  if (!opts.data) throw new Error("Missing required --data <wrap-data.json> path.");
  const dataPath = resolve(opts.data);
  const data = JSON.parse(readFileSync(dataPath, "utf8"));

  let persona;
  if (opts.persona && existsSync(resolve(opts.persona))) {
    persona = JSON.parse(readFileSync(resolve(opts.persona), "utf8"));
  } else {
    persona = buildDefaultPersona(data);
  }

  const outDir = resolve(opts.out || `./output/${data.user.login}-${data.year}`);
  const postersDir = resolve(outDir, "posters");
  mkdirSync(postersDir, { recursive: true });

  const personaOutPath = resolve(outDir, "persona.json");
  if (!existsSync(personaOutPath)) {
    writeFileSync(personaOutPath, JSON.stringify(persona, null, 2) + "\n", "utf8");
  }

  const posterMap = buildPosterMap(data, persona);
  const writtenPosters = [];

  for (const spec of THEME_SPECS) {
    for (const ratioKey of Object.keys(RATIOS)) {
      const svgFile = resolve(postersDir, `poster-${spec.name}-${ratioKey}.svg`);
      writeFileSync(svgFile, posterMap[`${spec.name}-${ratioKey}`], "utf8");
      writtenPosters.push(svgFile);
    }
  }

  const html = renderWrappedHtml(data, persona, posterMap);
  const htmlPath = resolve(outDir, "wrapped.html");
  writeFileSync(htmlPath, html, "utf8");

  return { outDir, htmlPath, postersDir, writtenPosters, data, persona };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const res = runBuild(opts);
    console.log(`[github-wrap] Built interactive hub & story deck: ${res.htmlPath}`);
    console.log(`[github-wrap] Built ${res.writtenPosters.length} vector posters in: ${res.postersDir}`);
  } catch (err) {
    console.error(`[github-wrap] Build failed: ${err.message}`);
    process.exit(1);
  }
}
