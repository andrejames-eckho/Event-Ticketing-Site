// On-site Bag → ticketing platform handoff (docs/09 §2, rules 1–7). Platform-specific URL/API work lives in
// the provider adapter (src/lib/ticketing/); this file only knows the adapter interface.
// status 'pending' (no event/IDs yet): checkout opens a preview dialog instead of redirecting.
import { getProvider, UTM_FIELDS } from './ticketing/index.js';

// Storage keys keep their old names so carts saved by the Ticketmelon build survive the switch.
const CART_KEY = 'tm-bag-v1';
const UTM_KEY = 'tm-utm-v1';

const php = (n) => `₱${n.toLocaleString('en-PH')}`;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function read(storage, key) {
  try {
    return JSON.parse(storage.getItem(key)) || {};
  } catch {
    return {};
  }
}
function write(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: bag still works for this page view */
  }
}

// Rule 3: keep landing-page UTMs for the whole session.
function captureUtm() {
  const params = new URLSearchParams(location.search);
  const fresh = Object.fromEntries(UTM_FIELDS.filter((k) => params.get(k)).map((k) => [k, params.get(k)]));
  if (Object.keys(fresh).length) write(sessionStorage, UTM_KEY, fresh);
  return Object.keys(fresh).length ? fresh : read(sessionStorage, UTM_KEY);
}

function track(event, ecommerce) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push({ event, ecommerce });
}

