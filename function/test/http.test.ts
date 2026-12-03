import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc, html, redirect, text } from '../src/http.ts';

test('esc escapes the five characters that matter in HTML', () => {
  assert.equal(esc(`<a href="x">Tom & Jerry's</a>`), '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
});

test('text defaults to plain UTF-8 text', () => {
  assert.deepEqual(text(404, 'No.'), { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' }, body: 'No.' });
});

test('html carries the security headers', () => {
  const res = html(200, '<p>hi</p>');
  assert.equal(res.headers['content-type'], 'text/html; charset=utf-8');
  assert.equal(
    res.headers['content-security-policy'],
    "default-src 'self'; script-src 'self' https://www.googletagmanager.com; img-src 'self' https://*.google-analytics.com https://*.googletagmanager.com; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  );
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['referrer-policy'], 'same-origin');
});

test('redirect is a 302 that is not cached', () => {
  const res = redirect('https://example.com/x');
  assert.equal(res.status, 302);
  assert.equal(res.headers['location'], 'https://example.com/x');
  assert.equal(res.headers['cache-control'], 'no-store');
});
