// Shared script for every page of ganasurakshaparty.org
(function () {
  // Old single-page links (e.g. ganasurakshaparty.org/#contact) go to the new pages.
  var oldLinks = { '#about': 'about.html', '#leadership': 'leadership.html', '#videos': 'videos.html', '#join': 'join.html', '#contact': 'contact.html' };
  if (document.body.dataset.page === 'home' && oldLinks[location.hash]) {
    location.replace(oldLinks[location.hash]);
    return;
  }

  // Footer year
  var y = document.getElementById('y');
  if (y) y.textContent = new Date().getFullYear();

  // Mobile menu
  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.getElementById('site-menu');
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Email links: phones open the mail app (mailto:). On computers mailto: often does nothing
  // because no mail app is set up, so open Gmail's compose window in a new tab instead.
  var isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (!isTouch) {
    document.querySelectorAll('a[data-gmail]').forEach(function (a) {
      var to = a.getAttribute('href').replace(/^mailto:/, '').split('?')[0];
      var url = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(to);
      if (a.dataset.subject) url += '&su=' + encodeURIComponent(a.dataset.subject);
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
    });
  }
  document.querySelectorAll('.copy-email').forEach(function (b) {
    b.addEventListener('click', function () {
      var done = function () { b.textContent = 'Copied!'; setTimeout(function () { b.textContent = 'Copy'; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, function () {});
    });
  });

  // Documents page: show the party's shared Google Drive folder (ID in data-folder).
  var docs = document.getElementById('docs');
  if (docs && /^[A-Za-z0-9_-]{10,}$/.test(docs.dataset.folder || '')) {
    var id = docs.dataset.folder;
    var frame = document.createElement('iframe');
    frame.className = 'docs-frame';
    frame.src = 'https://drive.google.com/embeddedfolderview?id=' + encodeURIComponent(id) + '#grid';
    frame.title = 'Gana Suraksha Party documents';
    frame.loading = 'lazy';
    var actions = document.createElement('div'); actions.className = 'docs-actions';
    var open = document.createElement('a'); open.className = 'btn btn-outline';
    open.href = 'https://drive.google.com/drive/folders/' + encodeURIComponent(id);
    open.target = '_blank'; open.rel = 'noopener'; open.textContent = 'Open all documents in Google Drive';
    var hint = document.createElement('small'); hint.textContent = 'Click a file to view or download it.';
    actions.append(open, hint);
    docs.replaceChildren(frame, actions);
  }

  // Small video cards from videos.json (refreshed every 6 hours by a GitHub Action).
  // data-limit on the grid caps how many cards are shown. If the list isn't available,
  // the channel player (#video-fallback) stays in place, where the page has one.
  var grid = document.getElementById('video-grid');
  if (!grid) return;
  var fallback = document.getElementById('video-fallback');
  var limit = parseInt(grid.dataset.limit, 10) || 6;
  fetch('videos.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (videos) {
      var featured = document.getElementById('featured-video');
      var featuredId = featured ? featured.dataset.id : '';
      videos = (videos || []).filter(function (v) { return /^[A-Za-z0-9_-]{11}$/.test(v.id) && v.id !== featuredId; }).slice(0, limit);
      if (!videos.length) return;
      videos.forEach(function (v) {
        var card = document.createElement('article'); card.className = 'vcard';
        var frame = document.createElement('div'); frame.className = 'frame';
        var btn = document.createElement('button'); btn.type = 'button';
        btn.setAttribute('aria-label', 'Play video: ' + v.title);
        var img = document.createElement('img');
        img.src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg'; img.alt = ''; img.loading = 'lazy';
        var play = document.createElement('span'); play.className = 'play';
        btn.append(img, play); frame.append(btn);
        btn.addEventListener('click', function () {
          var f = document.createElement('iframe');
          f.src = 'https://www.youtube-nocookie.com/embed/' + v.id + '?autoplay=1&rel=0';
          f.title = v.title; f.allowFullscreen = true;
          f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
          f.referrerPolicy = 'strict-origin-when-cross-origin';
          frame.replaceChildren(f);
        });
        var meta = document.createElement('div'); meta.className = 'meta';
        var t = document.createElement('p'); t.className = 'vtitle'; t.textContent = v.title;
        meta.append(t);
        var d = new Date(v.published);
        if (!isNaN(d)) {
          var dt = document.createElement('p'); dt.className = 'vdate';
          dt.textContent = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
          meta.append(dt);
        }
        card.append(frame, meta); grid.append(card);
      });
      grid.hidden = false;
      if (fallback) fallback.remove();
    })
    .catch(function () {});
})();
