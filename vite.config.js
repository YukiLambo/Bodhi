import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync } from 'node:fs';

// 經文資料版本：附在網址上，換版時讓快取自動失效
const stamp = 'public/cbeta/.stamp';
process.env.VITE_CBETA_VERSION = existsSync(stamp) ? readFileSync(stamp, 'utf8').trim().replace(/^(.{8})\S* (.{6}).*$/, '$1$2') : 'dev';

// base: './' 讓建置結果可直接部署至 GitHub Pages 子路徑或 Vercel 根目錄
export default defineConfig({
  plugins: [react()],
  base: './',
});
