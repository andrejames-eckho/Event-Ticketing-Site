// FAQ, partners, announcements, legal pages (docs/11).
import { defineArrayMember, defineField, defineType } from 'sanity';
import { FAQ_CATEGORIES, PARTNER_TIERS } from '../lists.js';

const order = defineField({ name: 'order', title: 'Order', type: 'number', description: 'Lower numbers first.', initialValue: 100 });
const byOrder = [{ title: 'Order', name: 'orderAsc', by: [{ field: 'order', direction: 'asc' }] }];

export const faqItem = defineType({
  name: 'faqItem',
  title: 'FAQ',
  type: 'document',
  fields: [
    defineField({ name: 'question', title: 'Question', type: 'string', validation: (r) => r.required().max(120) }),
    defineField({ name: 'answer', title: 'Answer', type: 'text', rows: 4, description: 'Plain text. Keep it short; link to the Info page for long answers.', validation: (r) => r.required() }),
    defineField({ name: 'category', title: 'Category', type: 'string', options: { list: FAQ_CATEGORIES, layout: 'radio', direction: 'horizontal' }, validation: (r) => r.required() }),
    defineField({ name: 'top', title: 'Show on homepage', type: 'boolean', description: 'Top questions appear on the homepage FAQ.', initialValue: false }),
    order,
  ],
  preview: {
    select: { title: 'question', category: 'category', top: 'top' },
    prepare: ({ title, category, top }) => ({ title, subtitle: [FAQ_CATEGORIES.find((c) => c.value === category)?.title, top && 'Homepage'].filter(Boolean).join(' · ') }),
  },
  orderings: byOrder,
});

export const partner = defineType({
  name: 'partner',
  title: 'Partner',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'logo', title: 'Logo', type: 'image', description: 'SVG or transparent PNG, white or single colour.' }),
    defineField({ name: 'url', title: 'Website', type: 'url' }),
    defineField({ name: 'tier', title: 'Tier', type: 'string', options: { list: PARTNER_TIERS, layout: 'radio', direction: 'horizontal' }, validation: (r) => r.required() }),
    order,
  ],
  preview: { select: { title: 'name', subtitle: 'tier', media: 'logo' } },
  orderings: byOrder,
});

export const announcement = defineType({
  name: 'announcement',
  title: 'Announcement',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'body', title: 'Text', type: 'text', rows: 3 }),
    defineField({ name: 'publishAt', title: 'Show from', type: 'datetime', validation: (r) => r.required() }),
    defineField({ name: 'coverImage', title: 'Image', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'link', title: 'Link', type: 'url', validation: (r) => r.uri({ allowRelative: true, scheme: ['https', 'http'] }) }),
  ],
  preview: { select: { title: 'title', subtitle: 'publishAt', media: 'coverImage' } },
  orderings: [{ title: 'Newest first', name: 'publishDesc', by: [{ field: 'publishAt', direction: 'desc' }] }],
});

export const legalPage = defineType({
  name: 'legalPage',
  title: 'Legal page',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'slug', title: 'Slug', type: 'slug', description: 'Page address: /legal/<slug>', options: { source: 'title' }, validation: (r) => r.required() }),
    defineField({ name: 'updatedAt', title: 'Last updated', type: 'date' }),
    defineField({
      name: 'body',
      title: 'Text',
      type: 'array',
      description: 'Supplied by the client’s legal team.',
      of: [defineArrayMember({ type: 'block', styles: [{ title: 'Normal', value: 'normal' }, { title: 'Heading', value: 'h2' }, { title: 'Subheading', value: 'h3' }] })],
    }),
    order,
  ],
  preview: { select: { title: 'title', subtitle: 'slug.current' } },
  orderings: byOrder,
});
