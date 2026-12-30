#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateFixtureData } from './lib/fixture-validator.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = process.argv[2]
  ? path.resolve(process.cwd(), process.argv[2])
  : path.join(root, 'fixtures', 'quantity-selector.fixtures.json');

if (!fs.existsSync(target)) {
  console.error(`ERROR fixture_missing ${target}: fixture file not found`);
  process.exit(1);
}

const data = JSON.parse(fs.readFileSync(target, 'utf8'));
const problems = validateFixtureData(data);
if (problems.length) {
  for (const problem of problems) console.error(problem);
  process.exit(1);
}
console.log(`PASS fixture ${path.relative(root, target)}: ${data.states.length} states valid`);
