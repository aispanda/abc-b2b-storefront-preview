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
    <title>Quantity selector preview</title>
    <link rel="stylesheet" href="./assets/embed.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="./assets/embed.js"></script>
  </body>
</html>
`;

await build({
  root,
  configFile: path.join(root, 'vite.embed.config.js'),
});

fs.mkdirSync(path.join(root, 'storybook-static'), { recursive: true });
fs.writeFileSync(path.join(root, 'storybook-static', 'embed.html'), html);
console.log('WROTE storybook-static/embed.html');
console.log('WROTE storybook-static/assets/embed.js');
console.log('WROTE storybook-static/assets/embed.css');
