import { TelemetryClient } from 'applicationinsights';
import type { Events } from '../deps.ts';

// Custom events in Application Insights, the kind as the event's name. A client of its own (no global providers),
// so it collects nothing else: the Functions host already logs the requests. Each event is flushed before the
// answer, since an instance may be frozen right after it.
export function azureEvents(connectionString: string): Events {
  const client = new TelemetryClient(connectionString, { useGlobalProviders: false });
  return {
    async record(kind, props) {
      client.trackEvent({ name: kind, properties: props });
      await client.flush();
    },
  };
}
