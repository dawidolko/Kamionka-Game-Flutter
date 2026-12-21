/**
 * What the game asks of the browser, see app/lib/src/web/browser_web.dart:
 * links, installing, saving a file. It also starts the service worker, asks the
 * browser to keep the save, and takes the loading screen away.
 */
(() => {
  let prompt = null;

  if (!navigator.language.startsWith('pl')) {
    document.documentElement.lang = 'en';
    document.getElementById('loading-text').textContent = 'Opening the gate of the farm…';
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    prompt = event;
  });

  window.addEventListener('flutter-first-frame', () => {
    document.getElementById('loading')?.remove();
    navigator.storage?.persist?.().catch(() => {});
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  window.kamionka = {
    openLink: (address) => {
      window.open(address, '_blank', 'noopener');
    },
    canInstall: () => prompt !== null,
    install: () => {
      prompt?.prompt();
      prompt = null;
    },
    saveFile: (name, text) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    },
  };
})();
