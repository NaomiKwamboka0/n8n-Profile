// Reads every workflows/*.json and writes workflows/index.json.
// No packages needed. Run: node scripts/build-workflows.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'workflows');
const list = [];

for (const file of readdirSync(dir).sort()) {
  if (!file.endsWith('.json') || file === 'index.json') continue;
  let w;
  try { w = JSON.parse(readFileSync(join(dir, file), 'utf8')); }
  catch (e) { console.error('Skipped (bad JSON): ' + file); continue; }

  // Works with a small header file or a real n8n export.
  const meta = w.meta || {};
  const title = w.title || w.name || file.replace(/\.json$/, '');
  const line = w.line || meta.line || w.description || '';
  const tools = Array.isArray(w.tools) ? w.tools : (Array.isArray(meta.tools) ? meta.tools : []);
  const nodes = Array.isArray(w.nodes) ? w.nodes.length : (Number.isInteger(w.nodes) ? w.nodes : null);
  const added = w.added || meta.added || '';
  const link = w.link || meta.link || '';
  const steps = Array.isArray(w.steps) ? w.steps : [];
  const image = w.image || meta.image || '';
  const imageAlt = w.imageAlt || meta.imageAlt || '';
  const problem = w.problem || meta.problem || '';
  const solution = w.solution || meta.solution || '';
  // Human-in-the-loop (HITL): one plain line on where a person reviews the work.
  const hitl = w.hitl || meta.hitl || '';
  list.push({ id: file.replace(/\.json$/, ''), title, line, hitl, tools, nodes, added, link, problem, solution, steps, image, imageAlt });
}

// Newest first (by "added" date), then A to Z.
list.sort((a, b) => (b.added || '').localeCompare(a.added || '') || a.title.localeCompare(b.title));
writeFileSync(join(dir, 'index.json'), JSON.stringify(list, null, 1) + '\n');
console.log('workflows/index.json: ' + list.length + ' works');
