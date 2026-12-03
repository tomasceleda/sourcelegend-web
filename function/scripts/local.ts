// The site on this machine, without Azure: node function/scripts/local.ts --dir <folder> [--port <n>]
// [--as <provider>:<id>[:<email>]] [--providers github,google,aad]. Prints its address, then one JSON line per event and mail.
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import type { Config, Deps, Provider } from '../src/deps.ts';
import { redirect, text, toReq } from '../src/http.ts';
import type { Req, Res } from '../src/http.ts';
import { loadPages } from '../src/pages.ts';
import { route } from '../src/router.ts';
import { memoryTable } from '../test/fakes.ts';

const PROVIDERS: Provider[] = ['github', 'google', 'aad'];
const FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const XML = 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/';
const GITHUB_TOKEN = 'x-ms-token-github-access-token';

interface As { provider: Provider; id: string; email: string | null }

function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

function readArgs() {
  const usage = 'Usage: node function/scripts/local.ts --dir <folder> [--port <n>] [--as <provider>:<id>[:<email>]] [--providers github,google,aad]';
  let values;
  try {
    ({ values } = parseArgs({
      options: {
        dir: { type: 'string' },
        port: { type: 'string', default: '0' },
        as: { type: 'string' },
        providers: { type: 'string', default: PROVIDERS.join(',') },
      },
    }));
  } catch (err) {
    fail(`${(err as Error).message}\n${usage}`);
  }
  if (!values.dir || !existsSync(values.dir) || !statSync(values.dir).isDirectory()) fail(`--dir must name the folder a release uploads.\n${usage}`);
  const port = Number(values.port);
  if (!Number.isInteger(port) || port < 0 || port > 65535) fail(`--port must be a number from 0 to 65535; 0 takes any free port.\n${usage}`);
  const providers = values.providers.split(',').filter(Boolean);
  const unknown = providers.find((p) => !(PROVIDERS as string[]).includes(p));
  if (unknown) fail(`--providers: ${unknown} isn't one of ${PROVIDERS.join(', ')}.`);
  return { dir: resolve(values.dir), port, as: values.as === undefined ? null : readAs(values.as, usage), providers: providers as Provider[] };
}

function readAs(value: string, usage: string): As {
  const [provider = '', id = '', ...rest] = value.split(':');
  const email = rest.join(':');
  if (!(PROVIDERS as string[]).includes(provider) || !id) {
    fail(`--as takes <provider>:<id>[:<email>], the provider one of ${PROVIDERS.join(', ')}.\n${usage}`);
  }
  return { provider: provider as Provider, id, email: email || null };
}

// What App Service Authentication would add for this person; the email counts as verified by each provider's rule.
function signInHeaders(as: As): Record<string, string> {
  const claims = [{ typ: `${XML}nameidentifier`, val: as.id }];
  const headers: Record<string, string> = {};
  if (as.email && as.provider === 'github') headers[GITHUB_TOKEN] = 'local';
  if (as.email && as.provider === 'google') claims.push({ typ: 'email', val: as.email }, { typ: 'email_verified', val: 'true' });
  if (as.email && as.provider === 'aad') claims.push({ typ: 'email', val: as.email }, { typ: 'xms_edov', val: 'true' });
  headers['x-ms-client-principal'] = Buffer.from(JSON.stringify({ auth_typ: as.provider, claims })).toString('base64');
  return headers;
}

// A plain file of the release folder, by a name with no path in it.
function fileIn(dir: string, name: string): string | null {
  const path = join(dir, name);
  return FILE_NAME.test(name) && existsSync(path) && statSync(path).isFile() ? path : null;
}

function print(line: object): void {
  process.stdout.write(`${JSON.stringify(line)}\n`);
}

