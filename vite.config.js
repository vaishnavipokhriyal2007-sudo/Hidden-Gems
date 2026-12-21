import { defineConfig } from 'vite';
import { api } from './server/api.js';

export default defineConfig({
  plugins: [{
    name: 'hidden-gems-api',
    configureServer(server) { server.middlewares.use(api); },
    configurePreviewServer(server) { server.middlewares.use(api); },
  }],
});
