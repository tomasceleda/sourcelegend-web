// Opens the stored demo session in the product to look around, with the claude that fails: nothing spends Claude time.
// `--claude` runs it with real Claude instead (the owner's word): asking spends Claude time and changes only the working home,
// never the archive. Stops on Ctrl+C. Browsing can add to the working home; `rm -rf ~/.cache/sourcelegend-capture/home` restores the kept data
// on the next record or view.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { archive, baseUrl, home, sessionsFile, work } from './config.ts';
import { startProduct } from './product.ts';
import { checkWorkOutsideGit, setup } from './setup.ts';

checkWorkOutsideGit(); setup();
if (!existsSync(join(home, 'sourcelegend.db'))) { mkdirSync(work, { recursive: true }); execFileSync('tar', ['-xzf', archive, '-C', work]); }
const { change } = JSON.parse(readFileSync(sessionsFile, 'utf8')) as { change: string };
const real = process.argv.includes('--claude');
const app = await startProduct(real ? 'real' : 'none');
console.log(`open ${baseUrl}/s/${change}  (${real ? 'real Claude: asking spends Claude time' : 'no Claude'}; Ctrl+C stops it)`);
const stop = async () => { await app.stop(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
await new Promise(() => {});
