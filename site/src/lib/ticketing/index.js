// Ticketing providers. Every part of the site that talks to a checkout platform goes through one of these,
// so switching platforms means writing one adapter file and changing PUBLIC_TICKETING_PROVIDER.
//
// The integration options from the developer meeting brief map onto an adapter like this:
//   1 Checkout API      mode 'cart'. checkout() POSTs the cart to our own /api/checkout function (private key
//                       stays server-side), which asks the platform for a session and returns its URL.
//   2 Pre-filled link   mode 'cart'. checkout() builds the URL in the browser (see ticketmelon.js).
//   3 Embedded widget   not an adapter: the tickets page hosts their widget instead of TierCards + Bag.
//   4 Plain link        mode 'link'. One button per tier, tierLink() builds the URL.
//
// Adapter shape:
//   key, name, domain        name/domain show in copy ("Pay on {name}", "Secure payment on {domain}")
//   placeholderEventUrl      used while no real event URL is configured
//   modes                    which of 'cart' | 'link' the platform supports
//   isValidTicketId(id)      false for placeholder ids, so pending builds can never redirect
//   checkout(opts)           async, resolves to the URL to send the buyer to (cart mode)
//                              opts: { eventUrl, items: { [ticketId]: qty }, promoCode, utm }
//   tierLink(opts)           URL for one tier (link mode). opts: { eventUrl, ticketId, quantity, promoCode, utm }
//   previewUrl(opts)         what checkout() would send, without validating ids. Shown in the pending dialog.

import { ticketmelon } from './ticketmelon.js';
import { tbd } from './tbd.js';

const providers = { tbd, ticketmelon };

export const providerKeys = Object.keys(providers);

export function getProvider(key) {
  const provider = providers[key];
  if (!provider) throw new Error(`Unknown ticketing provider "${key}". Known: ${providerKeys.join(', ')}`);
  return provider;
}

export { UTM_FIELDS, utmParams, withParams } from './params.js';
