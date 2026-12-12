// Studio sidebar. Ordered by how often the client edits: edition first, settings last.

export const SINGLETONS = new Set(['siteSettings']);

const list = (S, type, title) => S.documentTypeListItem(type).title(title);

export const structure = (S) =>
  S.list()
    .title('Content')
    .items([
      list(S, 'edition', 'Editions'),
      list(S, 'artist', 'Artists'),
      list(S, 'faqItem', 'FAQ'),
      list(S, 'announcement', 'Announcements'),
      list(S, 'partner', 'Partners'),
      S.divider(),
      list(S, 'event', 'Events'),
      list(S, 'stage', 'Stages'),
      list(S, 'legalPage', 'Legal pages'),
      S.divider(),
      S.listItem()
        .title('Site settings')
        .id('siteSettings')
        .child(S.document().schemaType('siteSettings').documentId('siteSettings').title('Site settings')),
    ]);
