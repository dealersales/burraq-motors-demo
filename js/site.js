/* Burraq Motors demo — nav, consent + analytics, gallery, stock filter, calculator.
   No dependencies. Everything degrades: with JS off the stock list is still all there. */
(function () {
  'use strict';

  /* ---------- mobile nav ---------- */
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- open / closed, computed not frozen ---------- */
  var state = document.getElementById('openstate');
  var dot = document.getElementById('dot');
  if (state) {
    var now = new Date();
    var day = now.getDay();                                          // 0 Sun .. 6 Sat
    var mins = now.getHours() * 60 + now.getMinutes();
    if (day >= 1 && day <= 6 && mins >= 540 && mins < 1080) {          // Mon-Sat 9-6
      state.textContent = 'Open now';
    } else {
      state.textContent = 'Closed';
      if (dot) dot.style.background = '#8a8a8a';
    }
  }

  /* ---------- cookie consent, then analytics ---------- */
  var KEY = 'burraq-consent';

  function loadGTM() {
    if (window.__gtmLoaded || !window.GTM_ID) return;
    window.__gtmLoaded = true;
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + window.GTM_ID;
    document.head.appendChild(s);
  }

  function bar() {
    if (localStorage.getItem(KEY)) { if (localStorage.getItem(KEY) === 'all') loadGTM(); return; }
    var d = document.createElement('div');
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Cookies');
    d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:16px;z-index:200;' +
      'background:#0d0d0d;color:#e8e8e8;padding:18px 20px;display:flex;gap:18px;' +
      'align-items:center;flex-wrap:wrap;box-shadow:0 18px 50px rgba(0,0,0,.4);' +
      'max-width:820px;margin:0 auto;border-left:3px solid #b91c1c;font-size:13.5px';
    d.innerHTML = '<div style="flex:1;min-width:260px;line-height:1.5">We use cookies to see ' +
      'which cars people look at, so we can stock more of them. Nothing loads until you choose.' +
      '</div><div style="display:flex;gap:8px">' +
      '<button id="c-no" style="background:none;border:1px solid #555;color:#e8e8e8;' +
      'padding:11px 16px;font-weight:600">Essential only</button>' +
      '<button id="c-yes" style="background:#b91c1c;border:1px solid #b91c1c;color:#fff;' +
      'padding:11px 18px;font-weight:700">Accept</button></div>';
    document.body.appendChild(d);
    d.querySelector('#c-yes').addEventListener('click', function () {
      localStorage.setItem(KEY, 'all'); loadGTM(); d.remove();
    });
    d.querySelector('#c-no').addEventListener('click', function () {
      localStorage.setItem(KEY, 'essential'); d.remove();
    });
  }
  if (document.querySelector('script[src="js/site.js"],script[src$="site.js"]')) bar();

  /* ---------- conversion events ---------- */
  function track(name, params) {
    if (localStorage.getItem(KEY) !== 'all') return;
    window.dataLayer.push(Object.assign({ event: name }, params || {}));
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (h.indexOf('tel:') === 0) track('call_click', { link_url: h });
    else if (h.indexOf('wa.me') > -1) track('whatsapp_click', { link_url: h });
    else if (h.indexOf('/cars/') > -1 || /^cars\//.test(h)) {
      track('vehicle_view', { vehicle: h });
    }
  });

  /* ---------- gallery ---------- */
  var main = document.getElementById('galmain');
  if (main) {
    document.querySelectorAll('.gal__thumbs button').forEach(function (b) {
      b.addEventListener('click', function () {
        var src = b.getAttribute('data-src');
        if (src) { main.src = src; }
      });
    });
  }

  /* ---------- stock filter ---------- */
  var stock = document.getElementById('stock');
  if (stock) {
    var cards = Array.prototype.slice.call(stock.querySelectorAll('.car'));
    var f = {};
    document.querySelectorAll('#filters select').forEach(function (s) {
      f[s.getAttribute('data-f')] = s;
      s.addEventListener('change', apply);
    });
    var counter = document.querySelector('#count b');
    var urlq = new URLSearchParams(location.search);
    if (urlq.get('make') && f.make) { f.make.value = urlq.get('make'); }
    if (urlq.get('shop') && f.shop) { f.shop.value = urlq.get('shop'); }
    if (urlq.get('fuel') && f.fuel) { f.fuel.value = urlq.get('fuel'); }

    function apply() {
      var make = f.make ? f.make.value : '';
      var fuel = f.fuel ? f.fuel.value : '';
      var shop = f.shop ? f.shop.value : '';
      var max = f.max ? parseFloat(f.max.value || 0) : 0;
      var shown = 0;
      cards.forEach(function (c) {
        var ok = (!make || c.dataset.make === make) &&
                 (!fuel || c.dataset.fuel === fuel) &&
                 (!shop || c.dataset.shop === shop) &&
                 (!max || parseFloat(c.dataset.price || 0) <= max);
        c.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      if (counter) counter.textContent = shown;
      var sort = f.sort ? f.sort.value : '';
      if (sort) {
        var sorted = cards.slice().sort(function (a, b) {
          if (sort === 'price-asc') return a.dataset.price - b.dataset.price;
          if (sort === 'year-desc') return b.dataset.year - a.dataset.year;
          return b.dataset.price - a.dataset.price;
        });
        sorted.forEach(function (c) { stock.appendChild(c); });
      }
      var msg = document.getElementById('nomatch');
      if (!shown) {
        if (!msg) {
          msg = document.createElement('p');
          msg.id = 'nomatch';
          msg.style.cssText = 'padding:40px 0;font-size:15px;color:#5c5c5c';
          msg.innerHTML = 'Nothing matches that combination right now. ' +
            '<a href="contact.html" style="color:#b91c1c;font-weight:700">Tell us what you ' +
            'are after</a> — we buy to order.';
          stock.appendChild(msg);
        }
        msg.style.display = '';
      } else if (msg) { msg.style.display = 'none'; }
    }
    apply();
  }

  /* ---------- finance calculator ---------- */
  var price = document.getElementById('c-price');
  if (price) {
    var dep = document.getElementById('c-dep'), term = document.getElementById('c-term'),
        out = document.getElementById('c-out');
    // Flat rate, matching the dealer's own regulated example:
    // capital + 6.8% fixed per year, spread over the term.
    function calc() {
      var p = Math.max(0, parseFloat(price.value || 0));
      var d = Math.min(p, Math.max(0, parseFloat(dep.value || 0)));
      var n = Math.max(12, Math.min(60, parseFloat(term.value || 60)));
      var credit = p - d;
      var pm = credit / n + credit * 0.068 / 12;
      out.textContent = '£' + (pm || 0).toFixed(2);
    }
    [price, dep, term].forEach(function (el) { el.addEventListener('input', calc); });
    calc();
  }
})();
