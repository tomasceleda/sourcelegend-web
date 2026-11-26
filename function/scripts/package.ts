// Builds function/dist/site.zip, what Azure runs: node function/scripts/package.ts (or npm --prefix function run package).
import { spawnSync } from 'node:child_process';
import type { SpawnSyncOptions } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const STAGE = join(DIST, 'stage');
const ZIP = join(DIST, 'site.zip');
const COPIED = ['host.json', 'package.json', 'package-lock.json', 'pages', 'assets'];
// Source maps and type declarations: nothing Node runs.
const UNUSED = /\.(map|d\.ts|d\.mts|d\.cts)$/;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function run(command: string, args: string[], options: SpawnSyncOptions = {}): void {
  const done = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (done.error) fail(`${command} could not start: ${done.error.message}`);
  if (done.status !== 0) fail(`${command} ${args.join(' ')} failed (exit ${done.status}). Fix what it printed above and run this again.`);
}

if (spawnSync('zip', ['-v'], { stdio: 'ignore' }).error) fail('Install zip (apt install zip, or brew install zip) and run this again.');

rmSync(DIST, { recursive: true, force: true });
run(process.execPath, [join(ROOT, 'node_modules/typescript/bin/tsc'), '-p', join(ROOT, 'tsconfig.build.json')]);

mkdirSync(STAGE, { recursive: true });
for (const name of COPIED) cpSync(join(ROOT, name), join(STAGE, name), { recursive: true });
cpSync(join(DIST, 'src'), join(STAGE, 'dist/src'), { recursive: true });
run('npm', ['ci', '--omit=dev', '--no-audit', '--no-fund'], { cwd: STAGE });
for (const entry of readdirSync(join(STAGE, 'node_modules'), { recursive: true, withFileTypes: true })) {
  if (entry.isFile() && UNUSED.test(entry.name)) rmSync(join(entry.parentPath, entry.name));
}

run('zip', ['-q', '-r', '-X', ZIP, '.'], { cwd: STAGE });
rmSync(STAGE, { recursive: true, force: true });
console.log(`Built ${ZIP}`);
