/* VI site: the hero instrument, the stream demo, slide to confirm, ledger and receipt. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var V = window.VI;

  // ---------- ViHaptics (port of the project's procedural sounds) ----------
  var ac = null, soundOn = false;
  try { soundOn = localStorage.getItem('vi_site_sound') === '1'; } catch (e) {}
  function ctx() { if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  function tone(f, t0, dur, vol, type, f2) {
    var c = ctx(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, c.currentTime + t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, c.currentTime + t0 + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime + t0);
    g.gain.exponentialRampToValueAtTime(vol, c.currentTime + t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t0 + dur);
    o.connect(g); g.connect(c.destination); o.start(c.currentTime + t0); o.stop(c.currentTime + t0 + dur + 0.02);
  }
  var sfx = {
    click: function () { if (soundOn) tone(2200, 0, 0.008, 0.12, 'sine', 1200); },
    chime: function () { if (!soundOn) return; [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, i * 0.07, 0.9 - i * 0.1, 0.13); }); tone(2093, 0.28, 0.9, 0.04); },
    thud: function () { if (!soundOn) return; tone(150, 0, 0.13, 0.22, 'sine'); tone(110, 0, 0.13, 0.18, 'sine'); }
  };
  var sBtn = $('#sound');
  function paintSound() { sBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false'); sBtn.querySelector('span').textContent = soundOn ? 'الصوت شغّال' : 'الصوت'; }
  sBtn.addEventListener('click', function () { soundOn = !soundOn; try { localStorage.setItem('vi_site_sound', soundOn ? '1' : '0'); } catch (e) {} paintSound(); if (soundOn) { ctx(); sfx.chime(); } });
  paintSound();
  function buzz(p) { if (navigator.vibrate && !reduce) try { navigator.vibrate(p); } catch (e) {} }

  // ---------- bar ----------
  var bar = $('#bar');
  function onScroll() { bar.classList.toggle('solid', scrollY > 40); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ---------- knot canvas: your words move the threads ----------
  var cv = $('#knot'), g = cv.getContext('2d'), W = 0, H = 0, dpr = 1, energy = 0, mood = 'ok', heroVisible = true, raf = 0, t = 0;
  function size() { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; if (reduce) draw(); }
  var COLORS = { ok: ['#d6f23a', '#14a088'], ask: ['#b9a6ff', '#5b2fd6'], warn: ['#ffd27a', '#f5a524'] };
  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var wide = W > 900, cx = wide ? W * 0.3 : W * 0.5, cy = wide ? H * 0.42 : H * 0.3, R = Math.min(W * (wide ? 0.26 : 0.46), H * 0.3);
    var col = COLORS[mood] || COLORS.ok, gr = g.createLinearGradient(cx, cy - R, cx, cy + R);
    gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]);
    g.strokeStyle = gr; g.lineWidth = 1.15; g.globalCompositeOperation = 'lighter';
    var N = wide ? 34 : 26, STEPS = 170, rot = t * 0.05;
    for (var i = 0; i < N; i++) {
      var k = (i - N / 2) / N, ph = i * 0.05 + t * 0.12;
      g.globalAlpha = 0.16 + 0.34 * (1 - Math.abs(k) * 2);
      g.beginPath();
      for (var s = 0; s <= STEPS; s++) {
        var a = (s / STEPS) * Math.PI * 2;
        var r = R * (0.6 + 0.36 * Math.cos(2 * a + ph * 0.6) + k * 0.22) + Math.sin(5 * a + t * 2.2 + i) * R * 0.05 * energy;
        var x = cx + r * Math.cos(a + rot), y = cy + r * 0.92 * Math.sin(a + rot) + Math.sin(3 * a + ph) * R * 0.06;
        if (s) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function loop() { raf = 0; if (!heroVisible || document.hidden) return; t += 0.016; energy *= 0.965; draw(); raf = requestAnimationFrame(loop); }
  function kick() { if (!reduce && !raf) raf = requestAnimationFrame(loop); }
  addEventListener('resize', size); size();
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { heroVisible = e[0].isIntersecting; kick(); }).observe($('#top'));
  document.addEventListener('visibilitychange', kick);
  if (reduce) draw(); else kick();

  // ---------- hero instrument ----------
  var say = $('#say'), wrapEl = $('#sayWrap');
  var PHRASES = ['دزله 50 ألف لحسين', 'طيرلي خمسين الف لسيف', 'شكد رصيدي هسة؟', 'سدد كل الفواتير دفعة وحدة', 'دز 100 ألف لأحمد', 'صفّيلي اشتراك النت', 'دز 250 ألف لأحمد كمال', 'منو مسجل يمي بالدفتر؟', 'حول 45 ألف لأم مصطفى', 'شنو القوائم اللي مكسورة علية؟', 'ما أعرفه، عوف الموضوع', 'أريد أحول خمسين ألف'];
  var NAMES = { TRANSFER: 'تحويل', BALANCE_INQUIRY: 'سؤال عن الرصيد', BILL_INQUIRY: 'سؤال عن القوائم', BILL_PAYMENT: 'دفع فاتورة', PAY_ALL_BILLS: 'سداد كل القوائم', CONTACTS_INQUIRY: 'سؤال عن الدفتر', TRANSACTIONS_INQUIRY: 'سؤال عن الحركات', ADD_CONTACT: 'إضافة شخص', CANCEL: 'إلغاء', CONFIRM: 'موافقة' };
  var SHORT = { TRANSFER: 'تحويل', BILL_INQUIRY: 'قوائم', CONTACTS_INQUIRY: 'الدفتر', BALANCE_INQUIRY: 'رصيد', TRANSACTIONS_INQUIRY: 'حركات' };
  var chips = $('#chips');
  PHRASES.forEach(function (p) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.setAttribute('role', 'listitem'); b.textContent = p; b.addEventListener('click', function () { stopDemo(); setSay(p); sfx.click(); }); chips.appendChild(b); });
  var barsEl = $('#bars');
  Object.keys(SHORT).forEach(function (k) { var d = document.createElement('div'); d.dataset.k = k; d.innerHTML = '<span><b></b></span>' + SHORT[k]; barsEl.appendChild(d); });

  function grow() { say.style.height = 'auto'; say.style.height = say.scrollHeight + 'px'; }
  var last = null;
  function cell(id, val, sub, cls) { var c = $(id); c.className = 'cell' + (cls ? ' ' + cls : ''); c.querySelector('strong').textContent = val; c.querySelector('em').textContent = sub || ''; }
  function amountWords(n) { return n % 1000 === 0 ? (n / 1000) + ' ألف' : String(n); }
  function analyse(fromUser) {
    grow();
    var r = V.route(say.value); last = r;
    var sem = r.sem;
    $$('div', barsEl).forEach(function (d) { var v = sem.scores[d.dataset.k] || 0; d.querySelector('b').style.width = Math.round(v * 100) + '%'; d.classList.toggle('top', sem.isConfident && sem.intent === d.dataset.k); });
    wrapEl.style.setProperty('--fill', say.value.trim() ? Math.max(0.08, sem.confidence) : 0);
    if (!say.value.trim()) { cell('#cIntent', '…'); cell('#cAmt', '…'); cell('#cTo', '…'); $('#replyText').textContent = 'اكتب أي جملة، وفاي يفكها كدامك.'; $('#reply').className = 'reply'; $('#cands').innerHTML = ''; mood = 'ok'; return; }
    cell('#cIntent', r.intent ? NAMES[r.intent] || r.intent : 'مو واضح', r.rule ? r.rule + (r.rule === 'semanticClassifier' ? ' ' + sem.confidence.toFixed(2) : '') : sem.ms.toFixed(2) + ' ms', r.intent ? 'on' : '');
    var amt = r.amount, warn = r.tone === 'warn';
    cell('#cAmt', amt ? V.fmt(amt) + ' د.ع' : '—', amt ? '≈ $' + V.usd(amt) : '', amt ? (warn ? 'warn' : 'on') : '');
    var to = r.to ? r.to.label : (r.candidates.length ? 'أحمد؟' : (r.bills.length ? r.bills.map(function (b) { return b.name; }).join(' + ') : '—'));
    cell('#cTo', to, r.to && r.to.alias ? r.to.alias : (r.candidates.length ? r.candidates.length + ' بنفس الاسم' : ''), r.to || r.bills.length ? 'on' : (r.candidates.length ? 'warn' : ''));
    var rep = $('#reply'); rep.className = 'reply' + (warn ? ' warn' : '');
    $('#replyText').textContent = r.reply;
    var old = rep.querySelector('.go'); if (old) old.remove();
    if (r.stage === 'transfer' || r.stage === 'bills') {
      var nop = r.stage === 'transfer' ? { kind: 'transfer', to: r.to, amount: r.amount } : { kind: 'bills', bills: r.bills };
      if (fromUser) setOp(nop);
      var go = document.createElement('a'); go.className = 'btn go'; go.href = '#slide'; go.textContent = 'اسحب للتأكيد'; rep.appendChild(go);
      go.addEventListener('click', function () { stopDemo(); setOp(nop); });
    }
    if (r.stage === 'cancel' && fromUser) clearOp();
    if (/TRANSACTIONS|CONTACTS/.test(r.intent || '')) { var g2 = document.createElement('a'); g2.className = 'btn ghost go'; g2.href = '#ledger'; g2.textContent = 'الدفتر'; rep.appendChild(g2); }
    var cands = $('#cands'); cands.innerHTML = '';
    r.candidates.forEach(function (p, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = (i + 1) + '. ' + p.label + ' (' + p.alias + ')'; b.addEventListener('click', function () { stopDemo(); setSay('دز ' + (r.amount ? amountWords(r.amount) + ' ل' : 'ل') + p.label); }); cands.appendChild(b); });
    mood = warn ? 'warn' : (r.tone === 'ask' ? 'ask' : 'ok');
    if (fromUser) { energy = Math.min(1.6, energy + 0.5); kick(); }
    $('#speak').hidden = !('speechSynthesis' in window);
  }
  function setSay(v) { say.value = v; analyse(true); }
  var deb = 0;
  say.addEventListener('input', function () { stopDemo(); clearTimeout(deb); energy = Math.min(1.6, energy + 0.25); kick(); deb = setTimeout(function () { analyse(true); }, 60); });
  say.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (last && (last.stage === 'transfer' || last.stage === 'bills')) location.hash = '#slide'; } });
  $('#clear').addEventListener('click', function () { stopDemo(); setSay(''); say.focus(); });

  // demo typing until the visitor touches anything
  var demo = !reduce, di = 0, dTimer = 0;
  function stopDemo() { if (demo) { demo = false; clearTimeout(dTimer); } }
  function typeNext() {
    if (!demo) return;
    var p = PHRASES[di % PHRASES.length], n = 0; di++;
    (function step() {
      if (!demo) return;
      say.value = p.slice(0, ++n); analyse(false); energy = Math.min(1.2, energy + 0.12); kick();
      if (n < p.length) dTimer = setTimeout(step, 55 + Math.random() * 60);
      else dTimer = setTimeout(function () { if (!demo) return; (function back() { if (!demo) return; say.value = say.value.slice(0, -2); grow(); if (say.value) dTimer = setTimeout(back, 18); else dTimer = setTimeout(typeNext, 250); })(); }, 2600);
    })();
  }
  say.addEventListener('focus', stopDemo);
  say.addEventListener('pointerdown', stopDemo);
  if (demo) dTimer = setTimeout(typeNext, 700); else setTimeout(function () { setSay(PHRASES[0]); }, 0);

  // voice in (Web Speech, like the project) and voice out
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition, mic = $('#mic');
  if (SR) {
    mic.hidden = false; var rec = null;
    mic.addEventListener('click', function () {
      stopDemo();
      if (rec) { rec.stop(); return; }
      rec = new SR(); rec.lang = 'ar-IQ'; rec.interimResults = true; rec.maxAlternatives = 1;
      mic.classList.add('live'); mic.setAttribute('aria-label', 'وكف التسجيل');
      rec.onresult = function (e) { var s = ''; for (var i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; setSay(s); };
      rec.onend = rec.onerror = function () { mic.classList.remove('live'); mic.setAttribute('aria-label', 'احچي بالمايك'); rec = null; };
      try { rec.start(); } catch (e) { rec.onend(); }
    });
  }
  $('#speak').addEventListener('click', function () {
    if (!last || !last.reply) return;
    speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(last.reply); u.lang = 'ar-IQ';
    var vs = speechSynthesis.getVoices().filter(function (v) { return /^ar/i.test(v.lang); }); if (vs.length) u.voice = vs[0];
    speechSynthesis.speak(u);
  });

  // ---------- stream demo (sliding window, like streamParser.js) ----------
  var RAW = 'تمام عيوني، جهزتلك التحويل لحسين بخمسين ألف. <<<DB_ACTION>>>{"action":"STAGE_TRANSFER","to":"cnt_2005","amount":50000}<<<END_DB_ACTION>>> هسه اسحب حتى تأكد.';
  var sRaw = $('#sRaw'), sScr = $('#sScreen'), sAct = $('#sAct'), sTimer = 0;
  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function runStream() {
    clearTimeout(sTimer);
    var chunks = [], i = 0; while (i < RAW.length) { var n = 2 + Math.floor(Math.random() * 5); chunks.push(RAW.slice(i, i + n)); i += n; }
    var raw = '', shown = '', pend = '', inside = false, buf = '', k = 0, OPEN = '<<<DB_ACTION>>>', CLOSE = '<<<END_DB_ACTION>>>';
    sAct.textContent = '…'; sScr.textContent = ''; sRaw.textContent = '';
    function feed(tok) {
      raw += tok;
      if (inside) { buf += tok; var e = buf.indexOf(CLOSE); if (e > -1) { try { sAct.textContent = JSON.stringify(JSON.parse(buf.slice(0, e)), null, 2); } catch (x) { sAct.textContent = buf.slice(0, e); } inside = false; pend = buf.slice(e + CLOSE.length); buf = ''; } else return; }
      else pend += tok;
      var o = pend.indexOf(OPEN);
      if (o > -1) { shown += pend.slice(0, o); buf = pend.slice(o + OPEN.length); pend = ''; inside = true; var e2 = buf.indexOf(CLOSE); if (e2 > -1) { feed(''); } return; }
      // hold back any tail that could be the start of the tag
      var hold = 0; for (var L = Math.min(OPEN.length - 1, pend.length); L > 0; L--) { if (OPEN.indexOf(pend.slice(-L)) === 0) { hold = L; break; } }
      shown += pend.slice(0, pend.length - hold); pend = pend.slice(pend.length - hold);
    }
    (function step() {
      if (k >= chunks.length) { shown += pend; pend = ''; paint(); return; }
      feed(chunks[k++]); paint();
      sTimer = setTimeout(step, reduce ? 0 : 70);
    })();
    function paint() {
      var e = esc(raw), a = e.indexOf('&lt;&lt;&lt;DB_ACTION'), z, ce = 'END_DB_ACTION&gt;&gt;&gt;';
      if (a >= 0) { z = e.indexOf(ce, a); z = z < 0 ? e.length : z + ce.length; e = e.slice(0, a) + '<span class="iso" dir="ltr">' + e.slice(a, z) + '</span>' + e.slice(z); }
      sRaw.innerHTML = e.replace(/&lt;&lt;&lt;(END_)?DB_ACTION&gt;&gt;&gt;/g, function (m) { return '<span class="tag">' + m + '</span>'; });
      sScr.textContent = shown.replace(/\s+/g, ' ');
    }
  }
  $('#sPlay').addEventListener('click', runStream);
  if ('IntersectionObserver' in window) { var so = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { runStream(); so.disconnect(); } }, { threshold: 0.3 }); so.observe($('#brain')); } else runStream();

  // ---------- slide to confirm ----------
  var op = null, NOTES = [5000, 10000, 25000, 50000, 100000, 250000, 500000];
  var people = $('#people'), wheel = $('#wheel');
  V.wallet().contacts.forEach(function (p) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'person'; b.dataset.id = p.id; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<i>' + p.label.replace('أم ', '').charAt(0) + '</i><span>' + p.label + (p.alias ? ' <small>' + p.alias + '</small>' : '') + '</span>';
    b.addEventListener('click', function () { sfx.click(); var a = op && op.kind === 'transfer' ? op.amount : 50000; setOp({ kind: 'transfer', to: p, amount: a }); });
    people.appendChild(b);
  });
  NOTES.forEach(function (n) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'note'; b.dataset.n = n; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<b>' + (n >= 1000 ? (n / 1000) + ' ألف' : n) + '</b><small>≈ $' + V.usd(n) + '</small>';
    b.addEventListener('click', function () {
      var w = V.wallet();
      if (n > w.balance) { sfx.thud(); buzz(40); b.classList.remove('over'); void b.offsetWidth; b.classList.add('over'); $('#cGuard').classList.add('show'); return; }
      sfx.click(); var to = op && op.kind === 'transfer' ? op.to : w.contacts[4]; setOp({ kind: 'transfer', to: to, amount: n });
    });
    wheel.appendChild(b);
  });
  // drag the wheel with a mouse too
  (function () { var down = false, sx = 0, sl = 0, moved = false; wheel.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = wheel.scrollLeft; }); addEventListener('pointerup', function () { down = false; }); wheel.addEventListener('pointermove', function (e) { if (!down) return; if (Math.abs(e.clientX - sx) > 4) moved = true; wheel.scrollLeft = sl - (e.clientX - sx); }); wheel.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true); })();

  var card = $('#card'), track = $('#track'), thumb = $('#thumb'), fill = $('#fill'), txt = $('#trackTxt'), mark = $('#mark');
  function setOp(o) { op = o; renderCard(); }
  function clearOp() { op = null; renderCard(); }
  function renderCard() {
    var w = V.wallet(), items = $('#cItems'), guard = $('#cGuard');
    $$('.person', people).forEach(function (b) { b.setAttribute('aria-pressed', op && op.kind === 'transfer' && op.to.id === b.dataset.id ? 'true' : 'false'); });
    $$('.note', wheel).forEach(function (b) { var n = +b.dataset.n; b.setAttribute('aria-pressed', op && op.kind === 'transfer' && op.amount === n ? 'true' : 'false'); b.classList.toggle('over', n > w.balance); });
    if (!op) {
      $('#cAv').textContent = '؟'; $('#cName').textContent = 'ماكو عملية محضّرة'; $('#cAmount').textContent = '0'; $('#cUsd').textContent = '0.00';
      items.hidden = true; guard.classList.remove('show'); card.classList.remove('high'); track.classList.add('locked'); txt.textContent = 'اختار شخص ومبلغ'; return;
    }
    var amt = op.kind === 'transfer' ? op.amount : op.bills.reduce(function (s, b) { return s + b.amount; }, 0);
    if (op.kind === 'transfer') { $('#cAv').textContent = op.to.label.replace('أم ', '').charAt(0); $('#cName').textContent = op.to.label; items.hidden = true; txt.textContent = 'اسحب لتأكيد التحويل'; }
    else { $('#cAv').textContent = '⚡'; $('#cName').textContent = op.bills.length > 1 ? 'سداد ' + op.bills.length + ' قوائم' : 'فاتورة ' + op.bills[0].name; items.hidden = false; items.innerHTML = op.bills.map(function (b) { return '<li><span>' + b.name + '</span><span class="num">' + V.fmt(b.amount) + '</span></li>'; }).join(''); txt.textContent = 'اسحب لتأكيد الدفع'; }
    $('#cAmount').textContent = V.fmt(amt); $('#cUsd').textContent = V.usd(amt);
    card.classList.toggle('high', amt > 100000);
    var over = amt > w.balance; guard.classList.toggle('show', over); track.classList.toggle('locked', over);
    $('#slideMeta').textContent = over ? 'السحب مقفول لحد ما تختار مبلغ أصغر.' : (amt > 100000 ? 'فوك 100 ألف: البطاقة تتوهج والقفل يصير أوضح.' : 'بالكيبورد: مسافة أو Enter.');
  }
  var max = 0, p = 0, dragging = false, sx = 0, busy = false;
  function measure() { max = track.clientWidth - thumb.offsetWidth - 12; mark.style.insetInlineStart = (6 + thumb.offsetWidth / 2 + 0.88 * max) + 'px'; }
  function setP(v, spring) {
    p = Math.max(0, Math.min(1, v));
    thumb.classList.toggle('spring', !!spring); fill.style.transition = spring ? 'width .55s cubic-bezier(.175,.885,.32,1.275)' : 'none';
    thumb.style.transform = 'translateX(' + (-p * max) + 'px)';
    fill.style.width = (p * max + thumb.offsetWidth / 2 + 6) + 'px';
    txt.style.opacity = String(1 - p * 1.3);
    thumb.setAttribute('aria-valuenow', Math.round(p * 100));
  }
  addEventListener('resize', function () { measure(); setP(p); }); measure(); setP(0);
  thumb.addEventListener('pointerdown', function (e) { if (busy || track.classList.contains('locked')) return; dragging = true; sx = e.clientX; measure(); thumb.setPointerCapture(e.pointerId); sfx.click(); });
  thumb.addEventListener('pointermove', function (e) { if (!dragging) return; var v = (sx - e.clientX) / max; if (getComputedStyle(track).direction === 'ltr') v = -v; setP(v); });
  function release() { if (!dragging) return; dragging = false; if (p >= 0.88) complete(); else { setP(0, true); } }
  thumb.addEventListener('pointerup', release); thumb.addEventListener('pointercancel', release);
  thumb.addEventListener('keydown', function (e) {
    if (busy || track.classList.contains('locked')) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); measure(); setP(1, true); setTimeout(complete, reduce ? 0 : 300); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setP(p + 0.1, true); if (p >= 0.88) complete(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setP(p - 0.1, true); }
  });
  function complete() {
    if (!op) { setP(0, true); return; }
    busy = true; setP(1, true);
    var res = V.commit(op);
    if (!res.ok) { sfx.thud(); buzz(60); $('#cGuard').classList.add('show'); setTimeout(function () { setP(0, true); busy = false; }, 500); return; }
    track.classList.add('done'); txt.style.opacity = '1'; txt.textContent = 'تم. انكتب بالدفتر';
    buzz([15, 30, 20]); sfx.chime(); confetti();
    printReceipt(res.tx);
    setTimeout(function () {
      track.classList.remove('done'); busy = false;
      if (op.kind === 'bills') { var un = V.wallet().bills.filter(function (b) { return !b.paid; }); op = un.length ? { kind: 'bills', bills: un } : { kind: 'transfer', to: V.wallet().contacts[4], amount: 50000 }; }
      renderCard(); setP(0, true);
    }, 2200);
  }
  $('#cancel').addEventListener('click', function () { sfx.click(); clearOp(); setSay('بطلت، الغي العملية'); stopDemo(); });

  // ---------- ledger, pulse, receipt ----------
  var cur = 'iqd', view = 'spent';
  $$('[data-cur]').forEach(function (b) { b.addEventListener('click', function () { cur = b.dataset.cur; $$('[data-cur]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); paintLedger(V.wallet()); }); });
  $$('[data-view]').forEach(function (b) { b.addEventListener('click', function () { view = b.dataset.view; $$('[data-view]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); paintLedger(V.wallet()); }); });
  function money(n) { return cur === 'usd' ? '$' + V.usd(n) : V.fmt(n) + (cur === 'iqd' ? '' : ''); }
  function paintLedger(w) {
    $('#bal').textContent = cur === 'usd' ? '$' + V.usd(w.balance) : V.fmt(w.balance);
    var owed = w.bills.filter(function (b) { return !b.paid; }).reduce(function (s, b) { return s + b.amount; }, 0);
    var a, b, la, lb, ca = '#d6f23a', cb = '#14a088';
    if (view === 'spent') { a = w.spent.transfers; b = w.spent.bills; la = 'تحويلات ' + money(a); lb = 'فواتير ' + money(b); }
    else { a = owed; b = Math.max(0, w.balance - owed); la = 'قوائم مستحقة ' + money(a); lb = 'الباقي الحر ' + money(b); ca = '#f5a524'; cb = '#3a4f45'; }
    var tot = a + b, pa = tot ? a / tot * 100 : 0, pb = tot ? 100 - pa : 0;
    var d1 = $('#d1'), d2 = $('#d2'); d1.setAttribute('stroke', ca); d2.setAttribute('stroke', cb);
    d1.setAttribute('stroke-dasharray', pa.toFixed(2) + ' ' + (100 - pa).toFixed(2)); d2.setAttribute('stroke-dasharray', pb.toFixed(2) + ' ' + (100 - pb).toFixed(2)); d2.setAttribute('stroke-dashoffset', (-pa).toFixed(2));
    $('#l1').textContent = tot || view === 'owed' ? la : 'بعدك ما صرفت شي'; $('#l2').textContent = lb; $('#l1c').style.background = ca; $('#l2c').style.background = cb;
    $('#advice').textContent = owed === 0 ? 'ماكو ولا قائمة مكسورة عليك. عاشت إيدك.' : (owed > w.balance * 0.5 ? 'انتبه، القوائم صارت أكثر من نص رصيدك.' : 'عليك قوائم بـ' + V.fmt(owed) + ' دينار. تكدر تسددها كلها بسحبة وحدة.');
    $('#payAll').hidden = owed === 0;
    var rows = $('#rows');
    if (!w.ledger.length) rows.innerHTML = '<li class="empty" style="display:block;animation:none">بعدك ما سويت ولا حركة. اسحب البطاقة فوك.</li>';
    else rows.innerHTML = w.ledger.map(function (x) { return '<li><b>' + (x.kind === 'transfer' ? 'تحويل إلى ' : 'سداد: ') + x.to + '</b><span class="num">−' + money(x.amount) + '</span><small>' + x.id + ' · ' + x.at.toLocaleTimeString('en-GB') + '</small></li>'; }).join('');
  }
  V.on(paintLedger); paintLedger(V.wallet());
  $('#payAll').addEventListener('click', function () { var un = V.wallet().bills.filter(function (b) { return !b.paid; }); if (!un.length) return; sfx.click(); setOp({ kind: 'bills', bills: un }); location.hash = '#slide'; });
  $('#resetW').addEventListener('click', function () { V.reset(); $('#receiptBox').innerHTML = ''; setOp({ kind: 'transfer', to: V.wallet().contacts[4], amount: 50000 }); analyse(false); });
  function printReceipt(tx) {
    var box = $('#receiptBox');
    box.innerHTML = '<article class="receipt' + (reduce ? '' : ' print') + '" aria-label="وصل العملية">' +
      '<header><b>فاي</b><span>' + (tx.kind === 'transfer' ? 'وصل تحويل' : 'وصل سداد') + '</span></header>' +
      '<span class="stamp">تجريبي</span>' +
      '<div class="tot num">' + V.fmt(tx.amount) + '</div><p style="text-align:center;margin:2px 0 0">دينار عراقي · ≈ $' + V.usd(tx.amount) + '</p>' +
      '<dl><dt>إلى</dt><dd>' + tx.to + '</dd><dt>الوقت</dt><dd class="num">' + tx.at.toLocaleString('en-GB') + '</dd><dt>قبل</dt><dd class="num">' + V.fmt(tx.before) + '</dd><dt>بعد</dt><dd class="num">' + V.fmt(tx.after) + '</dd><dt>الحالة</dt><dd>انكتب بالدفتر</dd></dl>' +
      '<div class="id">' + tx.id + '</div></article>';
  }

  // ---------- confetti ----------
  var fx = $('#fx'), fg = fx.getContext('2d');
  function confetti() {
    if (reduce) return;
    var r = thumb.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    fx.width = innerWidth * d; fx.height = innerHeight * d; fg.setTransform(d, 0, 0, d, 0, 0);
    var parts = [], cols = ['#d6f23a', '#79d86a', '#14a088', '#ffffff', '#b9a6ff'];
    for (var i = 0; i < 70; i++) parts.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 9 - 2, s: 3 + Math.random() * 5, c: cols[i % cols.length], a: Math.random() * 6 });
    var t0 = performance.now();
    (function f(now) {
      var k = (now - t0) / 1300; fg.clearRect(0, 0, innerWidth, innerHeight);
      if (k > 1) return;
      parts.forEach(function (q) { q.vy += 0.28; q.x += q.vx; q.y += q.vy; q.a += 0.2; fg.globalAlpha = 1 - k; fg.fillStyle = q.c; fg.save(); fg.translate(q.x, q.y); fg.rotate(q.a); fg.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); fg.restore(); });
      requestAnimationFrame(f);
    })(t0);
  }

  // ---------- dialect wall ----------
  var WALL1 = ['شكد رصيدي هسة؟', 'طيرلي 50 ألف لسيف', 'شمرلي كاش لأحمد', 'دز 250 ألف لأحمد كمال', 'سدد كل الفواتير دفعة وحدة', 'نعم توكل'];
  var WALL2 = ['شنو القوائم اللي مكسورة علية؟', 'منو مسجل يمي بالدفتر؟', 'صفّيلي اشتراك النت', 'ما أعرفه، عوف الموضوع', 'حول 45 ألف لأم مصطفى', 'شكد باقي بجيبي خردة وفلوس؟'];
  function fillWall(el, list) { list.concat(list).forEach(function (s, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = s; if (i >= list.length) { b.setAttribute('aria-hidden', 'true'); b.tabIndex = -1; } b.addEventListener('click', function () { stopDemo(); setSay(s); sfx.click(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }); el.appendChild(b); }); }
  fillWall($('#m1'), WALL1); fillWall($('#m2'), WALL2);

  // ---------- reveal + copy ----------
  if ('IntersectionObserver' in window && !reduce) { var ro = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }); }, { rootMargin: '0px 0px -10% 0px' }); $$('.reveal').forEach(function (el) { ro.observe(el); }); }
  else $$('.reveal').forEach(function (el) { el.classList.add('in'); });
  // fast scroll or anchor jump: anything already passed shows at once
  function sweep() { var h = innerHeight; $$('.reveal:not(.in)').forEach(function (el) { if (el.getBoundingClientRect().top < h) el.classList.add('in'); }); }
  addEventListener('scroll', sweep, { passive: true }); addEventListener('hashchange', sweep); addEventListener('load', sweep); sweep();
  $('#copy').addEventListener('click', function () { var s = 'git clone https://github.com/double-u9/VI.git\ncd VI\nnpm install\ncp .env.example .env\nnpm start'; (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(function () { $('#copy').textContent = 'انتسخ'; }, function () { $('#copy').textContent = 'ما انتسخ'; }); });

  setOp({ kind: 'transfer', to: V.wallet().contacts[4], amount: 50000 });
})();
