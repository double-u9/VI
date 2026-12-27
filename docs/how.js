/* VI site: classifier lab, token bucket and failover demo for how.html */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var V = window.VI, reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NAMES = { TRANSFER: 'تحويل', BILL_INQUIRY: 'فواتير وقوائم', CONTACTS_INQUIRY: 'الدفتر', BALANCE_INQUIRY: 'الرصيد', TRANSACTIONS_INQUIRY: 'الحركات' };
  var q = $('#q'), scores = $('#scores');
  Object.keys(NAMES).forEach(function (k) { var d = document.createElement('div'); d.className = 'score'; d.dataset.k = k; d.innerHTML = '<span>' + NAMES[k] + ' <small class="num" style="opacity:.6">' + k + '</small></span><span class="b"><b></b></span><span class="v">0.00</span>'; scores.appendChild(d); });
  ['شمرلي فليسات لأبو علي', 'شكد كاعد بمحفظتي هسة', 'شنو القوائم اللي مكسورة علية', 'منو مسجل يمي بالدفتر', 'وين راحت البيزات هالشهر', 'الجو حلو اليوم'].forEach(function (s) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.style.borderColor = 'rgba(0,0,0,.25)'; b.textContent = s; b.addEventListener('click', function () { q.value = s; run(); }); $('#qChips').appendChild(b);
  });
  function run() {
    var r = V.classify(q.value);
    Array.prototype.forEach.call(scores.children, function (d) { var v = r.scores[d.dataset.k] || 0; d.querySelector('b').style.width = (v * 100).toFixed(1) + '%'; d.querySelector('.v').textContent = v.toFixed(2); d.classList.toggle('top', r.intent === d.dataset.k && r.isConfident); });
    $('#thr').textContent = (r.isConfident ? 'واثق: ' + NAMES[r.intent] + ' (' + r.confidence.toFixed(2) + ' ≥ 0.82)' : 'مو واثق (أقل من 0.82)، فيرجع للقواعد أو يسأل') + ' · ' + r.ms.toFixed(2) + ' ms';
    var f = Object.keys(r.features).sort(function (a, b) { return r.features[b] - r.features[a]; });
    $('#fc').textContent = f.length;
    $('#feats').innerHTML = f.slice(0, 80).map(function (k) { var cls = k.indexOf('wb:') === 0 ? 'wb' : (k.indexOf('w:') === 0 ? 'w' : ''); return '<span class="' + cls + '">' + k.replace(/[&<>]/g, '') + '</span>'; }).join('');
  }
  q.addEventListener('input', run); run();

  // token bucket: capacity 30, refill 30 per minute
  var cap = 30, tokens = 30, last = performance.now(), bk = $('#bk'), cells = [];
  for (var i = 0; i < cap; i++) { var c = document.createElement('i'); bk.appendChild(c); cells.push(c); }
  function refill() { var now = performance.now(); tokens = Math.min(cap, tokens + (now - last) / 2000); last = now; }
  function paint() { refill(); var n = Math.floor(tokens); cells.forEach(function (c, i) { c.classList.toggle('off', i >= n); }); }
  function req() {
    refill(); var h = $('#hdrs');
    if (tokens >= 1) { tokens -= 1; h.innerHTML = '<span class="good">HTTP 200</span>\nX-RateLimit-Limit: 30\nX-RateLimit-Remaining: ' + Math.floor(tokens); }
    else { var wait = Math.ceil((1 - tokens) * 2); h.innerHTML = '<span class="bad">HTTP 429 Too Many Requests</span>\nX-RateLimit-Limit: 30\nX-RateLimit-Remaining: 0\nRetry-After: ' + wait; }
    paint();
  }
  $('#one').addEventListener('click', req);
  $('#burst').addEventListener('click', function () { var k = 0; (function s() { req(); if (++k < 40) setTimeout(s, reduce ? 0 : 35); })(); });
  setInterval(paint, 500); paint();

  // failover demo
  var mods = document.querySelectorAll('.model'), live = 0;
  function show() { Array.prototype.forEach.call(mods, function (m, i) { m.classList.toggle('down', i < live); m.classList.toggle('live', i === live); }); }
  show();
  $('#fail').addEventListener('click', function () {
    var msg = $('#failMsg');
    if (live >= mods.length - 1) { live = 0; show(); msg.textContent = 'رجعنا للمحلي.'; this.textContent = 'طفّي الموديل الشغال'; return; }
    var name = mods[live].querySelector('b').textContent; msg.textContent = name + ' ما يرد… انتظار 1 ثانية، 2، 4…';
    var self = this; self.disabled = true;
    setTimeout(function () { live++; show(); msg.textContent = 'تحول إلى ' + mods[live].querySelector('b').textContent + '.'; self.disabled = false; if (live >= mods.length - 1) self.textContent = 'رجّع الكل'; }, reduce ? 0 : 1400);
  });
})();
