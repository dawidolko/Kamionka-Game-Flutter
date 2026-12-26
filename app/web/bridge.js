/**
 * What the game asks of the browser, see app/lib/src/web/browser_web.dart:
 * links, postcards and the language in the address, installing, saving a file. It also starts the service worker, asks the
 * browser to keep the save, and takes the loading screen away.
 * The newest tab owns the save, so two tabs never overwrite each other.
 * saved: The language of the loading screen: from the address, then from the settings, then from the browser.
 * spoken: Flutter writes the language of the browser over the one the player chose, so it is put back.
 */
(() => {
  let prompt = null;
  let owner = true;
  let code = location.hash.slice(1);
  const asked = new URLSearchParams(location.search).get('lang') ?? '';
  if (code || asked) history.replaceState(null, '', location.pathname);

  if ('BroadcastChannel' in window) {
    const tabs = new BroadcastChannel('kamionka');
    tabs.onmessage = () => {
      owner = false;
    };
    tabs.postMessage('opened');
  }

  const saved = () => {
    try {
      return JSON.parse(JSON.parse(localStorage.getItem('flutter.kamionka.settings'))).language;
    } catch {
      return '';
    }
  };
  const language = asked || saved() || navigator.language.slice(0, 2);
  if (language !== 'pl') {
    document.documentElement.lang = 'en';
    document.getElementById('loading-text').textContent = 'Opening the gate of the farm…';
  }

  let spoken = '';
  new MutationObserver(() => {
    if (spoken && document.documentElement.lang !== spoken) document.documentElement.lang = spoken;
  }).observe(document.documentElement, { attributeFilter: ['lang'] });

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
    askedLanguage: () => asked,
    showLanguage: (chosen) => {
      spoken = chosen;
      document.documentElement.lang = chosen;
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
