import { EmailClient } from '@azure/communication-email';
import type { EmailClientOptions } from '@azure/communication-email';
import type { TokenCredential } from '@azure/identity';
import type { Mail } from '../deps.ts';

const WAIT_MS = 10_000;

// One plain-text mail from the sender address, done once the service has accepted it (202), 10 seconds at most.
// beginSend follows the send with one status check, and the Azure-managed domain allows only a few an hour: the
// 202 aborts the call's own signal, so that check never goes out, and nothing polls afterwards.
// An error names the service's status and code only, never the recipient: the caller logs it.
// `options` lets a test hand in its own HTTP client.
export function azureMail(credential: TokenCredential, endpoint: string, sender: string, options: EmailClientOptions = {}): Mail {
  const client = new EmailClient(endpoint, credential, options);
  return {
    async send(to, subject, body) {
      const accepted = new AbortController();
      const timeout = AbortSignal.timeout(WAIT_MS);
      const message = { senderAddress: sender, content: { subject, plainText: body }, recipients: { to: [{ address: to }] } };
      try {
        await client.beginSend(message, {
          abortSignal: AbortSignal.any([accepted.signal, timeout]),
          onResponse: (response) => {
            if (response.request.method === 'POST' && response.status === 202) accepted.abort();
          },
        });
      } catch (err) {
        if (accepted.signal.aborted) return;
        if (timeout.aborted) throw new Error(`mail: the send was not accepted within ${WAIT_MS} ms`);
        const { statusCode, code } = err as { statusCode?: number; code?: string };
        throw new Error(`mail: the send failed (status ${statusCode ?? 'none'}, code ${code ?? 'none'})`);
      }
    },
  };
}
