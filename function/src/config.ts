import type { Config, Provider } from './deps.ts';

export type AzureConfig = Config & {
  account: string;
  container: string;
  mailEndpoint: string;
  mailSender: string;
  insights: string;
  // Google Analytics' Measurement Protocol; null when GA_API_SECRET isn't set.
  ga: { measurementId: string; apiSecret: string } | null;
};

const PROVIDERS: Provider[] = ['github', 'google', 'aad'];

// The Function's settings, which Terraform sets. Throws, naming the setting, on one missing or malformed.
export function readConfig(env: Record<string, string | undefined>): AzureConfig {
  const need = (name: string): string => {
    const value = env[name]?.trim();
    if (!value) throw new Error(`The setting ${name} is missing. Set it in the Function's app settings (terraform apply sets it).`);
    return value;
  };

  const base = need('SITE_BASE');
  if (!/^https:\/\/[^/?#\s]+(\/[^?#\s]*[^/?#\s])?$/.test(base)) {
    throw new Error(`The setting SITE_BASE must be an https:// address without a trailing slash, a query or a fragment, not ${base}.`);
  }
  const providers = (env.PROVIDERS ?? '').split(',').map((p) => p.trim()).filter(Boolean);
  const unknown = providers.find((p) => !(PROVIDERS as string[]).includes(p));
  if (unknown) throw new Error(`The setting PROVIDERS names ${unknown}, which isn't one of ${PROVIDERS.join(', ')}.`);
  const perHour = env.MAIL_PER_HOUR?.trim() || '10';
  if (!/^[1-9][0-9]*$/.test(perHour)) throw new Error(`The setting MAIL_PER_HOUR must be a whole number above 0, not ${perHour}.`);

  const apiSecret = env.GA_API_SECRET?.trim();
  const measurementId = env.GA_MEASUREMENT_ID?.trim() ?? '';
  if (apiSecret && !/^G-[A-Z0-9]+$/.test(measurementId)) {
    throw new Error(`The setting GA_MEASUREMENT_ID must be a GA4 measurement id such as G-ABC123 when GA_API_SECRET is set, not ${measurementId || 'empty'}.`);
  }

  return {
    base,
    support: need('SUPPORT_EMAIL'),
    providers: providers as Provider[],
    mailPerHour: Number(perHour),
    account: need('STORAGE_ACCOUNT'),
    container: need('CONTAINER'),
    mailEndpoint: need('MAIL_ENDPOINT'),
    mailSender: need('MAIL_SENDER'),
    insights: need('APPLICATIONINSIGHTS_CONNECTION_STRING'),
    ga: apiSecret ? { measurementId, apiSecret } : null,
  };
}
