// Header names lowercased; path decoded once, always starting with '/'.
export interface Req { method: string; path: string; query: URLSearchParams; headers: Record<string, string>; body: string }
export interface Res { status: number; headers: Record<string, string>; body: string | Uint8Array }

// A request as the host hands it over: `url` is a path or an absolute address, whose host is ignored.
export function toReq(method: string, url: string, headers: Record<string, string | string[] | undefined>, body: string): Req {
  const parsed = !url.startsWith('/') && URL.canParse(url) ? new URL(url) : new URL(`http://host/${url.replace(/^\//, '')}`);
  let path = parsed.pathname;
  try {
    path = decodeURIComponent(path);
  } catch {
    // a malformed escape stays as it came
  }
  const lowered: Record<string, string> = {};
  for (const [name, value] of Object.entries(headers)) {
    if (value === undefined) continue;
    const key = name.toLowerCase();
    const joined = Array.isArray(value) ? value.join(', ') : value;
    lowered[key] = Object.hasOwn(lowered, key) ? `${lowered[key]}, ${joined}` : joined;
  }
  return { method: method.toUpperCase(), path, query: parsed.searchParams, headers: lowered, body };
}

const SECURITY_HEADERS = {
  // Google Tag Manager and Google Analytics, which the page script loads only after the visitor accepts them in the cookie
  // bar (user decision, 2026-12-02); everything else comes from the site itself.
  'content-security-policy': [
    "default-src 'self'",
    "script-src 'self' https://www.googletagmanager.com",
    "img-src 'self' https://*.google-analytics.com https://*.googletagmanager.com",
    "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
  ].join('; '),
  'x-content-type-options': 'nosniff',
  // Not no-referrer: under it a browser posts the email form with `Origin: null`, which the form refuses.
  'referrer-policy': 'same-origin',
};

export function text(status: number, body: string, type = 'text/plain; charset=utf-8'): Res {
  return { status, headers: { 'content-type': type }, body };
}

export function html(status: number, body: string): Res {
  return { status, headers: { 'content-type': 'text/html; charset=utf-8', ...SECURITY_HEADERS }, body };
}

export function redirect(to: string): Res {
  return { status: 302, headers: { location: to, 'cache-control': 'no-store' }, body: '' };
}

export function notFound(): Res {
  return text(404, 'Nothing here. Check the address, or start again from the home page.');
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ENTITIES[c]!);
}
