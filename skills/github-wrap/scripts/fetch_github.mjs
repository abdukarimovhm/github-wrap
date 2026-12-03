#!/usr/bin/env node
/**
 * github-wrap — Zero-dependency GitHub telemetry collector.
 *
 * Auth priority:
 *   1. `gh auth token` (GitHub CLI)
 *   2. `GITHUB_TOKEN` or `GH_TOKEN` environment variable
 *   3. Unauthenticated GitHub public REST API fallback (limited stats)
 *
 * Usage:
 *   node fetch_github.mjs --user <username> --year 2026 --anonymize-private --out ./output/wrap-data.json
 *   node fetch_github.mjs --demo --out ./output/demo-2026/wrap-data.json
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const CODENAMES = [
  "Project Obsidian",
  "Project Meridian",
  "Project Solaris",
  "Project Vesper",
  "Project Aether",
  "Project Cobalt",
  "Project Halcyon",
  "Project Kestrel",
  "Project Zenith",
  "Project Prism",
];

const LANG_FALLBACK_COLORS = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  Rust: "#dea584",
  Go: "#00ADD8",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  Java: "#b07219",
  "C++": "#f34b7d",
  C: "#555555",
  "C#": "#178600",
  Ruby: "#701516",
  PHP: "#4F5D95",
  Shell: "#89e051",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  Zig: "#ec915c",
  Elixir: "#6e4a7e",
  Dart: "#00B4AB",
  Scala: "#c22d40",
  Lua: "#000080",
};

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "into", "when", "where",
  "have", "has", "was", "were", "are", "not", "but", "all", "can", "use", "using",
  "merge", "branch", "pull", "request", "main", "master", "origin", "into", "update",
  "updated", "add", "added", "remove", "removed", "change", "changed", "new", "more",
  "some", "make", "made", "file", "files", "code", "work", "set", "get", "now", "out",
  "off", "via", "per", "after", "before", "only", "also", "just", "very", "still",
]);

function parseArgs(argv) {
  const opts = {
    user: null,
    year: new Date().getFullYear(),
    out: null,
    demo: false,
    publicOnly: false,
    anonymizePrivate: true,
    includePrivateNames: false,
    tzOffsetMinutes: -new Date().getTimezoneOffset(),
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--user" || arg === "-u") {
      opts.user = argv[++i];
    } else if (arg === "--year" || arg === "-y") {
      opts.year = Number.parseInt(argv[++i], 10);
    } else if (arg === "--out" || arg === "-o") {
      opts.out = argv[++i];
    } else if (arg === "--demo") {
      opts.demo = true;
    } else if (arg === "--public-only") {
      opts.publicOnly = true;
      opts.anonymizePrivate = false;
    } else if (arg === "--anonymize-private") {
      opts.anonymizePrivate = true;
      opts.includePrivateNames = false;
    } else if (arg === "--include-private-names") {
      opts.includePrivateNames = true;
      opts.anonymizePrivate = false;
      opts.publicOnly = false;
    } else if (arg === "--tz-offset") {
      opts.tzOffsetMinutes = Number.parseInt(argv[++i], 10);
    } else if (arg === "--help" || arg === "-h") {
      console.log(`Usage: node fetch_github.mjs [options]
Options:
  --user, -u <username>     GitHub username (defaults to authenticated gh user)
  --year, -y <year>         Target year (default: current year)
  --out, -o <path>          Output JSON path
  --demo                    Emit built-in realistic demo dataset
  --anonymize-private       Keep private stats, mask private repo names (default)
  --public-only             Exclude private repositories completely
  --include-private-names   Show real names of private repositories
  --tz-offset <minutes>     UTC offset in minutes for local coding clock`);
      process.exit(0);
    }
  }
  return opts;
}

function getAuthToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN.trim();
  try {
    const token = execFileSync("gh", ["auth", "token"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (token) return token;
  } catch {
    // gh not installed or not authenticated
  }
  return null;
}

async function githubGraphQL(query, variables, token) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "github-wrap-cli/1.0",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL error ${res.status}: ${body.slice(0, 300)}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL returned errors: ${json.errors.map((e) => e.message).join("; ")}`);
  }
  return json.data;
}

async function githubREST(path, token) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "github-wrap-cli/1.0",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (!res.ok) {
    throw new Error(`GitHub REST ${path} failed (${res.status})`);
  }
  return res.json();
}

async function fetchAvatarDataUri(avatarUrl) {
  if (!avatarUrl) return null;
  try {
    const sep = avatarUrl.includes("?") ? "&" : "?";
    const res = await fetch(`${avatarUrl}${sep}s=256`, {
      headers: { "User-Agent": "github-wrap-cli/1.0" },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/png";
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${contentType};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

const WRAP_QUERY = `
query GitHubWrap($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login
    name
    bio
    avatarUrl(size: 256)
    company
    location
    createdAt
    followers { totalCount }
    following { totalCount }
    repositories(first: 100, ownerAffiliations: [OWNER, COLLABORATOR], orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes {
        name
        nameWithOwner
        description
        isPrivate
        isFork
        stargazerCount
        forkCount
        pushedAt
        primaryLanguage { name color }
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node { name color }
          }
        }
      }
    }
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalIssueContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      totalRepositoryContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks {
          firstDay
          contributionDays {
            date
            contributionCount
            weekday
            contributionLevel
          }
        }
      }
      commitContributionsByRepository(maxRepositories: 30) {
        repository {
          name
          nameWithOwner
          description
          isPrivate
          isFork
          stargazerCount
          forkCount
          pushedAt
          primaryLanguage { name color }
          languages(first: 6, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node { name color }
            }
          }
        }
        contributions {
          totalCount
        }
      }
      pullRequestContributionsByRepository(maxRepositories: 20) {
        repository {
          name
          nameWithOwner
          isPrivate
          stargazerCount
          primaryLanguage { name color }
        }
        contributions {
          totalCount
        }
      }
    }
  }
}
`;

const VIEWER_LOGIN_QUERY = `query { viewer { login } }`;

function analyzeCalendar(calendar, year) {
  const days = [];
  for (const week of calendar.weeks || []) {
    for (const d of week.contributionDays || []) {
      days.push({
        date: d.date,
        count: d.contributionCount,
        weekday: d.weekday,
        level: d.contributionLevel,
      });
    }
  }

  days.sort((a, b) => a.date.localeCompare(b.date));

  let activeDays = 0;
  let longestStreak = 0;
  let longestStart = null;
  let longestEnd = null;
  let run = 0;
  let runStart = null;

  let busiestDay = { date: `${year}-01-01`, count: 0 };
  const weekdayTotals = [0, 0, 0, 0, 0, 0, 0]; // Sun..Sat
  const monthlyTotals = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    label: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][i],
    count: 0,
  }));

  for (const d of days) {
    if (d.count > 0) {
      activeDays++;
      if (run === 0) runStart = d.date;
      run++;
      if (run > longestStreak) {
        longestStreak = run;
        longestStart = runStart;
        longestEnd = d.date;
      }
      if (d.count > busiestDay.count) {
        busiestDay = { date: d.date, count: d.count };
      }
    } else {
      run = 0;
      runStart = null;
    }

    if (d.weekday >= 0 && d.weekday <= 6) {
      weekdayTotals[d.weekday] += d.count;
    }
    const mIdx = Number.parseInt(d.date.slice(5, 7), 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      monthlyTotals[mIdx].count += d.count;
    }
  }

  // Current streak (from last non-future day backwards)
  let currentStreak = 0;
  const todayIso = new Date().toISOString().slice(0, 10);
  const pastDays = days.filter((d) => d.date <= todayIso);
  for (let i = pastDays.length - 1; i >= 0; i--) {
    if (pastDays[i].count > 0) {
      currentStreak++;
    } else if (i === pastDays.length - 1) {
      // Allow today to have 0 commits yet if yesterday had commits
      continue;
    } else {
      break;
    }
  }

  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weekdays = weekdayTotals.map((count, idx) => ({ day: dayNames[idx], count }));
  const totalWeekdayContribs = weekdayTotals.reduce((a, b) => a + b, 0) || 1;
  const weekendCount = weekdayTotals[0] + weekdayTotals[6];
  const weekendPercent = Math.round((weekendCount / totalWeekdayContribs) * 100);
  const busiestWeekday = weekdays.reduce((best, cur) => (cur.count > best.count ? cur : best), weekdays[0]);
  const busiestMonth = monthlyTotals.reduce((best, cur) => (cur.count > best.count ? cur : best), monthlyTotals[0]);

  const heatmapWeeks = (calendar.weeks || []).map((w) =>
    (w.contributionDays || []).map((d) => d.contributionCount)
  );

  return {
    totalDaysTracked: days.length,
    activeDays,
    activePercent: days.length ? Math.round((activeDays / days.length) * 100) : 0,
    longestStreak: {
      days: longestStreak,
      startDate: longestStart,
      endDate: longestEnd,
    },
    currentStreak,
    busiestDay,
    busiestWeekday,
    busiestMonth,
    weekendPercent,
    weekdays,
    months: monthlyTotals,
    heatmapWeeks,
  };
}

function classifyHourLabel(peakHour) {
  if (peakHour >= 22 || peakHour <= 3) return "Night Owl";
  if (peakHour >= 4 && peakHour <= 8) return "Early Bird";
  if (peakHour >= 9 && peakHour <= 12) return "Morning Builder";
  if (peakHour >= 13 && peakHour <= 17) return "Afternoon Deep-Worker";
  return "Twilight Shipper";
}

async function sampleCommitForensics(repos, login, year, token, opts) {
  const since = `${year}-01-01T00:00:00Z`;
  const until = `${year}-12-31T23:59:59Z`;

  const eligible = repos
    .filter((r) => (!r.isPrivate || opts.includePrivateNames) && r.nameWithOwner)
    .slice(0, 6);

  const commits = [];
  for (const repo of eligible) {
    try {
      const url = `/repos/${repo.nameWithOwner}/commits?author=${encodeURIComponent(login)}&since=${since}&until=${until}&per_page=50`;
      const items = await githubREST(url, token);
      if (Array.isArray(items)) {
        for (const item of items) {
          const msg = (item.commit?.message || "").split("\n")[0].trim();
          const dateStr = item.commit?.author?.date || item.commit?.committer?.date;
          if (!msg || !dateStr || msg.startsWith("Merge pull request") || msg.startsWith("Merge branch")) {
            continue;
          }
          commits.push({
            repo: repo.displayName,
            message: msg,
            date: dateStr,
            language: repo.primaryLanguage?.name || null,
          });
        }
      }
    } catch {
      // Ignore inaccessible/empty repos
    }
  }

  const hourly = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  const prefixes = { feat: 0, fix: 0, refactor: 0, chore: 0, docs: 0, test: 0, style: 0, perf: 0, wip: 0, other: 0 };
  const wordCounts = new Map();
  const quarterRepos = [new Map(), new Map(), new Map(), new Map()];
  const quarterLangs = [new Map(), new Map(), new Map(), new Map()];

  let totalLen = 0;
  let shortestCommit = null;
  let longestCommit = null;
  let latestNightCommit = null;
  let latestNightScore = -1;
  let conventionalCount = 0;

  for (const c of commits) {
    const dt = new Date(c.date);
    const localMs = dt.getTime() + opts.tzOffsetMinutes * 60 * 1000;
    const localDt = new Date(localMs);
    const localHour = localDt.getUTCHours();
    const localMin = localDt.getUTCMinutes();
    hourly[localHour].count++;

    const qIdx = Math.floor(dt.getUTCMonth() / 3);
    if (qIdx >= 0 && qIdx < 4) {
      quarterRepos[qIdx].set(c.repo, (quarterRepos[qIdx].get(c.repo) || 0) + 1);
      if (c.language) {
        quarterLangs[qIdx].set(c.language, (quarterLangs[qIdx].get(c.language) || 0) + 1);
      }
    }

    // Score "late night" commits: 00:00..04:59 highest, then 22:00..23:59
    let nightScore = -1;
    if (localHour >= 0 && localHour <= 4) {
      nightScore = 24 * 60 + localHour * 60 + localMin;
    } else if (localHour >= 21) {
      nightScore = localHour * 60 + localMin;
    }
    if (nightScore > latestNightScore) {
      latestNightScore = nightScore;
      const hh = String(localHour).padStart(2, "0");
      const mm = String(localMin).padStart(2, "0");
      latestNightCommit = {
        time: `${hh}:${mm}`,
        date: localDt.toISOString().slice(0, 10),
        repo: c.repo,
        message: c.message.slice(0, 80),
      };
    }

    totalLen += c.message.length;
    if (!shortestCommit || c.message.length < shortestCommit.message.length) {
      shortestCommit = { repo: c.repo, message: c.message };
    }
    if (!longestCommit || c.message.length > longestCommit.message.length) {
      longestCommit = { repo: c.repo, message: c.message.slice(0, 100) };
    }

    const lower = c.message.toLowerCase();
    const convMatch = lower.match(/^(feat|fix|refactor|chore|docs|test|style|perf|wip)(\(.+\))?!?:/);
    if (convMatch) {
      conventionalCount++;
      prefixes[convMatch[1]]++;
    } else if (/\bfix(ed|es|ing)?\b|\bbug\b|\bhotfix\b/.test(lower)) {
      prefixes.fix++;
    } else if (/\bfeat\b|\badd(ed|s|ing)?\b|\bimplement/.test(lower)) {
      prefixes.feat++;
    } else if (/\brefactor\b|\bclean\b/.test(lower)) {
      prefixes.refactor++;
    } else if (/\bdoc(s)?\b|\breadme\b/.test(lower)) {
      prefixes.docs++;
    } else if (/\bwip\b|\btemp\b|\bquick\b/.test(lower)) {
      prefixes.wip++;
    } else {
      prefixes.other++;
    }

    const tokens = lower.replace(/[^a-z0-9\s-]/g, " ").split(/\s+/);
    for (const tok of tokens) {
      if (tok.length >= 3 && !STOP_WORDS.has(tok) && !/^\d+$/.test(tok)) {
        wordCounts.set(tok, (wordCounts.get(tok) || 0) + 1);
      }
    }
  }

  const peakHourEntry = hourly.reduce((best, cur) => (cur.count > best.count ? cur : best), { hour: 15, count: 0 });
  const topWords = [...wordCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));

  const featFixRatio =
    prefixes.fix > 0 ? Number((prefixes.feat / prefixes.fix).toFixed(2)) : prefixes.feat > 0 ? prefixes.feat : 1;

  return {
    sampledCommits: commits.length,
    hourly,
    peakHour: peakHourEntry.hour,
    peakHourLabel: `${String(peakHourEntry.hour).padStart(2, "0")}:00`,
    chronotype: classifyHourLabel(peakHourEntry.hour),
    avgMessageLength: commits.length ? Math.round(totalLen / commits.length) : 0,
    conventionalPercent: commits.length ? Math.round((conventionalCount / commits.length) * 100) : 0,
    prefixes,
    featFixRatio,
    shortestCommit,
    longestCommit,
    latestNightCommit,
    topWords,
    quarterSignals: [0, 1, 2, 3].map((i) => ({
      topRepo: [...quarterRepos[i].entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null,
      topLang: [...quarterLangs[i].entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null,
    })),
  };
}

function buildQuarters(months, topRepos, languages, quarterSignals) {
  const specs = [
    { quarter: "Q1", months: "JAN – MAR", range: [0, 1, 2] },
    { quarter: "Q2", months: "APR – JUN", range: [3, 4, 5] },
    { quarter: "Q3", months: "JUL – SEP", range: [6, 7, 8] },
    { quarter: "Q4", months: "OCT – DEC", range: [9, 10, 11] },
  ];

  return specs.map((s, idx) => {
    const contributions = s.range.reduce((sum, m) => sum + (months[m]?.count || 0), 0);
    const sig = quarterSignals?.[idx] || {};
    return {
      quarter: s.quarter,
      months: s.months,
      contributions,
      topRepo: sig.topRepo || topRepos[idx]?.displayName || topRepos[0]?.displayName || "open-source",
      topLanguage: sig.topLang || languages[idx % Math.max(1, languages.length)]?.name || "Code",
    };
  });
}

async function fetchViaGraphQL(login, year, token, opts) {
  const from = `${year}-01-01T00:00:00Z`;
  const to = `${year}-12-31T23:59:59Z`;

  let targetLogin = login;
  if (!targetLogin) {
    const viewerData = await githubGraphQL(VIEWER_LOGIN_QUERY, {}, token);
    targetLogin = viewerData.viewer.login;
  }

  const data = await githubGraphQL(WRAP_QUERY, { login: targetLogin, from, to }, token);
  const user = data.user;
  if (!user) throw new Error(`GitHub user "${targetLogin}" not found.`);

  const cc = user.contributionsCollection;
  const calendarStats = analyzeCalendar(cc.contributionCalendar, year);

  // Merge commit + PR contributions per repository
  const repoMap = new Map();
  let codenameIdx = 0;
  const privateNameMap = new Map();

  function formatRepo(r) {
    if (opts.publicOnly && r.isPrivate) return null;
    let displayName = r.name;
    let displayOwner = r.nameWithOwner;
    let description = r.description || "";
    if (r.isPrivate && opts.anonymizePrivate) {
      if (!privateNameMap.has(r.nameWithOwner)) {
        privateNameMap.set(r.nameWithOwner, CODENAMES[codenameIdx++ % CODENAMES.length]);
      }
      displayName = privateNameMap.get(r.nameWithOwner);
      displayOwner = `private/${displayName.toLowerCase().replace(/\s+/g, "-")}`;
      description = "Private repository (anonymized)";
    }
    return {
      name: r.name,
      nameWithOwner: r.nameWithOwner,
      displayName,
      displayOwner,
      description,
      isPrivate: Boolean(r.isPrivate),
      isFork: Boolean(r.isFork),
      stars: r.stargazerCount || 0,
      forks: r.forkCount || 0,
      pushedAt: r.pushedAt,
      primaryLanguage: r.primaryLanguage || null,
      languages: (r.languages?.edges || []).map((e) => ({
        name: e.node.name,
        color: e.node.color || LANG_FALLBACK_COLORS[e.node.name] || "#8b949e",
        size: e.size,
      })),
      commits: 0,
      prs: 0,
    };
  }

  for (const item of cc.commitContributionsByRepository || []) {
    const formatted = formatRepo(item.repository);
    if (!formatted) continue;
    const existing = repoMap.get(formatted.nameWithOwner) || formatted;
    existing.commits += item.contributions.totalCount;
    repoMap.set(formatted.nameWithOwner, existing);
  }

  for (const item of cc.pullRequestContributionsByRepository || []) {
    const formatted = formatRepo(item.repository);
    if (!formatted) continue;
    const existing = repoMap.get(formatted.nameWithOwner) || formatted;
    existing.prs += item.contributions.totalCount;
    repoMap.set(formatted.nameWithOwner, existing);
  }

  // Fallback to recently pushed repos if commitContributionsByRepository is empty
  if (repoMap.size === 0) {
    for (const r of user.repositories?.nodes || []) {
      if (!r.pushedAt || !r.pushedAt.startsWith(String(year))) continue;
      const formatted = formatRepo(r);
      if (!formatted) continue;
      repoMap.set(formatted.nameWithOwner, formatted);
    }
  }

  const rankedRepos = [...repoMap.values()]
    .map((r) => ({ ...r, activityScore: r.commits + r.prs * 3 }))
    .sort((a, b) => b.activityScore - a.activityScore || b.stars - a.stars);

  // Language DNA weighted by repos touched this year (and their commit weight)
  const langScores = new Map();
  const langColors = new Map();
  const langRepoCounts = new Map();

  const langSourceRepos = rankedRepos.length
    ? rankedRepos
    : (user.repositories?.nodes || []).map(formatRepo).filter(Boolean);

  for (const r of langSourceRepos) {
    const weight = Math.max(1, r.commits + r.prs * 2);
    const totalBytes = r.languages.reduce((s, l) => s + l.size, 0) || 1;
    if (r.languages.length) {
      for (const l of r.languages) {
        const share = (l.size / totalBytes) * weight;
        langScores.set(l.name, (langScores.get(l.name) || 0) + share);
        langColors.set(l.name, l.color);
        langRepoCounts.set(l.name, (langRepoCounts.get(l.name) || 0) + 1);
      }
    } else if (r.primaryLanguage?.name) {
      const name = r.primaryLanguage.name;
      langScores.set(name, (langScores.get(name) || 0) + weight);
      langColors.set(name, r.primaryLanguage.color || LANG_FALLBACK_COLORS[name] || "#8b949e");
      langRepoCounts.set(name, (langRepoCounts.get(name) || 0) + 1);
    }
  }

  const totalLangScore = [...langScores.values()].reduce((a, b) => a + b, 0) || 1;
  const languages = [...langScores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, score]) => ({
      name,
      color: langColors.get(name) || LANG_FALLBACK_COLORS[name] || "#8b949e",
      percent: Math.max(1, Math.round((score / totalLangScore) * 100)),
      repos: langRepoCounts.get(name) || 1,
    }));

  // Normalize top language percentages so visible sum looks tidy
  if (languages.length > 0) {
    const sum = languages.reduce((s, l) => s + l.percent, 0);
    if (sum > 100) {
      languages[0].percent = Math.max(1, languages[0].percent - (sum - 100));
    }
  }

  const commits = await sampleCommitForensics(rankedRepos, user.login, year, token, opts);
  const avatarDataUri = await fetchAvatarDataUri(user.avatarUrl);
  const totalStarsOnActive = rankedRepos.reduce((sum, r) => sum + r.stars, 0);
  const totalStarsAll = (user.repositories?.nodes || []).reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

  const topRepos = rankedRepos.slice(0, 6).map((r) => ({
    name: r.displayName,
    fullName: r.displayOwner,
    description: r.description,
    isPrivate: r.isPrivate,
    stars: r.stars,
    commits: r.commits,
    prs: r.prs,
    language: r.primaryLanguage?.name || "Multi",
    languageColor: r.primaryLanguage?.color || LANG_FALLBACK_COLORS[r.primaryLanguage?.name] || "#8b949e",
  }));

  return {
    schemaVersion: "1.0",
    generatedAt: new Date().toISOString(),
    source: "github-graphql",
    year,
    privacyMode: opts.publicOnly ? "public-only" : opts.anonymizePrivate ? "anonymized-private" : "full",
    user: {
      login: user.login,
      name: user.name || user.login,
      bio: user.bio || "",
      company: user.company || "",
      location: user.location || "",
      avatarUrl: user.avatarUrl,
      avatarDataUri,
      followers: user.followers?.totalCount || 0,
      following: user.following?.totalCount || 0,
      accountCreatedYear: user.createdAt ? Number.parseInt(user.createdAt.slice(0, 4), 10) : year,
    },
    totals: {
      contributions: cc.contributionCalendar.totalContributions,
      commits: cc.totalCommitContributions,
      pullRequests: cc.totalPullRequestContributions,
      prReviews: cc.totalPullRequestReviewContributions,
      issues: cc.totalIssueContributions,
      reposCreated: cc.totalRepositoryContributions,
      restrictedContributions: cc.restrictedContributionsCount || 0,
      activeRepos: rankedRepos.length,
      starsOnActiveRepos: totalStarsOnActive,
      totalStars: Math.max(totalStarsAll, totalStarsOnActive),
    },
    calendar: calendarStats,
    languages,
    topRepos,
    commits,
    quarters: buildQuarters(calendarStats.months, topRepos, languages, commits.quarterSignals),
  };
}

async function fetchViaPublicREST(login, year, opts) {
  if (!login) {
    throw new Error("No auth token found. Pass --user <username> for public REST fallback, or run `gh auth login`.");
  }

  const profile = await githubREST(`/users/${encodeURIComponent(login)}`, null);
  const reposRaw = await githubREST(
    `/users/${encodeURIComponent(login)}/repos?sort=pushed&per_page=100`,
    null
  );

  const yearRepos = (Array.isArray(reposRaw) ? reposRaw : []).filter((r) =>
    (r.pushed_at || "").startsWith(String(year))
  );
  const pool = yearRepos.length ? yearRepos : (Array.isArray(reposRaw) ? reposRaw.slice(0, 10) : []);

  const topRepos = pool.slice(0, 6).map((r) => ({
    name: r.name,
    fullName: r.full_name,
    description: r.description || "",
    isPrivate: false,
    stars: r.stargazers_count || 0,
    commits: 0,
    prs: 0,
    language: r.language || "Multi",
    languageColor: LANG_FALLBACK_COLORS[r.language] || "#8b949e",
  }));

  const langCounts = new Map();
  for (const r of pool) {
    if (r.language) langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
  }
  const totalLang = [...langCounts.values()].reduce((a, b) => a + b, 0) || 1;
  const languages = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({
      name,
      color: LANG_FALLBACK_COLORS[name] || "#8b949e",
      percent: Math.round((count / totalLang) * 100),
      repos: count,
    }));

  const commitSample = await sampleCommitForensics(
    pool.map((r) => ({
      nameWithOwner: r.full_name,
      displayName: r.name,
      isPrivate: false,
      primaryLanguage: { name: r.language },
    })),
    login,
    year,
    null,
    opts
  );

  const avatarDataUri = await fetchAvatarDataUri(profile.avatar_url);
  const emptyMonths = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map(
    (label, idx) => ({ month: idx + 1, label, count: 0 })
  );

  return {
    schemaVersion: "1.0",
    generatedAt: new Date().toISOString(),
    source: "github-public-rest-fallback",
    note: "Authenticate via `gh auth login` or GITHUB_TOKEN for full 365-day contribution heatmap & streak telemetry.",
    year,
    privacyMode: "public-only",
    user: {
      login: profile.login,
      name: profile.name || profile.login,
      bio: profile.bio || "",
      company: profile.company || "",
      location: profile.location || "",
      avatarUrl: profile.avatar_url,
      avatarDataUri,
      followers: profile.followers || 0,
      following: profile.following || 0,
      accountCreatedYear: profile.created_at ? Number.parseInt(profile.created_at.slice(0, 4), 10) : year,
    },
    totals: {
      contributions: commitSample.sampledCommits,
      commits: commitSample.sampledCommits,
      pullRequests: 0,
      prReviews: 0,
      issues: 0,
      reposCreated: yearRepos.length,
      restrictedContributions: 0,
      activeRepos: pool.length,
      starsOnActiveRepos: pool.reduce((s, r) => s + (r.stargazers_count || 0), 0),
      totalStars: (Array.isArray(reposRaw) ? reposRaw : []).reduce((s, r) => s + (r.stargazers_count || 0), 0),
    },
    calendar: {
      totalDaysTracked: 365,
      activeDays: Math.min(365, commitSample.sampledCommits),
      activePercent: Math.round((Math.min(365, commitSample.sampledCommits) / 365) * 100),
      longestStreak: { days: 0, startDate: null, endDate: null },
      currentStreak: 0,
      busiestDay: { date: `${year}-01-01`, count: 0 },
      busiestWeekday: { day: "Wed", count: 0 },
      busiestMonth: { month: 1, label: "Jan", count: 0 },
      weekendPercent: 0,
      weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => ({ day, count: 0 })),
      months: emptyMonths,
      heatmapWeeks: Array.from({ length: 52 }, () => [0, 0, 0, 0, 0, 0, 0]),
    },
    languages,
    topRepos,
    commits: commitSample,
    quarters: buildQuarters(emptyMonths, topRepos, languages, commitSample.quarterSignals),
  };
}

export async function fetchGitHubData(opts = {}) {
  const merged = {
    user: null,
    year: new Date().getFullYear(),
    demo: false,
    publicOnly: false,
    anonymizePrivate: true,
    includePrivateNames: false,
    tzOffsetMinutes: -new Date().getTimezoneOffset(),
    token: null,
    skipCliToken: false,
    ...opts,
  };

  if (merged.demo) {
    const demoPath = resolve(__dirname, "fixtures/demo-wrap-data.json");
    const payload = JSON.parse(readFileSync(demoPath, "utf8"));
    payload.year = merged.year || payload.year;
    return payload;
  }

  const token = merged.token || (merged.skipCliToken ? (process.env.GITHUB_TOKEN || process.env.GH_TOKEN || null) : getAuthToken());
  if (token) {
    return fetchViaGraphQL(merged.user, merged.year, token, merged);
  }
  return fetchViaPublicREST(merged.user, merged.year, merged);
}

export async function runFetch(opts) {
  const payload = await fetchGitHubData(opts);
  const outPath = resolve(
    opts.out || `./output/${payload.user.login}-${payload.year}/wrap-data.json`
  );
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(payload, null, 2) + "\n", "utf8");
  return { payload, outPath };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  runFetch(opts)
    .then(({ payload, outPath }) => {
      console.log(
        `[github-wrap] Fetched ${payload.year} telemetry for @${payload.user.login} (${payload.totals.contributions} contributions, ${payload.topRepos.length} top repos) -> ${outPath}`
      );
    })
    .catch((err) => {
      console.error(`[github-wrap] Fetch failed: ${err.message}`);
      process.exit(1);
    });
}
