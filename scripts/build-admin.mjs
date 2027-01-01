#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Back-Office Explorer</title>
    <link rel="stylesheet" href="./assets/admin.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./assets/admin.js"></script>
  </body>
</html>
`;
await build({ root, configFile: path.join(root, 'vite.admin.config.js') });
fs.mkdirSync(path.join(root, 'storybook-static'), { recursive: true });
fs.writeFileSync(path.join(root, 'storybook-static', 'admin.html'), html);
console.log('WROTE storybook-static/admin.html');
console.log('WROTE storybook-static/assets/admin.js');
console.log('WROTE storybook-static/assets/admin.css');
