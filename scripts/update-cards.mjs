// Generates the SVG cards used in the profile README.
// Run locally with a GitHub token:  GITHUB_TOKEN=... node scripts/update-cards.mjs
// In GitHub Actions, GITHUB_TOKEN is provided automatically.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPOSITORY = process.env.GITHUB_REPOSITORY || "theiliYa/theiliYa";
const OWNER = REPOSITORY.split("/")[0];
const DISPLAY_NAME = "iliYa";
const TOKEN = process.env.GITHUB_TOKEN || "";
const API = "https://api.github.com";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = path.join(ROOT, "assets");

const PIN_ORDER = [
  "todo-list",
  "calculator",
  "pomodoro-timer",
  "palette-generator",
];

const COLORS = {
  bg: "#f5f4fb",
  border: "#e4e1f5",
  title: "#6c63ff",
  text: "#33354a",
  muted: "#6f7189",
  accent: "#6c63ff",
  track: "#e9e6f7",
};

const LANG_COLORS = {
  JavaScript: "#f1e05a",
  CSS: "#563d7c",
  HTML: "#e34c26",
  TypeScript: "#3178c6",
  Python: "#3572a5",
  JSON: "#6f7189",
};

const FALLBACK_COLORS = ["#6c63ff", "#2ec4b6", "#f0508a", "#ffc043", "#8b5cf6"];
const FONT = "'Segoe UI', Ubuntu, Sans-Serif, sans-serif";

const CARD_WIDTH = 430;
const CARD_HEIGHT = 180;
const PIN_WIDTH = 400;
const PIN_HEIGHT = 128;

async function github(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "profile-cards",
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}`);
  }
  return res.json();
}

function escapeXml(value) {
  return String(value ?? "").replace(
    /[<>&'"]/g,
    (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" }[char])
  );
}

async function fetchContributions() {
  if (!TOKEN) return null;

  try {
    const data = await github(`${API}/graphql`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `query ($login: String!) {
          user(login: $login) {
            contributionsCollection {
              contributionCalendar {
                totalContributions
              }
            }
          }
        }`,
        variables: { login: OWNER },
      }),
    });

    if (data.errors) {
      console.warn("GraphQL errors:", data.errors.map((e) => e.message).join("; "));
      return null;
    }

    return data.data.user.contributionsCollection.contributionCalendar.totalContributions;
  } catch (error) {
    console.warn("Could not fetch contributions:", error.message);
    return null;
  }
}

async function fetchLanguages(repos) {
  const totals = {};

  for (const repo of repos) {
    if (repo.fork || repo.name.toLowerCase() === OWNER.toLowerCase()) continue;

    const languages = await github(repo.languages_url);
    for (const [name, bytes] of Object.entries(languages)) {
      totals[name] = (totals[name] || 0) + bytes;
    }
  }

  return Object.entries(totals)
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((a, b) => b.bytes - a.bytes);
}

function cardOpen(width, height, radius = 6) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="${FONT}">
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="${COLORS.bg}" stroke="${COLORS.border}" />
`;
}

