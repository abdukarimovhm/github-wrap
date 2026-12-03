/**
 * Shared zero-dependency HTTP request handler for both standalone Node (`server.mjs`)
 * and Vercel serverless (`api/index.mjs`).
 *
 * Routes:
 *   GET /                         — Neo-Brutalist Landing Page (username input + GitHub OAuth)
 *   GET /demo                     — Instant offline Demo Profile Hub + Story Player
 *   GET /u?user=<name>            — Redirects to /u/<name>
 *   GET /u/:username              — Live Profile Hub + 4-Card Gallery + Story Player
 *   GET /profiles/:username       — Alias for /u/:username
 *   GET /me                       — Redirects to signed-in user's wrap or OAuth login
 *   GET /api/card                 — Live embeddable SVG card (?user=&theme=&ratio=&swatch=&year=)
 *   GET /api/auth/login           — Start GitHub OAuth flow
 *   GET /api/auth/callback        — Complete GitHub OAuth flow & set encrypted session cookie
 *   GET /api/auth/logout          — Clear session cookie
 */

import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { buildPosterMap, renderSingleCard } from "../skills/github-wrap/scripts/build_wrap.mjs";
import { fetchGitHubData } from "../skills/github-wrap/scripts/fetch_github.mjs";
import { buildDefaultPersona } from "../skills/github-wrap/scripts/templates/posters/shared.mjs";
import { renderWrappedHtml } from "../skills/github-wrap/scripts/templates/wrapped-app.mjs";
import { renderLandingHtml } from "./landing.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEMO_DATA = JSON.parse(
  readFileSync(resolve(__dirname, "../skills/github-wrap/scripts/fixtures/demo-wrap-data.json"), "utf8")
);
const DEMO_PERSONA = JSON.parse(
  readFileSync(resolve(__dirname, "../skills/github-wrap/scripts/fixtures/demo-persona.json"), "utf8")
);
const DEMO_POSTERS = buildPosterMap(DEMO_DATA, DEMO_PERSONA);

// 15-minute in-memory TTL cache for fetched public wraps
const CACHE_TTL_MS = 15 * 60 * 1000;
const wrapCache = new Map();

const SESSION_COOKIE = "ghwrap_session";
const OAUTH_STATE_COOKIE = "ghwrap_oauth_state";
const FALLBACK_KEY_SEED = randomBytes(32).toString("hex");

function getCryptoKey() {
  const secret = process.env.SESSION_SECRET || process.env.GITHUB_CLIENT_SECRET || FALLBACK_KEY_SEED;
  return createHash("sha256").update(secret).digest();
}

function encryptSession(obj) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getCryptoKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(obj), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

function decryptSession(token) {
  if (!token) return null;
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const body = raw.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", getCryptoKey(), iv);
    decipher.setAuthTag(tag);
    const json = Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const out = {};
  const header = req.headers?.cookie || "";
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function getBaseUrl(req) {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, "");
  const proto = (req.headers["x-forwarded-proto"] || "http").split(",")[0].trim();
  const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost:3000";
  return `${proto}://${host}`;
}

function isAuthEnabled() {
  return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
}

function isValidUsername(u) {
  return /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(u);
}

function sendHtml(res, status, html, extraHeaders = {}) {
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    ...extraHeaders,
  });
  res.end(html);
}

function sendRedirect(res, location, extraHeaders = {}) {
  res.writeHead(302, { Location: location, ...extraHeaders });
  res.end();
}

