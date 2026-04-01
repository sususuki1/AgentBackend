import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: ['agent.231017.xyz']
  },
  build: {
    // 增加块大小警告限制
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // 手动分块配置
        manualChunks: {
          // 核心 React 相关库打包在一起
          'vendor-react-core': ['react', 'react-dom', 'react-router-dom'],
          
          // 数学和 LaTeX 相关库打包在一起
          'vendor-math': ['katex', 'marked-katex-extension'],
          
          // Markdown 相关库打包在一起
          'vendor-markdown': ['marked', 'react-markdown', 'remark-math', 'rehype-katex'],
          
          // 图表和可视化相关库
          'vendor-viz': ['recharts', 'd3-force'],
          
          // UI 组件和动画库
          'vendor-ui': ['framer-motion'],
          
          // 3D 图形相关库
          'vendor-3d': ['three', 'react-force-graph-2d', 'react-force-graph-3d'],
          
          // 思维导图相关
          'vendor-mindmap': ['mind-elixir'],
          
          // 实时通信相关
          'vendor-rtc': ['@volcengine/rtc']
        },
        // 优化输出文件名格式
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]'
      }
    }
  }
})