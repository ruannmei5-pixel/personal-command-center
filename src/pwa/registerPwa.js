/** Production-only registration. Updates require an explicit user click and reload. */
export function registerPwa() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  let refreshing = false;
  const hadControllerAtStartup = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing || !hadControllerAtStartup) return;
    refreshing = true;
    window.location.reload();
  });
  const status = document.createElement('div');
  status.className = 'ccfs-pwa-update';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live','polite');
  status.hidden = true;
  const message = document.createElement('span');
  message.textContent = 'Versi CCFS baru tersedia.';
  status.append(message);
  const updateButton = document.createElement('button');
  updateButton.type = 'button';
  updateButton.textContent = 'Perbarui aplikasi';
  const laterButton = document.createElement('button');
  laterButton.type = 'button';
  laterButton.textContent = 'Nanti';
  status.append(updateButton, laterButton);
  document.body.append(status);
  let waitingWorker = null;
  function notify(reg) {
    if (reg.waiting && navigator.serviceWorker.controller) {
      waitingWorker = reg.waiting;
      status.hidden = false;
    }
  }
  updateButton.addEventListener('click', () => waitingWorker?.postMessage({type:'CCFS_ACTIVATE_UPDATE'}));
  laterButton.addEventListener('click', () => { status.hidden = true; });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then(reg => {
      notify(reg);
      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        installing?.addEventListener('statechange', () => { if (installing.state === 'installed') notify(reg); });
      });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(()=>{}); });
    }).catch(error => console.warn('CCFS PWA registration unavailable',error?.name || 'unknown'));
  }, {once:true});
}
