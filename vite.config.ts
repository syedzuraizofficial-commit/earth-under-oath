import { defineConfig } from 'vitest/config';

// base './' makes the built game work from any folder or sub-path,
// which is handy for free hosting and for submitting a zip.
export default defineConfig({
  base: './',
  build: { target: 'es2022', sourcemap: false },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