export function initBag({ provider: providerKey, eventUrl, status, mode, tiers }) {
  const provider = getProvider(providerKey);
  const byKey = Object.fromEntries(tiers.map((t) => [t.key, t]));
  const utm = captureUtm();
  const buyable = (t) => t && (t.status === 'on_sale' || t.status === 'low_stock');
  const saleOpen = () => !['announce', 'soldout', 'past'].includes(document.documentElement.dataset.sale);

  // Rule 2 + 7: restore cart, drop unbuyable or unknown tiers.
  let cart = Object.fromEntries(
    Object.entries(read(localStorage, CART_KEY)).filter(([k, q]) => buyable(byKey[k]) && q > 0),
  );

  const el = {
    bag: $('[data-bag]'),
    scrim: $('[data-bag-scrim]'),
    lines: $('[data-bag-lines]'),
    empty: $('[data-bag-empty]'),
    foot: $('[data-bag-foot]'),
    subtotal: $('[data-bag-subtotal]'),
    checkout: $('[data-bag-checkout]'),
    promo: $('[data-bag-promo]'),
    handoff: $('[data-handoff]'),
    handoffScrim: $('[data-handoff-scrim]'),
    handoffUrl: $('[data-handoff-url]'),
    handoffGo: $('[data-handoff-go]'),
    handoffPending: $('[data-handoff-pending]'),
    handoffDesc: $('[data-handoff-desc]'),
    handoffTitle: $('#handoff-title'),
  };

  const count = () => Object.values(cart).reduce((a, b) => a + b, 0);
  const value = () => Object.entries(cart).reduce((sum, [k, q]) => sum + byKey[k].pricePhp * q, 0);
  const items = () =>
    Object.entries(cart).map(([key, qty]) => ({
      item_id: byKey[key].ticketId,
      item_name: byKey[key].name,
      price: byKey[key].pricePhp,
      quantity: qty,
    }));
  const ecommerce = (list = items()) => ({
    currency: 'PHP',
    value: list.reduce((s, i) => s + i.price * i.quantity, 0),
    items: list,
  });

  function lineEl(key, qty) {
    const t = byKey[key];
    const li = document.createElement('li');
    li.className = 'bag-line';
    li.innerHTML = `<div><p class="line-name"></p><p class="line-meta"></p></div><p class="line-total"></p>
      <div class="line-qty" role="group"><button type="button" data-qty-minus aria-label="">−</button><output></output><button type="button" data-qty-plus aria-label="">+</button></div>
      <button type="button" class="line-remove">Remove</button>`;
    $('.line-name', li).textContent = t.name;
    $('.line-meta', li).textContent = `${php(t.pricePhp)} each`;
    $('.line-total', li).textContent = php(t.pricePhp * qty);
    $('.line-qty', li).setAttribute('aria-label', `${t.name} quantity`);
    $('output', li).textContent = String(qty);
    const [minus, plus] = $$('.line-qty button', li);
    minus.dataset.qtyMinus = plus.dataset.qtyPlus = key;
    minus.setAttribute('aria-label', `Remove one ${t.name}`);
    plus.setAttribute('aria-label', `Add one ${t.name}`);
    minus.disabled = qty <= 1;
    plus.disabled = qty >= t.maxQty;
    $('.line-remove', li).addEventListener('click', () => setQty(key, 0));
    return li;
  }

  function render() {
    write(localStorage, CART_KEY, cart);
    const n = count();
    const total = value();
    $$('[data-bag-count]').forEach((c) => {
      c.textContent = String(n);
      c.hidden = n === 0;
    });
    $$('[data-bag-count-text]').forEach((c) => (c.textContent = String(n)));

    for (const t of tiers) {
      const qty = cart[t.key] || 0;
      $$(`[data-qty="${t.key}"]`).forEach((out) => (out.textContent = String(qty)));
      $$(`[data-tier="${t.key}"]`).forEach((card) => card.classList.toggle('has-qty', qty > 0));
      $$(`.tier [data-qty-minus="${t.key}"]`).forEach((b) => (b.disabled = qty === 0));
      $$(`.tier [data-qty-plus="${t.key}"]`).forEach((b) => (b.disabled = !buyable(t) || qty >= t.maxQty));
    }

    el.lines.replaceChildren(...Object.entries(cart).map(([key, qty]) => lineEl(key, qty)));
    el.empty.hidden = n > 0;
    el.foot.hidden = n === 0;
    el.subtotal.textContent = php(total);
    el.checkout.disabled = n === 0 || !saleOpen();
    document.dispatchEvent(new CustomEvent('bag:change', { detail: { count: n, total } }));
  }

  function setQty(key, qty) {
    const t = byKey[key];
    if (!buyable(t)) return;
    const before = cart[key] || 0;
    const next = Math.max(0, Math.min(qty, t.maxQty));
    if (next === before) return;
    if (next === 0) delete cart[key];
    else cart[key] = next;
    const line = { item_id: t.ticketId, item_name: t.name, price: t.pricePhp, quantity: Math.abs(next - before) };
    track(next > before ? 'add_to_cart' : 'remove_from_cart', ecommerce([line]));
    render();
  }

  // Drawer
  let lastFocus = null;
  function openBag() {
    lastFocus = document.activeElement;
    el.bag.hidden = el.scrim.hidden = false;
    document.body.style.overflow = 'hidden';
    $('[data-bag-close]').focus();
    track('view_cart', ecommerce());
  }
  function closeBag() {
    el.bag.hidden = el.scrim.hidden = true;
    document.body.style.overflow = '';
    lastFocus?.focus();
  }
  function closeHandoff() {
    el.handoff.hidden = el.handoffScrim.hidden = true;
  }

  // Rule 1: tell the buyer before leaving; same-tab redirect.
  // kind: 'go' (real redirect), 'preview' (pending build) or 'error' (checkout could not be created).
  function showHandoff(url, kind) {
    const copy = {
      go: [`Heading to ${provider.name}`, `Your tickets are already in the cart there. Pay on ${provider.name} to finish.`],
      preview: ['Checkout preview', `${count() || 1} ticket(s) ready. In the live site you continue to ${provider.name} to pay.`],
      error: ['Checkout unavailable', 'We couldn’t start checkout. Your bag is saved, so please try again in a moment.'],
    }[kind];
    [el.handoffTitle.textContent, el.handoffDesc.textContent] = copy;
    el.handoffPending.hidden = kind !== 'preview';
    el.handoffUrl.textContent = url;
    el.handoffGo.hidden = kind !== 'go';
    el.handoffGo.href = kind === 'go' ? url : '#';
    el.handoff.hidden = el.handoffScrim.hidden = false;
    (kind === 'go' ? el.handoffGo : $('[data-handoff-cancel]')).focus();
  }

  let busy = false;
  async function checkout() {
    if (busy) return;
    const items = Object.fromEntries(Object.entries(cart).map(([k, q]) => [byKey[k].ticketId, q]));
    const opts = { eventUrl, items, promoCode: el.promo.value, utm };
    const ready = status !== 'pending' && Object.keys(items).every(provider.isValidTicketId);
    track('begin_checkout', ecommerce());
    if (!ready) return showHandoff(provider.previewUrl(opts), 'preview');
    // Adapters may call an API here (brief option 1), so disable the button while it runs.
    busy = el.checkout.disabled = true;
    try {
      showHandoff(await provider.checkout(opts), 'go');
    } catch (err) {
      console.error('[checkout]', err);
      showHandoff(String(err?.message || err), 'error');
    } finally {
      busy = false;
      render();
    }
  }

  function tierLink(key) {
    const tier = byKey[key];
    track('begin_checkout', ecommerce([{ item_id: tier.ticketId, item_name: tier.name, price: tier.pricePhp, quantity: 1 }]));
    const ready = status !== 'pending' && provider.isValidTicketId(tier.ticketId);
    showHandoff(provider.tierLink({ eventUrl, ticketId: tier.ticketId, utm }), ready ? 'go' : 'preview');
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('button, a');
    if (!t) return;
    if (t.dataset.qtyPlus) setQty(t.dataset.qtyPlus, (cart[t.dataset.qtyPlus] || 0) + 1);
    else if (t.dataset.qtyMinus) setQty(t.dataset.qtyMinus, (cart[t.dataset.qtyMinus] || 0) - 1);
    else if (t.dataset.tierLink !== undefined) tierLink(t.dataset.tierLink);
    else if (t.hasAttribute('data-bag-open')) openBag();
    else if (t.hasAttribute('data-bag-close')) closeBag();
    else if (t.hasAttribute('data-bag-checkout')) checkout();
    else if (t.hasAttribute('data-handoff-cancel')) closeHandoff();
    else if (t.hasAttribute('data-review-reset')) {
      cart = {};
      render();
    }
  });
  el.scrim.addEventListener('click', closeBag);
  el.handoffScrim.addEventListener('click', closeHandoff);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!el.handoff.hidden) closeHandoff();
    else if (!el.bag.hidden) closeBag();
  });
  document.addEventListener('sale:change', render);

  if (mode === 'link') $$('[data-bag-open]').forEach((b) => (b.hidden = true));
  render();
}
