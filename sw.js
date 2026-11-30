var CACHE = 'cn-shell-v2';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      // 'cn-push' garde l'identifiant de notification de cet appareil : ne jamais l'effacer
      return Promise.all(keys.filter(function (k) { return k !== CACHE && k !== 'cn-push'; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return; // POST (API) passe toujours au reseau
  e.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok && req.url.indexOf(self.location.origin) === 0) {
          caches.open(CACHE).then(function (c) { c.put(req, res.clone()); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || network;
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
