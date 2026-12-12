// Reads site content from Sanity at build time (docs/10, docs/11). Plain fetch against the HTTP query API, no SDK.
// Only published documents: drafts never reach the site. The dataset is public-read, so no token is needed.
// mapSanityContent() is pure and unit-tested (test/sanity.test.js).

export const API_VERSION = '2025-02-19';

// One round trip for the whole site. Everything hangs off the singleton Site settings → event → current edition.
export const SITE_QUERY = /* groq */ `{
  "settings": *[_id == "siteSettings"][0]{
    supportEmail,
    "socials": socials[]{ name, url },
    "event": event->{
      name, brand, title, "slug": slug.current, tagline,
      "edition": currentEdition->{
        title, year, saleState, startDate, endDate, dateLabel, dateLong, ageLimit, lineupRevealAt,
        "days": days[]{ key, label, short, gates },
        venue, ticketing, onSaleAt, phaseNote, phaseEnds, feeDisclosure, paymentMethods,
        "tiers": tiers[]{
          "key": key.current, name, group, includes, highlight, releaseNote,
          pricePhp, phase, status, maxQty, ticketId,
          "ladder": ladder[]{ label, pricePhp, state }
        },
        "lineup": lineup[]{
          day, start, end, billing, closing,
          "stage": stage->name,
          "artist": artist->{ name, "slug": slug.current, genre, origin, country, bio, spotifyUrl, youtubeUrl }
        },
        scheduleReleased,
        "travel": travel[]{ mode, text },
        "stays": stays[]{ name, note, url },
        rules,
        "experiences": experiences[]{ title, text, photoBrief, "photoUrl": photo.asset->url, "photoAlt": photo.alt },
        "stats": stats[]{ value, label },
        "pastVideos": pastVideos[]{ title, youtubeUrl, eventLabel, kind }
      }
    }
  },
  "faqs": *[_type == "faqItem"] | order(order asc){ question, answer, category, top },
  "partners": *[_type == "partner"] | order(order asc){ name, tier, url, "logoUrl": logo.asset->url },
  "legalPages": *[_type == "legalPage"] | order(order asc){ title, "slug": slug.current, updatedAt, body }
}`;

export async function fetchSanity({ projectId, dataset, query = SITE_QUERY, fetchImpl = fetch }) {
  const url = new URL(`https://${projectId}.api.sanity.io/v${API_VERSION}/data/query/${dataset}`);
  url.searchParams.set('query', query);
  url.searchParams.set('perspective', 'published');
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error(`Sanity query failed: ${res.status} ${await res.text().catch(() => '')}`.trim());
  const { result } = await res.json();
  return result;
}

const list = (v) => (Array.isArray(v) ? v : []);
const text = (v, fallback = '') => (typeof v === 'string' ? v : fallback);

// Portable text → [{ style, text }]. Legal pages only use paragraphs and headings.
const blocksToParagraphs = (blocks) =>
  list(blocks)
    .filter((b) => b?._type === 'block')
    .map((b) => ({ style: b.style || 'normal', text: list(b.children).map((c) => c.text || '').join('') }))
    .filter((b) => b.text.trim());

/**
 * Sanity query result → the raw content shape of src/data/event.js (before derived values).
 * Throws with a clear message when the content the site can't render without is missing.
 */
export function mapSanityContent(result) {
  const settings = result?.settings;
  const ev = settings?.event;
  const ed = ev?.edition;
  if (!settings) throw new Error('Sanity: no Site settings document. Publish Site settings in the Studio.');
  if (!ev) throw new Error('Sanity: Site settings has no event. Pick “Event on the site”.');
  if (!ed) throw new Error(`Sanity: event “${ev.name}” has no current edition. Set “Current edition” on the event.`);

  const lineup = list(ed.lineup).filter((p) => p?.artist?.slug);

  return {
    event: { name: ev.name, brand: ev.brand, title: ev.title, slug: ev.slug, tagline: text(ev.tagline) },
    edition: {
      title: ed.title,
      year: ed.year,
      saleState: ed.saleState,
      startDate: ed.startDate,
      endDate: ed.endDate,
      dateLabel: ed.dateLabel,
      dateLong: ed.dateLong,
      days: list(ed.days),
      venue: { name: '', city: '', address: '', capacity: '', ...ed.venue },
      phaseNote: text(ed.phaseNote),
      phaseEnds: text(ed.phaseEnds),
      onSaleAt: ed.onSaleAt || null,
      feeDisclosure: text(ed.feeDisclosure),
      ageLimit: text(ed.ageLimit),
      lineupRevealAt: ed.lineupRevealAt ?? '',
    },
    ticketingContent: { eventUrl: ed.ticketing?.eventUrl || '', eventId: ed.ticketing?.eventId || '', paymentMethods: list(ed.paymentMethods) },
    tiers: list(ed.tiers)
      .filter((t) => t?.key)
      .map((t) => ({
        key: t.key,
        group: t.group,
        name: t.name,
        phase: text(t.phase),
        pricePhp: t.pricePhp ?? 0,
        includes: list(t.includes),
        status: t.status || 'coming_soon',
        highlight: Boolean(t.highlight),
        maxQty: t.maxQty || 1,
        ticketId: t.ticketId || '',
        ...(t.releaseNote ? { releaseNote: t.releaseNote } : {}),
        ...(list(t.ladder).length ? { ladder: t.ladder } : {}),
      })),
    stage: { name: lineup.find((p) => p.stage)?.stage || 'Main Stage' },
    artists: lineup.map((p) => ({
      name: p.artist.name,
      slug: p.artist.slug,
      billing: p.billing,
      day: p.day,
      start: p.start,
      end: p.end,
      origin: p.artist.origin || 'PH',
      genre: text(p.artist.genre),
      bio: text(p.artist.bio),
      ...(p.closing ? { closing: true } : {}),
    })),
    scheduleReleased: Boolean(ed.scheduleReleased),
    experiences: list(ed.experiences).map((x) => ({
      title: x.title,
      text: text(x.text),
      photo: text(x.photoBrief),
      photoUrl: x.photoUrl || null,
      photoAlt: text(x.photoAlt),
    })),
    stats: list(ed.stats),
    pastVideos: list(ed.pastVideos).map((v) => ({ title: text(v.title), youtubeUrl: text(v.youtubeUrl), eventLabel: text(v.eventLabel), kind: v.kind || 'aftermovie' })),
    travel: list(ed.travel),
    stays: list(ed.stays).map((s) => ({ name: s.name, note: text(s.note), ...(s.url ? { url: s.url } : {}) })),
    rules: { allowed: list(ed.rules?.allowed), notAllowed: list(ed.rules?.notAllowed) },
    faqs: list(result.faqs).map((f) => ({ cat: f.category, q: f.question, a: f.answer, ...(f.top ? { top: true } : {}) })),
    partners: list(result.partners).map((p) => ({ name: p.name, tier: p.tier, url: p.url || null, logoUrl: p.logoUrl || null })),
    socials: list(settings.socials).map((s) => ({ name: s.name, href: s.url })),
    legalPages: list(result.legalPages)
      .filter((p) => p?.slug)
      .map((p) => ({ slug: p.slug, title: p.title, updatedAt: p.updatedAt || null, body: blocksToParagraphs(p.body) })),
    supportEmail: settings.supportEmail || null,
  };
}
