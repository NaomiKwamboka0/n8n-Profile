// Finds PUBLIC repos with the topic "portfolio" and writes data/projects.auto.json.
// It never touches data/projects.json (your hand-written cards).
// Usage: node scripts/sync-projects.mjs [--from-file repos.json]   (the file is for tests)
// Env: GH_OWNER (default NaomiKwamboka0), GH_REPO (this repo, skipped), GITHUB_TOKEN (optional)
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const owner = process.env.GH_OWNER || 'NaomiKwamboka0';
const self = (process.env.GH_REPO || 'n8n-Profile').toLowerCase();
const topic = 'portfolio';
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'projects.auto.json');
const fromFile = process.argv.includes('--from-file') ? process.argv[process.argv.indexOf('--from-file') + 1] : '';

async function fetchRepos() {
  if (fromFile) return JSON.parse(readFileSync(fromFile, 'utf8'));
  const q = encodeURIComponent(`user:${owner} topic:${topic} is:public fork:false archived:false`);
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-sync' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  const all = [];
  for (let page = 1; page <= 5; page++) {
    const r = await fetch(`https://api.github.com/search/repositories?q=${q}&per_page=100&page=${page}`, { headers });
    if (!r.ok) throw new Error('GitHub answered ' + r.status);
    const j = await r.json();
    all.push(...j.items);
    if (j.items.length < 100) break;
  }
  return all;
}

// Second safety net: even if the search returned something odd, keep only real public repos of this owner.
function allowed(r) {
  return r && r.private === false && (!r.visibility || r.visibility === 'public') &&
    !r.fork && !r.archived && !r.disabled &&
    r.owner && String(r.owner.login).toLowerCase() === owner.toLowerCase() &&
    String(r.name).toLowerCase() !== self &&
    Array.isArray(r.topics) && r.topics.includes(topic);
}

const pretty = n => n.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

try {
  const repos = (await fetchRepos()).filter(allowed);
  const list = repos.map(r => ({
    id: r.name.toLowerCase(),
    title: pretty(r.name),
    line: r.description || '',
    tools: (r.topics || []).filter(t => t !== topic).slice(0, 4),
    site: /^https?:\/\//i.test(r.homepage || '') ? r.homepage : '',
    github: r.html_url,
    confirm: true
  })).sort((a, b) => a.id.localeCompare(b.id));
  writeFileSync(out, JSON.stringify(list, null, 1) + '\n');
  console.log('data/projects.auto.json: ' + list.length + ' public repos with topic "' + topic + '"');
} catch (e) {
  // Network trouble must never wipe the cards. Keep the last good file.
  console.error('Sync skipped, kept the old file: ' + e.message);
}
