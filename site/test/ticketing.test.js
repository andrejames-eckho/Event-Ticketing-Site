import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getProvider, providerKeys, utmParams } from '../src/lib/ticketing/index.js';
import { buildCheckoutUrl, buildDeepLinkUrl, buildFastCheckoutOrder } from '../src/lib/ticketing/ticketmelon.js';

const EVENT = 'https://www.ticketmelon.com/org/event';
const GA = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const VIP = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';

// ── Adapter contract: every provider must satisfy this so bag.js can stay platform-neutral ──

const CONTRACT = ['key', 'name', 'domain', 'placeholderEventUrl', 'modes', 'isValidTicketId', 'checkout', 'tierLink', 'previewUrl'];

for (const key of providerKeys) {
  test(`${key}: implements the adapter interface`, () => {
    const p = getProvider(key);
    for (const field of CONTRACT) assert.ok(p[field] !== undefined, `missing ${field}`);
    assert.equal(p.key, key);
    assert.doesNotThrow(() => new URL(p.placeholderEventUrl));
    assert.ok(p.modes.every((m) => m === 'cart' || m === 'link'));
  });

  test(`${key}: placeholder ids are never valid, so pending builds cannot redirect`, () => {
    const p = getProvider(key);
    assert.equal(p.isValidTicketId('REPLACE_WEEKEND'), false);
    assert.equal(p.isValidTicketId(undefined), false);
  });

  test(`${key}: preview URL carries ids, quantities, promo and UTMs`, () => {
    const p = getProvider(key);
    const url = p.previewUrl({
      eventUrl: p.placeholderEventUrl,
      items: { REPLACE_WEEKEND: 2, REPLACE_VIP: 1 },
      promoCode: ' SAVE10 ',
      utm: { utm_source: 'tiktok', utm_campaign: 'launch' },
    });
    const decoded = decodeURIComponent(url);
    for (const part of ['REPLACE_WEEKEND', 'REPLACE_VIP', 'SAVE10', 'tiktok', 'launch']) assert.ok(decoded.includes(part), part);
  });
}

test('unknown provider fails loudly', () => {
  assert.throws(() => getProvider('nope'), /Unknown ticketing provider/);
});

test('utmParams keeps only utm_* fields', () => {
  assert.deepEqual(utmParams({ utm_source: 'fb', utm_medium: '', gclid: 'x' }), { utm_source: 'fb' });
});

test('tbd: checkout rejects until a platform is chosen', async () => {
  await assert.rejects(() => getProvider('tbd').checkout({ eventUrl: 'https://x.invalid', items: { a: 1 } }), /not chosen/);
});

// ── Ticketmelon adapter (option 2 reference implementation) ──

test('ticketmelon: checkout() resolves to the fast_checkout URL', async () => {
  const url = await getProvider('ticketmelon').checkout({ eventUrl: EVENT, items: { [GA]: 1 } });
  assert.equal(url, buildCheckoutUrl({ eventUrl: EVENT, items: { [GA]: 1 } }));
});

test('ticketmelon: tierLink() maps ticketId to ticket_type_id', () => {
  const url = new URL(getProvider('ticketmelon').tierLink({ eventUrl: EVENT, ticketId: VIP, quantity: 2 }));
  assert.equal(url.searchParams.get('ticket_type_id'), VIP);
  assert.equal(url.searchParams.get('quantity'), '2');
});

test('fast_checkout order matches Wonderfruit shape', () => {
  assert.deepEqual(buildFastCheckoutOrder({ [GA]: 2, [VIP]: 1 }), {
    order: { promo: {}, nopromo: { [GA]: 2, [VIP]: 1 } },
    promocode: '',
  });
});

test('zero quantities dropped; empty order rejected', () => {
  assert.deepEqual(buildFastCheckoutOrder({ [GA]: 1, [VIP]: 0 }).order.nopromo, { [GA]: 1 });
  assert.throws(() => buildFastCheckoutOrder({ [GA]: 0 }), /empty/);
});

test('placeholder ids rejected', () => {
  assert.throws(() => buildFastCheckoutOrder({ TODO_GA: 1 }), /Invalid ticket_type_id/);
});

test('checkout URL round-trips JSON, promo and tracking', () => {
  const url = new URL(
    buildCheckoutUrl({
      eventUrl: EVENT,
      items: { [GA]: 2 },
      promoCode: ' TIKTOK10 ',
      utm: { utm_source: 'tiktok', utm_campaign: 'launch', utm_medium: 'paid' },
    }),
  );
  assert.equal(url.origin + url.pathname, EVENT);
  assert.deepEqual(JSON.parse(url.searchParams.get('fast_checkout')), {
    order: { promo: {}, nopromo: { [GA]: 2 } },
    promocode: 'TIKTOK10',
  });
  assert.equal(url.searchParams.get('promo'), 'TIKTOK10');
  assert.equal(url.searchParams.get('aff1'), 'tiktok');
  assert.equal(url.searchParams.get('aff2'), 'launch');
  assert.equal(url.searchParams.get('utm_medium'), 'paid');
});

test('deep link pre-selects tier, falls back to plain event URL', () => {
  const withId = new URL(buildDeepLinkUrl({ eventUrl: EVENT, ticketTypeId: VIP, quantity: 3 }));
  assert.equal(withId.searchParams.get('ticket_type_id'), VIP);
  assert.equal(withId.searchParams.get('quantity'), '3');
  assert.equal(buildDeepLinkUrl({ eventUrl: EVENT, ticketTypeId: 'TODO' }), EVENT);
});
