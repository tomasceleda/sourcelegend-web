// Starts the product from its checkout, never changing it: its data, runs and settings go to the capture's home.
import { spawn, type ChildProcess } from 'node:child_process';
import { openSync } from 'node:fs';
import { join } from 'node:path';
import { baseUrl, captureDir, home, port, product, repo, work } from './config.ts';

export const claudeLog = join(work, 'claude-calls.log');

/** `real`: the installed claude, spending Claude time (generate only). `none`: the stand-in that fails loudly (record). */
export async function startProduct(claude: 'real' | 'none'): Promise<{ stop(): Promise<void> }> {
  if (await fetch(`${baseUrl}/api/sessions`).then(() => true, () => false))
    throw new Error(`port ${port} is taken: stop whatever runs there first`);
  const log = openSync(join(work, `product-${claude}.log`), 'a');
  const child: ChildProcess = spawn('node', ['server/src/main.ts'], {
    cwd: product, stdio: ['ignore', log, log],
    env: {
      ...process.env,
      CODESTORY_HOME: home, CODESTORY_PORT: String(port), CODESTORY_CODE_ROOT: repo,
      CODESTORY_CS_EXACT: 'off',                       // no language server: it would restore and build the demo repository
      // the C# outliner as its .dll: a source checkout's launcher (bin/Release/net10.0/outline-cs) is missing after some builds
      CODESTORY_CS_OUTLINE_BIN: join(product, 'tools/outline-cs/bin/Release/net10.0/outline-cs.dll'),
      CODESTORY_CLAUDE_BIN: claude === 'real' ? 'claude' : join(captureDir, 'src', 'no-claude.sh'),
      CAPTURE_CLAUDE_LOG: claudeLog,
    },
  });
  const exited = new Promise<void>(r => child.once('exit', () => r()));
  for (let i = 0; ; i++) {
    if (await fetch(`${baseUrl}/api/sessions`).then(r => r.ok, () => false)) break;
    if (child.exitCode !== null || i > 60) { child.kill(); throw new Error(`the product did not start: see ${join(work, `product-${claude}.log`)}`); }
    await new Promise(r => setTimeout(r, 500));
  }
  return { async stop() { child.kill('SIGTERM'); await exited; } };
}
