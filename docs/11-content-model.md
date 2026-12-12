# Content Model (CMS schemas)

**Status:** DRAFT v0.2 (2026-12-12: ticketing fields made platform-neutral for the move off Ticketmelon)

Everything the client edits lives here. Nothing event-specific is hard-coded.

**Built** (2026-12-12): schemas in [studio/schemaTypes/](../studio/schemaTypes/) (Sanity v6). Seeded from the design build by `studio/scripts/seed-from-site.js`.

```
Event 1──* Edition 1──* TicketTier
                    1──* Performance *──1 Artist
                    1──* Stage
                    1──* FAQItem
                    1──* Announcement
                    1──[3..10] pastVideo (embedded list)
                    1──* RemixPack *──1 Artist
                    *──* Partner
SiteSettings (singleton)
```

## Event
| Field | Type | Notes |
|-------|------|-------|
| name | string | "[Event]" |
| slug | slug | `/[event]` |
| logo, brandColors | image, colors | per-event theming |
| tagline | string | |
| currentEdition | ref Edition | drives homepage |

## Edition
| Field | Type | Notes |
|-------|------|-------|
| title | string | "[Event] 2027" |
| slug | slug | `/[event]/2027` |
| saleState | enum | announce · presale · onsale · final · soldout · past. Drives hero copy, CTAs, ticket cards, sticky bar (docs/08 §6). Matches `edition.saleState` in the design build |
| startDate, endDate | datetime (Asia/Manila) | |
| days | array<object> | key, label, short, gates (time) |
| venue | object | name, city, address, capacity, mapUrl |
| travel, stays, rules | arrays / object | /info page: getting there, where to stay, allowed / not allowed |
| experiences, stats | arrays | homepage experience cards (photo + photo brief), recap numbers (max 4) |
| lineup | array<performance> | running order, embedded (see below) |
| scheduleReleased | bool | off = "set times drop soon" |
| dateLabel, dateLong, days | strings, array | dates as written; days {key, label, short, gates}. Performance.day must be one of the keys |
| heroMedia | video/image | poster image fallback required |
| ticketing | object | **platform-neutral.** `eventId` (platform's id for this edition's event) and `eventUrl` (its public page). Which platform and how checkout works is code, not content: see *Ticketing boundary* below |
| onSaleAt | datetime | for countdown |
| phaseNote, phaseEnds | string, string | "Phase 1 on sale", end of current phase as written on the site |
| lineupRevealAt | datetime? (Asia/Manila) | lineup embargo. Before it: no links to `/lineup`, curtain on the homepage lineup slot, schedule shows "coming soon". Empty = public. Needs a rebuild at that time (docs/10) |
| feeDisclosure | text | wording comes from the platform's fee schedule (brief 6.2) |
| paymentMethods | list<string> | shown in the Bag and on /tickets (brief 6.1) |
| ageLimit | string | "18+" |
| pastVideos | array<pastVideo>, **min 3, max 10** | homepage video section; order = display order, first = featured |
| gallery | images | for past editions |
| seo | object | title, description, ogImage |

## TicketTier
Ordered list on the Edition. **Source** says who owns each field: *CMS* = always edited by the client; *CMS → platform* = typed in by hand now, and taken over by the platform's read API or webhooks if it has them (brief 2.1, 3.1). The site never mixes the two for one field: when the platform takes a field over, it is hidden in Studio.

| Field | Type | Source | Notes |
|-------|------|--------|-------|
| key | slug | CMS | stable id for the site's cart (localStorage) and analytics. Never changes once on sale |
| group | enum | CMS | weekend · day · group · addon (filter tabs on /tickets) |
| name | string | CMS | GA, VIP, Barkada 4-pack |
| includes | list<string> | CMS | perks |
| highlight | bool | CMS | "Most popular" badge |
| releaseNote | string? | CMS | shown while `coming_soon`: "Day passes drop [date]" |
| order | number | CMS | array order in Studio |
| ticketId | string | CMS | the platform's ticket type id (brief 2.3). Placeholder until the test event exists; the adapter rejects invalid ids so a wrong id can't redirect |
| pricePhp | number | CMS → platform | display price |
| phase | string | CMS → platform | Early Bird / Phase 1… (brief 2.4: separate ticket types or one changing price decides how this maps) |
| ladder | array<{label, pricePhp, state}> | CMS | price-phase ladder on the card; state = done · current · next. Stays editorial even with an API: future phase prices are marketing, not stock data |
| status | enum | CMS → platform | coming_soon · on_sale · low_stock · sold_out |
| maxQty | number | CMS → platform | max per order |

