// Header names lowercased; path decoded once, always starting with '/'.
export interface Req { method: string; path: string; query: URLSearchParams; headers: Record<string, string>; body: string }
export interface Res { status: number; headers: Record<string, string>; body: string | Uint8Array }

const SECURITY_HEADERS = {
  'content-security-policy': "default-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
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
