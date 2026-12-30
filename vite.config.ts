/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs, so the same build works at a domain of its own, at
  // invigoro.github.io/dm-dungeon-builder/, or under `vite preview`.
  base: './',
  plugins: [react()],
  test: {
    // The kit and the engine are plain TypeScript. Page tests opt into a DOM with
    // `// @vitest-environment jsdom`.
    environment: 'node',
    setupFiles: ['./src/test/setup.ts'],
    // Page tests type and click a good deal, which a slow machine, such as CI's, can take more than
    // the usual five seconds over.
    testTimeout: 15_000,
  },
});
