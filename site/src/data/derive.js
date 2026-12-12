// Values computed from content, shared by both content sources (event.js and the Sanity loader in content.js),
// so the site behaves the same whichever one is in use.
import { getProvider } from '../lib/ticketing/index.js';

/**
 * Ticketing config. Env vars win over CMS values, so a review/test build can point anywhere.
 * @param {Record<string,string>} env
 * @param {{ eventUrl?: string, paymentMethods?: string[] }} [content]
 */
export function ticketingConfig(env, content = {}) {
  const provider = getProvider(env.PUBLIC_TICKETING_PROVIDER || 'tbd');
  const eventUrl = env.PUBLIC_TICKETING_EVENT_URL || content.eventUrl || '';
  return {
    ticketing: {
      provider: provider.key,
      status: env.PUBLIC_TICKETING_STATUS || (eventUrl ? 'test' : 'pending'),
      eventUrl: eventUrl || provider.placeholderEventUrl, // PENDING-TKT [5.1]
      mode: env.PUBLIC_TICKETING_MODE || 'cart', // PENDING-TKT [1.1, 1.2]
      availabilityFeed: false, // PENDING-TKT [2.1]: live stock per ticket type. Until then status is manual (CMS).
      paymentMethods: content.paymentMethods || [],
    },
    // Shown in copy: "Pay on {partner.name}", "Secure payment on {partner.domain}".
    partner: { name: provider.name, domain: provider.domain },
  };
}

/** PUBLIC_TICKETING_TICKET_IDS="weekend=<id>,vip=<id>" overrides ticketId per tier key (test events). */
export function applyTicketIds(tiers, env) {
  const overrides = Object.fromEntries(
    (env.PUBLIC_TICKETING_TICKET_IDS || '')
      .split(',')
      .filter(Boolean)
      .map((pair) => pair.split('=').map((s) => s.trim())),
  );
  return tiers.map((tier) => ({ ...tier, ticketId: overrides[tier.key] || tier.ticketId || `REPLACE_${tier.key.toUpperCase()}` }));
}

export const fromPriceOf = (tiers) => Math.min(...tiers.filter((t) => t.group !== 'addon').map((t) => t.pricePhp));

// CTA + status copy per sale state (docs/08 §6). PLACEHOLDER copy (Q5).
export function makeSaleStates(edition) {
  return {
    announce: { label: 'Announced', cta: 'Get notified', ctaHref: '#waitlist', status: 'Tickets on sale soon', sticky: 'Get notified' },
    presale: { label: 'Presale', cta: 'Unlock presale', ctaHref: '/tickets', status: 'Presale live · code required', sticky: 'Presale live' },
    onsale: { label: 'On sale', cta: 'Get tickets', ctaHref: '/tickets', status: `${edition.phaseNote} · ends ${edition.phaseEnds}`, sticky: 'Get tickets' },
    final: { label: 'Final release', cta: 'Last chance', ctaHref: '/tickets', status: 'Final release · few left', sticky: 'Last tickets' },
    soldout: { label: 'Sold out', cta: 'Join waitlist', ctaHref: '#waitlist', status: 'Sold out · join the waitlist for returns', sticky: 'Join waitlist' },
    past: { label: 'Past', cta: 'Watch recap', ctaHref: '#recap', status: 'Thank you, Iloilo. See you next year.', sticky: 'Notify me for 2028' },
  };
}

export function makeNav(lineupRevealed) {
  return [
    { href: '/lineup', label: 'Lineup' },
    { href: '/tickets', label: 'Tickets' },
    { href: '/schedule', label: 'Schedule' },
    { href: '/info', label: 'Info' },
    { href: '/faq', label: 'FAQ' },
  ].filter((item) => lineupRevealed || item.href !== '/lineup'); // embargo: header, mobile menu and footer drop the link
}

export const slugify = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
