# Sanity Studio

Content editor for the Chrome website. Schemas follow [docs/11](../docs/11-content-model.md). Sanity v6 (v7 needs Node ≥ 22.21).

The project lives under the Eckho Sanity account for now and is transferred to the client's organisation before launch (Sanity → project settings → Transfer project).

## First-time setup

```bash
cd studio
npm install
npx sanity login                     # opens the browser, Eckho account
npx sanity init --bare --project-name "Chrome Website" --dataset production
#   prints the project ID
echo "SANITY_STUDIO_PROJECT_ID=<project id>" > .env
npm run seed                         # site/src/data/event.js → seed/chrome-dinagyang.ndjson
npx sanity datasets import -d production --replace seed/chrome-dinagyang.ndjson
npm run dev                          # http://localhost:3333
```

`--replace` overwrites documents with the same `_id`. Only re-seed before the client starts editing.

## Commands

| Command | What |
|---------|------|
| `npm run dev` | Studio on localhost:3333 |
| `npm run validate` | Schema check, no project needed |
| `npm run build` | Production bundle in `dist/` |
| `npm run deploy` | Hosts the Studio at `<SANITY_STUDIO_HOST>.sanity.studio` |
| `npm run seed` | Rebuilds the seed file from the design build |

## Layout

| Path | What |
|------|------|
| [sanity.config.js](sanity.config.js) | Studio config: plugins, singleton rules |
| [structure.js](structure.js) | Sidebar order |
| [schemaTypes/lists.js](schemaTypes/lists.js) | Option values shared with the site (sale states, tier statuses, FAQ categories…). Change only together with site code |
| [schemaTypes/documents/](schemaTypes/documents/) | Site settings (singleton), Event, Edition, Artist, Stage, FAQ, Partner, Announcement, Legal page |
| [schemaTypes/objects/](schemaTypes/objects/) | Ticket type, set (performance), past video, lineup reveal, SEO |
| [scripts/seed-from-site.js](scripts/seed-from-site.js) | Design-build content → NDJSON |

## Rules that must match the site

- Video limits 3–10: `objects/pastVideo.js` ↔ `site/src/lib/youtube.js`.
- Lineup reveal: `objects/lineupReveal.js` ↔ `site/src/lib/lineup.js`.
- Ticket fields the platform may take over: `PLATFORM_SYNCED` in `objects/ticketTier.js` makes them read-only once a sync exists (developer meeting brief 2.1, 3.1).
