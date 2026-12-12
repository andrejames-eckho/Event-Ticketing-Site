# Chrome: Dinagyang — design build

Full multi-page design build of the festival site (look and feel, UI/UX) with every ticketing touchpoint as a placeholder slot. Checkout goes through a provider adapter (`src/lib/ticketing/`), so the new ticketing platform (developer meeting brief, Dec 2026) plugs in as one file. The old Ticketmelon `fast_checkout` handoff ([ADR 0001](../docs/adr/0001-checkout-via-ticketmelon-links.md)) remains as the reference adapter.

```bash
npm install
cp .env.example .env   # set SANITY_PROJECT_ID to read content from Sanity
npm run dev      # http://localhost:4321, plus a Network URL for phones/other devices on the same Wi-Fi
npm test         # unit tests (ticketing adapters, Sanity mapper, lineup, videos)
npm run build
```

## Pages

| Route | What |
|-------|------|
| `/` | Event home funnel (docs/08 §2): hero, lineup teaser (curtain before the reveal), ticket preview, experience, venue, recap + past-event videos, FAQ, waitlist |
| `/tickets` | Tier cards with phase ladders + qty steppers, filters, GA vs VIP comparison, how-it-works, fees, ticket FAQ |
| `/lineup`, `/lineup/[slug]` | Typographic poster + artist grid, day filter; artist pages. Unlinked before the reveal |
| `/schedule` | Set times by day and stage (`scheduleReleased: false` shows the "coming soon" state) |
| `/info` | Venue, getting there, stays, what to bring, accessibility |
| `/faq` | Searchable, grouped by topic |
| `/legal/*`, `404` | Placeholder legal pages, not-found page |

## Content and placeholders

- **Pages read content from [src/data/content.js](src/data/content.js)** only. It has two sources with the same shape:
  - **Sanity** (when `SANITY_PROJECT_ID` is set): published content, fetched once per build by [lib/sanity.js](src/lib/sanity.js) (one GROQ query, plain `fetch`, no token: the dataset is public-read). A failed query fails the build, so placeholder content never goes live by accident. In `npm run dev`, restart the server to see Studio changes.
  - **Local** ([src/data/event.js](src/data/event.js)) when it isn't set: the placeholder content the Studio was seeded from. Used by tests and offline work.
  - Values computed from content (sale-state copy, nav, "from" price, ticketing config, ticket id overrides) live in [src/data/derive.js](src/data/derive.js) and are shared by both.
- In event.js, comments mark each value `CONFIRMED-PH` (owner's working placeholder), `PLACEHOLDER` (client, Q*) or `PENDING-TKT` (ticketing platform, question numbers from the developer meeting brief).
- **Lineup embargo:** `edition.lineupRevealAt` hides the lineup until that time: no `/lineup` links anywhere, a draggable curtain over the homepage lineup slot ([LineupCurtain.astro](src/components/LineupCurtain.astro), physics in [lib/curtain.js](src/lib/curtain.js), WebGL rendering in [lib/curtain-gl.js](src/lib/curtain-gl.js)), schedule in its "coming soon" state. `/lineup` pages still build with a "hidden until" note. Decided at build time. Try it: `PUBLIC_LINEUP_REVEAL_AT= npm run dev` (empty = revealed) or set any ISO date. See [ADR 0004](../docs/adr/0004-lineup-embargo-and-curtain.md).
- Placeholder copy and assets are flagged on the page with dashed tags (yellow = client, teal = ticketing platform, with the brief's question number) and striped photo/video/map blocks that describe the shot needed. The client writes the final copy and supplies the brand assets.
- **Past-event videos** (homepage recap): paste YouTube links into `pastVideos` in [src/data/event.js](src/data/event.js) (3 to 10, first = featured). Empty `youtubeUrl` shows a placeholder slot; dead or private links are dropped at build. Sanity version of the same rule: [../studio/schemaTypes/pastVideo.js](../studio/schemaTypes/pastVideo.js).
- Logo, favicon, hero art and ring motif are agency placeholders built in CSS/SVG (no image files).

## Review toolbar

The **Review** button (bottom left) switches:
- **Art direction**: A Liquid Chrome (current default, D11), B Ancestral Circuit, C Signal Steel. Tokens live in [src/styles/global.css](src/styles/global.css).
- **Sale state**: announce / presale / onsale / final / soldout / past (docs/08 §6). Changes CTAs, banners, ticket cards and the sticky bar.
- **Placeholder tags** on/off, for a clean client walkthrough.

You can also use URL params: `?theme=b&state=soldout`. Build with `PUBLIC_REVIEW=false` to remove the toolbar.

## Ticketing (pending the new platform)

All platform-specific code lives in [src/lib/ticketing/](src/lib/ticketing/). [index.js](src/lib/ticketing/index.js) documents the adapter interface and how each integration option from the brief maps onto it. The Bag ([lib/bag.js](src/lib/bag.js)), tier cards and copy only use that interface and `partner.name` / `partner.domain`.

| Env var | Values | Default |
|---------|--------|---------|
| `PUBLIC_TICKETING_PROVIDER` | `tbd` (new platform placeholder), `ticketmelon` | `tbd` |
| `PUBLIC_TICKETING_MODE` | `cart` (on-site Bag, brief options 1 + 2), `link` (one button per tier, option 4) | `cart` |
| `PUBLIC_TICKETING_STATUS` | `pending` (preview dialog, never redirects), `test`, `live` | `pending`, or `test` when an event URL is set |
| `PUBLIC_TICKETING_EVENT_URL` | the platform's event page | adapter placeholder |
| `PUBLIC_TICKETING_TICKET_IDS` | `weekend=<id>,vip=<id>,...` | `REPLACE_<KEY>` |

### After the developer meeting

1. Add `src/lib/ticketing/<platform>.js` implementing the interface (copy `ticketmelon.js` for a link-based platform; for a checkout API, `checkout()` POSTs to our own `/api/checkout` function so the key stays server-side). Register it in `index.js`.
2. `npm test` runs the adapter contract tests against every registered provider.
3. Point the env vars at their test event and run the test script below.
4. Option 3 (embedded widget) is not an adapter: it replaces TierCards + Bag on `/tickets`.

### Test script (on the platform's test event)

| # | Step | Pass if |
|---|------|---------|
| 1 | Open `/?utm_source=tiktok&utm_campaign=launch`, add 2 × 2-Day GA + 1 VIP, open Bag, Checkout | Handoff dialog shows the checkout URL with the cart and source tags |
| 2 | Continue to checkout, **logged out** | Cart intact after any login/sign-up step (brief 1.5) |
| 3 | Enter a promo code created on the test event | Discount applied (brief 1.3) |
| 4 | Complete one test purchase | E-ticket issued; order shows in their dashboard with our source tags (brief 4.4) |
| 5 | Check GA4 / pixels | `begin_checkout` from our site, `purchase` with value from theirs (brief 4.2) |
| 6 | Mobile (iOS Safari + Android Chrome), GCash/Maya | Same as 2–4 (brief 5.2) |
| 7 | `PUBLIC_TICKETING_MODE=link` | Tier pre-selected, or at least event page opens |

Ticketmelon URL format: [docs/09](../docs/09-ticketmelon-integration.md). Its old test-event setup steps are in this file's git history (before 2026-12-12).

## Analytics

Events go to `window.dataLayer` in GA4 ecommerce format: `add_to_cart`, `remove_from_cart`, `view_cart`, `begin_checkout` (currency PHP, value, items with `item_id` = the platform's ticket id). GTM container added in build week 4.
