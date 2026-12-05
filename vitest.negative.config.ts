import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// 反向对照专用配置：只跑 manual-tests，且期望它失败。
// 与主配置分开，`npm test` 才不会被这条故意变红的用例污染。
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    css: false,
    include: ['manual-tests/**/*.test.{ts,tsx}'],
  },
});

