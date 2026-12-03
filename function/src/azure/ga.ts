import { randomInt } from 'node:crypto';
import type { Analytics } from '../deps.ts';

// Google Analytics' Measurement Protocol, at its EU endpoint. Each event gets a client id of its own, made up on the spot,
// so Google can count events but never tie two of them to one installation (user decision, 2026-12-02).
const ENDPOINT = 'https://region1.google-analytics.com/mp/collect';

export function measurementProtocol(measurementId: string, apiSecret: string, fetch = globalThis.fetch): Analytics {
  const url = `${ENDPOINT}?${new URLSearchParams({ measurement_id: measurementId, api_secret: apiSecret })}`;
  return {
    async send(name, params) {
      const client_id = `${randomInt(1, 2 ** 31)}.${Math.floor(Date.now() / 1000)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ client_id, events: [{ name, params }] }),
      });
      // The status only: the address holds the API secret.
      if (!res.ok) throw new Error(`Google Analytics answered ${res.status}`);
    },
  };
}

export const noAnalytics: Analytics = { async send() {} };
