import { EmailClient } from '@azure/communication-email';
import type { TokenCredential } from '@azure/identity';
import type { Mail } from '../deps.ts';

const WAIT_MS = 10_000;

// One plain-text mail from the sender address, waiting until the service has taken it on, 10 seconds at most.
// An error names the service's status and code only, never the recipient: the caller logs it.
export function azureMail(credential: TokenCredential, endpoint: string, sender: string): Mail {
  const client = new EmailClient(endpoint, credential);
  return {
    async send(to, subject, body) {
      let status: string;
      const abortSignal = AbortSignal.timeout(WAIT_MS);
      try {
        const message = { senderAddress: sender, content: { subject, plainText: body }, recipients: { to: [{ address: to }] } };
        status = (await (await client.beginSend(message, { abortSignal })).pollUntilDone({ abortSignal })).status;
      } catch (err) {
        if (abortSignal.aborted) throw new Error(`mail: the send was not taken on within ${WAIT_MS} ms`);
        const { statusCode, code } = err as { statusCode?: number; code?: string };
        throw new Error(`mail: the send failed (status ${statusCode ?? 'none'}, code ${code ?? 'none'})`);
      }
      if (status !== 'Succeeded') throw new Error(`mail: the send ended ${status}`);
    },
  };
}
