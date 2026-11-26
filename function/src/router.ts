import type { Deps } from './deps.ts';
import { download, install, versionFile } from './downloads.ts';
import { confirm, requestEmail } from './email.ts';
import { notFound, text } from './http.ts';
import type { Req, Res } from './http.ts';
import { asset, page, pageAt } from './pages.ts';
import { register } from './register.ts';

const CONTRACT_FILES = new Set(['/install.sh', '/latest.json', '/early.json']);

function notAllowed(): Res {
  const res = text(405, 'This address answers GET only.');
  res.headers['allow'] = 'GET, HEAD';
  return res;
}

function postOnly(): Res {
  const res = text(405, 'This address takes the form on the home page. Send it from there.');
  res.headers['allow'] = 'POST';
  return res;
}

// Matched in this order: the contract files, /d/<file>, /api/…, /assets/<file>, /, /<name>; anything else is 404.
export async function route(req: Req, deps: Deps): Promise<Res> {
  const isGet = req.method === 'GET' || req.method === 'HEAD';
  const path = req.path;

  if (CONTRACT_FILES.has(path) || path.startsWith('/d/')) {
    if (!isGet) return notAllowed();
    if (path === '/install.sh') return install(req, deps);
    if (path === '/latest.json') return versionFile(req, deps, 'latest');
    if (path === '/early.json') return versionFile(req, deps, 'early');
    return download(req, deps, path.slice('/d/'.length));
  }

  if (path === '/api/register') return isGet ? register(req, deps) : notAllowed();
  if (path === '/api/register/email') return req.method === 'POST' ? requestEmail(req, deps) : postOnly();
  if (path === '/api/confirm') return isGet ? confirm(req, deps) : notAllowed();
  if (path.startsWith('/api/')) return notFound();

  if (path.startsWith('/assets/')) return isGet ? asset(deps, path.slice('/assets/'.length)) : notAllowed();

  const name = pageAt(deps.pages, path);
  if (name) return isGet ? page(req, deps, name) : notAllowed();
  return notFound();
}