function statsCard({ repoCount, contributions, stars, languageCount }) {
  const rows = [
    {
      label: "Public Repos",
      value: repoCount,
      icon: `<g fill="none" stroke="${COLORS.accent}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2.5 3.2A1.7 1.7 0 0 1 4.2 1.5h7.1A1.7 1.7 0 0 1 13 3.2v11.3H4.2A1.7 1.7 0 0 1 2.5 12.8V3.2z" />
        <path d="M2.5 12.8A1.7 1.7 0 0 1 4.2 11.1H13" />
      </g>`,
    },
    {
      label: "Contributions (last year)",
      value: contributions ?? "—",
      icon: `<g fill="${COLORS.accent}">
        <rect x="1.5" y="1.5" width="5" height="5" rx="1.2" />
        <rect x="9.5" y="1.5" width="5" height="5" rx="1.2" opacity="0.5" />
        <rect x="1.5" y="9.5" width="5" height="5" rx="1.2" opacity="0.5" />
        <rect x="9.5" y="9.5" width="5" height="5" rx="1.2" />
      </g>`,
    },
    {
      label: "Stars Earned",
      value: stars,
      icon: `<path d="M8 1l2.05 4.15 4.58.67-3.31 3.23.78 4.56L8 11.46l-4.1 2.15.78-4.56L1.37 5.82l4.58-.67L8 1z" fill="${COLORS.accent}" />`,
    },
    {
      label: "Languages",
      value: languageCount,
      icon: `<g fill="none" stroke="${COLORS.accent}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M5.4 4.4L1.8 8l3.6 3.6" />
        <path d="M10.6 4.4L14.2 8l-3.6 3.6" />
        <path d="M9.2 2.6L6.8 13.4" />
      </g>`,
    },
  ];

  const rowsSvg = rows
    .map((row, index) => {
      const top = 58 + index * 30;
      return `  <g transform="translate(24, ${top - 13})">
    ${row.icon}
    <text x="24" y="14" font-size="14" fill="${COLORS.muted}">${escapeXml(row.label)}</text>
    <text x="286" y="14" font-size="14" font-weight="700" fill="${COLORS.text}" text-anchor="end">${escapeXml(row.value)}</text>
  </g>`;
    })
    .join("\n");

  return `${cardOpen(CARD_WIDTH, CARD_HEIGHT)}  <text x="24" y="32" font-size="17.5" font-weight="600" fill="${COLORS.title}">${escapeXml(DISPLAY_NAME)}'s GitHub Stats</text>
${rowsSvg}
  <circle cx="377" cy="104" r="40" fill="${COLORS.accent}" fill-opacity="0.10" />
  <text x="377" y="112" text-anchor="middle" font-family="'Cascadia Code', Consolas, monospace" font-size="22" font-weight="700" fill="${COLORS.accent}">&lt;/&gt;</text>
</svg>
`;
}

