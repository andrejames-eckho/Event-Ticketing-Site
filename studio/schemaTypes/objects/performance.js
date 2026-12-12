// One set in the Edition's running order (docs/11 Performance). Embedded in the Edition so the whole lineup is
// edited in one place; the artist itself is a shared document so they can play future editions too.
import { defineArrayMember, defineField, defineType } from 'sanity';
import { BILLING } from '../lists.js';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const time = (r) => r.required().custom((v) => (!v || TIME.test(v) ? true : 'Use 24-hour time, e.g. 21:30.'));

export const performance = defineType({
  name: 'performance',
  title: 'Set',
  type: 'object',
  fields: [
    defineField({ name: 'artist', title: 'Artist', type: 'reference', to: [{ type: 'artist' }], validation: (r) => r.required() }),
    defineField({
      name: 'day',
      title: 'Day',
      type: 'string',
      description: 'Day key from the edition’s Days list, e.g. “sat”.',
      validation: (r) =>
        r.required().custom((v, { document }) => {
          const keys = (document?.days || []).map((d) => d.key);
          return !v || keys.includes(v) ? true : `Not one of this edition’s days (${keys.join(', ') || 'add days first'}).`;
        }),
    }),
    defineField({ name: 'start', title: 'Start', type: 'string', description: '24-hour, e.g. 21:30', validation: time }),
    defineField({ name: 'end', title: 'End', type: 'string', description: '24-hour. After midnight is fine, e.g. 00:30', validation: time }),
    defineField({
      name: 'billing',
      title: 'Billing',
      type: 'string',
      options: { list: BILLING, layout: 'radio', direction: 'horizontal' },
      initialValue: 'support',
      validation: (r) => r.required(),
    }),
    defineField({ name: 'closing', title: 'Closing set', type: 'boolean', initialValue: false }),
    defineField({
      name: 'stage',
      title: 'Stage',
      type: 'reference',
      to: [{ type: 'stage' }],
      description: 'Optional while there is only one stage.',
    }),
  ],
  preview: {
    select: { name: 'artist.name', day: 'day', start: 'start', end: 'end', billing: 'billing', media: 'artist.photo' },
    prepare: ({ name, day, start, end, billing, media }) => ({
      title: name || 'Pick an artist',
      subtitle: [day, start && `${start}–${end || '?'}`, billing].filter(Boolean).join(' · '),
      media,
    }),
  },
});

export const lineupField = defineField({
  name: 'lineup',
  title: 'Running order',
  type: 'array',
  group: 'lineup',
  description: 'One entry per set, in running order per day.',
  of: [defineArrayMember({ type: 'performance' })],
});
