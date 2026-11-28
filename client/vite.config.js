import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins:[react()], build:{rollupOptions:{output:{manualChunks(id){if(id.includes('node_modules')){if(id.includes('/@mui/')||id.includes('/@emotion/'))return 'mui';if(id.includes('/zod/')||id.includes('react-hook-form')||id.includes('@hookform'))return 'forms';return 'vendor';}}}}},server:{port:5173,proxy:{'/api':{target:'http://127.0.0.1:4000',changeOrigin:true}}} });
