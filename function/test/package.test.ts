import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const FUNCTION = join(import.meta.dirname, '..');
const hasZip = !spawnSync('zip', ['-v']).error;

test('the package holds what Azure runs, and nothing of the sources', { skip: hasZip ? false : 'zip is not installed (apt install zip, or brew install zip)', timeout: 300_000 }, () => {
  const run = spawnSync(process.execPath, [join(FUNCTION, 'scripts/package.ts')], { cwd: FUNCTION, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert.equal(run.status, 0, `the package script failed:\n${run.stdout}\n${run.stderr}`);

  const list = spawnSync('zip', ['-sf', join(FUNCTION, 'dist/site.zip')], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert.equal(list.status, 0, list.stderr);
  const names = list.stdout.split('\n').slice(1).map((line) => line.trim()).filter((line) => line && !line.startsWith('Total '));

  for (const name of ['host.json', 'package.json', 'dist/src/index.js', 'pages/_frame.html', 'assets/site.css', 'node_modules/@azure/functions/package.json']) {
    assert.ok(names.includes(name), `${name} is missing from the zip`);
  }
  const own = names.filter((name) => !name.startsWith('node_modules/'));
  assert.deepEqual(own.filter((name) => name.endsWith('.ts')), []);
  assert.deepEqual(own.filter((name) => /(^|\/)(test|scripts)\//.test(name)), []);
  assert.deepEqual(names.filter((name) => name.endsWith('local.settings.json')), []);
  assert.deepEqual(names.filter((name) => /\.(map|d\.ts|d\.mts|d\.cts)$/.test(name)), []);
  assert.ok(names.some((name) => /^node_modules\/@azure\/[^/]+\/dist\/esm\/.+\.js$/.test(name)), 'the esm builds stay');
});