Removed from v0.1: `ticketmelonUrl` (tier links are built by the adapter from `ticketId` + `Edition.ticketing.eventUrl`), `promoCode` (promo codes are typed by the buyer in the Bag).

### Ticketing boundary
What lives where, so a platform switch never touches content:

| Lives in | What |
|----------|------|
| CMS | event + ticket ids, display copy, prices/status until an API replaces them |
| Code: `site/src/lib/ticketing/<provider>.js` | checkout URL or API call, id format, source-tag params, platform name in copy |
| Env vars | `PUBLIC_TICKETING_PROVIDER`, `PUBLIC_TICKETING_MODE` (cart · link), `PUBLIC_TICKETING_STATUS` (pending · test · live). API keys, if option 1, as server-only vars |

## Artist / Performance / Stage
- **Artist:** name, slug, photo, bio, country, spotifyId, youtubeUrl, socials.
- **Performance:** embedded in `Edition.lineup` (not its own document, so the client edits the running order in one place): artist ref, stage ref, day (Edition.days key), start/end (24h), billing (headliner/sub/support), closing.
- **Stage:** name, color, order. Chrome: Dinagyang has one stage (D14); keep the type so future events can have more.

## pastVideo (object, inside Edition.pastVideos)
**Built** (2026-10-27): site reads `pastVideos` from [event.js](../site/src/data/event.js) until Sanity is wired. Client's official YouTube channel only (D18). Schema: [studio/schemaTypes/pastVideo.js](../studio/schemaTypes/pastVideo.js). See [ADR 0003](adr/0003-videos-youtube-remix-packs-r2.md).

| Field | Type | Notes |
|-------|------|-------|
| youtubeUrl | url, required | validated: `youtube.com/watch?v=`, `youtu.be/`, `/shorts/`, `/live/`. Duplicates in the list rejected |
| title | string? | max 80; empty = YouTube title (oEmbed at build) |
| eventLabel | string, required | "Chrome: Dinagyang 2026" |
| kind | enum | aftermovie · set · recap · teaser · interview |

List rules (publish blocked otherwise): at least 3, at most 10, no duplicate video. Thumbnail shown in Studio preview. Artist videos stay on `Artist.youtubeUrl`.

## RemixPack
**Planned** (not built). Zip stored on Cloudflare R2, not Sanity (D19, [ADR 0003](adr/0003-videos-youtube-remix-packs-r2.md)).

| Field | Type | Notes |
|-------|------|-------|
| title | string | "Kumbia Machine: Remix Pack" |
| slug | slug | |
| artist | ref Artist | featured artist of the edition |
| edition | ref Edition | packs show only for the current edition (or archive) |
| coverImage | image | Sanity image CDN (small) |
| description | text | client copy |
| contents | object | bpm, key, stems (list<string>), format (WAV/AIFF/MP3) |
| file | r2File | custom input: uploads to R2. Stores `url`, `key`, `filename`, `sizeBytes`, `contentType`, `uploadedAt` |
| licence | rich text | usage terms shown before download (e.g. non-commercial remix only) |
| releaseAt | datetime (Asia/Manila) | scheduled drop; hidden before |
| expiresAt | datetime? | hidden after; file stays on R2 until cleanup |
| emailGate | enum | none · soft · strict. Default `none` (Q11) |
| order | number | |

## FAQItem
question, answer (plain text for now), category (tickets, entry, venue, refunds, access), top (show on homepage), order.

## Announcement
title, body, publishAt, coverImage, link.

## Partner
name, logo, url, tier (presenting/major/supporting).

## SiteSettings
Singleton. event (ref: which event the site shows), support email (FAQ "still stuck"), socials, default OG image, tracking {GTM, GA4, Meta Pixel, TikTok Pixel, ESP list ID}. Navigation stays in code (it depends on the lineup embargo).

## LegalPage
title, slug (`/legal/<slug>`), updatedAt, body (rich text), order.
