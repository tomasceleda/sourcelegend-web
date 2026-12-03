// The Azure entry: the catch-all HTTP function `site` and the daily timer `sweep`.
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { app } from '@azure/functions';
import type { HttpRequest, HttpResponseInit } from '@azure/functions';
import { DefaultAzureCredential } from '@azure/identity';
import { azureEvents } from './azure/events.ts';
import { azureFiles } from './azure/files.ts';
import { measurementProtocol, noAnalytics } from './azure/ga.ts';
import { githubEmail } from './azure/github.ts';
import { azureMail } from './azure/mail.ts';
import { azureTable } from './azure/table.ts';
import { readConfig } from './config.ts';
import { failure } from './deps.ts';
import type { Deps } from './deps.ts';
import { sweepPending } from './email.ts';
import { text, toReq } from './http.ts';
import { loadPages } from './pages.ts';
import { route } from './router.ts';

// The folder holding host.json, pages/ and assets/: two up from dist/src/index.js in the package, one up from src/.
const here = import.meta.dirname;
export const ROOT = [join(here, '..'), join(here, '../..')].find((dir) => existsSync(join(dir, 'host.json'))) ?? join(here, '../..');

export function buildDeps(env: Record<string, string | undefined>): Deps {
  const { base, support, providers, mailPerHour, account, container, mailEndpoint, mailSender, insights, ga } = readConfig(env);
  const credential = new DefaultAzureCredential();
  return {
    config: { base, support, providers, mailPerHour },
    files: azureFiles(credential, account, container),
    events: azureEvents(insights),
    analytics: ga ? measurementProtocol(ga.measurementId, ga.apiSecret) : noAnalytics,
    people: azureTable(credential, account, 'people'),
    pending: azureTable(credential, account, 'pending'),
    mail: azureMail(credential, mailEndpoint, mailSender),
    pages: loadPages(join(ROOT, 'pages'), join(ROOT, 'assets')),
    githubEmail,
    now: () => new Date(),
    token: () => randomBytes(16).toString('hex'),
  };
}

// Built on the first call and kept for the life of the process; a failed build is tried again on the next.
let built: Deps | null = null;
const deps = (): Deps => (built ??= buildDeps(process.env));

// An Azure service's error is logged as its status and code only: its message and its request can name a row keyed by
// an email. Any other error is logged whole, so that a missing setting is named.
const fromAzure = (err: unknown) => typeof err === 'object' && err !== null && ('statusCode' in err || 'request' in err);

// A request through the router; an exception, the settings' included, is logged and answered with a plain 500.
export async function answer(request: HttpRequest, getDeps: () => Deps, logError: (...args: unknown[]) => void): Promise<HttpResponseInit> {
  try {
    const req = toReq(request.method, request.url, Object.fromEntries(request.headers), await request.text());
    const res = await route(req, getDeps());
    return { status: res.status, headers: res.headers, body: req.method === 'HEAD' ? undefined : res.body };
  } catch (err) {
    if (fromAzure(err)) logError(`route failed (${failure(err)})`);
    else logError('route failed:', err);
    const res = text(500, 'Something went wrong. Try again in a few minutes.');
    return { status: res.status, headers: res.headers, body: res.body };
  }
}

// The daily sweep; its failure reaches the host's log, so an Azure error goes there as its status and code only.
export async function sweep(deps: Pick<Deps, 'pending' | 'now'>): Promise<number> {
  try {
    return await sweepPending(deps);
  } catch (err) {
    throw fromAzure(err) ? new Error(`sweep failed (${failure(err)})`) : err;
  }
}

app.http('site', {
  methods: ['GET', 'HEAD', 'POST'],
  authLevel: 'anonymous',
  route: '{*path}',
  handler: (request, context) => answer(request, deps, (...args) => context.error(...args)),
});

app.timer('sweep', {
  schedule: '0 30 3 * * *',
  handler: async (_timer, context) => {
    context.log(`sweep: ${await sweep(deps())} pending rows removed`);
  },
});
