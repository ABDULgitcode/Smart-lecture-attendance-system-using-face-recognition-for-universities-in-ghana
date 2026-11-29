import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

test('rotating check-in query keeps offeringId on the session document', () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const source = readFileSync(path.join(here, '../src/services/marking.js'), 'utf8');
  assert.match(source, /\.select\('[^']*offeringId[^']*'\)/);
  assert.doesNotMatch(source, /\.select\('_id'\)\s*\.limit\(1000\)/);
});
