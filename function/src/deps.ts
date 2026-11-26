import type { Req } from './http.ts';
import type { Pages } from './pages.ts';

export type Provider = 'github' | 'google' | 'aad';
export interface Config { base: string; support: string; providers: Provider[]; mailPerHour: number }

// null: no such file
export interface Files { text(name: string): Promise<string | null>; signed(name: string): Promise<string | null> }
export interface Events { record(kind: string, props: Record<string, string>): Promise<void> }

export interface Row { key: string; etag?: string; [field: string]: unknown }
// put: must not exist; set: replace, and the etag must match when the row carries one
export type Op = { put: Row } | { set: Row } | { del: string };
// commit: all or none; false on a conflict
export interface Table { get(key: string): Promise<Row | null>; list(prefix: string): Promise<Row[]>; commit(ops: Op[]): Promise<boolean> }

export interface Mail { send(to: string, subject: string, body: string): Promise<void> }

export interface Deps {
  config: Config;
  files: Files;
  events: Events;
  people: Table;
  pending: Table;
  mail: Mail;
  pages: Pages;
  githubEmail(token: string): Promise<string | null>;
  now(): Date;
  token(): string;
}

const QUERY_KEYS = ['v', 'id', 'ref', 'src', 'os'];
const RECORD_WAIT_MS = 2000;

function clean(value: string): string {
  return [...value.replace(/\p{Cc}/gu, '')].slice(0, 64).join('');
}

// A failure as its status and code only, never its message or the object: a table's error names the row it was
// asked for, and a row's key can hold an email.
export function failure(err: unknown): string {
  const { statusCode, code } = (typeof err === 'object' && err !== null ? err : {}) as { statusCode?: unknown; code?: unknown };
  return `status ${String(statusCode ?? 'none')}, code ${String(code ?? 'none')}`;
}

// Records an event with the contract's query values. An answer never waits on the sink for more than 2 seconds,
// and never fails because of it.
export async function record(deps: Deps, kind: string, req: Req, extra: Record<string, string> = {}): Promise<void> {
  const props: Record<string, string> = {};
  for (const key of QUERY_KEYS) {
    const value = clean(req.query.get(key) ?? '');
    if (value) props[key] = value;
  }
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no answer within ${RECORD_WAIT_MS} ms`)), RECORD_WAIT_MS);
  });
  try {
    await Promise.race([deps.events.record(kind, { ...props, ...extra }), timeout]);
  } catch (err) {
    console.error(`event ${kind} not recorded:`, err);
  } finally {
    clearTimeout(timer);
  }
}
