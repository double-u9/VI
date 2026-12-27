/* VI site core. A browser sketch of how VI reads an Iraqi sentence.
   - classify(): a direct port of backend/src/services/semanticClassifier.js (char 3/4-grams, word uni/bigrams, cosine).
   - amount(), contact(), route(): a short version of the rules in backend/src/services/nlpRouter.js.
   - wallet: demo data shaped like backend/src/config/initialDb.js. No real money, no real wallet, no network. */
(function () {
  'use strict';
  var RATE = 1530; // backend/src/config/exchangeRate.js default: 100$ = 153,000 IQD

  // ---------- classifier (port) ----------
  function normV(t) {
    if (!t) return '';
    return t.toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[٠۰]/g, '0').replace(/[١۱]/g, '1').replace(/[٢۲]/g, '2').replace(/[٣۳]/g, '3').replace(/[٤۴]/g, '4')
      .replace(/[٥۵]/g, '5').replace(/[٦۶]/g, '6').replace(/[٧۷]/g, '7').replace(/[٨۸]/g, '8').replace(/[٩۹]/g, '9')
      .replace(/[إأآا]/g, 'ا').replace(/[ى]/g, 'ي').replace(/[ة]/g, 'ه')
      .replace(/[^\w\s\u0621-\u064A]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function grams(text) {
    var clean = normV(text); if (!clean) return {};
    var w = clean.split(/\s+/).filter(Boolean), f = {};
    function add(k, v) { f[k] = (f[k] || 0) + v; }
    for (var i = 0; i < w.length; i++) {
      var x = w[i]; add('w:' + x, 1.2);
      if (i < w.length - 1) add('wb:' + x + '_' + w[i + 1], 1.8);
      var c;
      if (x.length >= 3) for (c = 0; c <= x.length - 3; c++) add('c3:' + x.substr(c, 3), 0.5);
      if (x.length >= 4) for (c = 0; c <= x.length - 4; c++) add('c4:' + x.substr(c, 4), 0.7);
    }
    var s = 0, k; for (k in f) s += f[k] * f[k]; s = Math.sqrt(s) || 1; for (k in f) f[k] /= s;
    return f;
  }
  function cos(a, b) { var d = 0; for (var k in a) if (b[k]) d += a[k] * b[k]; return d; }
  function calib(r) {
    if (r <= 0.05) return 0;
    if (r >= 0.35) return Math.min(0.99, Math.max(0.82, 0.82 + ((r - 0.35) / 0.35) * 0.17));
    return Math.max(0, (r / 0.35) * 0.80);
  }
  var CENT = {};
  var SEEDS = window.VI_SEEDS || {};
  Object.keys(SEEDS).forEach(function (k) { CENT[k] = SEEDS[k].map(grams); });
  function classify(text) {
    var t0 = performance.now(), q = grams(text), scores = {}, best = null, top = 0;
    Object.keys(CENT).forEach(function (k) {
      var m = 0; CENT[k].forEach(function (v) { var s = cos(q, v); if (s > m) m = s; });
      scores[k] = calib(m);
      if (m > top) { top = m; best = k; }
    });
    var conf = calib(top);
    return { intent: best, confidence: conf, isConfident: conf >= 0.82, scores: scores, features: q, ms: performance.now() - t0 };
  }

  // ---------- rules (short version of nlpRouter.js) ----------
  function norm(t) {
    return normV(t).replace(/[إأآا]/g, 'ا');
  }
  var WORDS = [
    ['مليونين ونص', 2500000], ['مليونين ونصف', 2500000], ['مليونين', 2000000], ['مليون ونص', 1500000], ['مليون ونصف', 1500000],
    ['مليون وربع', 1250000], ['نص مليون', 500000], ['نصف مليون', 500000], ['ربع مليون', 250000]
  ];
  var WORDS2 = [
    ['ثلاث ملايين', 3000000], ['ثلاثه ملايين', 3000000], ['اربع ملايين', 4000000], ['خمس ملايين', 5000000], ['مليون', 1000000],
    ['خمسميه الف', 500000], ['خمسمئه الف', 500000], ['خمس ميه الف', 500000], ['اربعميه الف', 400000], ['ثلاثميه الف', 300000],
    ['ميتين وخمسين الف', 250000], ['ميتين الف', 200000], ['ميه وخمسين', 150000], ['مئه وخمسين', 150000], ['ميه الف', 100000], ['مئه الف', 100000],
    ['تسعين الف', 90000], ['ثمانين الف', 80000], ['خمسه وسبعين الف', 75000], ['سبعين الف', 70000], ['ستين الف', 60000],
    ['خمسه واربعين الف', 45000], ['خمسين الف', 50000], ['اربعين الف', 40000], ['خمسه وثلاثين الف', 35000], ['ثلاثين الف', 30000],
    ['خمسه وعشرين الف', 25000], ['عشرين الف', 20000], ['خمسطاش الف', 15000], ['عشره الاف', 10000], ['خمسه الاف', 5000],
    ['الفين', 2000], ['ميه', 100000]
  ];
  function normA(t) {
    return String(t || '').toLowerCase().replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[٠۰]/g, '0').replace(/[١۱]/g, '1').replace(/[٢۲]/g, '2').replace(/[٣۳]/g, '3').replace(/[٤۴]/g, '4')
      .replace(/[٥۵]/g, '5').replace(/[٦۶]/g, '6').replace(/[٧۷]/g, '7').replace(/[٨۸]/g, '8').replace(/[٩۹]/g, '9')
      .replace(/[إأآا]/g, 'ا').replace(/[ى]/g, 'ي').replace(/[ة]/g, 'ه').replace(/[،؟!?]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function amount(text) {
    var c = normA(text), i, m;
    for (i = 0; i < WORDS.length; i++) if (c.indexOf(WORDS[i][0]) > -1) return WORDS[i][1];
    m = c.match(/(\d+(?:[.,]\d+)?)\s*(?:مليون|ملايين)(?:\s|$)/); if (m) return Math.round(parseFloat(m[1].replace(',', '.')) * 1e6);
    for (i = 0; i < WORDS2.length; i++) {
      // longest compound forms are listed before the short ones
      if (c.indexOf(WORDS2[i][0]) > -1) return WORDS2[i][1];
    }
    m = c.match(/(\d+[\d,.]*)\s*(?:الف|الاف|k)(?:\s|$)/i); if (m) return Math.round(parseFloat(m[1].replace(/[,.]/g, '')) * 1000);
    m = c.match(/(?:^|\s)(\d{1,3}(?:[,.]\d{3})+)(?:\s|$|[^\d])/); if (m) return parseInt(m[1].replace(/[,.]/g, ''), 10);
    m = c.match(/(?:^|\s)(\d+[\d,.]*)\s*(?:دينار|iqd)(?:\s|$)/i); if (m) return parseInt(m[1].replace(/[,.]/g, ''), 10);
    m = c.replace(/(?:964\s*)?0?7[578]\d{7,9}/g, ' ').match(/(?:^|\s)(\d{3,8})(?:\s|$)/); if (m) return parseInt(m[1], 10);
    return null;
  }

  var START = {
    balance: 3000000,
    contacts: [
      { id: 'c1', name: 'أحمد', label: 'أحمد كمال', alias: 'صديق الجامعة', keys: ['كمال', 'صديق الجامعه', 'الجامعه'] },
      { id: 'c2', name: 'أحمد', label: 'أحمد جاسم', alias: 'الفيترجي', keys: ['جاسم', 'فيترجي', 'المصلح'] },
      { id: 'c3', name: 'أم مصطفى', label: 'أم مصطفى', alias: 'الوالدة', keys: ['ام مصطفي', 'الوالده', 'امي'] },
      { id: 'c4', name: 'سيف', label: 'سيف', alias: 'سيف الدين', keys: ['سيف'] },
      { id: 'c5', name: 'حسين', label: 'حسين', alias: '', keys: ['حسين'] },
      { id: 'c6', name: 'علاوي', label: 'علاوي', alias: '', keys: ['علاوي'] },
      { id: 'c7', name: 'مرتضى', label: 'مرتضى', alias: '', keys: ['مرتضي'] }
    ],
    bills: [
      { id: 'b1', name: 'خط الموبايل', keys: ['الخط', 'خط', 'الموبايل', 'الهاتف', 'رصيد الخط'], amount: 25000, paid: false },
      { id: 'b2', name: 'الإنترنت', keys: ['النت', 'نت', 'انترنت', 'الانترنت', 'فايبر', 'اشتراك'], amount: 40000, paid: false },
      { id: 'b3', name: 'الكهرباء', keys: ['كهرباء', 'الكهرباء', 'الوطنيه'], amount: 50000, paid: false },
      { id: 'b4', name: 'الماي', keys: ['ماي', 'الماي', 'مياه', 'المياه', 'الماء'], amount: 35000, paid: false }
    ]
  };

  var wallet;
  function reset() {
    wallet = JSON.parse(JSON.stringify(START));
    wallet.ledger = [];
    wallet.spent = { transfers: 0, bills: 0 };
    emit();
  }
  var subs = [];
  function on(f) { subs.push(f); }
  function emit() { subs.forEach(function (f) { f(wallet); }); }

  function has(c, list) { for (var i = 0; i < list.length; i++) if (c.indexOf(list[i]) > -1) return true; return false; }
  function word(c, list) {
    for (var i = 0; i < list.length; i++) {
      if (new RegExp('(^|\\s)(?:ل|و|ب)?' + list[i] + '(\\s|$)').test(c)) return true;
    }
    return false;
  }

  function findContacts(c) {
    var out = [];
    wallet.contacts.forEach(function (p) {
      var n = norm(p.name);
      if (p.keys.some(function (k) { return c.indexOf(norm(k)) > -1; })) out.push(p);
      else if (n === 'احمد' && /(^|\s)(?:ل|و)?احمد(\s|$)/.test(c)) out.push(p);
    });
    // keep the specific Ahmad if one of his keys matched
    var spec = out.filter(function (p) { return p.name === 'أحمد' && p.keys.some(function (k) { return c.indexOf(norm(k)) > -1; }); });
    if (spec.length === 1) out = out.filter(function (p) { return p.name !== 'أحمد' || p === spec[0]; });
    return out;
  }
  function findBills(c) {
    return wallet.bills.filter(function (b) { return !b.paid && word(c, b.keys.map(norm)); });
  }

  var T_VERBS = ['دز', 'دزله', 'دزلي', 'دزها', 'حول', 'حوله', 'طير', 'طيرله', 'طيرلي', 'شمر', 'شمرله', 'شمرلي', 'ارسل', 'ارسله', 'عبر', 'عبرله', 'ادفع', 'ادفعله', 'ادفعلي', 'انطي', 'انطيه', 'احول', 'ادز', 'حولي', 'حوللي'];

  // Returns { intent, rule, amount, to, candidates, bills, reply, stage, tone }
  function route(text) {
    var c = norm(text), r = { text: text, amount: amount(text), to: null, candidates: [], bills: [], stage: null, tone: 'ok' };
    var sem = classify(text); r.sem = sem;
    if (!c) { r.intent = null; r.reply = ''; return r; }

    if (/(^|\s)(الغي|الغيها|بطلت|هونت|عوف|عوفها|ما اريد)(\s|$)/.test(c) || c.indexOf('عوف الموضوع') > -1) {
      r.intent = 'CANCEL'; r.rule = 'isUserCancellation'; r.reply = 'تمام، لغيت العملية. ما نقص من رصيدك ولا فلس.'; r.stage = 'cancel'; return r;
    }
    if (/(^|\s)(توكل|نعم توكل|اكد|اكد التحويل|ايي توكل)(\s|$)/.test(c)) {
      r.intent = 'CONFIRM'; r.rule = 'isUserConfirmation'; r.reply = 'بالموقع هذا التأكيد يصير بالسحب. انزل للبطاقة واسحبها لآخرها.'; r.stage = 'confirm'; return r;
    }
    var billWord = has(c, ['فاتور', 'فواتير', 'قوائم', 'قائمه', 'اشتراك']);
    var payWord = has(c, ['سدد', 'سددلي', 'صفي', 'صفيلي', 'ادفع', 'ادفعلي', 'سدلي']);
    if (billWord && has(c, ['كل', 'كلها', 'دفعه وحده', 'الفواتير'])) {
      if (payWord || has(c, ['دفعه وحده'])) {
        var un = wallet.bills.filter(function (b) { return !b.paid; });
        r.intent = 'PAY_ALL_BILLS'; r.rule = 'isPayAllBillsRequest';
        if (!un.length) { r.reply = 'ماكو ولا قائمة مكسورة عليك. كلشي مسدد.'; return r; }
        r.bills = un; r.amount = un.reduce(function (s, b) { return s + b.amount; }, 0);
        r.reply = 'جمعتلك ' + un.length + ' قوائم بـ' + fmt(r.amount) + ' د.ع. تسددها كلها مرة وحدة؟';
        r.stage = 'bills'; return r;
      }
    }
    var bl = findBills(c);
    if (bl.length && (payWord || billWord)) {
      r.intent = payWord ? 'BILL_PAYMENT' : 'BILL_INQUIRY'; r.rule = 'detectBillPaymentIntent';
      if (payWord) {
        r.bills = [bl[0]]; r.amount = bl[0].amount;
        r.reply = 'فاتورة ' + bl[0].name + ' بـ' + fmt(bl[0].amount) + ' د.ع. بس هاي، مو كل القوائم.';
        r.stage = 'bills'; return r;
      }
    }
    if (has(c, ['ضيف', 'اضيف', 'احفظ رقم', 'سجل رقم', 'جهه اتصال'])) {
      r.intent = 'ADD_CONTACT'; r.rule = 'isContactCreationIntent';
      r.reply = 'منو اسمه وشنو رقمه؟ الرقم لازم يجي منك، فاي ما يخترع ولا رقم.'; r.tone = 'ask'; return r;
    }
    var isT = word(c, T_VERBS) || (/^(دز|حول|طير|شمر)/.test(c));
    var who = findContacts(c);
    if (isT || (who.length && r.amount)) {
      r.intent = 'TRANSFER'; r.rule = 'handleDirectTransferIntent';
      if (who.length > 1) {
        r.candidates = who; r.tone = 'ask';
        r.reply = 'عندك اثنين باسم أحمد. ياهو تقصد؟' + (r.amount ? ' (محتفظ بالمبلغ ' + fmt(r.amount) + ' د.ع)' : '');
        return r;
      }
      if (!who.length) {
        r.tone = 'ask';
        r.reply = r.amount ? 'أكيد، لمن تريد تحويل المبلغ؟ اذكر اسم المستلم أو رقم هاتفه.' : 'لمن تريد تدز، وشكد؟';
        return r;
      }
      r.to = who[0];
      if (!r.amount) { r.tone = 'ask'; r.reply = 'شكد تريد تدز لـ' + r.to.label + '؟'; return r; }
      return stageTransfer(r);
    }
    // semantic fallback, same threshold as the repo (0.82)
    var top = sem.isConfident ? sem.intent : null;
    if (!top && has(c, ['رصيد', 'رصيدي'])) top = 'BALANCE_INQUIRY';
    if (!top && billWord) top = 'BILL_INQUIRY';
    r.intent = top; r.rule = top ? 'semanticClassifier' : null;
    var unp = wallet.bills.filter(function (b) { return !b.paid; });
    var owed = unp.reduce(function (s, b) { return s + b.amount; }, 0);
    if (top === 'BALANCE_INQUIRY') r.reply = 'رصيدك هسة ' + fmt(wallet.balance) + ' د.ع' + (owed ? '، وعليك قوائم بـ' + fmt(owed) + ' د.ع.' : '.');
    else if (top === 'BILL_INQUIRY') r.reply = unp.length ? 'عليك ' + unp.length + ' قوائم: ' + unp.map(function (b) { return b.name + ' ' + fmt(b.amount); }).join('، ') + '.' : 'ماكو ولا قائمة مكسورة عليك.';
    else if (top === 'CONTACTS_INQUIRY') r.reply = 'مسجلين يمك: ' + wallet.contacts.map(function (p) { return p.label; }).join('، ') + '.';
    else if (top === 'TRANSACTIONS_INQUIRY') r.reply = wallet.ledger.length ? 'سويت ' + wallet.ledger.length + ' حركات بهاي الجلسة. تلقاها بالدفتر.' : 'بعدك ما سويت ولا حركة. جرب دز شي لحسين.';
    else if (top === 'TRANSFER') { r.tone = 'ask'; r.reply = r.amount ? 'أكيد، لمن تريد تحويل المبلغ؟ اذكر اسم المستلم أو رقم هاتفه.' : 'لمن تريد تدز، وشكد؟'; }
    else { r.tone = 'ask'; r.reply = 'ما فهمت عليك زين. جرب: دزله 50 ألف لحسين'; }
    return r;
  }

  function stageTransfer(r) {
    r.stage = 'transfer';
    if (r.amount < 250) { r.stage = null; r.tone = 'warn'; r.reply = 'أقل مبلغ للتحويل 250 دينار.'; return r; }
    if (r.amount > wallet.balance) { r.stage = null; r.tone = 'warn'; r.reply = 'المبلغ المطلوب أكبر من رصيدك المتاح'; return r; }
    r.reply = 'جهزتلك تحويل ' + fmt(r.amount) + ' د.ع لـ' + r.to.label + '. ما ينقص فلس إلا تسحب وتأكد.';
    if (r.amount > 100000) r.reply += ' مبلغ كبير، فالقفل أقوى.';
    return r;
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (ch) { var v = Math.random() * 16 | 0; return (ch === 'x' ? v : (v & 3 | 8)).toString(16); });
  }

  // commit a staged op: { kind:'transfer', to, amount } or { kind:'bills', bills:[...] }
  function commit(op) {
    var amt = op.kind === 'transfer' ? op.amount : op.bills.reduce(function (s, b) { return s + b.amount; }, 0);
    if (!(amt >= 250) || Math.round(amt) !== amt) return { ok: false, why: 'amount' };
    if (amt > wallet.balance) return { ok: false, why: 'overdraft' };
    var before = wallet.balance;
    wallet.balance -= amt;
    if (op.kind === 'bills') { op.bills.forEach(function (b) { var x = wallet.bills.filter(function (y) { return y.id === b.id; })[0]; if (x) x.paid = true; }); wallet.spent.bills += amt; }
    else wallet.spent.transfers += amt;
    var tx = { id: uuid(), at: new Date(), kind: op.kind, to: op.kind === 'transfer' ? op.to.label : op.bills.map(function (b) { return b.name; }).join(' + '), amount: amt, before: before, after: wallet.balance };
    wallet.ledger.unshift(tx);
    emit();
    return { ok: true, tx: tx };
  }

  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function usd(n) { return (n / RATE).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  reset();
  window.VI = { classify: classify, grams: grams, amount: amount, route: route, commit: commit, reset: reset, on: on, wallet: function () { return wallet; }, fmt: fmt, usd: usd, RATE: RATE, norm: norm };
})();
