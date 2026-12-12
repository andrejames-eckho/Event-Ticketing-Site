// One ticket type on the Edition (docs/11 TicketTier). Field ownership:
//   CMS             always edited by the client
//   CMS → platform  typed in by hand now; taken over by the ticketing platform's API/webhooks if it has them
//                   (developer meeting brief 2.1, 3.1). When that happens, add the field name to PLATFORM_SYNCED
//                   and it becomes read-only here.
import { defineArrayMember, defineField, defineType } from 'sanity';
import { LADDER_STATES, TIER_GROUPS, TIER_STATUSES } from '../lists.js';
import { isAgency, LOCKED_NOTE } from '../../access.js';

// Set once, then locked for editors: changing these breaks saved bags, analytics or checkout.
const lockOnceSet = ({ currentUser, value }) => Boolean(typeof value === 'object' ? value?.current : value) && !isAgency(currentUser);

export const PLATFORM_SYNCED = new Set([]); // e.g. ['pricePhp', 'status', 'maxQty'] once the platform syncs them

const byHand = 'Typed by hand until the ticketing platform syncs it.';
const synced = (name) => PLATFORM_SYNCED.has(name);

export const ladderStep = defineType({
  name: 'ladderStep',
  title: 'Price phase',
  type: 'object',
  fields: [
    defineField({ name: 'label', title: 'Phase', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'pricePhp', title: 'Price (₱)', type: 'number', validation: (r) => r.required().min(0).integer() }),
    defineField({
      name: 'state',
      title: 'State',
      type: 'string',
      options: { list: LADDER_STATES, layout: 'radio', direction: 'horizontal' },
      initialValue: 'next',
      validation: (r) => r.required(),
    }),
  ],
  preview: {
    select: { label: 'label', price: 'pricePhp', state: 'state' },
    prepare: ({ label, price, state }) => ({ title: `${label || 'Phase'} · ₱${(price ?? 0).toLocaleString('en-PH')}`, subtitle: state }),
  },
});

export const ticketTier = defineType({
  name: 'ticketTier',
  title: 'Ticket type',
  type: 'object',
  groups: [
    { name: 'card', title: 'Card', default: true },
    { name: 'sales', title: 'Price + stock' },
    { name: 'platform', title: 'Ticketing platform' },
  ],
  fields: [
    defineField({
      name: 'key',
      title: 'Key',
      type: 'slug',
      group: 'card',
      description: `Short internal id, e.g. "weekend" or "vip". Used for saved bags and analytics. ${LOCKED_NOTE.replace('Locked', 'Locked once set')}`,
      options: { source: (_doc, { parent }) => parent?.name, maxLength: 24 },
      readOnly: lockOnceSet,
      validation: (r) => r.required(),
    }),
    defineField({ name: 'name', title: 'Name', type: 'string', group: 'card', validation: (r) => r.required().max(40) }),
    defineField({
      name: 'group',
      title: 'Group',
      type: 'string',
      group: 'card',
      description: 'Which filter tab it shows under on the tickets page.',
      options: { list: TIER_GROUPS, layout: 'radio', direction: 'horizontal' },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'includes',
      title: 'What’s included',
      type: 'array',
      group: 'card',
      of: [defineArrayMember({ type: 'string' })],
      validation: (r) => r.required().min(1).max(6),
    }),
    defineField({ name: 'highlight', title: '“Most popular” badge', type: 'boolean', group: 'card', initialValue: false }),
    defineField({
      name: 'releaseNote',
      title: 'Release note',
      type: 'string',
      group: 'card',
      description: 'Shown while the ticket is “Coming soon”, e.g. “Day passes drop 1 Dec”.',
      hidden: ({ parent }) => parent?.status !== 'coming_soon',
    }),

    defineField({
      name: 'pricePhp',
      title: 'Price (₱)',
      type: 'number',
      group: 'sales',
      description: `Price shown on the card, VAT inclusive. ${byHand}`,
      readOnly: synced('pricePhp'),
      validation: (r) => r.required().min(0).integer(),
    }),
    defineField({
      name: 'phase',
      title: 'Phase label',
      type: 'string',
      group: 'sales',
      description: `e.g. “Early Bird”, “Phase 1”, “Day pass”. ${byHand}`,
      readOnly: synced('phase'),
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'status',
      title: 'Status',
      type: 'string',
      group: 'sales',
      description: byHand,
      readOnly: synced('status'),
      options: { list: TIER_STATUSES, layout: 'radio' },
      initialValue: 'coming_soon',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'maxQty',
      title: 'Max per order',
      type: 'number',
      group: 'sales',
      description: `Must match the limit on the ticketing platform. ${byHand}`,
      readOnly: synced('maxQty'),
      initialValue: 6,
      validation: (r) => r.required().min(1).max(20).integer(),
    }),
    defineField({
      name: 'ladder',
      title: 'Price ladder',
      type: 'array',
      group: 'sales',
      description: 'Optional. Shows every phase on the card so fans see prices going up. Exactly one phase must be “Current”.',
      of: [defineArrayMember({ type: 'ladderStep' })],
      validation: (r) =>
        r.custom((steps) => {
          if (!steps?.length) return true;
          const current = steps.filter((s) => s.state === 'current').length;
          return current === 1 ? true : 'Mark exactly one phase as “Current”.';
        }),
    }),

    defineField({
      name: 'ticketId',
      title: 'Ticket type ID',
      type: 'string',
      group: 'platform',
      description: `The ticket type’s ID on the ticketing platform. A wrong ID sends fans to the wrong ticket. ${LOCKED_NOTE.replace('Locked', 'Locked once set')}`,
      readOnly: lockOnceSet,
      validation: (r) =>
        r.custom((v) => (!v || /^\S+$/.test(v) ? true : 'No spaces in the ID.')).warning(),
    }),
  ],
  preview: {
    select: { name: 'name', price: 'pricePhp', phase: 'phase', status: 'status', highlight: 'highlight' },
    prepare({ name, price, phase, status, highlight }) {
      const label = TIER_STATUSES.find((s) => s.value === status)?.title || status;
      return {
        title: `${name || 'New ticket'}${highlight ? ' ★' : ''}`,
        subtitle: [phase, price != null && `₱${price.toLocaleString('en-PH')}`, label].filter(Boolean).join(' · '),
      };
    },
  },
});

// Array field for the Edition document.
export const ticketTiersField = defineField({
  name: 'tiers',
  title: 'Ticket types',
  type: 'array',
  group: 'tickets',
  description: 'Order here = order on the site.',
  of: [defineArrayMember({ type: 'ticketTier' })],
  validation: (r) =>
    r.custom((tiers = []) => {
      const keys = tiers.map((t) => t?.key?.current).filter(Boolean);
      if (new Set(keys).size !== keys.length) return 'Two ticket types have the same key.';
      const ids = tiers.map((t) => t?.ticketId).filter(Boolean);
      if (new Set(ids).size !== ids.length) return 'Two ticket types have the same ticket type ID.';
      return true;
    }),
});
