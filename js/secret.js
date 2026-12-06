/* The hidden page.
   Nothing on the site mentions it. It opens from any of:
     - the Konami code (up up down down left right left right B A)
     - tapping the round logo seven times, fast
     - adding #secret to the address
   It asks for a passphrase. The art itself is NOT in the page or the repo as readable text:
   assets/secret/sealed.json is AES-256-GCM ciphertext, and only the passphrase opens it.
   Make your own with tools/seal.js (see README). */
(function () {
  'use strict';
  var D = window.DANCE || (window.DANCE = {});
  var FILE = 'assets/secret/sealed.json';
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sealed, loading, ui, open = false, busy = false, tries = 0, held = [], lastFocus = null;

  /* ---------- helpers ---------- */
  function norm(s) { return String(s || '').trim().toLowerCase().replace(/\s+/g, ' '); }   /* must match tools/seal.js */
  function b64(s) { var b = atob(s), a = new Uint8Array(b.length), i; for (i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function sfx(n) { try { D.audio && D.audio.sfx(n, 0); } catch (e) {} }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  function load() {
    if (!loading) {
      loading = fetch(FILE, { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (j) { sealed = j && j.v === 1 && j.data ? j : null; return sealed; });
    }
    return loading;
  }

  function decrypt(pass) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(norm(pass)), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(sealed.salt), iterations: sealed.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    }).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(sealed.iv) }, key, b64(sealed.data));
    }).then(function (buf) { return JSON.parse(new TextDecoder().decode(buf)); });
  }

  /* ---------- the overlay ---------- */
  function build() {
    var o = el('div', 'sx'); o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Restricted area');
    o.innerHTML =
      '<div class="sx__scan" aria-hidden="true"></div><div class="sx__hearts" aria-hidden="true"></div>' +
      '<button class="sx__x" type="button" aria-label="Close">ESC</button>' +
      '<div class="sx__term">' +
        '<p class="sx__tag">TOP SECRET &nbsp;//&nbsp; EYES ONLY</p>' +
        '<form class="sx__form" autocomplete="off"><label for="sxIn">PASSPHRASE</label>' +
          '<span class="sx__row"><i aria-hidden="true">&gt;</i><input id="sxIn" type="password" inputmode="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="80"><button type="submit" aria-label="Unlock">↵</button></span></form>' +
        '<p class="sx__msg" role="status" aria-live="polite"></p>' +
        '<div class="sx__bar" aria-hidden="true"><b></b></div>' +
      '</div>' +
      '<div class="sx__show" hidden><pre class="sx__art" aria-label="ASCII art"></pre><h2 class="sx__title"></h2><p class="sx__note"></p></div>';
    document.body.appendChild(o);
    ui = {
      o: o, x: o.querySelector('.sx__x'), term: o.querySelector('.sx__term'), form: o.querySelector('.sx__form'), input: o.querySelector('input'),
      msg: o.querySelector('.sx__msg'), bar: o.querySelector('.sx__bar b'), show: o.querySelector('.sx__show'), art: o.querySelector('.sx__art'),
      title: o.querySelector('.sx__title'), note: o.querySelector('.sx__note'), hearts: o.querySelector('.sx__hearts')
    };
    ui.x.addEventListener('click', close);
    ui.form.addEventListener('submit', function (e) { e.preventDefault(); attempt(); });
    o.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {   /* keep focus inside */
        var f = [ui.x].concat(ui.term.hidden || ui.term.classList.contains('gone') ? [] : [ui.input, ui.form.querySelector('button')]);
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  /* everything behind the overlay goes inert, so keys, taps and screen readers stay in here */
  var frozen = [];
  function freeze() {
    frozen = [];
    Array.prototype.forEach.call(document.body.children, function (c) {
      if (c === ui.o || c.tagName === 'SCRIPT' || c.classList.contains('cur') || c.classList.contains('toast') || c.hasAttribute('inert')) return;
      c.setAttribute('inert', ''); frozen.push(c);
    });
  }
  function thaw() { frozen.forEach(function (c) { c.removeAttribute('inert'); }); frozen = []; }

  function say(t, bad) { ui.msg.textContent = t; ui.msg.classList.toggle('bad', !!bad); }

  function openPrompt() {
    if (open) return;
    if (!(window.crypto && crypto.subtle)) return;   /* needs https (or localhost) */
    load().then(function (s) {
      if (!s || open) return;                          /* no sealed file: stay completely silent */
      if (!ui) build();
      open = true; busy = false; tries = 0;
      lastFocus = document.activeElement;
      ui.term.classList.remove('gone'); ui.show.hidden = true; ui.art.textContent = ''; ui.hearts.textContent = '';
      ui.input.value = ''; say('Restricted. Type the passphrase.'); ui.bar.style.transform = 'scaleX(0)';
      ui.o.classList.remove('is-open', 'is-art'); void ui.o.offsetWidth;
      freeze(); root.classList.add('sx-open'); ui.o.classList.add('is-open');
      sfx('whoosh');
      setTimeout(function () { try { ui.input.focus({ preventScroll: true }); } catch (e) { ui.input.focus(); } }, reduce ? 0 : 350);
    });
  }

  function close() {
    if (!open) return;
    open = false; busy = false;
    ui.o.classList.remove('is-open', 'is-art'); root.classList.remove('sx-open'); thaw();
    ui.art.textContent = ''; ui.input.value = '';
    if (/^#secret$/i.test(location.hash)) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  function attempt() {
    if (busy) return;
    var pass = ui.input.value;
    if (!norm(pass)) { say('Type the passphrase first.', true); return; }
    busy = true; say('Checking…'); ui.bar.style.transition = 'transform 1.1s cubic-bezier(.2,.8,.2,1)'; ui.bar.style.transform = 'scaleX(.9)';
    var t0 = Date.now();
    decrypt(pass).then(function (data) {
      var left = Math.max(0, 700 - (Date.now() - t0));
      return wait(left).then(function () { return data; });
    }).then(function (data) {
      if (!open) return;
      ui.bar.style.transition = 'transform .25s'; ui.bar.style.transform = 'scaleX(1)';
      say('Access granted.'); sfx('copy');
      return wait(550).then(function () { reveal(data); });
    }).catch(function () {
      if (!open) return;
      tries++; busy = false; sfx('click');
      ui.bar.style.transition = 'none'; ui.bar.style.transform = 'scaleX(0)';
      say(tries > 2 ? 'Access denied. Only one person knows this.' : 'Access denied.', true);
      ui.term.classList.remove('shake'); void ui.term.offsetWidth; ui.term.classList.add('shake');
      ui.input.value = ''; ui.input.focus();
    });
  }

  /* make the art as big as it can be while still fitting the screen */
  function fit(lines, hasText) {
    var rows = lines.length, cols = 1, i, probe, cw;
    for (i = 0; i < rows; i++) if (lines[i].length > cols) cols = lines[i].length;
    probe = el('span', null, new Array(41).join('M')); probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:400 100px/1 ' + getComputedStyle(ui.art).fontFamily;
    ui.o.appendChild(probe); cw = probe.getBoundingClientRect().width / 40 / 100; probe.remove();
    if (!cw || cw < .3) cw = .6;
    var w = Math.min(innerWidth * 0.92, 1200), h = innerHeight * (hasText ? 0.64 : 0.82);
    var fs = Math.min(w / (cols * cw), h / (rows * 1.0), 26);
    return Math.max(fs, 2);
  }

  function reveal(data) {
    var art = String(data.art || '').replace(/\r\n?/g, '\n').replace(/\s+$/, ''), lines = art.split('\n');
    var hasText = !!(data.title || data.note);
    ui.art.textContent = '';
    var step = reduce ? 0 : Math.min(0.035, 2.4 / Math.max(lines.length, 1));
    var frag = document.createDocumentFragment();
    lines.forEach(function (ln, i) {
      var s = el('span', 'sxl', ln + '\n'); s.style.animationDelay = (i * step).toFixed(3) + 's'; frag.appendChild(s);
    });
    ui.art.appendChild(frag);
    ui.title.textContent = data.title || ''; ui.note.textContent = data.note || '';
    ui.title.hidden = !data.title; ui.note.hidden = !data.note;
    ui.show.hidden = false; ui.term.classList.add('gone');
    ui.art.style.fontSize = fit(lines, hasText).toFixed(2) + 'px';
    ui.o.classList.add('is-art'); sfx('whoosh');
    ui.note.style.animationDelay = ui.title.style.animationDelay = (lines.length * step + 0.3).toFixed(2) + 's';
    hearts();
    ui.x.focus();
    busy = false;
  }

  function hearts() {
    if (reduce) return;
    var h = ui.hearts, n = innerWidth < 600 ? 10 : 18, i, s;
    for (i = 0; i < n; i++) {
      s = el('i', null, '♥');
      s.style.cssText = 'left:' + (Math.random() * 100).toFixed(1) + '%;font-size:' + (10 + Math.random() * 20).toFixed(0) + 'px;animation-duration:' + (7 + Math.random() * 7).toFixed(1) + 's;animation-delay:' + (Math.random() * 6).toFixed(1) + 's';
      h.appendChild(s);
    }
  }

  window.addEventListener('resize', function () {
    if (open && ui && ui.o.classList.contains('is-art')) {
      var lines = ui.art.textContent.replace(/\n$/, '').split('\n');
      ui.art.style.fontSize = fit(lines, !ui.title.hidden || !ui.note.hidden).toFixed(2) + 'px';
    }
  });

  /* the art breathes with the beat */
  var prevBeat = D.onBeat;
  D.onBeat = function (s) {
    if (prevBeat) prevBeat(s);
    if (open && ui && ui.o.classList.contains('is-art') && (s & 3) === 0 && !reduce) {
      ui.art.classList.remove('pulse'); void ui.art.offsetWidth; ui.art.classList.add('pulse');
    }
  };

  /* ---------- the three ways in ---------- */
  var KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  window.addEventListener('keydown', function (e) {
    if (open || e.metaKey || e.ctrlKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
    held.push(String(e.key).toLowerCase()); if (held.length > KONAMI.length) held.shift();
    if (held.length === KONAMI.length && held.every(function (k, i) { return k === KONAMI[i]; })) { held = []; openPrompt(); }
  });

  var taps = [];
  var logo = document.getElementById('logo');
  if (logo) logo.addEventListener('click', function (e) {
    var now = Date.now(); taps.push(now); taps = taps.filter(function (t) { return now - t < 4000; });
    if (taps.length >= 7) { taps = []; e.preventDefault(); openPrompt(); }
  });

  function checkHash() { if (/^#secret$/i.test(location.hash)) openPrompt(); }
  window.addEventListener('hashchange', checkHash);
  if (document.readyState === 'complete') setTimeout(checkHash, 600); else window.addEventListener('load', function () { setTimeout(checkHash, 900); });

  D.secret = { open: openPrompt, close: close };
})();
