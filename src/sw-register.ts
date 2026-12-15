import { signal } from '@preact/signals';

/** When a new service worker is waiting, holds a function that activates it and reloads. */
export const updateReady = signal<(() => void) | null>(null);

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      // Reload only when the user asked for the update. On the very first visit the new SW
      // also fires controllerchange (clients.claim) — reloading then would reset the UI.
      let userRequestedUpdate = false;
      const offer = (w: ServiceWorker) => {
        updateReady.value = () => {
          userRequestedUpdate = true;
          w.postMessage({ type: 'SKIP_WAITING' });
        };
      };
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
        });
      });
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading || !userRequestedUpdate) return;
        reloading = true;
        window.location.reload();
      });
      // Check for updates when the app comes back to the foreground.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void reg.update();
      });
    } catch (e) {
      console.warn('Service worker registration failed', e);
    }
  });
}
