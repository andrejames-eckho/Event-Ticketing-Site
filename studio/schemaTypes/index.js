// All schema types (docs/11-content-model.md). RemixPack is added with the R2 upload work (ADR 0003).
import { siteSettings } from './documents/siteSettings.js';
import { event } from './documents/event.js';
import { edition } from './documents/edition.js';
import { artist, stage } from './documents/lineup.js';
import { faqItem, partner, announcement, legalPage } from './documents/content.js';
import { ticketTier, ladderStep } from './objects/ticketTier.js';
import { performance } from './objects/performance.js';
import { pastVideo } from './objects/pastVideo.js';
import { seo } from './objects/seo.js';

export const schemaTypes = [
  siteSettings,
  event,
  edition,
  artist,
  stage,
  faqItem,
  partner,
  announcement,
  legalPage,
  ticketTier,
  ladderStep,
  performance,
  pastVideo,
  seo,
];
