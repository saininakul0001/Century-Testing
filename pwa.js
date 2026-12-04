/* Century 3.0 PWA Controller — Install, Offline Status & Match-Safe Updates */
(function () {
  var deferredPrompt = null;

  function byId(id) { return document.getElementById(id); }

  function notify(msg) {
    if (typeof toast === 'function') { toast(msg); return; }
    var t = byId('toast');
    if (t) { t.textContent = msg; t.className = 'show'; setTimeout(function () { t.className = ''; }, 2800); }
  }

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
  }

  /* ---------- Offline Banner & Multiplayer Guard ---------- */
  function syncOnlineState() {
    var banner = byId('offlineBanner');
    if (banner) banner.hidden = navigator.onLine !== false;
  }

  window.addEventListener('online', function () {
    syncOnlineState();
    notify('Back online — multiplayer is available.');
  });
  window.addEventListener('offline', function () {
    syncOnlineState();
    notify('You are offline — play vs Computer or use Scorekeeper.');
  });
  syncOnlineState();

  var appEl = byId('app');
  if (appEl) {
    appEl.addEventListener('click', function (e) {
      if (navigator.onLine !== false) return;
      var btn = e.target.closest('button');
      if (!btn) return;
      var act = btn.dataset && btn.dataset.a;
      if (act === 'create' || act === 'join') {
        e.preventDefault();
        e.stopImmediatePropagation();
        notify('Offline — multiplayer requires internet. Computer matches & Scorekeeper remain available.');
      }
    }, true);
  }

  /* ---------- Install Prompt ---------- */
  var installBtn = byId('pwaInstallBtn');
  if (installBtn && isStandalone()) installBtn.hidden = true;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn && !isStandalone()) installBtn.hidden = false;
  });

  if (installBtn) {
    installBtn.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function (choice) {
        if (choice && choice.outcome === 'accepted') installBtn.hidden = true;
        deferredPrompt = null;
      }).catch(function () {});
    });
  }

  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    if (installBtn) installBtn.hidden = true;
    notify('Century installed on your device.');
  });

  /* ---------- Service Worker & Safe Update Activation ---------- */
  var updateBar = byId('pwaUpdateBar');
  function showUpdateBanner() {
    if (updateBar) updateBar.hidden = false;
  }

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then(function (reg) {
          if (reg.waiting && navigator.serviceWorker.controller) showUpdateBanner();
          reg.addEventListener('updatefound', function () {
            var worker = reg.installing;
            if (!worker) return;
            worker.addEventListener('statechange', function () {
              if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdateBanner();
            });
          });
          document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible' && navigator.onLine !== false) reg.update().catch(function () {});
          });
        })
        .catch(function (err) { console.warn('PWA service worker registration skipped:', err); });
    });
  }
})();
