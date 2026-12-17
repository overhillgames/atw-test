/* keep-awake.js: keeps the phone's screen awake while the game is open.
   Why: the screen went dark during an idle match. This asks the browser for a Screen Wake Lock whenever the page is
   visible and no lock is held (at load, when the page becomes visible again, and on the first touch or key press,
   because some browsers want a gesture first). The Android app also sets a window flag in MainActivity, because the
   web call may be missing inside the app's web view. Only global added: window.ATWKeepAwake = { held() }. */
(function () {
  'use strict';
  var lock = null;
  var asking = false;
  var api = { held: function () { return !!lock; } };
  window.ATWKeepAwake = api;

  var supported = false;
  try {
    supported = typeof document !== 'undefined' && !!document &&
      typeof navigator !== 'undefined' && !!navigator.wakeLock && typeof navigator.wakeLock.request === 'function';
  } catch (e) { supported = false; }
  if (!supported) { api.held = function () { return false; }; return; }

  function ask() {
    try {
      if (lock || asking || document.visibilityState === 'hidden') return;
      asking = true;
      var p = navigator.wakeLock.request('screen');
      Promise.resolve(p).then(function (sentinel) {
        asking = false;
        if (!sentinel) return;
        lock = sentinel;
        try {
          sentinel.addEventListener('release', function () { if (lock === sentinel) lock = null; });
        } catch (e) { /* ignore */ }
      }, function () { asking = false; });
    } catch (e) { asking = false; }
  }

  try {
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') ask();
    });
    window.addEventListener('pointerdown', ask, true);
    window.addEventListener('keydown', ask, true);
  } catch (e) { /* ignore */ }
  ask();
})();
