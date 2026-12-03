// Copy buttons (a copied install line is a Google Analytics event, with consent), the sign-in links' redirect following the
// news box, clips opened at full size and the cookie bar. The page works without it, and without it Google Analytics never
// loads.

for (const button of document.querySelectorAll('button.copy')) {
  const code = button.closest('.command')?.querySelector('code');
  if (!code || !navigator.clipboard) continue;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      button.textContent = 'Copied';
      reportCopy(code.textContent ?? '');
    } catch {
      button.textContent = 'Select the line and copy it';
    }
    setTimeout(() => (button.textContent = 'Copy'), 2000);
  });
}

const news = document.getElementById('news');
if (news instanceof HTMLInputElement) {
  const follow = () => {
    for (const link of document.querySelectorAll('a.signin')) {
      const url = new URL(link.getAttribute('href') ?? '', location.href);
      url.searchParams.set('post_login_redirect_uri', news.checked ? '/api/register?news=1' : '/api/register');
      link.setAttribute('href', url.pathname + url.search);
    }
  };
  news.addEventListener('change', follow);
  follow();
}

// A click on a clip shows it at full size in one shared dialog; Escape or a click anywhere closes it. Under reduced motion
// the dialog shows the still the <picture> chose, not the GIF. Without the script, or with a modifier key held, the link
// opens the GIF itself.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let viewer;
for (const link of document.querySelectorAll('a.clip')) {
  link.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    viewer ??= clipView();
    const shown = link.querySelector('img');
    const still = reduced.matches ? shown?.currentSrc || link.querySelector('source')?.getAttribute('srcset') : null;
    // A new image each time, so a clip never shows the one opened before while it loads.
    const image = document.createElement('img');
    image.src = still || link.href;
    image.alt = shown?.getAttribute('alt') ?? '';
    viewer.replaceChildren(image);
    viewer.setAttribute('aria-label', image.alt);
    viewer.showModal();
  });
}

// Only one clip moves at a time (user decision, 2026-12-02: "only one animating thing should be on the screen at the same
// time"): of the clips at least half in view, the one nearest the middle of the window plays its GIF; every other clip shows
// its still. Under reduced motion the <picture> shows the stills already, and this does nothing.
const players = [];
for (const link of document.querySelectorAll('a.clip')) {
  const img = link.querySelector('img');
  const still = link.querySelector('source')?.getAttribute('srcset');
  if (img && still) {
    players.push({ img, gif: link.getAttribute('href'), still });
    img.addEventListener('load', () => schedulePick());
  }
}
let picking = false;
function pickPlaying() {
  picking = false;
  if (reduced.matches) return;
  const middle = innerHeight / 2;
  let playing = null;
  let nearest = Infinity;
  for (const p of players) {
    const box = p.img.getBoundingClientRect();
    const seen = Math.min(box.bottom, innerHeight) - Math.max(box.top, 0);
    const distance = Math.abs((box.top + box.bottom) / 2 - middle);
    if (box.height > 0 && seen >= box.height / 2 && distance < nearest) {
      playing = p;
      nearest = distance;
    }
  }
  for (const p of players) {
    // The clip to play shows its still until its GIF has loaded (a GIF shows nothing until its first frame arrives), and a
    // still that is loading is not cut off by the GIF.
    if (p === playing && !p.loaded) preload(p);
    const src = p === playing && p.loaded && p.img.complete ? p.gif : p.still;
    if (p.img.getAttribute('src') !== src) p.img.setAttribute('src', src);
  }
}
function preload(p) {
  if (p.loading) return;
  p.loading = new Image();
  p.loading.addEventListener('load', () => { p.loaded = true; schedulePick(); });
  p.loading.src = p.gif;
}
function schedulePick() {
  if (picking) return;
  picking = true;
  requestAnimationFrame(pickPlaying);
}
if (players.length) {
  addEventListener('scroll', schedulePick, { passive: true });
  addEventListener('resize', schedulePick);
  reduced.addEventListener('change', schedulePick);
  schedulePick();
}

// The left panel (the articles' and Features') marks the section being read: the last one whose heading is in the upper
// third of the window.
const sectionLinks = [...document.querySelectorAll('.article-contents a[href^="#"]')];
const sections = sectionLinks.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
let marking = false;
function markSection() {
  marking = false;
  let here = 0;
  sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight / 3) here = i; });
  sectionLinks.forEach((a, i) => a.classList.toggle('here', i === here));
}
if (sectionLinks.length) {
  addEventListener('scroll', () => { if (!marking) { marking = true; requestAnimationFrame(markSection); } }, { passive: true });
  markSection();
}

function clipView() {
  const dialog = document.createElement('dialog');
  dialog.className = 'clip-view';
  // A click on the backdrop is a click on the dialog too.
  dialog.addEventListener('click', () => dialog.close());
  document.body.append(dialog);
  return dialog;
}

// The cookie bar (user decision, 2026-12-02). Google Tag Manager, and Google Analytics through it, load only after Accept;
// the choice is kept in localStorage. Cookie settings in the footer shows the bar again; Decline after an Accept removes
// Google's cookies and reloads, so nothing of Google stays on the page.
const GTM_ID = 'GTM-KKG9C6T9';
const CHOICE = 'sourcelegend-analytics';

function readChoice() {
  try {
    return localStorage.getItem(CHOICE);
  } catch {
    return null;
  }
}

function saveChoice(value) {
  try {
    localStorage.setItem(CHOICE, value);
  } catch {
    // a browser that keeps nothing asks again on the next page
  }
}

let analyticsLoaded = false;
function loadAnalytics() {
  if (analyticsLoaded) return;
  analyticsLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  // Analytics only: whatever the container holds, no advertising storage or signals.
  window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  window.gtag('js', new Date());
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.append(script);
}

// A copied install line, reported once the visitor has accepted (user decision, 2026-12-02). The event says which line it
// was, never the line itself: a registered line carries the visitor's tag. The installs themselves happen in a terminal and
// are counted by the site's own records, not here.
function reportCopy(line) {
  if (!analyticsLoaded) return;
  window.gtag('event', 'install_line_copied', { install_line: line.includes('?ref=') ? 'registered' : 'plain' });
}

function removeGoogleCookies() {
  for (const entry of document.cookie.split(';')) {
    const name = entry.split('=')[0].trim();
    if (!/^(_ga|_gid|_gat)/.test(name)) continue;
    for (const domain of ['', `; domain=${location.hostname}`]) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
}

const bar = document.querySelector('.cookie-bar');
const settings = document.querySelector('.cookie-settings');
if (bar && settings) {
  const choice = readChoice();
  if (choice === 'granted') loadAnalytics();
  else if (choice !== 'denied') bar.hidden = false;
  settings.hidden = false;
  bar.querySelector('.cookie-accept')?.addEventListener('click', () => {
    saveChoice('granted');
    bar.hidden = true;
    loadAnalytics();
  });
  bar.querySelector('.cookie-decline')?.addEventListener('click', () => {
    const accepted = readChoice() === 'granted';
    saveChoice('denied');
    bar.hidden = true;
    if (accepted) {
      removeGoogleCookies();
      location.reload();
    }
  });
  settings.querySelector('button')?.addEventListener('click', () => {
    bar.hidden = false;
    bar.querySelector('.cookie-accept')?.focus();
  });
}
