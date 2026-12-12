import { defineField, defineType } from 'sanity';

export const seo = defineType({
  name: 'seo',
  title: 'Search + sharing',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  fields: [
    defineField({ name: 'title', title: 'Page title', type: 'string', description: 'Shown in Google and browser tabs. Leave empty to use the default.', validation: (r) => r.max(60).warning('Over 60 characters gets cut off in Google.') }),
    defineField({ name: 'description', title: 'Description', type: 'text', rows: 2, validation: (r) => r.max(160).warning('Over 160 characters gets cut off in Google.') }),
    defineField({ name: 'ogImage', title: 'Share image', type: 'image', description: '1200 × 630. Shown when the link is shared on Facebook, Messenger, X.' }),
  ],
});
