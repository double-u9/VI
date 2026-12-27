(() => {
  const $ = (s) => document.querySelector(s);
  const chat = $('#chat'), slider = $('#slider'), track = $('#track'), knob = $('#knob'), fill = $('#fill');
  const typing = $('#typing'), bal = $('#bal');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let balance = 420000, timers = [], armed = false;
  const fmt = (n) => n.toLocaleString('en-US');
  const later = (fn, ms) => timers.push(setTimeout(fn, reduce ? 0 : ms));

  function add(html, cls) {
    const el = document.createElement('div');
    el.className = cls; el.innerHTML = html; chat.appendChild(el);
    while (chat.children.length > 7) chat.firstChild.remove();
    return el;
  }
  function dots() { return add('<i></i><i></i><i></i>', 'typing'); }

  function play() {
    timers.forEach(clearTimeout); timers = [];
    chat.innerHTML = ''; slider.hidden = true; armed = false; resetKnob(false);
    track.classList.remove('done'); balance = 420000; bal.textContent = 'رصيدك ' + fmt(balance) + ' د.ع';
    const say = 'دزله خمسين ورقة لحسين';
    let i = 0; typing.textContent = '';
    const type = () => { typing.textContent = say.slice(0, ++i); if (i < say.length) later(type, 55); else later(send, 350); };
    later(type, 500);
    function send() {
      typing.textContent = 'اكتب رسالة…';
      add(say, 'msg me');
      const d = dots();
      later(() => {
        d.remove();
        add('تمام، فهمت "خمسين ورقة" يعني 50,000 دينار. هذي تفاصيل التحويل:', 'msg vi');
        add('<div class="row"><span>المستلم</span><b>حسين</b></div><div class="row"><span>المبلغ</span><span class="amt">50,000 IQD</span></div><div class="row"><span>بعد التحويل</span><span class="amt">370,000 IQD</span></div>', 'card');
        later(() => { slider.hidden = false; armed = true; }, 400);
      }, 1200);
    }
  }

  // slide to confirm (right to left, threshold 0.88)
  let dragging = false, startX = 0, dx = 0;
  const maxTravel = () => track.clientWidth - knob.offsetWidth - 8;
  function setPos(p) {
    const m = maxTravel(); dx = Math.max(0, Math.min(m, p));
    knob.style.transform = `translateX(${-dx}px)`;
    fill.style.width = (dx + knob.offsetWidth / 2 + 4) + 'px';
    track.setAttribute('aria-valuenow', Math.round(dx / m * 100));
  }
  function resetKnob(anim = true) {
    knob.classList.toggle('back', anim); setPos(0); fill.style.width = '0';
  }
  function finish() {
    armed = false; setPos(maxTravel()); track.classList.add('done'); knob.textContent = '✓';
    if (navigator.vibrate) navigator.vibrate([15, 30, 20]);
    chime();
    balance -= 50000; bal.textContent = 'رصيدك ' + fmt(balance) + ' د.ع';
    later(() => {
      slider.hidden = true; knob.textContent = '‹'; track.classList.remove('done'); resetKnob(false);
      add('<div class="row"><span>✓ تم التحويل</span><b>حسين</b></div><div class="row"><span>المبلغ</span><span class="amt">50,000 IQD</span></div><div class="row"><span>رقم العملية</span><span dir="ltr" style="font-family:ui-monospace,monospace">tx-' + Math.random().toString(16).slice(2, 10) + '</span></div>', 'card ok');
    }, 650);
  }
  function chime() {
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      const ctx = new A(), now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
        const t = now + k * 0.07; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .5);
        o.start(t); o.stop(t + .55);
      });
    } catch (e) {}
  }
  knob.addEventListener('pointerdown', (e) => { if (!armed) return; dragging = true; startX = e.clientX + dx; knob.classList.remove('back'); knob.setPointerCapture(e.pointerId); });
  knob.addEventListener('pointermove', (e) => { if (dragging) setPos(startX - e.clientX); });
  const up = () => { if (!dragging) return; dragging = false; if (dx / maxTravel() >= 0.88) finish(); else resetKnob(); };
  knob.addEventListener('pointerup', up); knob.addEventListener('pointercancel', up);
  track.addEventListener('keydown', (e) => {
    if (!armed) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finish(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setPos(dx + 30); if (dx / maxTravel() >= 0.88) finish(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); setPos(dx - 30); }
  });
  $('#replay').addEventListener('click', play);

  // dialect phrases
  const P = [
    ['شكد رصيدي هسة؟', 'BALANCE_INQUIRY', 'يقرا الرصيد مباشرة من قاعدة البيانات، ويذكّرك بالفواتير اللي بعدها ما تسددت.'],
    ['طيرلي 50 ألف لسيف', 'TRANSFER', 'المصنف يفهم "طيرلي" تحويل، يطلع المبلغ 50,000، ويحضّر بطاقة السحب للتأكيد.'],
    ['دز 100 ألف لأحمد', 'TRANSFER → CONTACT_AMBIGUOUS', 'عنده أكثر من أحمد، فيطلع بطاقات تختار منها، ويحتفظ بالمبلغ لحد ما تختار.'],
    ['دز 250 ألف لأحمد كمال', 'TRANSFER · high value', 'فوق 100,000 دينار، فتطلع شارة أمان إضافية والمسار يضوي.'],
    ['أريد أدفع فاتورة الخط', 'BILL_PAYMENT', 'يركز على فاتورة الخط بس (25,000)، وما يخلطها ويا مجموع كل الفواتير.'],
    ['سدد كل الفواتير دفعة وحدة', 'BILL_PAYMENT · all', 'يجمع كل الفواتير غير المسددة، يتأكد الرصيد يكفي، ويسددها بـ transaction واحد.'],
    ['شنو القوائم اللي مكسورة علية؟', 'BILL_INQUIRY', 'يعرض كل فواتير الخدمات اللي بعدها معلقة.'],
    ['احفظ رقم 07804455667 باسم علي', 'ADD_CONTACT', 'يتأكد الرقم فعلاً من كلامك ويطابق شكل أرقام الشبكات العراقية، بعدين يحفظه.'],
    ['بطلت، الغي العملية', 'CANCELLATION', 'يلغي التحويل المعلق، وما ينخصم ولا دينار.'],
    ['ما أعرفه، عوف الموضوع', 'CANCELLATION · abandon', 'يفهم إنك تركت الموضوع، يمسح الحالة المعلقة ويأكد الإلغاء.']
  ];
  const box = $('#phrases');
  P.forEach((p, k) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = p[0]; b.setAttribute('role', 'listitem');
    b.addEventListener('click', () => pick(k)); box.appendChild(b);
  });
  function pick(k) {
    box.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', j === k));
    $('#isay').textContent = '«' + P[k][0] + '»'; $('#itag').textContent = P[k][1]; $('#ido').textContent = P[k][2];
  }
  pick(0);

  document.querySelectorAll('.copy').forEach((b) => b.addEventListener('click', () => {
    const t = document.getElementById(b.dataset.copy).innerText.replace(/\s+#.*$/gm, '');
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy', 1500); }, () => {});
  }));

  play();
})();
