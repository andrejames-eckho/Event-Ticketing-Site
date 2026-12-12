// The festival brand that runs every year, e.g. "Chrome: Dinagyang" (docs/11 Event).
import { defineField, defineType } from 'sanity';
import { agencyOnly, LOCKED_NOTE } from '../../access.js';

export const event = defineType({
  name: 'event',
  title: 'Event',
  type: 'document',
  fields: [
    defineField({ name: 'name', title: 'Full name', type: 'string', description: 'e.g. “Chrome: Dinagyang”', validation: (r) => r.required() }),
    defineField({ name: 'brand', title: 'Brand', type: 'string', description: 'e.g. “Chrome”', validation: (r) => r.required() }),
    defineField({ name: 'title', title: 'Event title', type: 'string', description: 'Name without the brand, e.g. “Dinagyang”', validation: (r) => r.required() }),
    defineField({ name: 'slug', title: 'Slug', type: 'slug', options: { source: 'title' }, validation: (r) => r.required() }),
    defineField({ name: 'tagline', title: 'Tagline', type: 'string', description: 'One line under the hero.', validation: (r) => r.max(90) }),
    defineField({ name: 'logo', title: 'Logo', type: 'image', description: 'SVG or transparent PNG.' }),
    defineField({
      name: 'currentEdition',
      title: 'Current edition',
      type: 'reference',
      to: [{ type: 'edition' }],
      description: `The edition the site shows for this event. Switching it changes the whole site. ${LOCKED_NOTE}`,
      readOnly: agencyOnly,
      options: { filter: ({ document }) => ({ filter: 'event._ref == $id', params: { id: document._id.replace(/^drafts\./, '') } }) },
    }),
  ],
  preview: { select: { title: 'name', subtitle: 'tagline', media: 'logo' } },
});
