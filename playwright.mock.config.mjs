import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir:'./tests/e2e', timeout:60000, workers:1, reporter:[['list']],
 use:{ baseURL:'http://127.0.0.1:6007', headless:true, viewport:{width:1280,height:900} },
 webServer:{ command:'node scripts/serve-storybook.mjs 6007 127.0.0.1', url:'http://127.0.0.1:6007/mock-site.html', reuseExistingServer:false, timeout:30000 }});
