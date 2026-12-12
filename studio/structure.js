// Studio sidebar, grouped by the client's jobs (not by schema type): this year's edition first, then the things
// they update often, then archive and settings. Agency setup only shows for Eckho (see access.js).
import { CalendarIcon } from '@sanity/icons/Calendar';
import { UsersIcon } from '@sanity/icons/Users';
import { HelpCircleIcon } from '@sanity/icons/HelpCircle';
import { BellIcon } from '@sanity/icons/Bell';
import { StarIcon } from '@sanity/icons/Star';
import { DocumentTextIcon } from '@sanity/icons/DocumentText';
import { CogIcon } from '@sanity/icons/Cog';
import { LockIcon } from '@sanity/icons/Lock';
import { ArchiveIcon } from '@sanity/icons/Archive';
import { HomeIcon } from '@sanity/icons/Home';
import { TagIcon } from '@sanity/icons/Tag';
import { MicrophoneIcon } from '@sanity/icons/Microphone';
import { isAgency } from './access.js';
import { FAQ_CATEGORIES, PARTNER_TIERS } from './schemaTypes/lists.js';

export const SINGLETONS = new Set(['siteSettings']);

const API_VERSION = '2025-02-19';
const CURRENT_EDITION = `*[_id == "siteSettings"][0].event->currentEdition._ref`;

// Opens the edition the site is showing right now. Falls back to the list if none is set yet.
const currentEdition = (S, context) =>
  S.listItem()
    .id('current-edition')
    .title('This year’s edition')
    .icon(CalendarIcon)
    .child(async () => {
      const id = await context.getClient({ apiVersion: API_VERSION }).fetch(CURRENT_EDITION);
      return id
        ? S.document().schemaType('edition').documentId(id).title('This year’s edition')
        : S.documentTypeList('edition').title('Editions: pick one as current in Site settings → Event');
    });

// FAQ split by topic. "New" inside a topic pre-fills that topic.
const faq = (S) =>
  S.listItem()
    .id('faq')
    .title('FAQ')
    .icon(HelpCircleIcon)
    .child(
      S.list()
        .id('faq-topics')
        .title('FAQ')
        .items([
          S.listItem()
            .id('faq-homepage')
            .title('On the homepage')
            .icon(HomeIcon)
            .child(S.documentTypeList('faqItem').id('faq-homepage-list').title('On the homepage').apiVersion(API_VERSION).filter('_type == "faqItem" && top == true').defaultOrdering([{ field: 'order', direction: 'asc' }])),
          S.divider(),
          ...FAQ_CATEGORIES.map(({ title, value }) =>
            S.listItem()
              .id(`faq-${value}`)
              .title(title)
              .icon(TagIcon)
              .child(
                S.documentTypeList('faqItem')
                  .id(`faq-${value}-list`)
                  .title(title)
                  .apiVersion(API_VERSION).filter('_type == "faqItem" && category == $category')
                  .params({ category: value })
                  .defaultOrdering([{ field: 'order', direction: 'asc' }])
                  .initialValueTemplates([S.initialValueTemplateItem('faqItem-in-category', { category: value })]),
              ),
          ),
          S.divider(),
          S.documentTypeListItem('faqItem').title('All questions'),
        ]),
    );

// Partners split by tier, same pattern.
const partners = (S) =>
  S.listItem()
    .id('partners')
    .title('Partners')
    .icon(StarIcon)
    .child(
      S.list()
        .id('partner-tiers')
        .title('Partners')
        .items([
          ...PARTNER_TIERS.map(({ title, value }) =>
            S.listItem()
              .id(`partners-${value}`)
              .title(title)
              .child(
                S.documentTypeList('partner')
                  .id(`partners-${value}-list`)
                  .title(`${title} partners`)
                  .apiVersion(API_VERSION).filter('_type == "partner" && tier == $tier')
                  .params({ tier: value })
                  .defaultOrdering([{ field: 'order', direction: 'asc' }])
                  .initialValueTemplates([S.initialValueTemplateItem('partner-in-tier', { tier: value })]),
              ),
          ),
          S.divider(),
          S.documentTypeListItem('partner').title('All partners'),
        ]),
    );

const siteSettings = (S) =>
  S.listItem()
    .id('siteSettings')
    .title('Site settings')
    .icon(CogIcon)
    .child(S.document().schemaType('siteSettings').documentId('siteSettings').title('Site settings'));

const agencySetup = (S) =>
  S.listItem()
    .id('agency')
    .title('Agency setup')
    .icon(LockIcon)
    .child(
      S.list()
        .id('agency-items')
        .title('Agency setup (Eckho only)')
        .items([S.documentTypeListItem('event').title('Events'), S.documentTypeListItem('stage').title('Stages')]),
    );

export const structure = (S, context) => {
  const agency = isAgency(context.currentUser);
  return S.list()
    .title('Content')
    .items([
      currentEdition(S, context),
      S.documentTypeListItem('artist').title('Artists').icon(MicrophoneIcon),
      faq(S),
      S.documentTypeListItem('announcement').title('Announcements').icon(BellIcon),
      partners(S),
      S.documentTypeListItem('legalPage').title('Legal pages').icon(DocumentTextIcon),
      S.divider(),
      S.documentTypeListItem('edition').title('All editions').icon(ArchiveIcon),
      siteSettings(S),
      ...(agency ? [S.divider(), agencySetup(S)] : []),
    ]);
};

// "New document" templates used by the FAQ and partner sub-lists.
export const templates = [
  {
    id: 'faqItem-in-category',
    title: 'FAQ in topic',
    schemaType: 'faqItem',
    parameters: [{ name: 'category', type: 'string' }],
    value: ({ category }) => ({ category }),
  },
  {
    id: 'partner-in-tier',
    title: 'Partner in tier',
    schemaType: 'partner',
    parameters: [{ name: 'tier', type: 'string' }],
    value: ({ tier }) => ({ tier }),
  },
];
