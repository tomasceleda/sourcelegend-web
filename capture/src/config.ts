// Where the capture works and what it shows. The working folder lies outside any git repository: the product refuses a
// SOURCELEGEND_HOME inside a work tree or below a CLAUDE.md, and the stored sessions hold its absolute paths, so it is fixed.
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const captureDir = fileURLToPath(new URL('..', import.meta.url));
export const siteDir = join(captureDir, '..');
export const product = '/workspace/codestory';

/** The demo pull requests. `CAPTURE_DEMO` picks one (default polly); each has its own working folder, review, questions and kept data. */
const demos = {
  /** Owner's pick, 2026-11-24: Polly #1579, the fix of a race (issue #1578), squashed onto its base. The clips show it. */
  polly: {
    url: 'https://github.com/App-vNext/Polly.git',
    pr: 1579,
    base: '6999e7c9ab0df7afe45a448d57e519f66b470d87',
    head: 'a0e77356a8ae74f98d4da8e70edbe677e21eec8e',
    branch: 'delay-pipeline-disposal',
    dir: 'Polly', review: 'review-1579.md', followUps: 'follow-ups.json', data: '',
  },
  /** Owner's pick, 2026-11-25, for a real data flow: RabbitMQ .NET client #1971, late RPC replies matched to the wrong call
   *  (issue #1964). Head is the merge commit and base its first parent, so the diff is exactly the pull request. */
  rabbitmq: {
    url: 'https://github.com/rabbitmq/rabbitmq-dotnet-client.git',
    pr: 1971,
    base: '47338e8fcc6835babc23b0b798621e0a80b443d4',
    head: '49a36bdd20e2d185442481a156ea19cebae0ce97',
    branch: 'fix/gh-1964-rpc-continuation-timeout',
    dir: 'rabbitmq-dotnet-client', review: 'review-1971.md', followUps: 'follow-ups-1971.json', data: 'rabbitmq',
  },
};
export const demoName = (process.env.CAPTURE_DEMO ?? 'polly') as keyof typeof demos;
const d = demos[demoName];
if (!d) throw new Error(`CAPTURE_DEMO=${demoName}: not one of ${Object.keys(demos).join(', ')}`);
export const demo = { url: d.url, pr: d.pr, base: d.base, head: d.head, branch: d.branch };

export const work = join(homedir(), '.cache', 'sourcelegend-capture', d.data);
/** The product's home. `CAPTURE_HOME=<dir>/home` records from a copy of it, so several recordings can run at once (each with its
 *  own `CAPTURE_PORT`); the logs then go beside that copy. */
export const home = process.env.CAPTURE_HOME ?? join(work, 'home');
export const logDir = process.env.CAPTURE_HOME ? dirname(home) : work;
export const repo = join(work, d.dir);
export const port = Number(process.env.CAPTURE_PORT ?? 4381);   // never 4320 (the product) or 4200 (another app)
export const baseUrl = `http://127.0.0.1:${port}`;

/** The pull request's real review comments, pasted into the session's chat by generate. */
export const review = join(captureDir, 'src', d.review);
/** The owner's follow-up questions, asked in the chat after the review, in order. */
export const followUps = join(captureDir, 'src', d.followUps);

/** The archive of the kept data, and the session `generate` made (written by generate, read by record). */
export const archive = join(captureDir, 'data', d.data, 'home.tar.gz');
export const sessionsFile = join(captureDir, 'data', d.data, 'sessions.json');

export const assets = join(siteDir, 'function', 'assets');
export const viewport = { width: 1280, height: 800 };

/** The name on a person's comments in the clips (owner's request, 2026-12-03: "anonymize my name from the recorded clips"). The kept
 *  data's comments carry it too, and the product is given it for new ones (src/git-name/git). */
export const userName = 'You';
