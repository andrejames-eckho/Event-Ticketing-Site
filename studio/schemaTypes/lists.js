// Option lists shared by several schemas. Values must match what the site reads (site/src/data/event.js,
// components and pages). Change a value here only together with the site code.

export const SALE_STATES = [
  { title: 'Announced (not on sale yet)', value: 'announce' },
  { title: 'Presale (code required)', value: 'presale' },
  { title: 'On sale', value: 'onsale' },
  { title: 'Final release', value: 'final' },
  { title: 'Sold out', value: 'soldout' },
  { title: 'Past (event is over)', value: 'past' },
];

export const TIER_STATUSES = [
  { title: 'Coming soon', value: 'coming_soon' },
  { title: 'On sale', value: 'on_sale' },
  { title: 'Selling fast', value: 'low_stock' },
  { title: 'Sold out', value: 'sold_out' },
];

export const TIER_GROUPS = [
  { title: '2-Day', value: 'weekend' },
  { title: 'Day pass', value: 'day' },
  { title: 'Barkada / group', value: 'group' },
  { title: 'Add-on', value: 'addon' },
];

export const LADDER_STATES = [
  { title: 'Done (sold out, shown crossed out)', value: 'done' },
  { title: 'Current', value: 'current' },
  { title: 'Next', value: 'next' },
];

export const BILLING = [
  { title: 'Headliner', value: 'headliner' },
  { title: 'Sub-headliner', value: 'sub' },
  { title: 'Support', value: 'support' },
];

export const FAQ_CATEGORIES = [
  { title: 'Tickets', value: 'tickets' },
  { title: 'Entry', value: 'entry' },
  { title: 'Venue', value: 'venue' },
  { title: 'Refunds', value: 'refunds' },
  { title: 'Accessibility', value: 'access' },
];

export const PARTNER_TIERS = [
  { title: 'Presenting', value: 'presenting' },
  { title: 'Major', value: 'major' },
  { title: 'Supporting', value: 'supporting' },
];

export const values = (list) => list.map((o) => o.value);