async function getUserWrap(username, year, session, { includePrivateNames = false } = {}) {
  const isSelfAuth =
    Boolean(session?.token) && session?.login?.toLowerCase() === username.toLowerCase();

  const cacheKey = `${username.toLowerCase()}:${year}:${isSelfAuth ? (includePrivateNames ? "auth-full" : "auth-anon") : "pub"}`;
  const cached = wrapCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached;
  }

  const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  const data = await fetchGitHubData({
    user: username,
    year,
    token: isSelfAuth ? session.token : null,
    skipCliToken: isProd,
    publicOnly: !isSelfAuth,
    anonymizePrivate: isSelfAuth && !includePrivateNames,
    includePrivateNames: isSelfAuth && includePrivateNames,
  });

  const persona = buildDefaultPersona(data);
  const entry = { data, persona, ts: Date.now() };
  wrapCache.set(cacheKey, entry);
  return entry;
}

export async function handleRequest(req, res) {
  const baseUrl = getBaseUrl(req);
  const url = new URL(req.url || "/", baseUrl);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const cookies = parseCookies(req);
  const session = decryptSession(cookies[SESSION_COOKIE]);
  const authEnabled = isAuthEnabled();
  const defaultYear = Number.parseInt(url.searchParams.get("year") || "", 10) || new Date().getFullYear();

  try {
    // 1. Landing page
    if (pathname === "/") {
      const html = renderLandingHtml({
        year: defaultYear,
        authEnabled,
        viewerLogin: session?.login || null,
        errorMessage: url.searchParams.get("error") || null,
        demoCards: {
          bento: DEMO_POSTERS["bento-4x5"],
          neon: DEMO_POSTERS["neon-4x5"],
          swiss: DEMO_POSTERS["swiss-4x5"],
          receipt: DEMO_POSTERS["receipt-4x5"],
        },
      });
      return sendHtml(res, 200, html);
    }

    // 2. Demo page
    if (pathname === "/demo") {
      const html = renderWrappedHtml(DEMO_DATA, DEMO_PERSONA, DEMO_POSTERS, {
        hosted: true,
        baseUrl,
        authEnabled,
        viewerLogin: session?.login || null,
      });
      return sendHtml(res, 200, html);
    }

    // 3. /me shortcut
    if (pathname === "/me") {
      if (session?.login) return sendRedirect(res, `/u/${encodeURIComponent(session.login)}`);
      if (authEnabled) return sendRedirect(res, "/api/auth/login");
      return sendRedirect(res, "/");
    }

    // 4. Form redirect /u?user=foo
    if (pathname === "/u") {
      const raw = (url.searchParams.get("user") || "").trim().replace(/^@/, "");
      if (!raw) return sendRedirect(res, "/");
      return sendRedirect(res, `/u/${encodeURIComponent(raw)}`);
    }

    // 5. GitHub OAuth: Login
    if (pathname === "/api/auth/login") {
      if (!authEnabled) {
        return sendRedirect(res, "/?error=" + encodeURIComponent("GitHub OAuth is not configured on this server yet."));
      }
      const state = randomBytes(16).toString("hex");
      const redirectUri = `${baseUrl}/api/auth/callback`;
      const scope = url.searchParams.get("private") === "1" ? "read:user repo" : "read:user";
      const ghUrl =
        `https://github.com/login/oauth/authorize?client_id=${encodeURIComponent(process.env.GITHUB_CLIENT_ID)}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&scope=${encodeURIComponent(scope)}` +
        `&state=${encodeURIComponent(state)}`;
      const secureFlag = baseUrl.startsWith("https://") ? "; Secure" : "";
      return sendRedirect(res, ghUrl, {
        "Set-Cookie": `${OAUTH_STATE_COOKIE}=${state}; HttpOnly; SameSite=Lax; Path=/; Max-Age=600${secureFlag}`,
      });
    }

    // 6. GitHub OAuth: Callback
    if (pathname === "/api/auth/callback") {
      if (!authEnabled) return sendRedirect(res, "/");
      const code = url.searchParams.get("code");
      const state = url.searchParams.get("state");
      if (!code || !state || state !== cookies[OAUTH_STATE_COOKIE]) {
        return sendRedirect(res, "/?error=" + encodeURIComponent("OAuth state mismatch. Please try signing in again."));
      }

      const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: `${baseUrl}/api/auth/callback`,
        }),
      });
      const tokenJson = await tokenRes.json();
      if (!tokenJson.access_token) {
        return sendRedirect(res, "/?error=" + encodeURIComponent("GitHub OAuth exchange failed."));
      }

      const userRes = await fetch("https://api.github.com/user", {
        headers: {
          Authorization: `Bearer ${tokenJson.access_token}`,
          Accept: "application/vnd.github+json",
          "User-Agent": "github-wrap-web/1.0",
        },
      });
      const userJson = await userRes.json();
      if (!userJson.login) {
        return sendRedirect(res, "/?error=" + encodeURIComponent("Could not resolve your GitHub profile."));
      }

      const sealed = encryptSession({ login: userJson.login, token: tokenJson.access_token });
      const secureFlag = baseUrl.startsWith("https://") ? "; Secure" : "";
      return sendRedirect(res, `/u/${encodeURIComponent(userJson.login)}`, {
        "Set-Cookie": [
          `${SESSION_COOKIE}=${encodeURIComponent(sealed)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400${secureFlag}`,
          `${OAUTH_STATE_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag}`,
        ],
      });
    }

    // 7. GitHub OAuth: Logout
    if (pathname === "/api/auth/logout") {
      const secureFlag = baseUrl.startsWith("https://") ? "; Secure" : "";
      return sendRedirect(res, "/", {
        "Set-Cookie": `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag}`,
      });
    }

    // 8. Live Embeddable SVG Card API: /api/card?user=abdukarimovhm&theme=bento&ratio=16x9&swatch=ink
    if (pathname === "/api/card") {
      const username = (url.searchParams.get("user") || url.searchParams.get("username") || "").trim().replace(/^@/, "");
      const theme = (url.searchParams.get("theme") || "bento").toLowerCase();
      const ratio = (url.searchParams.get("ratio") || "16x9").toLowerCase();
      const swatch = url.searchParams.get("swatch") || null;

      let data = DEMO_DATA;
      let persona = DEMO_PERSONA;

      if (username && username.toLowerCase() !== "demo") {
        if (!isValidUsername(username)) {
          res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
          return res.end("Invalid GitHub username.");
        }
        const entry = await getUserWrap(username, defaultYear, session);
        data = entry.data;
        persona = entry.persona;
      }

      const svg = renderSingleCard(data, persona, { theme, ratio, swatch });
      res.writeHead(200, {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "Cache-Control": "public, max-age=1800, s-maxage=3600",
      });
      return res.end(svg);
    }

    // 9. Dynamic User Profile Route: /u/:username or /profiles/:username
    const profileMatch = pathname.match(/^\/(?:u|profiles)\/([^/]+)$/);
    if (profileMatch) {
      const username = decodeURIComponent(profileMatch[1]).replace(/^@/, "");
      if (username.toLowerCase() === "demo") {
        return sendRedirect(res, "/demo");
      }
      if (!isValidUsername(username)) {
        return sendRedirect(res, "/?error=" + encodeURIComponent(`"${username}" is not a valid GitHub username.`));
      }

      const includePrivateNames = url.searchParams.get("private") === "names";
      const { data, persona } = await getUserWrap(username, defaultYear, session, { includePrivateNames });
      const posterMap = buildPosterMap(data, persona);
      const html = renderWrappedHtml(data, persona, posterMap, {
        hosted: true,
        baseUrl,
        authEnabled,
        viewerLogin: session?.login || null,
      });
      return sendHtml(res, 200, html, {
        "Cache-Control": session?.login ? "private, no-store" : "public, max-age=300",
      });
    }

    // 404 fallback
    return sendRedirect(res, "/");
  } catch (err) {
    const msg = err?.message || "Something went wrong fetching GitHub data.";
    return sendRedirect(res, "/?error=" + encodeURIComponent(msg.slice(0, 160)));
  }
}
