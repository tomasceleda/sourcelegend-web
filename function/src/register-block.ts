import type { Config, Provider } from './deps.ts';
import { esc } from './http.ts';

export type RegisterState =
  | { kind: 'anonymous'; message?: string }
  | { kind: 'sent'; email: string }
  | { kind: 'registered'; label: string; tag: string; needsEmail: boolean; message?: string }
  | { kind: 'expired' };

const PROVIDERS: [Provider, string][] = [
  ['github', 'GitHub'],
  ['google', 'Google'],
  ['aad', 'Microsoft'],
];

// The home page's registration block. Every value from outside goes through esc().
export function registerBlock(config: Config, state: RegisterState): string {
  return `<section class="register" id="register">
<h2>Register <span class="aside">support, and new versions first (optional)</span></h2>
${content(config, state)}
</section>`;
}

function content(config: Config, state: RegisterState): string {
  switch (state.kind) {
    case 'anonymous':
      return message(state.message) + anonymous(config);
    case 'sent':
      return `<p class="message">We sent a link to ${esc(state.email)}. Open it to get your install line.</p>`;
    case 'registered':
      return message(state.message) + registered(config, state.label, state.tag, state.needsEmail);
    case 'expired':
      return message('That link has expired. Ask for a new one below.') + anonymous(config);
  }
}

function message(text: string | undefined): string {
  return text ? `<p class="message" role="status">${esc(text)}</p>\n` : '';
}

function anonymous(config: Config): string {
  const buttons = PROVIDERS.filter(([id]) => config.providers.includes(id)).map(
    ([id, name]) =>
      `<a class="button signin" href="/.auth/login/${id}?post_login_redirect_uri=%2Fapi%2Fregister">Sign in with ${name}</a>`,
  );
  const signIn = buttons.length ? `<div class="providers">\n${buttons.join('\n')}\n</div>\n<p class="or">or</p>\n` : '';
  return `<form class="register-form" method="post" action="/api/register/email">
<label class="news"><input type="checkbox" name="news" value="1" id="news"> ${esc(
    "Subscribe to news about new versions. We won't spam you, don't worry.",
  )}</label>
${signIn}${emailFields()}
</form>`;
}

function registered(config: Config, label: string, tag: string, needsEmail: boolean): string {
  const line = `curl -fsSL '${config.base}/install.sh?ref=${tag}' | sh -s -- ${tag}`;
  const addEmail = needsEmail
    ? `
<p>Add an email address so support can reach you.</p>
<form class="register-form" method="post" action="/api/register/email">
${emailFields()}
</form>`
    : '';
  return `<p class="registered">Registered as ${esc(label)}</p>
${command(line)}
<p>Already installed? <code>sourcelegend register ${esc(tag)}</code></p>${addEmail}`;
}

function emailFields(): string {
  return `<div class="email-row">
<label for="email">Email</label>
<input type="email" name="email" id="email" required maxlength="254" autocomplete="email">
<button type="submit">Send me the link</button>
</div>
<div class="honeypot" aria-hidden="true"><label>Leave this empty <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>`;
}

// A shell command with a Copy button; site.js shows the button and copies the code's text.
function command(line: string): string {
  return `<div class="command"><code>${esc(line)}</code><button type="button" class="copy" hidden>Copy</button></div>`;
}
