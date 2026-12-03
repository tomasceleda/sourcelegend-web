import type { Req } from './http.ts';
import type { Pages } from './pages.ts';

export type Provider = 'github' | 'google' | 'aad';
export interface Config { base: string; support: string; providers: Provider[]; mailPerHour: number }

// null: no such file
export interface Files { text(name: string): Promise<string | null>; signed(name: string): Promise<string | null> }
export interface Events { record(kind: string, props: Record<string, string>): Promise<void> }
// Google Analytics' Measurement Protocol; a no-op when its API secret isn't set.
export interface Analytics { send(name: string, params: Record<string, string>): Promise<void> }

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
  analytics: Analytics;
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

// The contract's query values, cleaned; a key without a value is left out.
export function queryValues(req: Req): Record<string, string> {
  const values: Record<string, string> = {};
  for (const key of QUERY_KEYS) {
    const value = clean(req.query.get(key) ?? '');
    if (value) values[key] = value;
  }
  return values;
}

// Records an event with the contract's query values.
export function record(deps: Deps, kind: string, req: Req, extra: Record<string, string> = {}): Promise<void> {
  return bounded(`event ${kind} not recorded:`, () => deps.events.record(kind, { ...queryValues(req), ...extra }));
}

// Reports an event to Google Analytics. Its params are the caller's choice and never hold the installation id or the tag.
export function report(deps: Deps, name: string, params: Record<string, string>): Promise<void> {
  return bounded(`event ${name} not reported:`, () => deps.analytics.send(name, params));
}

// An answer never waits on a sink for more than 2 seconds, and never fails because of it.
async function bounded(failed: string, send: () => Promise<void>): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`no answer within ${RECORD_WAIT_MS} ms`)), RECORD_WAIT_MS);
  });
  try {
    await Promise.race([send(), timeout]);
  } catch (err) {
    console.error(failed, err);
  } finally {
    clearTimeout(timer);
  }
}
