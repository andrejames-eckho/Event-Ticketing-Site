// The one place pages and components get content from.
//
//   SANITY_PROJECT_ID set   → content from Sanity (published only), fetched once per build.
//   not set                 → local placeholder content from ./event.js (tests, offline work, design reviews).
//
// Both paths export the same names and shapes. A Sanity error fails the build on purpose: a broken query must
// never publish the placeholder content to the live site.
// In `astro dev` the fetch runs once per server start: restart the dev server to see Studio changes.
import * as local from './event.js';
import { fetchSanity, mapSanityContent } from '../lib/sanity.js';
import { isLineupRevealed, formatReveal } from '../lib/lineup.js';
import { ticketingConfig, applyTicketIds, fromPriceOf, makeSaleStates, makeNav } from './derive.js';

const env = import.meta.env ?? {};
const projectId = env.SANITY_PROJECT_ID;
const dataset = env.SANITY_DATASET || 'production';

async function fromSanity() {
  const raw = mapSanityContent(await fetchSanity({ projectId, dataset }));
  // Env override kept for reviews: PUBLIC_LINEUP_REVEAL_AT= (empty) shows the lineup whatever the CMS says.
  const edition = { ...raw.edition, lineupRevealAt: env.PUBLIC_LINEUP_REVEAL_AT ?? raw.edition.lineupRevealAt };
  const lineupRevealed = isLineupRevealed(edition.lineupRevealAt);
  const { ticketing, partner } = ticketingConfig(env, raw.ticketingContent);
  const tiers = applyTicketIds(raw.tiers, env);
  return {
    ...raw,
    edition,
    ticketing,
    partner,
    tiers,
    fromPrice: fromPriceOf(tiers),
    saleStates: makeSaleStates(edition),
    lineupRevealed,
    lineupRevealLabel: formatReveal(edition.lineupRevealAt),
    nav: makeNav(lineupRevealed),
  };
}

export const contentSource = projectId ? 'sanity' : 'local';
const content = projectId ? await fromSanity() : local;

export const {
  event,
  edition,
  ticketing,
  partner,
  tiers,
  fromPrice,
  saleStates,
  lineupRevealed,
  lineupRevealLabel,
  nav,
  stage,
  artists,
  scheduleReleased,
  experiences,
  stats,
  pastVideos,
  travel,
  stays,
  rules,
  faqs,
  partners,
  socials,
  legalPages,
  supportEmail,
} = content;

// UI structure, not content: same for both sources.
export const { ticketGroups, faqCategories } = local;
