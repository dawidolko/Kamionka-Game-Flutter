/**
 * What the game asks of the browser, see app/lib/src/web/browser_web.dart:
 * links, postcards in the address, installing, saving a file. It also starts the service worker, asks the
 * browser to keep the save, and takes the loading screen away.
 */
(() => {
  let prompt = null;
  let owner = true;
  let code = location.hash.slice(1);
  if (code) history.replaceState(null, '', location.pathname);

  // The newest tab owns the save, so two tabs never overwrite each other.
  if ('BroadcastChannel' in window) {
    const tabs = new BroadcastChannel('kamionka');
    tabs.onmessage = () => {
      owner = false;
    };
    tabs.postMessage('opened');
  }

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
    linkFor: (text) => `${location.origin}${location.pathname}#${text}`,
    takeCode: () => {
      const text = code;
      code = '';
      return text;
    },
    ownsTheSave: () => owner,
    reload: () => location.reload(),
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
