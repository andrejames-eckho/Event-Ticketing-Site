// Placeholder for the new ticketing platform (developer meeting brief, Dec 2026) until we know how it works.
// It never redirects: every id is invalid, so the Bag always shows the checkout preview dialog.
// Replace this file (or add a new adapter next to it) once questions 1.1 and 1.2 are answered.
import { utmParams, withParams } from './params.js';

export const tbd = {
  key: 'tbd',
  name: '[Ticketing partner]',
  domain: '[checkout domain]',
  placeholderEventUrl: 'https://ticketing-partner.invalid/events/chrome-dinagyang',
  modes: ['cart', 'link'],

  isValidTicketId: () => false,

  async checkout() {
    throw new Error('Ticketing provider not chosen yet (brief 1.1)');
  },

  tierLink({ eventUrl, utm = {} }) {
    return withParams(eventUrl, utmParams(utm));
  },

  // Readable stand-in so the review build shows what the handoff carries: ticket ids, quantities, promo, UTMs.
  previewUrl({ eventUrl, items, promoCode = '', utm = {} }) {
    const params = { items: Object.entries(items).map(([id, qty]) => `${id}:${qty}`).join(','), ...utmParams(utm) };
    if (promoCode.trim()) params.promo = promoCode.trim();
    return withParams(`${eventUrl.replace(/\/$/, '')}/checkout`, params);
  },
};
