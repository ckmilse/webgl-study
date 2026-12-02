import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Cornerstone 的 XML 间接依赖使用 Node events；显式映射到浏览器实现。
      events: new URL('./node_modules/events/events.js', import.meta.url).pathname,
    },
  },
  worker: {
    // DICOM 解码器由 Cornerstone 以 ESM Web Worker 方式动态加载。
    format: 'es',
  },
})
