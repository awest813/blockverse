// Installable app support: the offline service worker (and its updates), the
// browser's install prompt, persistent storage, and files opened with the
// installed app (a Chromebook's Files app, "Open with BlockVerse").
//
// State changes are announced with a 'pwa-change' event on window so the
// title screen can show or hide its Install / Update buttons.

let reg = null;
let installEvent = null;
let updateReady = false;
let lastCheck = 0;

const changed = () => window.dispatchEvent(new Event('pwa-change'));

// running as an installed app (its own window, or full screen from the home screen)
export function isInstalled() {
  return matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches
    || navigator.standalone === true;
}

export function initPwa() {
  // the browser offers to install: keep the offer for our own Install button
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e;
    changed();
  });
  window.addEventListener('appinstalled', () => { installEvent = null; changed(); });

  // the dev server serves modules one by one and changes them on every edit:
  // only a production build has a service worker (made by the build, see
  // vite.config.js)
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js').then((r) => {
    reg = r;
    const watch = (w) => {
      if (!w) return;
      const ready = () => {
        // a new version waiting while an older one runs this page; the very
        // first install has no controller and is simply ready for offline
        if (w.state === 'installed' && navigator.serviceWorker.controller) { updateReady = true; changed(); }
      };
      ready();
      w.addEventListener('statechange', ready);
    };
    watch(r.waiting);
    r.addEventListener('updatefound', () => watch(r.installing));
  }).catch(() => { /* file://, private mode: play online only */ });
}

export function canInstall() {
  return !!installEvent;
}

export async function promptInstall() {
  const e = installEvent;
  if (!e) return false;
  installEvent = null;
  changed();
  try {
    e.prompt();
    const { outcome } = await e.userChoice;
    return outcome === 'accepted';
  } catch {
    return false;
  }
}

export function hasUpdate() {
  return updateReady && !!reg?.waiting;
}

// swap to the waiting version and reload into it (only from the title
// screen: a world in play has been saved and closed by then)
export function applyUpdate() {
  const w = reg?.waiting;
  if (!w) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  w.postMessage('skipWaiting');
}

// an installed app can stay open for days: look for a new version now and
// then (on the title screen, at most every half hour)
export function checkForUpdate() {
  if (!reg || !navigator.onLine || performance.now() - lastCheck < 30 * 60 * 1000) return;
  lastCheck = performance.now();
  reg.update().catch(() => {});
}

// Ask the browser to keep this site's storage (worlds) rather than clear it
// when space runs low. Chrome decides by itself (installed apps and sites
// you use are kept); Firefox asks, so this is called as a world is created.
export async function requestPersistence() {
  try {
    if (!navigator.storage?.persist || await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

// Launches of the installed app (manifest file_handlers and shortcuts),
// read through launchQueue: each file is handed to onFile, and a launch from
// the "Continue" shortcut calls onContinue. With launch_handler
// focus-existing a later launch arrives here in the window already open.
let continuedAt = -Infinity;
export function onLaunch(onFile, onContinue) {
  if (!('launchQueue' in window)) return;
  window.launchQueue.setConsumer(async (params) => {
    if (params.targetURL && new URL(params.targetURL).searchParams.has('continue')) {
      // this page's own launch (delivered as the consumer is set, just after
      // takeContinueFlag() saw to it) isn't a second one
      if (performance.now() - continuedAt > 3000) onContinue();
    }
    for (const handle of params.files ?? []) {
      try {
        onFile(await handle.getFile());
      } catch { /* the file went away */ }
    }
  });
}

// launched from the app's "Continue" shortcut: ?continue
export function takeContinueFlag() {
  const url = new URL(location.href);
  if (!url.searchParams.has('continue')) return false;
  url.searchParams.delete('continue');
  history.replaceState(null, '', url.pathname + url.search + url.hash);
  continuedAt = performance.now();
  return true;
}
