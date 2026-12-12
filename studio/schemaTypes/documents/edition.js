// One year of an event, e.g. "Chrome: Dinagyang 2027" (docs/11 Edition). Almost everything on the site comes from
// the edition picked in Site settings. Field names match site/src/data/event.js `edition` so the move is 1:1.
import { defineArrayMember, defineField, defineType } from 'sanity';
import { SALE_STATES } from '../lists.js';
import { pastVideosField } from '../objects/pastVideo.js';
import { lineupRevealAtField } from '../objects/lineupReveal.js';
import { ticketTiersField } from '../objects/ticketTier.js';
import { lineupField } from '../objects/performance.js';
import { agencyOnly, LOCKED_NOTE } from '../../access.js';

const lines = (name, title, group, description) =>
  defineField({ name, title, type: 'array', group, description, of: [defineArrayMember({ type: 'string' })] });

export const edition = defineType({
  name: 'edition',
  title: 'Edition',
  type: 'document',
  groups: [
    { name: 'basics', title: 'Basics', default: true },
    { name: 'tickets', title: 'Tickets' },
    { name: 'lineup', title: 'Lineup' },
    { name: 'venue', title: 'Venue + travel' },
    { name: 'content', title: 'Homepage' },
    { name: 'media', title: 'Videos + photos' },
    { name: 'seo', title: 'SEO' },
  ],
  fields: [
    // ── Basics ──
    defineField({ name: 'title', title: 'Title', type: 'string', group: 'basics', description: 'e.g. “Chrome: Dinagyang 2027”', validation: (r) => r.required() }),
    defineField({ name: 'slug', title: 'Slug', type: 'slug', group: 'basics', options: { source: 'title' }, readOnly: agencyOnly, validation: (r) => r.required() }),
    defineField({ name: 'event', title: 'Event', type: 'reference', to: [{ type: 'event' }], group: 'basics', readOnly: agencyOnly, validation: (r) => r.required() }),
    defineField({ name: 'year', title: 'Year', type: 'number', group: 'basics', validation: (r) => r.required().integer().min(2020).max(2100) }),
    defineField({
      name: 'saleState',
      title: 'Sale state',
      type: 'string',
      group: 'basics',
      description: 'Changes the buttons, banners and ticket cards across the whole site.',
      options: { list: SALE_STATES, layout: 'radio' },
      initialValue: 'announce',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'startDate', title: 'Starts', type: 'datetime', group: 'basics', description: 'First gates open (Manila time).', validation: (r) => r.required() }),
    defineField({
      name: 'endDate',
      title: 'Ends',
      type: 'datetime',
      group: 'basics',
      validation: (r) =>
        r.required().custom((end, { document }) =>
          !end || !document?.startDate || end > document.startDate ? true : 'Must be after the start.',
        ),
    }),
    defineField({ name: 'dateLabel', title: 'Short date', type: 'string', group: 'basics', description: 'As written on the site, e.g. “23–24 Jan 2027”.', validation: (r) => r.required() }),
    defineField({ name: 'dateLong', title: 'Long date', type: 'string', group: 'basics', description: 'e.g. “Sat 23 – Sun 24 January 2027”.', validation: (r) => r.required() }),
    defineField({
      name: 'days',
      title: 'Days',
      type: 'array',
      group: 'basics',
      description: 'One per festival day. The key links sets in the running order to their day.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'day',
          fields: [
            defineField({ name: 'key', title: 'Key', type: 'string', description: 'Short, lowercase, e.g. “sat”.', validation: (r) => r.required().regex(/^[a-z0-9-]+$/, { name: 'lowercase key' }) }),
            defineField({ name: 'label', title: 'Name', type: 'string', description: 'e.g. “Saturday”', validation: (r) => r.required() }),
            defineField({ name: 'short', title: 'Short', type: 'string', description: 'e.g. “Sat 23 Jan”', validation: (r) => r.required() }),
            defineField({ name: 'gates', title: 'Gates open', type: 'string', description: 'e.g. “3:00 PM”' }),
          ],
          preview: { select: { title: 'short', subtitle: 'gates' } },
        }),
      ],
      validation: (r) => r.required().min(1),
    }),
    defineField({ name: 'ageLimit', title: 'Age limit', type: 'string', group: 'basics', initialValue: '18+' }),
    { ...lineupRevealAtField, group: 'basics' },

    // ── Tickets ──
    defineField({
      name: 'ticketing',
      title: 'Ticketing platform event',
      type: 'object',
      group: 'tickets',
      description: `From the ticketing platform. ${LOCKED_NOTE}`,
      options: { collapsible: true, collapsed: false },
      readOnly: agencyOnly,
      fields: [
        defineField({ name: 'eventId', title: 'Event ID', type: 'string' }),
        defineField({ name: 'eventUrl', title: 'Event page URL', type: 'url', validation: (r) => r.uri({ scheme: ['https'] }) }),
      ],
    }),
    defineField({ name: 'onSaleAt', title: 'On sale from', type: 'datetime', group: 'tickets', description: 'Drives the countdown while the sale state is “Announced”.' }),
    defineField({ name: 'phaseNote', title: 'Current phase', type: 'string', group: 'tickets', description: 'e.g. “Phase 1 on sale”. Shown in the banner and header.' }),
    defineField({ name: 'phaseEnds', title: 'Phase ends', type: 'string', group: 'tickets', description: 'As written on the site, e.g. “30 Nov”.' }),
    ticketTiersField,
    defineField({ name: 'feeDisclosure', title: 'Fees + VAT note', type: 'text', rows: 2, group: 'tickets', description: 'Wording from the ticketing platform’s fee schedule.', validation: (r) => r.required() }),
    lines('paymentMethods', 'Payment methods', 'tickets', 'Shown in the bag and on the tickets page, e.g. “GCash”.'),

    // ── Lineup ──
    lineupField,
    defineField({
      name: 'scheduleReleased',
      title: 'Show set times',
      type: 'boolean',
      group: 'lineup',
      description: 'Off = the schedule page says “set times drop soon”. Always off while the lineup is hidden.',
      initialValue: false,
    }),

    // ── Venue + travel ──
    defineField({
      name: 'venue',
      title: 'Venue',
      type: 'object',
      group: 'venue',
      fields: [
        defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
        defineField({ name: 'city', title: 'City', type: 'string', validation: (r) => r.required() }),
        defineField({ name: 'address', title: 'Address', type: 'string' }),
        defineField({ name: 'capacity', title: 'Capacity', type: 'string' }),
        defineField({ name: 'mapUrl', title: 'Google Maps link', type: 'url' }),
      ],
    }),
    defineField({
      name: 'travel',
      title: 'Getting there',
      type: 'array',
      group: 'venue',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'travelOption',
          fields: [
            defineField({ name: 'mode', title: 'Heading', type: 'string', description: 'e.g. “By air”', validation: (r) => r.required() }),
            defineField({ name: 'text', title: 'Text', type: 'text', rows: 2, validation: (r) => r.required() }),
          ],
          preview: { select: { title: 'mode', subtitle: 'text' } },
        }),
      ],
    }),
    defineField({
      name: 'stays',
      title: 'Where to stay',
      type: 'array',
      group: 'venue',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'stay',
          fields: [
            defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'note', title: 'Note', type: 'string', description: 'e.g. “5 min walk · partner rate with code”' }),
            defineField({ name: 'url', title: 'Booking link', type: 'url' }),
          ],
          preview: { select: { title: 'name', subtitle: 'note' } },
        }),
      ],
    }),
    defineField({
      name: 'rules',
      title: 'What to bring',
      type: 'object',
      group: 'venue',
      fields: [lines('allowed', 'Allowed', undefined), lines('notAllowed', 'Not allowed', undefined)],
    }),

    // ── Homepage ──
    defineField({
      name: 'experiences',
      title: 'Experience',
      type: 'array',
      group: 'content',
      description: 'Cards in the homepage “experience” section.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'experience',
          fields: [
            defineField({ name: 'title', title: 'Title', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'text', title: 'Text', type: 'text', rows: 2 }),
            defineField({ name: 'photo', title: 'Photo', type: 'image', options: { hotspot: true }, fields: [defineField({ name: 'alt', title: 'Alt text', type: 'string' })] }),
            defineField({ name: 'photoBrief', title: 'Photo brief', type: 'string', description: 'What the photo should show. Shown as a placeholder until a photo is added.' }),
          ],
          preview: { select: { title: 'title', subtitle: 'text', media: 'photo' } },
        }),
      ],
    }),
    defineField({
      name: 'stats',
      title: 'Numbers',
      type: 'array',
      group: 'content',
      description: 'Big numbers in the recap section, e.g. “30,000” / “fans last edition”.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'stat',
          fields: [
            defineField({ name: 'value', title: 'Number', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'label', title: 'Label', type: 'string', validation: (r) => r.required() }),
          ],
          preview: { select: { title: 'value', subtitle: 'label' } },
        }),
      ],
      validation: (r) => r.max(4),
    }),

    // ── Media ──
    defineField({
      name: 'heroMedia',
      title: 'Hero',
      type: 'object',
      group: 'media',
      fields: [
        defineField({ name: 'poster', title: 'Poster image', type: 'image', description: 'Required even with a video: shown first and on slow connections.', options: { hotspot: true } }),
        defineField({ name: 'videoUrl', title: 'Video file URL', type: 'url', description: 'Optional. Muted loop, under 3 MB for mobile.' }),
      ],
    }),
    { ...pastVideosField, group: 'media' },
    defineField({ name: 'gallery', title: 'Gallery', type: 'array', group: 'media', of: [defineArrayMember({ type: 'image', options: { hotspot: true } })], options: { layout: 'grid' } }),

    // ── SEO ──
    defineField({ name: 'seo', title: 'Search + sharing', type: 'seo', group: 'seo' }),
  ],
  preview: {
    select: { title: 'title', saleState: 'saleState', dateLabel: 'dateLabel', media: 'heroMedia.poster' },
    prepare: ({ title, saleState, dateLabel, media }) => ({
      title,
      subtitle: [dateLabel, SALE_STATES.find((s) => s.value === saleState)?.title].filter(Boolean).join(' · '),
      media,
    }),
  },
  orderings: [{ title: 'Newest first', name: 'yearDesc', by: [{ field: 'year', direction: 'desc' }] }],
});
