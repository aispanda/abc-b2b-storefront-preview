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
    <title>Synthetic Storefront mock site</title>
    <link rel="stylesheet" href="./assets/mock-site.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./assets/mock-site.js"></script>
  </body>
</html>
`;

await build({
  root,
  configFile: path.join(root, 'vite.mock-site.config.js'),
});

fs.mkdirSync(path.join(root, 'storybook-static'), { recursive: true });
fs.writeFileSync(path.join(root, 'storybook-static', 'mock-site.html'), html);
for (const f of ['sitemap.xml', 'robots.txt', 'llms.txt']) {
  fs.copyFileSync(path.join(root, 'public', f), path.join(root, 'storybook-static', f));
  console.log(`WROTE storybook-static/${f}`);
}
console.log('WROTE storybook-static/mock-site.html');
console.log('WROTE storybook-static/assets/mock-site.js');
console.log('WROTE storybook-static/assets/mock-site.css');
