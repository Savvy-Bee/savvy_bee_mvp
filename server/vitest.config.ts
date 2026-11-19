// Own config so vitest does not pick up the app's ../vite.config.ts (which needs vite, not installed here).
import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { include: ['test/**/*.test.ts'] } });
