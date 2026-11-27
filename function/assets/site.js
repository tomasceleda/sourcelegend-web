// Copy buttons, the sign-in links' redirect following the news box, and clips opened at full size. The page works without it.

for (const button of document.querySelectorAll('button.copy')) {
  const code = button.closest('.command')?.querySelector('code');
  if (!code || !navigator.clipboard) continue;
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      button.textContent = 'Copied';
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

// A click on a clip shows the GIF at full size in one shared dialog; Escape or a click anywhere closes it.
// Without the script, or with a modifier key held, the link opens the GIF itself.
let viewer;
for (const link of document.querySelectorAll('a.clip')) {
  link.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    viewer ??= clipView();
    const alt = link.querySelector('img')?.getAttribute('alt') ?? '';
    viewer.image.src = link.href;
    viewer.image.alt = alt;
    viewer.dialog.setAttribute('aria-label', alt);
    viewer.dialog.showModal();
  });
}

function clipView() {
  const dialog = document.createElement('dialog');
  dialog.className = 'clip-view';
  const image = document.createElement('img');
  dialog.append(image);
  // A click on the backdrop is a click on the dialog too.
  dialog.addEventListener('click', () => dialog.close());
  document.body.append(dialog);
  return { dialog, image };
}
