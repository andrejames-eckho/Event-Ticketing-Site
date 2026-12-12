// Turns the design build's content (site/src/data/event.js) into Sanity documents, so the Studio starts filled in
// instead of empty. Writes NDJSON; import it with the Sanity CLI (uses your login, no token needed):
//
//   npm run seed                      # writes seed/chrome-dinagyang.ndjson
//   npx sanity datasets import -d production --replace seed/chrome-dinagyang.ndjson
//
// --replace overwrites documents with the same _id, so only run it before the client starts editing.
// Fixed _ids make the import repeatable. Images are not seeded (the design build has none).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as site from '../../site/src/data/event.js';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'seed', 'chrome-dinagyang.ndjson');

let n = 0;
const key = () => `k${(n++).toString(36).padStart(4, '0')}`;
const keyed = (items, map = (x) => x) => items.map((x) => ({ _key: key(), ...map(x) }));
const ref = (_ref) => ({ _type: 'reference', _ref });
const slug = (current) => ({ _type: 'slug', current });
const iso = (s) => (s ? new Date(s).toISOString() : undefined);
const isUrl = (s) => /^https?:\/\//.test(s || '');
const clean = (obj) => JSON.parse(JSON.stringify(obj)); // drops undefined

const EVENT_ID = `event-${site.event.slug}`;
const EDITION_ID = `edition-${site.event.slug}-${site.edition.year}`;
const STAGE_ID = 'stage-main';
const artistId = (s) => `artist-${s}`;

const docs = [];

docs.push({
  _id: 'siteSettings',
  _type: 'siteSettings',
  event: ref(EVENT_ID),
  socials: keyed(site.socials.filter((s) => isUrl(s.href)), (s) => ({ name: s.name, url: s.href })),
});

docs.push({
  _id: EVENT_ID,
  _type: 'event',
  name: site.event.name,
  brand: site.event.brand,
  title: site.event.title,
  slug: slug(site.event.slug),
  tagline: site.event.tagline,
  currentEdition: ref(EDITION_ID),
});

docs.push({ _id: STAGE_ID, _type: 'stage', name: site.stage.name, order: 0 });

// One artist document per name; the same artist could play both days.
const seen = new Set();
for (const a of site.artists) {
  if (seen.has(a.slug)) continue;
  seen.add(a.slug);
  docs.push({ _id: artistId(a.slug), _type: 'artist', name: a.name, slug: slug(a.slug), genre: a.genre, origin: a.origin, bio: a.bio });
}

const e = site.edition;
docs.push({
  _id: EDITION_ID,
  _type: 'edition',
  title: e.title,
  slug: slug(`${site.event.slug}-${e.year}`),
  event: ref(EVENT_ID),
  year: e.year,
  saleState: e.saleState,
  startDate: iso(e.startDate),
  endDate: iso(e.endDate),
  dateLabel: e.dateLabel,
  dateLong: e.dateLong,
  days: keyed(e.days),
  ageLimit: e.ageLimit,
  lineupRevealAt: iso(e.lineupRevealAt),

  // Real event id/URL come from the ticketing platform; placeholders stay in code until then.
  ticketing: {},
  phaseNote: e.phaseNote,
  phaseEnds: e.phaseEnds,
  tiers: keyed(site.tiers, (t) => ({
    _type: 'ticketTier',
    key: slug(t.key),
    name: t.name,
    group: t.group,
    includes: t.includes,
    highlight: Boolean(t.highlight),
    releaseNote: t.releaseNote,
    pricePhp: t.pricePhp,
    phase: t.phase,
    status: t.status,
    maxQty: t.maxQty,
    ladder: t.ladder && keyed(t.ladder, (s) => ({ _type: 'ladderStep', ...s })),
    ticketId: t.ticketId,
  })),
  feeDisclosure: e.feeDisclosure,
  paymentMethods: site.ticketing.paymentMethods,

  lineup: keyed(site.artists, (a) => ({
    _type: 'performance',
    artist: ref(artistId(a.slug)),
    day: a.day,
    start: a.start,
    end: a.end,
    billing: a.billing,
    closing: Boolean(a.closing),
    stage: ref(STAGE_ID),
  })),
  scheduleReleased: site.scheduleReleased,

  venue: { name: e.venue.name, city: e.venue.city, address: e.venue.address, capacity: e.venue.capacity },
  travel: keyed(site.travel),
  stays: keyed(site.stays),
  rules: { allowed: site.rules.allowed, notAllowed: site.rules.notAllowed },

  experiences: keyed(site.experiences, (x) => ({ title: x.title, text: x.text, photoBrief: x.photo })),
  stats: keyed(site.stats),

  pastVideos: keyed(site.pastVideos, (v) => ({ _type: 'pastVideo', ...v })),
});

site.faqs.forEach((f, i) =>
  docs.push({ _id: `faq-${i + 1}`, _type: 'faqItem', question: f.q, answer: f.a, category: f.cat, top: Boolean(f.top), order: (i + 1) * 10 }),
);

site.partners.forEach((p, i) => docs.push({ _id: `partner-${i + 1}`, _type: 'partner', name: p.name, tier: p.tier, order: (i + 1) * 10 }));

site.legalPages.forEach((p, i) =>
  docs.push({
    _id: `legal-${p.slug}`,
    _type: 'legalPage',
    title: p.title,
    slug: slug(p.slug),
    order: (i + 1) * 10,
    body: [
      {
        _type: 'block',
        _key: key(),
        style: 'normal',
        markDefs: [],
        children: [{ _type: 'span', _key: key(), marks: [], text: 'Placeholder. The client’s legal team supplies this text.' }],
      },
    ],
  }),
);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, docs.map((d) => JSON.stringify(clean(d))).join('\n') + '\n');
const counts = docs.reduce((c, d) => ({ ...c, [d._type]: (c[d._type] || 0) + 1 }), {});
console.log(`Wrote ${docs.length} documents to ${out}`);
console.log(counts);
