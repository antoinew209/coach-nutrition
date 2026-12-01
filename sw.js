// La page : le reseau d'abord (version a jour des l'ouverture), la copie gardee si pas de reseau
// sous 4 s. Icones et manifeste : la copie d'abord. L'API (script.google.com, POST) ne passe jamais ici.
var CACHE = 'cn-shell-v4';
var SHELL = ['./', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      // 'cn-push' garde l'identifiant de notification de cet appareil : ne jamais l'effacer
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== 'cn-push'; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// iPhone refuse d'afficher hors ligne une reponse gardee apres une redirection : copie propre.
function propre(res) {
  return res.redirected
    ? res.clone().blob().then(function (b) { return new Response(b, {status: res.status, statusText: res.statusText, headers: res.headers}); })
    : Promise.resolve(res.clone());
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  var page = req.mode === 'navigate' || /\/$|\.html$/.test(url.pathname);
  if (page) {
    var reseau = fetch(url.origin + url.pathname, {cache: 'no-store'}).then(function (res) {
      if (res && res.ok) propre(res).then(function (copie) { caches.open(CACHE).then(function (c) { c.put('./', copie); }); });
      return res;
    });
    e.waitUntil(reseau.catch(function () {}));
    e.respondWith(
      Promise.race([reseau, new Promise(function (_, non) { setTimeout(non, 4000); })])
        .catch(function () { return caches.match('./').then(function (r) { return r || reseau; }); })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function (cached) {
      return cached || fetch(req).then(function (res) {
        if (res && res.ok) { var copie = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copie); }); }
        return res;
      });
    })
  );
});

// Notifications : le push ne porte aucun texte (rien a dechiffrer) ; le texte est demande au serveur avec
// l'identifiant de cet appareil (range par la page dans le cache 'cn-push'). L'iPhone exige une notification
// pour chaque push : sans reseau ou sans reponse sous 8 s, un message general.
var EXEC = 'https://script.google.com/macros/s/AKfycbx6vsjrgNeT6JEHKyhK2s_DzPaNE0gb1_TXDSZjz4YznCxJQ5BQ_LmYwV-0m3VOx0g0Qg/exec';
self.addEventListener('push', function (e) {
  e.waitUntil((async function () {
    var m = null;
    try { var d0 = e.data && e.data.json(); if (d0 && d0.body) m = d0; } catch (err) {}
    if (!m) {
      try {
        var r = await caches.open('cn-push').then(function (c) { return c.match('sid'); });
        var sid = r ? await r.text() : '';
        var res = await Promise.race([
          fetch(EXEC + '?push=' + encodeURIComponent(sid)),
          new Promise(function (_, no) { setTimeout(no, 8000); })
        ]);
        var d = await res.json();
        if (d && d.body) m = d;
      } catch (err) {}
    }
    m = m || {title: 'Coach Nutrition', body: 'Votre planning de repas vous attend.'};
    await self.registration.showNotification(m.title || 'Coach Nutrition', {body: m.body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'rappel'});
  })());
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(function (cs) {
    return cs.length ? cs[0].focus() : self.clients.openWindow('./');
  }));
});
