// Copy buttons, and the sign-in links' redirect following the news box. The page works without it.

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
