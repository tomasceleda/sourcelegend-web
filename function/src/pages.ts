import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { record } from './deps.ts';
import type { Deps } from './deps.ts';
import { esc, html, notFound } from './http.ts';
import type { Req, Res } from './http.ts';
import { registerBlock } from './register-block.ts';
import type { RegisterState } from './register-block.ts';

type Assets = Map<string, { type: string; data: Uint8Array }>;
// `missing`: the clips and stills the bodies name that the assets lack, sorted, each once.
export interface Pages { frame: string; bodies: Map<string, { title: string; html: string }>; assets: Assets; missing: string[] }

const PAGE_NAME = /^[a-z0-9-]+$/;
const ASSET_NAME = /^[a-z0-9][a-z0-9._-]*$/;
// Names taken by the contract, the registration and the Functions host; the others (install.sh, .auth, …) aren't page names.
const RESERVED = new Set(['d', 'api', 'assets', 'admin', 'runtime']);
const ASSET_TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.gif': 'image/gif',
  '.woff2': 'font/woff2',
};
const TITLE = /^<!--\s*title:\s*(.*?)\s*-->\r?\n?/;
const NAV = /<!-- nav -->([\s\S]*?)<!-- \/nav -->\r?\n?/;
const NAV_LINK = /<a\b[^>]*\bdata-page="([^"]*)"[^>]*>[\s\S]*?<\/a>[ \t]*\r?\n?/g;
// <!-- clip: <name> | <alt> -->, <!-- clip: <name> | <alt> | eager -->, <!-- still: <name> | <alt> -->, each on one line.
const MARKER = /<!--\s*(clip|still):([^\n]*?)-->/g;
const LEFT_MARKER = /<!--\s*(clip|still)[^\n]*/;
const MEDIA_NAME = /^[a-z0-9-]+$/;

// Reads the frame, every body (<name>.html, not starting with _) and every asset of a known type, once, at start.
export function loadPages(pagesDir: string, assetsDir: string): Pages {
  const frame = readFileSync(join(pagesDir, '_frame.html'), 'utf8');
  const assets: Assets = new Map();
  for (const file of readdirSync(assetsDir).sort()) {
    const type = ASSET_TYPES[extname(file)];
    if (!type || !ASSET_NAME.test(file)) continue;
    assets.set(file, { type, data: new Uint8Array(readFileSync(join(assetsDir, file))) });
  }
  const bodies = new Map<string, { title: string; html: string }>();
  const missing = new Set<string>();
  for (const file of readdirSync(pagesDir).sort()) {
    const name = file.slice(0, -'.html'.length);
    if (!file.endsWith('.html') || !PAGE_NAME.test(name)) continue;
    const source = readFileSync(join(pagesDir, file), 'utf8');
    const title = TITLE.exec(source);
    if (!title) throw new Error(`${file} must start with <!-- title: … -->`);
    bodies.set(name, { title: title[1]!, html: media(file, source.slice(title[0].length), assets, missing) });
  }
  return { frame, bodies, assets, missing: [...missing].sort() };
}

