// Makes the working folder: the demo repository at the pull request's two commits, and the product's home. Idempotent.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { demo, home, repo, work } from './config.ts';

const git = (...args: string[]) => execFileSync('git', ['-C', repo, '-c', 'advice.detachedHead=false', ...args],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

export function setup() {
  mkdirSync(home, { recursive: true });
  if (!existsSync(repo)) {
    mkdirSync(repo, { recursive: true });
    git('init', '--quiet', '--initial-branch=main');
    git('fetch', '--quiet', '--depth=2', demo.url, demo.head);
    git('branch', '--force', 'main', demo.base);
    git('checkout', '--quiet', '-b', demo.branch, demo.head);
  }
  const head = git('rev-parse', 'HEAD'), base = git('rev-parse', 'main'), branch = git('branch', '--show-current');
  if (head !== demo.head || base !== demo.base || branch !== demo.branch || git('status', '--porcelain') !== '')
    throw new Error(`${repo} is not the pinned demo (HEAD ${head} on ${branch}, main ${base}, or edits): remove it and run setup again`);
  console.log(`demo repository ready: ${repo} (${demo.branch} over main), home ${home}`);
}

/** The product refuses a home inside a work tree; check the working folder before anything goes there. */
export function checkWorkOutsideGit() {
  mkdirSync(work, { recursive: true });
  try { execFileSync('git', ['-C', work, 'rev-parse', '--git-dir'], { stdio: 'pipe' }); }
  catch { return; }
  throw new Error(`${work} is inside a git work tree; the product would refuse it`);
}

if (import.meta.main) { checkWorkOutsideGit(); setup(); }
