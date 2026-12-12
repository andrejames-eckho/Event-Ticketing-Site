// Artists and stages (docs/11). Artists are shared across editions; their sets live on the Edition.
import { defineArrayMember, defineField, defineType } from 'sanity';

export const artist = defineType({
  name: 'artist',
  title: 'Artist',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'slug', title: 'Slug', type: 'slug', description: 'Artist page address: /lineup/<slug>', options: { source: 'name' }, validation: (r) => r.required() }),
    defineField({ name: 'photo', title: 'Photo', type: 'image', options: { hotspot: true }, fields: [defineField({ name: 'alt', title: 'Alt text', type: 'string' })] }),
    defineField({ name: 'genre', title: 'Genre / style', type: 'string' }),
    defineField({
      name: 'origin',
      title: 'Origin',
      type: 'string',
      options: { list: [{ title: 'Philippines', value: 'PH' }, { title: 'International', value: 'INT' }], layout: 'radio', direction: 'horizontal' },
      initialValue: 'PH',
    }),
    defineField({ name: 'country', title: 'Country', type: 'string', hidden: ({ document }) => document?.origin !== 'INT' }),
    defineField({ name: 'bio', title: 'Bio', type: 'text', rows: 4, validation: (r) => r.max(600) }),
    defineField({ name: 'spotifyUrl', title: 'Spotify', type: 'url' }),
    defineField({ name: 'youtubeUrl', title: 'YouTube', type: 'url', description: 'A set or music video, shown on the artist page.' }),
    defineField({
      name: 'socials',
      title: 'Socials',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'social',
          fields: [
            defineField({ name: 'name', title: 'Platform', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'url', title: 'Link', type: 'url', validation: (r) => r.required() }),
          ],
          preview: { select: { title: 'name', subtitle: 'url' } },
        }),
      ],
    }),
  ],
  preview: { select: { title: 'name', subtitle: 'genre', media: 'photo' } },
  orderings: [{ title: 'Name', name: 'nameAsc', by: [{ field: 'name', direction: 'asc' }] }],
});

export const stage = defineType({
  name: 'stage',
  title: 'Stage',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'color', title: 'Colour', type: 'string', description: 'Hex, e.g. #c0c4cc. Used when there is more than one stage.', validation: (r) => r.regex(/^#[0-9a-fA-F]{6}$/, { name: 'hex colour' }) }),
    defineField({ name: 'order', title: 'Order', type: 'number', initialValue: 0 }),
  ],
  orderings: [{ title: 'Order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }],
});
