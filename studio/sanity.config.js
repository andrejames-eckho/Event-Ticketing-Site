import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { schemaTypes } from './schemaTypes/index.js';
import { structure, templates, SINGLETONS } from './structure.js';
import { isAgency } from './access.js';

// Types only the agency creates (setup, not content).
const AGENCY_TYPES = new Set(['event', 'stage']);
// Templates that need a parameter: only offered inside their FAQ topic / partner tier list.
const PARAM_TEMPLATES = new Set(templates.map((t) => t.id));

export default defineConfig({
  name: 'default',
  title: 'Chrome Website',
  projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'replace-me',
  dataset: process.env.SANITY_STUDIO_DATASET || 'production',

  plugins: [
    structureTool({ structure, title: 'Content' }),
    // GROQ playground. Agency only (filtered in `tools` below).
    visionTool({ defaultApiVersion: '2025-02-19' }),
  ],

  tools: (tools, { currentUser }) => (isAgency(currentUser) ? tools : tools.filter((tool) => tool.name !== 'vision')),

  schema: {
    types: schemaTypes,
    // Singletons can't be created from "New document".
    templates: (prev) => [...prev.filter(({ schemaType }) => !SINGLETONS.has(schemaType)), ...templates],
  },

  document: {
    // Global "Create" button: no parameter templates; editors don't see agency setup types.
    newDocumentOptions: (prev, { creationContext, currentUser }) => {
      if (creationContext.type !== 'global') return prev;
      const agency = isAgency(currentUser);
      return prev.filter(({ templateId }) => !PARAM_TEMPLATES.has(templateId) && (agency || !AGENCY_TYPES.has(templateId)));
    },
    // Singletons: no duplicate/delete, only edit + publish.
    actions: (actions, { schemaType }) =>
      SINGLETONS.has(schemaType)
        ? actions.filter(({ action }) => ['publish', 'discardChanges', 'restore'].includes(action))
        : actions,
  },
});
