import { defineConfig } from 'astro/config';
import { prepareMedia } from './scripts/media.mjs';

export default defineConfig({
  base: process.env.SITE_BASE || '/',
  integrations: [{
    name: 'replica-media',
    hooks: { 'astro:config:setup': prepareMedia }
  }]
});
