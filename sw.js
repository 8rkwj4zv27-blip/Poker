const CACHE_NAME = 'poker-v74-3';
const APP_SHELL = [
  './css/skins.css?v=74-3',
  './css/skin-overlays.css?v=74-3',
  './css/skin-collection.css?v=74-3',
  './css/skin-rotor.css?v=74-3',
  './js/skins.js?v=74-3',
  './js/skin-keys.js?v=74-3',
  './js/skin-collection.js?v=74-3',
  './js/skin-rotor.js?v=74-3',
  './',
  './index.html',
  './manifest.json',
  './icon-180.png?v=66-1',
  './icon-192.png?v=66-1',
  './icon-512.png?v=66-1',
  './css/01-foundation.css?v=coin-1',
  './css/02-screens.css?v=64',
  './css/03-action-console.css?v=71-0',
  './css/04-overlays-and-modes.css?v=70-0',
  './css/05-responsive-and-arcade.css?v=71-1',
  './css/06-machine-system.css?v=70-0',
  './css/career-hub-v2.css?v=70-0',
  './css/career-motion-live.css?v=4',
  './css/machine-wheel.css?v=1',
  './css/ticket-feed.css?v=1',
  './css/career-hub-cabinet.css?v=64-5',
  './css/table-intro.css?v=64-5',
  './css/home-boot.css?v=2',
  './css/press-feel.css?v=2',
  './css/finishes.css?v=3',
  './css/dashboard.css?v=71-1',
  './css/coin-world.css?v=3',
  './css/coin-bank.css?v=1',
  './css/coin-hoard.css?v=2',
  './css/bank-load.css?v=1',
  './css/enemy-cards.css?v=1',
  './css/table-room.css?v=1',
  './css/knockout.css?v=63',
  './css/event-clock.css?v=71-0',
  './css/showdown.css?v=72-0',
  './css/dealer-deck.css?v=4',
  './css/deal-styles.css?v=1',
  './css/card-holder.css?v=71-2',
  './css/action-drum.css?v=2',
  './css/knock-check.css?v=1',
  './css/award-key.css?v=1',
  './css/coach-set.css?v=63',
  './css/coach-talk.css?v=1',
  './css/coach-report.css?v=1',
  './css/tutorial.css?v=62',
  './css/event-tape.css?v=63',
  './css/result-cabinet.css?v=63',
  './css/crt.css?v=3',
  './css/workshop.css?v=65-0',
  './js/01-poker-math.js?v=ai-1',
  './js/02-support-systems.js?v=74-3',
  './js/03-opponents.js?v=67-0',
  './js/04-modes-and-scoring.js?v=73-0',
  './js/05-game-engine.js?v=73-0',
  './js/06-presentation.js?v=71-0',
  './js/coin-world.js?v=71-2',
  './js/coin-table.js?v=71-4',
  './js/coin-bank.js?v=64-6',
  './js/bank-load.js?v=1',
  './js/07-ui-wiring.js?v=73-0',
  './js/career-hub-live.js?v=68-0',
  './js/career-motion-live.js?v=4',
  './js/machine-wheel.js?v=70-0',
  './js/ticket-feed.js?v=1',
  './js/table-intro.js?v=64',
  './js/08-dev-mode.js?v=68-0',
  './js/09-controls.js?v=74-3',
  './js/home-cast.js?v=64-5',
  './js/home-boot.js?v=64-5',
  './js/dashboard.js?v=1',
  './js/table-room.js?v=1',
  './js/enemy-cards.js?v=64-6',
  './js/knockout.js?v=70-0',
  './js/event-clock.js?v=72-0',
  './js/crt.js?v=2',
  './js/finishes.js?v=4',
  './js/press-feel.js?v=64-5',
  './js/winning-hand.js?v=72-0',
  './js/showdown.js?v=72-0',
  './js/event-tape.js?v=73-0',
  './js/dealer-deck.js?v=72-0',
  './js/deal-styles.js?v=2',
  './js/card-holder.js?v=1',
  './js/action-drum.js?v=64-6',
  './js/knock-check.js?v=1',
  './js/award-key.js?v=1',
  './js/coach-set.js?v=70-0',
  './js/coach-talk.js?v=70-0',
  './js/coach-brain.js?v=14',
  './js/coach-lines.js?v=70-0',
  './js/coach-report.js?v=1',
  './js/tutorial.js?v=62-2',
  './js/workshop-rack.js?v=1',
  './js/workshop.js?v=74-3',
  './js/save-data.js?v=69-0',
  './js/career-link.js?v=73-1',
  // the new Career's hub: js/career-link.js loads these itself, with this tag
  './css/pack-ritual-cards.css?v=73-1',
  './css/invitation-cards.css?v=73-1',
  './css/pack-opening.css?v=73-1',
  './css/card-inspect.css?v=73-1',
  './css/career-main.css?v=73-1',
  './css/vending-machine.css?v=73-1',
  './css/collection-book.css?v=73-1',
  './js/pack-ritual-art.js?v=73-1',
  './js/pack-ritual-cards.js?v=73-1',
  './js/invitation-art.js?v=73-1',
  './js/invitation-cards.js?v=73-1',
  './js/pack-opening-core.js?v=73-1',
  './js/pack-opening-packet.js?v=73-1',
  './js/event-cards.js?v=73-1',
  './js/card-inspect.js?v=73-1',
  './js/career-main.js?v=73-1',
  './js/pack-o-mat.js?v=73-1',
  './js/vending-machine.js?v=73-1',
  './js/collection-book.js?v=73-1',
  './js/pack-opening.js?v=73-1',
  './assets/series01/0.webp',
  './assets/series01/1.webp',
  './assets/series01/2.webp',
  './assets/series01/3.webp',
  './assets/series01/4.webp',
  './assets/series01/5.webp',
  './assets/series01/6.webp',
  // FACE_ART (js/02-support-systems.js) — every illustrated portrait an
  // opponent can wear, precached so a live seat's expression can always
  // swap from Cache Storage rather than depending on a network round-trip
  // (see swapFace()/loadImage() in 02-support-systems.js for the atomic
  // swap itself, which is what actually guarantees no blank portrait —
  // this precache only shrinks how often that swap has to wait at all).
  './assets/faces/legacy-idle.jpg',
  './assets/faces/legacy-think.jpg',
  './assets/faces/legacy-happy.jpg',
  './assets/faces/legacy-smug.jpg',
  './assets/faces/legacy-sad.jpg',
  './assets/faces/legacy-shock.jpg',
  './assets/faces/legacy-angry.jpg',
  './assets/faces/legacy-dead.jpg',
  './assets/faces/red-thinking01.PNG',
  './assets/faces/red-thinking02.PNG',
  './assets/faces/red-worried01.PNG',
  './assets/faces/red-shocked01.PNG',
  './assets/faces/red-furious01.PNG',
  './assets/faces/red-tilted01.PNG',
  './assets/faces/red-sly01.PNG',
  './assets/faces/red-gloating01.PNG',
  './assets/faces/red-dead01.PNG',
  './assets/faces/red-dead02.PNG',
  './assets/faces/red-dead03.PNG',
  // expression pack 0242-0275 — the mood/reaction system draws from these
  // constantly, so they precache alongside the originals above
  './assets/faces/0242-worried.PNG',
  './assets/faces/0243-nervous.PNG',
  './assets/faces/0244-panic.PNG',
  './assets/faces/0245-suspicious.PNG',
  './assets/faces/0246-smug.PNG',
  './assets/faces/0247-very-nervous.PNG',
  './assets/faces/0248-cocky.PNG',
  './assets/faces/0249-neutral.PNG',
  './assets/faces/0250-neutral.PNG',
  './assets/faces/0251-scheming.PNG',
  './assets/faces/0252-happy.PNG',
  './assets/faces/0253-confused.PNG',
  './assets/faces/0254-confused.PNG',
  './assets/faces/0255-happy-confused.PNG',
  './assets/faces/0256-ecstatic.PNG',
  './assets/faces/0257-cocky.PNG',
  './assets/faces/0258-sly.PNG',
  './assets/faces/0259-gloating.PNG',
  './assets/faces/0260-manic.PNG',
  './assets/faces/0261-nervous.PNG',
  './assets/faces/0262-suspicious.PNG',
  './assets/faces/0263-relieved.PNG',
  './assets/faces/0264-neutral.PNG',
  './assets/faces/0265-neutral.PNG',
  './assets/faces/0266-neutral.PNG',
  './assets/faces/0267-happy.PNG',
  './assets/faces/0268-baffled.PNG',
  './assets/faces/0269-nervous.PNG',
  './assets/faces/0270-very-nervous.PNG',
  './assets/faces/0271-angry.PNG',
  './assets/faces/0272-shocked.PNG',
  './assets/faces/0273-terrified.PNG',
  './assets/faces/0274-joyful.PNG',
  './assets/faces/0275-displeased.PNG'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;

  // Network-first for page navigations so new GitHub Pages deploys appear quickly.
  // Only the game page itself is kept as the offline copy of the game: the
  // Lab pages share this site, and opening one must never replace it.
  if (req.mode === 'navigate') {
    const path = new URL(req.url).pathname;
    const isGame = path.endsWith('/') || path.endsWith('/index.html');
    event.respondWith(
      fetch(req)
        .then(response => {
          if (isGame && response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() => isGame
          ? caches.match('./index.html').then(r => r || caches.match('./'))
          : caches.match(req))
    );
    return;
  }

  // Network-first for local static assets too (JS/CSS/images), falling
  // back to the cache only when the network request actually fails —
  // same philosophy as the navigation handler above, now applied
  // consistently everywhere. This used to be cache-first with a
  // background refetch ("stale-while-revalidate"): a real deploy's new
  // JS/CSS would sit unseen in Cache Storage until a SECOND load
  // (whichever page load triggered the background refetch never itself
  // benefited from it), which is what let a stale build linger
  // indefinitely for anyone who doesn't reload repeatedly. Network-first
  // means an online visit always gets the current deployed file
  // immediately; the cache is now purely an offline fallback, not a
  // freshness bottleneck — offline play is unaffected, since a failed
  // fetch (no network) still falls back to whatever was last cached.
  if (new URL(req.url).origin === self.location.origin) {
    event.respondWith(
      fetch(req).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return response;
      }).catch(() => caches.match(req))
    );
  }
});
