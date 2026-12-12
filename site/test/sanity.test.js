import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchSanity, mapSanityContent, SITE_QUERY } from '../src/lib/sanity.js';
import { ticketingConfig, applyTicketIds } from '../src/data/derive.js';

const minimal = (edition = {}, rest = {}) => ({
  settings: {
    supportEmail: 'hello@chrome.ph',
    socials: [{ name: 'Instagram', url: 'https://instagram.com/chrome' }],
    event: {
      name: 'Chrome: Dinagyang',
      brand: 'Chrome',
      title: 'Dinagyang',
      slug: 'dinagyang',
      tagline: 'Tagline',
      edition: {
        title: 'Chrome: Dinagyang 2027',
        year: 2027,
        saleState: 'onsale',
        days: [{ key: 'sat', label: 'Saturday', short: 'Sat 23 Jan', gates: '3:00 PM' }],
        venue: { name: 'ICON', city: 'Iloilo City' },
        tiers: [
          { key: 'weekend', name: '2-Day GA', group: 'weekend', pricePhp: 3200, phase: 'Phase 1', status: 'on_sale', maxQty: 6, includes: ['Both days'], highlight: true, ticketId: 'abc', ladder: null },
          { key: null, name: 'Unsaved draft tier' },
        ],
        lineup: [
          { day: 'sat', start: '21:30', end: '23:00', billing: 'headliner', closing: false, stage: 'Main Stage', artist: { name: 'Headliner One', slug: 'headliner-one', origin: 'PH' } },
          { day: 'sat', start: '23:00', end: '00:30', billing: 'support', closing: true, stage: null, artist: null },
        ],
        ...edition,
      },
    },
  },
  faqs: [{ question: 'Q?', answer: 'A.', category: 'tickets', top: true }],
  partners: [{ name: 'Partner', tier: 'major' }],
  legalPages: [{ title: 'Privacy', slug: 'privacy', body: [{ _type: 'block', style: 'h2', children: [{ text: 'Data' }] }, { _type: 'block', children: [{ text: ' ' }] }] }],
  ...rest,
});

test('maps to the event.js shape the pages read', () => {
  const c = mapSanityContent(minimal());
  assert.equal(c.event.slug, 'dinagyang');
  assert.equal(c.edition.saleState, 'onsale');
  assert.equal(c.edition.venue.address, ''); // missing optional fields become '' not undefined
  assert.deepEqual(c.tiers.map((t) => t.key), ['weekend']); // tiers without a key are skipped
  assert.equal('ladder' in c.tiers[0], false); // null ladder omitted, like local tiers without one
  assert.deepEqual(c.artists.map((a) => a.slug), ['headliner-one']); // sets without an artist are skipped
  assert.equal('closing' in c.artists[0], false);
  assert.equal(c.stage.name, 'Main Stage');
  assert.deepEqual(c.faqs, [{ cat: 'tickets', q: 'Q?', a: 'A.', top: true }]);
  assert.deepEqual(c.socials, [{ name: 'Instagram', href: 'https://instagram.com/chrome' }]);
  assert.equal(c.supportEmail, 'hello@chrome.ph');
});

test('legal body: portable text → paragraphs, empty blocks dropped', () => {
  assert.deepEqual(mapSanityContent(minimal()).legalPages[0].body, [{ style: 'h2', text: 'Data' }]);
});

test('missing settings, event or edition fails with an editor-readable message', () => {
  assert.throws(() => mapSanityContent({}), /Site settings/);
  assert.throws(() => mapSanityContent({ settings: {} }), /Event on the site/);
  assert.throws(() => mapSanityContent({ settings: { event: { name: 'X' } } }), /Current edition/);
});

test('ticketing: env beats CMS beats provider placeholder', () => {
  const cms = { eventUrl: 'https://tickets.example/e/1', paymentMethods: ['GCash'] };
  assert.equal(ticketingConfig({}, cms).ticketing.eventUrl, cms.eventUrl);
  assert.equal(ticketingConfig({}, cms).ticketing.status, 'test');
  assert.equal(ticketingConfig({ PUBLIC_TICKETING_EVENT_URL: 'https://env.example/e' }, cms).ticketing.eventUrl, 'https://env.example/e');
  assert.equal(ticketingConfig({ PUBLIC_TICKETING_STATUS: 'live' }, cms).ticketing.status, 'live');
  const none = ticketingConfig({}, {}).ticketing;
  assert.equal(none.status, 'pending');
  assert.match(none.eventUrl, /\.invalid\//);
});

test('ticket id overrides by tier key; empty ids get a placeholder', () => {
  const tiers = [{ key: 'weekend', ticketId: 'cms-id' }, { key: 'vip', ticketId: '' }];
  assert.deepEqual(applyTicketIds(tiers, { PUBLIC_TICKETING_TICKET_IDS: 'weekend=env-id' }).map((t) => t.ticketId), ['env-id', 'REPLACE_VIP']);
});

test('fetchSanity asks for published content only and surfaces HTTP errors', async () => {
  let asked;
  const ok = async (url) => ((asked = url), { ok: true, json: async () => ({ result: { hi: 1 } }) });
  assert.deepEqual(await fetchSanity({ projectId: 'abc', dataset: 'production', fetchImpl: ok }), { hi: 1 });
  assert.equal(asked.hostname, 'abc.api.sanity.io');
  assert.equal(asked.searchParams.get('perspective'), 'published');
  assert.equal(asked.searchParams.get('query'), SITE_QUERY);
  const bad = async () => ({ ok: false, status: 404, text: async () => 'Dataset not found' });
  await assert.rejects(() => fetchSanity({ projectId: 'abc', dataset: 'nope', fetchImpl: bad }), /404 Dataset not found/);
});
