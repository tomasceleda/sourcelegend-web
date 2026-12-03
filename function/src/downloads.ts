import { queryValues, record, report } from './deps.ts';
import type { Deps } from './deps.ts';
import { notFound, redirect, text } from './http.ts';
import type { Req, Res } from './http.ts';

const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const PACKAGE = /^sourcelegend-(.+)\.tar\.gz$/;

export async function install(req: Req, deps: Deps): Promise<Res> {
  const to = await deps.files.signed('install.sh');
  if (!to) return notFound();
  await record(deps, 'install', req);
  return redirect(to);
}

export async function versionFile(req: Req, deps: Deps, channel: 'latest' | 'early'): Promise<Res> {
  const body = await deps.files.text(`${channel}.json`);
  if (body === null) return notFound();
  const { v, os } = queryValues(req);
  // A check without v is the install script's; an installed app's daily check and `sourcelegend update` send their version.
  await Promise.all([record(deps, 'check', req, { channel }), v ? report(deps, 'sourcelegend_check', defined({ version: v, os, channel })) : null]);
  const res = text(200, body, 'application/json');
  res.headers['cache-control'] = 'no-store';
  return res;
}

export async function download(req: Req, deps: Deps, file: string): Promise<Res> {
  if (!FILE_NAME.test(file)) return notFound();
  const to = await deps.files.signed(file);
  if (!to) return notFound();
  await Promise.all([record(deps, 'download', req, { file }), reportDownload(req, deps, file)]);
  return redirect(to);
}

// The install script downloads with v set to the package's own version; `sourcelegend update` with the version it replaces.
// Google Analytics gets the versions, the system and the store: never the installation id or the tag (user decision,
// 2026-12-02).
function reportDownload(req: Req, deps: Deps, file: string): Promise<void> | null {
  const version = PACKAGE.exec(file)?.[1];
  if (!version) return null;
  const { v, os, src } = queryValues(req);
  if (!v || v === version) return report(deps, 'sourcelegend_install', defined({ version, os, store: src }));
  return report(deps, 'sourcelegend_update', defined({ version, from_version: v, os, store: src }));
}

function defined(params: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(Object.entries(params).filter((entry): entry is [string, string] => entry[1] !== undefined));
}