function topLanguagesCard(languages) {
  const total = languages.reduce((sum, lang) => sum + lang.bytes, 0) || 1;
  const top = languages.slice(0, 5).map((lang, index) => ({
    ...lang,
    color: LANG_COLORS[lang.name] || FALLBACK_COLORS[index % FALLBACK_COLORS.length],
    percent: (lang.bytes / total) * 100,
  }));

  const cx = 92;
  const cy = 103;
  const radius = 34;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segments = top
    .map((lang) => {
      const length = (lang.percent / 100) * circumference;
      const circle = `  <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${lang.color}" stroke-width="${strokeWidth}" stroke-dasharray="${length.toFixed(2)} ${(circumference - length).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
      offset += length;
      return circle;
    })
    .join("\n");

  const legendRowHeight = top.length > 3 ? 24 : 29;
  const startY = cy - ((top.length - 1) * legendRowHeight) / 2 + 4;
  const legend = top
    .map((lang, index) => {
      const y = startY + index * legendRowHeight;
      return `  <circle cx="158" cy="${y - 4}" r="5" fill="${lang.color}" />
  <text x="170" y="${y}" font-size="13.5" fill="${COLORS.text}">${escapeXml(lang.name)}</text>
  <text x="408" y="${y}" font-size="13.5" font-weight="700" fill="${COLORS.muted}" text-anchor="end">${lang.percent.toFixed(1)}%</text>`;
    })
    .join("\n");

  return `${cardOpen(CARD_WIDTH, CARD_HEIGHT)}  <text x="24" y="32" font-size="17.5" font-weight="600" fill="${COLORS.title}">Most Used Languages</text>
  <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${COLORS.track}" stroke-width="${strokeWidth}" />
${segments}
${legend}
</svg>
`;
}

function wrapText(text, maxChars, maxLines) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";

  for (const word of words) {
    if (!line) {
      line = word;
    } else if ((line + " " + word).length <= maxChars) {
      line += " " + word;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);

  if (lines.length <= maxLines) return lines;

  const kept = lines.slice(0, maxLines);
  const wordsOnLastLine = kept[maxLines - 1].split(" ");
  if (wordsOnLastLine.length > 1) wordsOnLastLine.pop();
  kept[maxLines - 1] = wordsOnLastLine.join(" ") + " …";
  return kept;
}

function pinCard(repo) {
  const lines = wrapText(repo.description, 52, 2);
  const language = repo.language || "Code";
  const langColor = LANG_COLORS[language] || COLORS.accent;

  const description = lines
    .map((line, index) => `  <text x="22" y="${51 + index * 17}" font-size="12.5" fill="${COLORS.muted}">${escapeXml(line)}</text>`)
    .join("\n");

  const demo = repo.homepage
    ? `  <text x="378" y="107" text-anchor="end" font-size="12.5" font-weight="600" fill="${COLORS.accent}">Live demo ↗</text>\n`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PIN_WIDTH}" height="${PIN_HEIGHT}" viewBox="0 0 ${PIN_WIDTH} ${PIN_HEIGHT}" font-family="${FONT}">
  <rect x="0.5" y="0.5" width="${PIN_WIDTH - 1}" height="${PIN_HEIGHT - 1}" rx="8" fill="${COLORS.bg}" stroke="${COLORS.border}" />
  <text x="22" y="31" font-size="16.5" font-weight="600" fill="${COLORS.title}">${escapeXml(repo.name)}</text>
${description}
  <circle cx="27" cy="102.5" r="5" fill="${langColor}" />
  <text x="39" y="107" font-size="12.5" fill="${COLORS.muted}">${escapeXml(language)}</text>
  <g transform="translate(138, 96.5)">
    <path d="M6 .8l1.55 3.14 3.47.5-2.51 2.45.59 3.46L6 8.71l-3.1 1.64.59-3.46L.98 4.44l3.47-.5L6 .8z" fill="${COLORS.accent}" />
  </g>
  <text x="153" y="107" font-size="12.5" fill="${COLORS.muted}">${repo.stargazers_count}</text>
  <g transform="translate(194, 96)" fill="none" stroke="${COLORS.accent}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="3" cy="2.5" r="1.5" />
    <circle cx="3" cy="9.5" r="1.5" />
    <circle cx="9" cy="4" r="1.5" />
    <path d="M3 4v4" />
    <path d="M9 5.5c0 2-1.5 2.5-4 2.7" />
  </g>
  <text x="210" y="107" font-size="12.5" fill="${COLORS.muted}">${repo.forks_count}</text>
${demo}</svg>
`;
}

async function main() {
  fs.mkdirSync(ASSETS, { recursive: true });

  const allRepos = await github(`${API}/users/${OWNER}/repos?per_page=100&type=owner`);
  const repos = allRepos.filter((repo) => !repo.fork && repo.name.toLowerCase() !== OWNER.toLowerCase());
  const contributions = await fetchContributions();
  const languages = await fetchLanguages(allRepos);

  const totalStars = repos.reduce((sum, repo) => sum + repo.stargazers_count, 0);

  fs.writeFileSync(
    path.join(ASSETS, "stats.svg"),
    statsCard({
      repoCount: allRepos.length,
      contributions,
      stars: totalStars,
      languageCount: languages.length,
    })
  );

  fs.writeFileSync(path.join(ASSETS, "top-langs.svg"), topLanguagesCard(languages));

  for (const name of PIN_ORDER) {
    const repo = repos.find((item) => item.name === name);
    if (!repo) {
      console.warn(`Pinned repo not found, skipping: ${name}`);
      continue;
    }
    fs.writeFileSync(path.join(ASSETS, `pin-${name}.svg`), pinCard(repo));
  }

  console.log(
    `Generated cards for ${OWNER}: ${allRepos.length} repos, ${totalStars} stars, ${languages.length} languages, contributions=${contributions ?? "n/a"}`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
