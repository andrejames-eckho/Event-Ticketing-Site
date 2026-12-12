// Singleton (docs/11 SiteSettings). One document, fixed id "siteSettings" (see structure.js).
import { defineArrayMember, defineField, defineType } from 'sanity';
import { agencyOnly, LOCKED_NOTE } from '../../access.js';

const id = (name, title, pattern, example) =>
  defineField({
    name,
    title,
    type: 'string',
    description: `e.g. ${example}`,
    validation: (r) => r.custom((v) => (!v || pattern.test(v) ? true : `Doesn’t look like a ${title}. Expected something like ${example}.`)),
  });

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  groups: [
    { name: 'general', title: 'General', default: true },
    { name: 'tracking', title: 'Tracking' },
  ],
  fields: [
    defineField({
      name: 'event',
      title: 'Event on the site',
      type: 'reference',
      to: [{ type: 'event' }],
      group: 'general',
      description: `The site shows this event’s current edition. ${LOCKED_NOTE}`,
      readOnly: agencyOnly,
      validation: (r) => r.required(),
    }),
    defineField({ name: 'supportEmail', title: 'Support email', type: 'string', group: 'general', validation: (r) => r.email() }),
    defineField({
      name: 'socials',
      title: 'Socials',
      type: 'array',
      group: 'general',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'social',
          fields: [
            defineField({ name: 'name', title: 'Platform', type: 'string', options: { list: ['Instagram', 'TikTok', 'Facebook', 'Spotify', 'YouTube', 'X'] }, validation: (r) => r.required() }),
            defineField({ name: 'url', title: 'Link', type: 'url', validation: (r) => r.required() }),
          ],
          preview: { select: { title: 'name', subtitle: 'url' } },
        }),
      ],
    }),
    defineField({ name: 'defaultOgImage', title: 'Default share image', type: 'image', group: 'general', description: '1200 × 630. Used when a page has no share image of its own.' }),

    defineField({
      name: 'tracking',
      title: 'Tracking IDs',
      type: 'object',
      group: 'tracking',
      description: `Changing these stops ad and analytics reporting. ${LOCKED_NOTE}`,
      readOnly: agencyOnly,
      fields: [
        id('gtmId', 'GTM container ID', /^GTM-[A-Z0-9]+$/, 'GTM-ABC1234'),
        id('ga4Id', 'GA4 measurement ID', /^G-[A-Z0-9]+$/, 'G-ABC123XYZ9'),
        id('metaPixelId', 'Meta Pixel ID', /^\d{10,20}$/, '123456789012345'),
        id('tiktokPixelId', 'TikTok Pixel ID', /^[A-Z0-9]{10,30}$/, 'C4ABCDEFGH1234567890'),
        defineField({ name: 'espListId', title: 'Email list ID', type: 'string', description: 'Waitlist audience/list in the email platform.' }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
});
