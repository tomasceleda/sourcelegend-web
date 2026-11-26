import { EmailClient } from '@azure/communication-email';
import type { TokenCredential } from '@azure/identity';
import type { Mail } from '../deps.ts';

// One plain-text mail from the sender address, waiting until the service has taken it on. An error names the
// service's status and code only, never the recipient: the caller logs it.
export function azureMail(credential: TokenCredential, endpoint: string, sender: string): Mail {
  const client = new EmailClient(endpoint, credential);
  return {
    async send(to, subject, body) {
      let status: string;
      try {
        const poller = await client.beginSend({ senderAddress: sender, content: { subject, plainText: body }, recipients: { to: [{ address: to }] } });
        status = (await poller.pollUntilDone()).status;
      } catch (err) {
        const { statusCode, code } = err as { statusCode?: number; code?: string };
        throw new Error(`mail: the send failed (status ${statusCode ?? 'none'}, code ${code ?? 'none'})`);
      }
      if (status !== 'Succeeded') throw new Error(`mail: the send ended ${status}`);
    },
  };
}
