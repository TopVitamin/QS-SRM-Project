import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // 线上部署在 pmvitamin.com/projects/QS-SRM-Project/ 子路径，资源使用相对路径
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5180,
    // node_modules 为指向其他目录的软链接，开发时放开文件访问限制，否则字体等资源会 403
    fs: { strict: false },
  },
  build: {
    // 原型项目：所有页面打在一个包里便于离线演示，提示阈值放宽到 900kB
    chunkSizeWarningLimit: 900,
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
