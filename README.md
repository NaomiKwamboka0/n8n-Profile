# Naomi Kwamboka Onyancha: portfolio

Plain static site. No framework. Import into Vercel as is (build: `npm run build`, output: repo root).

## Add a new n8n work
Add one file to `workflows/`, for example `my-flow.json`:

```json
{ "title": "My Flow", "line": "One short line.", "tools": ["Slack"], "nodes": 12, "added": "2026-12-09", "link": "" }
```
A real n8n export also works: its `name` becomes the title and its `nodes` list is counted.
`workflows/index.json` is built for you (Vercel build, or the GitHub Action on `main`). Do not edit it.

## Add a project screenshot
Put a PNG in `screenshots/` and set `image` and `link` for that project in `data/projects.json`.
Lines marked `"confirm": true` were written from the project name only. Please check them.

## Local preview
```bash
npm run build && python3 -m http.server 4173
```
