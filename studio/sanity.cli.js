import { defineCliConfig } from 'sanity/cli';

// Project id comes from studio/.env (SANITY_STUDIO_PROJECT_ID). See studio/README.md.
export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'replace-me',
    dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  },
  studioHost: process.env.SANITY_STUDIO_HOST, // e.g. "chrome-dinagyang" → chrome-dinagyang.sanity.studio
});
