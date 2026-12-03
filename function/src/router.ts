import type { Deps } from './deps.ts';
import { download, install, versionFile } from './downloads.ts';
import { confirm, requestEmail } from './email.ts';
import { notFound, text } from './http.ts';
import type { Req, Res } from './http.ts';
import { asset, page, pageAt } from './pages.ts';
import { register } from './register.ts';

const CONTRACT_FILES = new Set(['/install.sh', '/latest.json', '/early.json']);

// Microsoft Entra's publisher-domain check reads this file to tie the sign-in app to the domain (owner's request,
// 2026-12-02). The id is the Entra app's Application (client) ID, which is public. Entra's docs name the `.json` address;
// its check also asks for the one without the extension, so both answer.
const MICROSOFT_ASSOCIATION = new Set(['/.well-known/microsoft-identity-association.json', '/.well-known/microsoft-identity-association']);
const MICROSOFT_APP_ID = 'a5578f00-e86a-4cbd-9525-5c071473e0ba';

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

// Matched in this order: the contract files, /d/<file>, Microsoft's association file, /api/…, /assets/<file>, /, /<name>;
// anything else is 404.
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

  if (MICROSOFT_ASSOCIATION.has(path)) {
    if (!isGet) return notAllowed();
    return text(200, JSON.stringify({ associatedApplications: [{ applicationId: MICROSOFT_APP_ID }] }, null, 2), 'application/json');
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