// Replaces each clip and still marker with its picture, or with a placeholder (and a line in `missing`) when not recorded.
// A marker that can't be read stops the load, so it is never served as a comment that hides a missing clip; so does a
// marker with `{{` in it, which renderPage would later fill in as a placeholder.
function media(file: string, html: string, assets: Assets, missing: Set<string>): string {
  const out = html.replace(MARKER, (marker, kind: 'clip' | 'still', inner: string) => {
    const [name = '', alt = '', option, ...rest] = inner.split('|').map((part) => part.trim());
    const eager = option === 'eager' && kind === 'clip';
    if (!MEDIA_NAME.test(name) || !alt || (option !== undefined && !eager) || rest.length || inner.includes('{{')) {
      throw new Error(`${file}: bad ${kind} marker "${marker}"`);
    }
    const label = esc(alt);
    const wanted = kind === 'clip' ? `clip-${name}.gif` : `still-${name}.png`;
    if (!assets.has(wanted)) {
      missing.add(wanted);
      return kind === 'clip'
        ? `<div class="clip clip-missing" role="img" aria-label="${label}">Clip to come</div>`
        : `<div class="still still-missing" role="img" aria-label="${label}">Image to come</div>`;
    }
    const src = esc(`/assets/${wanted}`);
    if (kind === 'still') return `<img class="still" src="${src}" alt="${label}" width="1280" height="800" loading="lazy">`;
    const still = `clip-${name}.png`;
    const source = assets.has(still) ? `<source media="(prefers-reduced-motion: reduce)" srcset="${esc(`/assets/${still}`)}">` : '';
    const loading = eager ? '' : ' loading="lazy"';
    return `<a class="clip" href="${src}"><picture>${source}<img src="${src}" alt="${label}" width="1280" height="800"${loading}></picture></a>`;
  });
  const left = LEFT_MARKER.exec(out);
  if (left) throw new Error(`${file}: bad ${left[1]} marker "${left[0]}"`);
  return out;
}

// A body inside the frame. {{base}} and {{support}} are filled in escaped; `fill` holds HTML the caller has escaped.
export function renderPage(deps: Deps, name: string, fill: Record<string, string> = {}): string | null {
  const page = deps.pages.bodies.get(name);
  if (!page) return null;
  const { base, support } = deps.config;
  const body = fillIn(page.html, { base: esc(base), support: esc(support), ...fill });
  const frame = deps.pages.frame.replace(NAV, (_, links: string) => navigation(deps.pages, name, links));
  return fillIn(frame, { title: esc(page.title), body, support: esc(support) });
}

// One pass, so a filled-in value is never searched for placeholders itself.
function fillIn(template: string, values: Record<string, string>): string {
  return template.replace(/\{\{([a-z]+)\}\}/g, (all, key: string) => values[key] ?? all);
}

// Keeps the links to pages that exist and every link without data-page, and drops the whole navigation when no link is left.
function navigation(pages: Pages, current: string, links: string): string {
  const nav = links.replace(NAV_LINK, (link, name: string) => {
    if (!pages.bodies.has(name)) return '';
    return name === current ? link.replace('<a ', '<a aria-current="page" ') : link;
  });
  return /<a\b/.test(nav) ? nav : '';
}

export function homePage(deps: Deps, state: RegisterState, status = 200): Res {
  const page = renderPage(deps, 'home', { register: registerBlock(deps.config, state) });
  return page === null ? notFound() : html(status, page);
}

// The page at a path: home at / only, another page at /<name> when it has a body.
export function pageAt(pages: Pages, path: string): string | null {
  if (path === '/') return pages.bodies.has('home') ? 'home' : null;
  const name = path.slice(1);
  if (!PAGE_NAME.test(name) || name === 'home' || RESERVED.has(name) || !pages.bodies.has(name)) return null;
  return name;
}

// A page view records the page's name only: nothing from the query.
export async function page(req: Req, deps: Deps, name: string): Promise<Res> {
  const res = name === 'home' ? homePage(deps, { kind: 'anonymous' }) : pageRes(deps, name);
  if (res.status === 200) await record(deps, 'page', { ...req, query: new URLSearchParams() }, { page: name });
  return res;
}

function pageRes(deps: Deps, name: string): Res {
  const page = renderPage(deps, name);
  return page === null ? notFound() : html(200, page);
}

export function asset(deps: Deps, file: string): Res {
  const found = ASSET_NAME.test(file) ? deps.pages.assets.get(file) : undefined;
  if (!found) return notFound();
  return {
    status: 200,
    headers: { 'content-type': found.type, 'cache-control': 'public, max-age=3600', 'x-content-type-options': 'nosniff' },
    body: found.data,
  };
}
