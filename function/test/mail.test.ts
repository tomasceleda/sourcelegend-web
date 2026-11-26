import { test } from 'node:test';
import assert from 'node:assert/strict';
import { azureMail } from '../src/azure/mail.ts';

type Answer = { status: number; body: object; headers?: Record<string, string> };
type Sent = { method: string; url: string; abortSignal?: AbortSignal };

function headers(values: Record<string, string>) {
  const map = new Map(Object.entries(values).map(([k, v]) => [k.toLowerCase(), v]));
  return {
    get: (name: string) => map.get(name.toLowerCase()),
    has: (name: string) => map.has(name.toLowerCase()),
    set: (name: string, value: string | number | boolean) => void map.set(name.toLowerCase(), String(value)),
    delete: (name: string) => void map.delete(name.toLowerCase()),
    toJSON: () => Object.fromEntries(map),
    [Symbol.iterator]: () => map.entries(),
  };
}

// The service, answering in turn; a request whose signal is already aborted is refused unsent, as Node's client does.
function service(...answers: Answer[]) {
  const sent: Sent[] = [];
  const httpClient = {
    async sendRequest(request: Sent) {
      if (request.abortSignal?.aborted) throw Object.assign(new Error('The operation was aborted.'), { name: 'AbortError' });
      sent.push({ method: request.method, url: request.url });
      const answer = answers.shift() ?? { status: 200, body: { id: 'op1', status: 'Running' } };
      return { request, status: answer.status, headers: headers({ 'content-type': 'application/json', ...answer.headers }), bodyAsText: JSON.stringify(answer.body) };
    },
  };
  const credential = { getToken: async () => ({ token: 't', expiresOnTimestamp: Date.now() + 3_600_000 }) };
  // @ts-expect-error a fake that answers only what the email client asks
  const mail = azureMail(credential, 'https://mail.test', 'DoNotReply@example.com', { httpClient, retryOptions: { maxRetries: 0 } });
  return { mail, sent };
}

const ACCEPTED: Answer = {
  status: 202,
  body: { id: 'op1', status: 'Running' },
  headers: { 'operation-location': 'https://mail.test/emails/operations/op1?api-version=2025-09-01', 'retry-after': '1' },
};

test('a send accepted with 202 is done, with no status check after it', async () => {
  const { mail, sent } = service(ACCEPTED);
  await mail.send('jan@example.com', 'Confirm', 'Body');
  await new Promise((resolve) => setTimeout(resolve, 1500));
  assert.deepEqual(sent.map((r) => `${r.method} ${new URL(r.url).pathname}`), ['POST /emails:send']);
});

test('a refused send fails with the status and code only, never the address', async () => {
  const { mail } = service({ status: 400, body: { error: { code: 'InvalidRecipient', message: 'jan@example.com is not valid' } }, headers: { 'x-ms-error-code': 'InvalidRecipient' } });
  await assert.rejects(mail.send('jan@example.com', 'Confirm', 'Body'), (err: Error) => {
    assert.equal(err.message, 'mail: the send failed (status 400, code InvalidRecipient)');
    return !err.message.includes('jan@example.com');
  });
});
