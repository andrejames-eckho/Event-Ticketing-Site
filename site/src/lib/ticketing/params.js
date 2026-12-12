// URL helpers shared by ticketing adapters.

export const UTM_FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

/** Landing-page UTMs, passed through unchanged. Adapters add their own source-tag params on top. */
export function utmParams(utm = {}) {
  return Object.fromEntries(UTM_FIELDS.filter((k) => utm[k]).map((k) => [k, utm[k]]));
}

export function withParams(base, params) {
  const url = new URL(base);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return url.toString();
}
