import {defineConfig} from '@playwright/test';
import {existsSync} from 'node:fs';
const cached=process.env.LOCALAPPDATA+'/ms-playwright/chromium-1208/chrome-win64/chrome.exe';
export default defineConfig({testDir:'tests/browser',workers:1,timeout:30000,use:{baseURL:'http://127.0.0.1:4011',headless:true,launchOptions:{...(existsSync(cached)?{executablePath:cached}:{})},screenshot:'only-on-failure'},webServer:{command:'node tests/preview-server.mjs',url:'http://127.0.0.1:4011/api/health',reuseExistingServer:false,timeout:30000,gracefulShutdown:{signal:'SIGTERM',timeout:3000}}});
