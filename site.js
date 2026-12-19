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

  // Upload page: drag & drop PDF / JPEG files, sent to a Google Apps Script web app
  // (URL in the form's data-endpoint) which saves them to Google Drive.
  var form = document.getElementById('upload-form');
  if (form) {
    var MAX_FILES = 5, MAX_FILE = 10 * 1024 * 1024, MAX_TOTAL = 20 * 1024 * 1024;
    var zone = document.getElementById('dropzone');
    var input = document.getElementById('file-input');
    var list = document.getElementById('file-list');
    var status = document.getElementById('upload-status');
    var btn = document.getElementById('upload-btn');
    var chosen = [];
    var say = function (msg, cls) { status.textContent = msg; status.className = 'upload-status ' + (cls || ''); };
    var size = function (n) { return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; };
    var kind = function (f) {
      if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) return 'application/pdf';
      if (f.type === 'image/jpeg' || /\.jpe?g$/i.test(f.name)) return 'image/jpeg';
      return '';
    };
    var render = function () {
      list.replaceChildren();
      chosen.forEach(function (f, i) {
        var li = document.createElement('li');
        var t = document.createElement('span'); t.className = 'ftype' + (kind(f) === 'application/pdf' ? ' pdf' : '');
        t.textContent = kind(f) === 'application/pdf' ? 'PDF' : 'JPG';
        var n = document.createElement('span'); n.className = 'fname'; n.textContent = f.name;
        var s = document.createElement('span'); s.className = 'fsize'; s.textContent = size(f.size);
        var x = document.createElement('button'); x.type = 'button'; x.textContent = '\u00d7';
        x.setAttribute('aria-label', 'Remove ' + f.name);
        x.addEventListener('click', function () { chosen.splice(i, 1); render(); });
        li.append(t, n, s, x); list.append(li);
      });
    };
    var add = function (files) {
      var problems = [];
      Array.prototype.forEach.call(files, function (f) {
        if (!kind(f)) return problems.push(f.name + ': only PDF and JPEG files are accepted');
        if (f.size > MAX_FILE) return problems.push(f.name + ': larger than 10 MB');
        if (chosen.length >= MAX_FILES) return problems.push('You can send up to 5 files at a time');
        if (chosen.some(function (c) { return c.name === f.name && c.size === f.size; })) return;
        chosen.push(f);
      });
      render();
      say(problems.join('. '), problems.length ? 'err' : '');
    };
    zone.addEventListener('click', function () { input.click(); });
    zone.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', function () { add(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.add('drag'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      zone.addEventListener(ev, function (e) { e.preventDefault(); zone.classList.remove('drag'); });
    });
    zone.addEventListener('drop', function (e) { if (e.dataTransfer) add(e.dataTransfer.files); });
    // A file dropped outside the box shouldn't replace the page.
    window.addEventListener('dragover', function (e) { e.preventDefault(); });
    window.addEventListener('drop', function (e) { e.preventDefault(); });

    var toBase64 = function (f) {
      return new Promise(function (res, rej) {
        var r = new FileReader();
        r.onload = function () { res(String(r.result).split(',')[1] || ''); };
        r.onerror = function () { rej(r.error); };
        r.readAsDataURL(f);
      });
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var endpoint = form.dataset.endpoint;
      var name = form.elements.name.value.trim(), contact = form.elements.contact.value.trim();
      if (!endpoint) return say('Uploads are being set up. Until then, please email your files to ganasurakshaparty@gmail.com.', 'err');
      if (!name || !contact) return say('Please enter your name and phone or email.', 'err');
      if (!chosen.length) return say('Please add at least one PDF or JPEG file.', 'err');
      var total = chosen.reduce(function (a, f) { return a + f.size; }, 0);
      if (total > MAX_TOTAL) return say('Files together must be under 20 MB.', 'err');
      btn.disabled = true; say('Sending\u2026 please keep this page open.');
      Promise.all(chosen.map(toBase64)).then(function (data) {
        var payload = {
          name: name, contact: contact, message: form.elements.message.value, website: form.elements.website.value,
          files: chosen.map(function (f, i) { return { name: f.name, type: kind(f), data: data[i] }; })
        };
        // text/plain keeps this a "simple" request, which Apps Script accepts from any site.
        return fetch(endpoint, { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res || !res.ok) throw new Error((res && res.error) || 'Upload failed');
        chosen = []; render(); form.reset();
        say('Thank you! Your files were sent successfully.', 'ok');
      }).catch(function (err) {
        say((err && err.message && err.message !== 'Failed to fetch' ? err.message : 'Could not send the files. Please check your connection and try again.') +
            ' If it keeps failing, email ganasurakshaparty@gmail.com.', 'err');
      }).then(function () { btn.disabled = false; });
    });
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
