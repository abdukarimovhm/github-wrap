#!/usr/bin/env node
/**
 * github-wrap — Zero-dependency SVG -> HD PNG rasterizer.
 *
 * Uses local Chrome/Chromium/Edge in headless mode (with exact viewport & 2x HiDPI scale)
 * or falls back cleanly to `rsvg-convert` / `resvg` if available.
 * If no rasterizer is installed, exits gracefully (users still have crisp vector SVGs +
 * one-click HD PNG download inside wrapped.html).
 *
 * Usage:
 *   node render_png.mjs --dir ./output/demo-2026/posters --ratio 4x5
 *   node render_png.mjs --dir ./output/demo-2026/posters --all
 */

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const CHROME_CANDIDATES = [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "google-chrome",
  "google-chrome-stable",
  "chromium",
  "chromium-browser",
];

function commandExists(cmd) {
  if (cmd.startsWith("/")) return existsSync(cmd);
  try {
    execFileSync("which", [cmd], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function findChrome() {
  for (const cand of CHROME_CANDIDATES) {
    if (commandExists(cand)) return cand;
  }
  return null;
}

function findRsvg() {
  for (const bin of ["resvg", "rsvg-convert"]) {
    if (commandExists(bin)) return bin;
  }
  return null;
}

function parseSvgSize(svgText) {
  const wMatch = svgText.match(/\bwidth="(\d+(?:\.\d+)?)"/);
  const hMatch = svgText.match(/\bheight="(\d+(?:\.\d+)?)"/);
  return {
    w: wMatch ? Math.round(Number(wMatch[1])) : 1200,
    h: hMatch ? Math.round(Number(hMatch[1])) : 1500,
  };
}

function parseArgs(argv) {
  const opts = { dir: null, ratio: "4x5", all: false, scale: 2 };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dir" || arg === "-d") opts.dir = argv[++i];
    else if (arg === "--ratio" || arg === "-r") opts.ratio = argv[++i];
    else if (arg === "--all") opts.all = true;
    else if (arg === "--scale") opts.scale = Number(argv[++i]) || 2;
    else if (arg === "--help" || arg === "-h") {
      console.log(`Usage: node render_png.mjs --dir <posters-dir> [--ratio 4x5|9x16|16x9 | --all] [--scale 2]`);
      process.exit(0);
    }
  }
  return opts;
}

function renderWithChrome(chromeBin, svgPath, pngPath, scale) {
  const svgText = readFileSync(svgPath, "utf8");
  const { w, h } = parseSvgSize(svgText);
  const workDir = join(tmpdir(), `ghwrap-render-${process.pid}-${Date.now()}`);
  mkdirSync(workDir, { recursive: true });
  const htmlPath = join(workDir, "poster.html");
  const userDataDir = join(workDir, "profile");

  const wrapperHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${w}px; height: ${h}px; overflow: hidden; background: transparent; }
    svg { display: block; width: ${w}px; height: ${h}px; }
  </style>
</head>
<body>${svgText}</body>
</html>`;

  writeFileSync(htmlPath, wrapperHtml, "utf8");

  try {
    execFileSync(
      chromeBin,
      [
        "--headless=new",
        "--disable-gpu",
        "--no-sandbox",
        "--hide-scrollbars",
        `--user-data-dir=${userDataDir}`,
        `--window-size=${w},${h}`,
        `--force-device-scale-factor=${scale}`,
        `--screenshot=${pngPath}`,
        pathToFileURL(htmlPath).href,
      ],
      { stdio: "ignore", timeout: 25000 }
    );
    return existsSync(pngPath);
  } catch {
    return false;
  } finally {
    try {
      rmSync(workDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  }
}

function renderWithRsvg(bin, svgPath, pngPath, scale) {
  try {
    if (bin === "resvg") {
      execFileSync(bin, ["--zoom", String(scale), svgPath, pngPath], { stdio: "ignore", timeout: 20000 });
    } else {
      execFileSync(bin, ["-z", String(scale), "-o", pngPath, svgPath], { stdio: "ignore", timeout: 20000 });
    }
    return existsSync(pngPath);
  } catch {
    return false;
  }
}

export function runRenderPng(opts) {
  if (!opts.dir) throw new Error("Missing required --dir <posters-dir> path.");
  const dir = resolve(opts.dir);
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".svg"))
    .filter((f) => opts.all || f.includes(`-${opts.ratio}.svg`))
    .sort();

  if (!files.length) {
    return { rendered: [], engine: "none", skippedReason: "No matching SVG files found." };
  }

  const rsvg = findRsvg();
  const chrome = findChrome();

  if (!rsvg && !chrome) {
    return {
      rendered: [],
      engine: "none",
      skippedReason:
        "No headless Chrome/Chromium or resvg/rsvg-convert found. Open wrapped.html and click 'Download HD PNG (2x)' instead.",
    };
  }

  const rendered = [];
  let usedEngine = "none";

  for (const file of files) {
    const svgPath = join(dir, file);
    const pngPath = join(dir, basename(file, ".svg") + ".png");
    let ok = false;

    if (chrome) {
      ok = renderWithChrome(chrome, svgPath, pngPath, opts.scale || 2);
      if (ok) usedEngine = "chrome-headless";
    }
    if (!ok && rsvg) {
      ok = renderWithRsvg(rsvg, svgPath, pngPath, opts.scale || 2);
      if (ok) usedEngine = rsvg;
    }

    if (ok) rendered.push(pngPath);
  }

  return { rendered, engine: usedEngine };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const res = runRenderPng(opts);
    if (res.rendered.length) {
      console.log(`[github-wrap] Rendered ${res.rendered.length} HD PNG poster(s) via ${res.engine}:`);
      for (const p of res.rendered) console.log(`  - ${p}`);
    } else {
      console.log(`[github-wrap] PNG render skipped: ${res.skippedReason || "Renderer unavailable in current environment."}`);
    }
  } catch (err) {
    console.error(`[github-wrap] Render error: ${err.message}`);
    process.exit(1);
  }
}
