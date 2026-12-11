// The Japanese kit builds its subset from text that is present in the page.
window.portfolioFontReady = new Promise(resolve => {
  const root = document.documentElement;
  const kitId = 'bii8tzd';
  const scriptTimeout = 3000;
  const script = document.createElement('script');
  const fallback = () => {
    root.classList.remove('wf-loading');
    if (!root.classList.contains('wf-active')) root.classList.add('wf-inactive');
    resolve();
  };

  root.classList.add('wf-loading');
  const timeout = window.setTimeout(fallback, scriptTimeout);
  script.src = 'https://use.typekit.net/' + kitId + '.js';
  script.async = true;
  script.onload = () => {
    if (!window.Typekit) return fallback();
    try {
      window.Typekit.load({
        kitId,
        scriptTimeout,
        async: true,
        active() {
          clearTimeout(timeout);
          resolve();
          window.dispatchEvent(new Event('portfolio-font-active'));
        },
        inactive: fallback
      });
    } catch {
      fallback();
    }
  };
  script.onerror = fallback;
  document.head.append(script);
});
