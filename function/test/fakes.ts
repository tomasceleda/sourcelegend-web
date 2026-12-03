import { createHash } from 'node:crypto';
import { join } from 'node:path';
import type { Deps, Op, Row, Table } from '../src/deps.ts';
import { toReq } from '../src/http.ts';
import type { Req } from '../src/http.ts';
import { loadPages } from '../src/pages.ts';

// The real pages and assets, read once.
const pages = loadPages(join(import.meta.dirname, '../pages'), join(import.meta.dirname, '../assets'));

type Fakes = {
  sent: { to: string; subject: string; body: string }[];
  recorded: { kind: string; props: Record<string, string> }[];
  reported: { name: string; params: Record<string, string> }[];
  blobs: Map<string, string>;
};

export function fakeDeps(over: Partial<Deps> = {}): Deps & Fakes {
  const sent: Fakes['sent'] = [];
  const recorded: Fakes['recorded'] = [];
  const reported: Fakes['reported'] = [];
  const blobs = new Map<string, string>();
  let tokens = 0;
  return {
    config: { base: 'https://site.test', support: 'support@example.com', providers: ['github', 'google', 'aad'], mailPerHour: 20 },
    files: {
      async text(name) {
        return blobs.get(name) ?? null;
      },
      async signed(name) {
        return blobs.has(name) ? `https://blob.test/${name}?sig=1` : null;
      },
    },
    events: {
      async record(kind, props) {
        recorded.push({ kind, props });
      },
    },
    analytics: {
      async send(name, params) {
        reported.push({ name, params });
      },
    },
    people: memoryTable(),
    pending: memoryTable(),
    mail: {
      async send(to, subject, body) {
        sent.push({ to, subject, body });
      },
    },
    pages,
    async githubEmail() {
      return null;
    },
    now: () => new Date('2026-11-21T10:00:00Z'),
    // 32 hex characters, different on every call and the same from run to run.
    token: () => createHash('sha256').update(String(++tokens)).digest('hex').slice(0, 32),
    ...over,
    sent,
    recorded,
    reported,
    blobs,
  };
}

export function memoryTable(): Table {
  let rows = new Map<string, Row>();
  let etags = 0;
  const copy = (row: Row): Row => structuredClone(row);
  const stored = (row: Row): Row => ({ ...copy(row), etag: `e${++etags}` });

  return {
    async get(key) {
      const row = rows.get(key);
      return row ? copy(row) : null;
    },
    async list(prefix) {
      return [...rows.values()]
        .filter((row) => row.key.startsWith(prefix))
        .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
        .map(copy);
    },
    async commit(ops: Op[]) {
      const next = new Map(rows);
      for (const op of ops) {
        if ('put' in op) {
          if (next.has(op.put.key)) return false;
          next.set(op.put.key, stored(op.put));
        } else if ('set' in op) {
          const current = next.get(op.set.key);
          if (!current) return false;
          if (op.set.etag !== undefined && op.set.etag !== current.etag) return false;
          next.set(op.set.key, stored(op.set));
        } else {
          if (!next.delete(op.del)) return false;
        }
      }
      rows = next;
      return true;
    },
  };
}

// A table's error as the Azure SDK makes it: its message and its request name the row, whose key can hold an email.
export function serviceError(key: string): Error {
  return Object.assign(new Error(`The row ${key} could not be read`), {
    name: 'RestError',
    statusCode: 500,
    code: 'InternalError',
    request: { url: `https://account.table.core.windows.net/people(PartitionKey='r',RowKey='${key}')` },
  });
}

export function get(path: string, headers: Record<string, string> = {}): Req {
  return toReq('GET', path, headers, '');
}

export function post(path: string, form: Record<string, string>, headers: Record<string, string> = {}): Req {
  const all = { 'content-type': 'application/x-www-form-urlencoded', ...headers };
  return toReq('POST', path, all, new URLSearchParams(form).toString());
}