function makeDeps(base: string, dir: string, as: As | null, providers: Provider[]): Deps {
  const config: Config = { base, support: 'support@example.com', providers, mailPerHour: 10 };
  const fn = join(import.meta.dirname, '..');
  return {
    config,
    files: {
      async text(name) {
        const path = fileIn(dir, name);
        return path ? readFileSync(path, 'utf8') : null;
      },
      async signed(name) {
        return fileIn(dir, name) ? `${base}/_blob/${encodeURIComponent(name)}?sig=local` : null;
      },
    },
    events: {
      async record(event, props) {
        print({ event, props });
      },
    },
    analytics: {
      async send(name, params) {
        print({ analytics: { name, params } });
      },
    },
    people: memoryTable(),
    pending: memoryTable(),
    mail: {
      async send(to, subject, body) {
        print({ mail: { to, subject, body } });
      },
    },
    pages: loadPages(join(fn, 'pages'), join(fn, 'assets')),
    async githubEmail() {
      return as?.provider === 'github' ? as.email : null;
    },
    now: () => new Date(),
    token: () => randomBytes(16).toString('hex'),
  };
}

// A relative address on this site, or home.
function sameSite(target: string | null): string {
  return target && target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/\\') ? target : '/';
}

// What the runner answers itself: the blob addresses and Azure's sign-in. null: the site's router answers.
function own(req: Req, dir: string, as: As | null): Res | null {
  if (req.path.startsWith('/_blob/')) {
    if (req.query.get('sig') !== 'local') return text(403, 'This blob address needs its signature. Take it from the redirect.');
    const path = fileIn(dir, req.path.slice('/_blob/'.length));
    if (!path) return text(404, 'No such file in the release folder.');
    return { status: 200, headers: { 'content-type': 'application/octet-stream' }, body: new Uint8Array(readFileSync(path)) };
  }
  if (req.path === '/.auth' || req.path.startsWith('/.auth/')) {
    const provider = req.path.startsWith('/.auth/login/') ? req.path.slice('/.auth/login/'.length) : null;
    if (!as || provider === null || !(PROVIDERS as string[]).includes(provider)) {
      return text(404, 'Nothing here. Start the runner with --as <provider>:<id>[:<email>] to sign in.');
    }
    if (provider !== as.provider) {
      return text(404, `This runner signs in with ${as.provider} only. Start it with --as ${provider}:<id>[:<email>] to sign in with ${provider}.`);
    }
    return redirect(sameSite(req.query.get('post_login_redirect_uri')));
  }
  return null;
}

async function handle(incoming: IncomingMessage, out: ServerResponse, deps: Deps, dir: string, as: As | null): Promise<void> {
  const chunks: Buffer[] = [];
  for await (const chunk of incoming) chunks.push(chunk as Buffer);
  const req = toReq(incoming.method ?? 'GET', incoming.url ?? '/', incoming.headers, Buffer.concat(chunks).toString('utf8'));
  // Azure drops these from the client and sets them itself.
  for (const name of Object.keys(req.headers)) {
    if (name.startsWith('x-ms-client-principal') || name.startsWith('x-ms-token-')) delete req.headers[name];
  }
  if (as && req.path.startsWith('/api/')) Object.assign(req.headers, signInHeaders(as));

  let res: Res;
  try {
    res = own(req, dir, as) ?? (await route(req, deps));
  } catch (err) {
    console.error('route failed:', err);
    res = text(500, 'Something went wrong. Try again in a few minutes.');
  }
  // Locally nothing is kept by the browser, so a clip recorded again shows on the next reload.
  out.writeHead(res.status, { ...res.headers, 'cache-control': 'no-store' });
  out.end(req.method === 'HEAD' ? undefined : res.body);
}

const args = readArgs();
const server = createServer();
server.listen(args.port, '127.0.0.1');
await once(server, 'listening').catch((err: Error) =>
  fail(`Can't listen on 127.0.0.1:${args.port}: ${err.message}. Pick another --port, or 0 for any free one.`),
);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const deps = makeDeps(base, args.dir, args.as, args.providers);
server.on('request', (incoming, out) => {
  handle(incoming, out, deps, args.dir, args.as).catch((err) => {
    console.error('request failed:', err);
    if (!out.headersSent) out.writeHead(500);
    out.end();
  });
});
console.log(base);
