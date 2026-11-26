import { record } from './deps.ts';
import type { Deps } from './deps.ts';
import { notFound, redirect, text } from './http.ts';
import type { Req, Res } from './http.ts';

const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

export async function install(req: Req, deps: Deps): Promise<Res> {
  const to = await deps.files.signed('install.sh');
  if (!to) return notFound();
  await record(deps, 'install', req);
  return redirect(to);
}

export async function versionFile(req: Req, deps: Deps, channel: 'latest' | 'early'): Promise<Res> {
  const body = await deps.files.text(`${channel}.json`);
  if (body === null) return notFound();
  await record(deps, 'check', req, { channel });
  const res = text(200, body, 'application/json');
  res.headers['cache-control'] = 'no-store';
  return res;
}

export async function download(req: Req, deps: Deps, file: string): Promise<Res> {
  if (!FILE_NAME.test(file)) return notFound();
  const to = await deps.files.signed(file);
  if (!to) return notFound();
  await record(deps, 'download', req, { file });
  return redirect(to);
}
