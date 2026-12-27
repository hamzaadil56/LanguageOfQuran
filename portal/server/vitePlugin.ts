import type { Plugin } from 'vite';
import { createApiMiddleware } from './api';
import { createFileStore } from './fileStore';

export function portalApiPlugin(repoRoot: string): Plugin {
  return {
    name: 'loq-portal-api',
    configureServer(server) {
      server.middlewares.use(createApiMiddleware(createFileStore(repoRoot)));
    },
  };
}
