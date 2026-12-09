# Naomi Kwamboka Onyancha: portfolio

Plain static site. No framework. Import into Vercel as is (build: `npm run build`, output: repo root).

## How to add a project

**A project (any public GitHub repo):** add the topic `portfolio` to the repo on GitHub.
Within a day (or when you run the Action by hand) it appears as a card, with the repo's description, its website link and its GitHub link.
- Private repos never appear. Forks, archived repos and this repo are skipped.
- Remove the topic (or make the repo private) and the card goes away on the next run.

**An n8n job:** drop one `.json` file into `workflows/`, for example `my-flow.json`:
```json
{ "title": "My Flow", "line": "One short line.", "tools": ["Slack"], "nodes": 12, "problem": "...", "solution": "..." }
```
A real n8n export also works: its `name` becomes the title and its `nodes` are counted. Optional: `steps`, `image`, `link`, `added`.
The list rebuilds on its own.

## How it stays up to date
The GitHub Action `Update site data` runs every day, on every push to `main`, and by hand (Actions tab, Run workflow).
It rebuilds `workflows/index.json` and `data/projects.auto.json`, commits to `main` only if something changed, and asks Pages to rebuild. Vercel redeploys on that commit.

## What you write by hand (the Action never changes these)
- `data/projects.json`: your cards, with your own problem and solution text, tools, links and `image`. Your text always wins over anything found on GitHub.
- A repo found only on GitHub shows its GitHub description and is marked `"confirm": true`. To check it, copy it into `data/projects.json`, write your lines, and set `"confirm": false`.
- `screenshots/`: put a PNG here and set `image` for that card.
- `images/naomi.jpg`: your profile photo for the About section. Until you add it, a round "NKO" monogram shows.
- The files in `workflows/*.json`, except `workflows/index.json`.

Generated files, do not edit: `workflows/index.json`, `data/projects.auto.json`.

## Local preview
```bash
npm run build && npm run sync
python3 -m http.server 4173
```
