/* 大家來找碴（翻牌記憶版）：每張牌有正反兩面，內容一樣、只改了一個地方。
   桌上擺幾張牌，大家先記住，閉上眼睛後有一張被翻面，搶著找出是哪一張。
   找對的人把自己的一張手牌放到桌上（桌面越來越多張），手牌先出完的人獲勝。
   圖卡可以換：老師端「圖卡包」可以匯入 AI 生成的圖（一張圖左右兩格＝正反兩面）。 */
(function () {
  'use strict';
  var COVER = 2500, LS = 'bg-flipspot-packs', LSCUR = 'bg-flipspot-cur';
  var SEATC = ['#e63946', '#1d7dd8', '#f4a300', '#2a9d5c', '#8e44ad', '#e76f51'];
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function rint(n) { return Math.floor(Math.random() * n); }

  /* ---------- 圖卡包 ---------- */
  function E(ch, st) { return '<i style="' + (st || '') + '">' + ch + '</i>'; }
  function light(on) { return '<span class="fs-light">' + ['#e63946', '#f4a300', '#2a9d5c'].map(function (c, i) { return '<b style="background:' + (i === on ? c : '#4a4f57') + (i === on ? ';box-shadow:0 0 .12em .04em ' + c : '') + '"></b>'; }).join('') + '</span>'; }
  function glass(full) { return '<span class="fs-glass"><b style="height:' + (full ? 78 : 0) + '%"></b></span>'; }
  /* 內建簡易圖卡（用表情符號畫的，不用下載圖片）：a＝正面、b＝反面 */
  var DEMO = { id: 'demo', name: '內建簡易圖卡', builtin: true, cards: [
    { w: '小狗', zy: 'ㄒㄧㄠˇ ㄍㄡˇ', ta: '站著', tb: '躺著睡覺', a: E('🐕'), b: E('🐕', 'transform:rotate(90deg) scale(.9);top:58%') + E('💤', 'font-size:.3em;left:74%;top:22%') },
    { w: '紅綠燈', zy: 'ㄏㄨㄥˊ ㄌㄩˋ ㄉㄥ', ta: '亮綠燈', tb: '亮紅燈', a: light(2), b: light(0) },
    { w: '蘋果', zy: 'ㄆㄧㄥˊ ㄍㄨㄛˇ', ta: '完整的', tb: '被咬一口', a: E('🍎'), b: E('🍎') + '<span class="fs-bite"></span>' },
    { w: '小貓', zy: 'ㄒㄧㄠˇ ㄇㄠ', ta: '在箱子上面', tb: '在箱子旁邊', a: E('📦', 'font-size:.42em;top:68%') + E('🐈', 'font-size:.4em;top:34%'), b: E('📦', 'font-size:.42em;top:62%;left:32%') + E('🐈', 'font-size:.4em;top:64%;left:72%') },
    { w: '氣球', zy: 'ㄑㄧˋ ㄑㄧㄡˊ', ta: '大氣球', tb: '小氣球', a: E('🎈', 'font-size:.74em'), b: E('🎈', 'font-size:.3em') },
    { w: '表情', zy: 'ㄅㄧㄠˇ ㄑㄧㄥˊ', ta: '開心地笑', tb: '難過地哭', a: E('😄'), b: E('😭') },
    { w: '魚', zy: 'ㄩˊ', ta: '頭朝左邊', tb: '頭朝右邊', a: E('🐟'), b: E('🐟', 'transform:scaleX(-1)') },
    { w: '雨傘', zy: 'ㄩˇ ㄙㄢˇ', ta: '打開', tb: '收起來', a: E('☂️'), b: E('🌂') },
    { w: '杯子', zy: 'ㄅㄟ ㄗ˙', ta: '裝滿果汁', tb: '空的', a: glass(1), b: glass(0) },
    { w: '太陽', zy: 'ㄊㄞˋ ㄧㄤˊ', ta: '大太陽', tb: '被雲遮住', a: E('☀️'), b: E('⛅') },
    { w: '小鳥', zy: 'ㄒㄧㄠˇ ㄋㄧㄠˇ', ta: '停在樹枝上', tb: '飛到天上', a: E('🌿', 'font-size:.4em;top:74%') + E('🐦', 'font-size:.36em;top:50%'), b: E('🌿', 'font-size:.4em;top:74%') + E('🐦', 'font-size:.36em;top:18%;left:66%') },
    { w: '帽子', zy: 'ㄇㄠˋ ㄗ˙', ta: '藍色', tb: '紅色', a: E('🧢'), b: E('🧢', 'filter:hue-rotate(140deg) saturate(1.6)') }
  ] };
  /* 網站上內建的圖片圖卡包（放在 games/flipspot/packs/<id>/，由 packs.js 登記） */
  var SITE = window.FLIPSPOT_PACKS || {};
  var PK = null;
  function packs() { if (!PK) { try { PK = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { PK = {}; } } return PK; }
  function savePacks() { try { localStorage.setItem(LS, JSON.stringify(PK)); return true; } catch (e) { return false; } }
  function getPack(id) { return (id && (SITE[id] || packs()[id])) || SITE[DEFAULT_ID()] || DEMO; }
  function DEFAULT_ID() { var k = Object.keys(SITE); return k.length ? k[0] : 'demo'; }
  function allPacks() { var a = Object.keys(SITE).map(function (k) { return SITE[k]; }); a.push(DEMO); Object.keys(packs()).forEach(function (k) { a.push(packs()[k]); }); return a; }
  function isLocal(id) { return !!packs()[id]; }
  /* 學生端收到的圖（老師自己匯入的圖卡包，圖片存在老師的電腦，學生端要用的時候才向老師端要） */
  var IMG = {}, ASKED = {};
  function need(k, ctx) { if (IMG[k] || !ctx) return; var now = Date.now(); if (ASKED[k] && now - ASKED[k] < 4000) return; ASKED[k] = now; ctx.send('asset', { k: k }); }
  /* 兩面的圖都先載好：打開牌的那一刻，被翻的那張才不會比別張晚出現而露餡 */
  var PRE = {};
  function pre(u) { if (!u || PRE[u]) return; var im = new Image(); PRE[u] = { im: im, ok: false }; im.onload = im.onerror = function () { PRE[u].ok = true; }; im.src = u; if (im.decode) im.decode().catch(function () {}); }
  function srcOf(pk, c, s) {
    var P = SITE[pk]; if (P) { var cd = P.cards[c]; return cd ? P.base + cd[s ? 'b' : 'a'] : ''; }
    if (pk === 'demo') return '';
    var loc = packs()[pk]; if (loc && loc.cards[c]) return loc.cards[c][s ? 'b' : 'a'];
    return IMG[pk + '|' + c + '|' + (s ? 1 : 0)] || '';
  }
  function allReady(v) { return v.table.every(function (x) { var u = srcOf(v.pk, x.c, x.s); return !u || (PRE[u] && PRE[u].ok); }); }
  function faceHTML(pk, c, s, ctx) {
    var u0 = srcOf(pk, c, 0), u1 = srcOf(pk, c, 1); pre(u0); pre(u1);
    var P = SITE[pk] || (pk === 'demo' ? DEMO : null);
    if (P) { var cd = P.cards[c]; if (!cd) return ''; if (P === DEMO) return '<span class="fs-emo">' + cd[s ? 'b' : 'a'] + '</span>'; return '<img class="fs-img" alt="" draggable="false" src="' + P.base + cd[s ? 'b' : 'a'] + '">'; }
    var loc = packs()[pk]; if (loc && loc.cards[c]) return '<img class="fs-img" alt="" draggable="false" src="' + loc.cards[c][s ? 'b' : 'a'] + '">';
    var k = pk + '|' + c + '|' + (s ? 1 : 0);
    if (IMG[k]) return '<img class="fs-img" alt="" draggable="false" src="' + IMG[k] + '">';
    need(k, ctx); return '<span class="fs-load">🖼️<small>圖片載入中…</small></span>';
  }
  function meta(pk, c) { var P = getPack(pk); return (P.id === pk && P.cards[c]) || { w: '' }; }

  /* ---------- 規則 ---------- */
  var MEM = { s: 6000, m: 10000, l: 16000, x: 25000 };
  function alive(g) { var a = []; for (var s = 0; s < g.np; s++) if (g.out.indexOf(s) < 0) a.push(s); return a; }
  function guessers(g) { return alive(g).filter(function (s) { return s !== g.flipper; }); }
  function phase(g, now) {
    if (g.res) return 'end';
    if (now < g.showUntil) return 'show';
    if (now < g.memAt) return 'mem';
    if (g.flip == null) return 'pick';
    if (now < g.openAt) return 'cover';
    return 'guess';
  }
  function clk(g) { return g._pz || Date.now(); }   // 暫停時時間停在按下暫停的那一刻
  function timeUp(g, now) { return !!g.gt && !g.res && g.flip != null && phase(g, now) === 'guess' && now >= g.openAt + g.gt + 400; }
  /* 開始新的一回合：從 t0 開始先記憶，再蓋起來翻一張 */
  function begin(g, t0, extra) {
    g.wrong = []; g.memAt = t0 + g.memMs + (extra || 0);
    if (g.mode === 'turn') {
      var a = alive(g), i = a.indexOf(g.flipper); g.flipper = a[(i + 1) % a.length]; g.flip = null; g.openAt = 0;
    } else {
      var n = g.table.length, f = rint(n); if (n > 1 && g.last && f === g.last.i) f = (f + 1 + rint(n - 1)) % n;
      g.flipper = -1; g.flip = f; g.openAt = g.memAt + COVER;
    }
  }
  function resolve(g, w, now) {
    var i = g.flip, x = g.table[i], from = x.s, m = g.cm[x.c] || {};
    x.s = 1 - x.s; g.newI = -1;
    g.last = { w: w, i: i, c: x.c, from: from, to: x.s, n: g.rd, word: m.w || '', tf: from ? m.tb : m.ta, tt: from ? m.ta : m.tb, by: g.flipper };
    g.cnt++;
    if (w >= 0) {
      g.hand[w]--;
      if (g.hand[w] <= 0) { g.res = { w: w, why: 'empty', note: '手牌全部放到桌上了！桌上一共 ' + g.table.length + ' 張牌' }; return; }
      if (g.deck.length) { g.table.push({ c: g.deck.shift(), s: rint(2) }); g.newI = g.table.length - 1; }
    }
    g.rd++; g.showUntil = now + BG.holdMs(); begin(g, g.showUntil);
  }
  function knock(g, seat, why) {
    if (g.out.indexOf(seat) >= 0) return;
    g.out.push(seat); g.cnt++;
    var a = alive(g); if (a.length <= 1) { g.res = { w: a.length ? a[0] : -1, why: why }; return; }
    var now = Date.now(), ph = phase(g, now);
    if (g.mode === 'turn' && seat === g.flipper && (ph === 'pick' || ph === 'mem')) { g.flipper = seat; begin(g, now); }   // 翻牌的人離開：換下一位翻
    else if (ph === 'guess' && guessers(g).every(function (s) { return g.wrong.indexOf(s) >= 0; })) resolve(g, -1, now);
  }
  var REASONS = { empty: '手牌最先出完', resign: '其他人都認輸了', left: '其他人都離開了', teacher: '老師判和' };
  var mod = {
    seats: 4, seatOptions: [2, 3, 4, 5, 6], seatDefault: 4, botSeats: [1, 5], ver: 1, fitZoom: false, noTimer: true,
    opts: [
      { k: 'start', label: '一開始桌上幾張牌：', list: [['3', '3 張'], ['4', '4 張'], ['5', '5 張（原版）']], note: '每找對一次，桌上就多一張，越來越難' },
      { k: 'hand', label: '每人手牌幾張：', list: [['4', '4 張'], ['3', '3 張'], ['5', '5 張'], ['6', '6 張']], note: '先把手牌出完的人贏；圖卡包張數不夠時會自動減少' },
      { k: 'mem', label: '記憶時間（每回合先看多久）：', list: [['m', '10 秒'], ['s', '6 秒'], ['l', '16 秒'], ['x', '25 秒']] },
      { k: 'gt', label: '搶答時間（時間到沒人找到就公布答案）：', list: [['15', '15 秒'], ['10', '10 秒'], ['20', '20 秒'], ['0', '不限時']], soloList: [['5', '5 秒'], ['6', '6 秒'], ['7', '7 秒'], ['8', '8 秒'], ['9', '9 秒'], ['10', '10 秒']], note: '時間到還沒有人找到：公布答案，沒有人出牌，直接下一回合' },
      { k: 'mode', label: '誰來翻牌：', list: [['sys', '🤖 系統翻（每個人都能猜）'], ['turn', '🙋 學生輪流翻（翻的人不能猜）']] },
      { k: 'txt', label: '牌上的文字：', list: [['1', '圖＋語詞'], ['0', '只有圖'], ['2', '圖＋語詞＋注音']], note: '正反兩面的語詞一樣，不會洩漏答案' }
    ],
    reasons: REASONS,
    levelDesc: ['大約 10 秒才猜，常常猜錯', '大約 7 秒猜，偶爾猜錯', '大約 5 秒猜，很少猜錯', '大約 3 秒就猜，幾乎不會錯'],
    seatName: function (i) { return '第 ' + (i + 1) + ' 位'; },
    seatColor: function (i) { return SEATC[i % SEATC.length]; },
    init: function (n, o) {
      o = o || {}; n = Math.max(2, Math.min(6, n || 4));
      var pid = (o._x && o._x.pack) || null;
      if (!pid) { try { pid = localStorage.getItem(LSCUR); } catch (e) {} }
      var P = getPack(pid), N = P.cards.length;
      var start = Math.max(2, Math.min(+o.start || 3, N - 2));
      var want = Math.max(3, Math.min(6, +o.hand || 4)), H = Math.max(1, Math.min(want, Math.floor((N - start - 1) / n) + 1));
      var deck = shuffle(P.cards.map(function (_, i) { return i; }));
      var g = { pk: P.id, np: n, H: H, hand: [], deck: deck, table: [], cm: P.cards.map(function (c) { return { w: c.w || '', zy: c.zy || '', ta: c.ta || '', tb: c.tb || '' }; }),
        mode: o.mode === 'turn' ? 'turn' : 'sys', memMs: MEM[o.mem] || MEM.m, gt: (o.gt == null ? (o._solo ? 5 : 15) : Math.max(0, Math.min(60, +o.gt || 0))) * 1000, txt: o.txt == null ? '1' : String(o.txt),
        wrong: [], out: [], flipper: -1, flip: null, showUntil: 0, memAt: 0, openAt: 0, rd: 1, cnt: 0, last: null, newI: -1, res: null };
      for (var s = 0; s < n; s++) g.hand.push(H);
      g.table = deck.splice(0, start).map(function (c) { return { c: c, s: rint(2) }; });
      if (g.mode === 'turn') g.flipper = rint(n);
      begin(g, Date.now(), 2500);
      return g;
    },
    turnSeat: function () { return -1; },
    acting: function (g) { return g.res ? [] : guessers(g); },
    onResume: function (g, ms) { g.showUntil += ms; g.memAt += ms; if (g.openAt) g.openAt += ms; },
    forfeit: function (g, seat) { knock(g, seat, 'left'); },
    teacherDraw: function (g) { g.res = { w: -1, why: 'teacher' }; },
    view: function (g, seat) {
      var now = clk(g), ph = phase(g, now), post = ph === 'guess';
      return { pk: g.pk, ph: ph, mode: g.mode, txt: g.txt, np: g.np, H: g.H, rd: g.rd, cnt: g.cnt,
        t: { show: Math.max(0, g.showUntil - now), mem: Math.max(0, g.memAt - now), cover: g.flip != null ? Math.max(0, g.openAt - now) : 0, guess: g.gt && g.flip != null ? Math.max(0, g.openAt + g.gt - now) : -1 },
        fd: g.flip != null, flipper: g.flipper, wrong: g.wrong, out: g.out, hand: g.hand, counts: g.hand, left: g.deck.length, newI: g.newI, last: g.last, turn: -1,
        table: g.table.map(function (x, i) { var m = g.cm[x.c] || {}; return { c: x.c, s: post && i === g.flip ? 1 - x.s : x.s, w: m.w, zy: m.zy }; }) };
    },
    act: function (g, seat, d, notify) {
      if (g.res) return false;
      if (timeUp(g, Date.now())) { resolve(g, -1, Date.now()); return true; }   // 搶答時間到：沒有人找到
      if (g.out.indexOf(seat) >= 0) return false;
      if (d.t === 'resign') { notify(seat, '你已經認輸，可以繼續觀看'); knock(g, seat, 'resign'); return true; }
      if (d.t === 'sync') return false;   // 只是要最新畫面（老師端會回傳目前狀態）
      var now = Date.now(), ph = phase(g, now);
      if (d.t === 'flip') {
        if (ph !== 'pick' || seat !== g.flipper || !(+d.i >= 0 && +d.i < g.table.length)) return false;
        g.flip = +d.i; g.openAt = now + COVER; g.cnt++; return true;
      }
      if (d.t !== 'tap' || ph !== 'guess' || d.r !== g.rd || seat === g.flipper || g.wrong.indexOf(seat) >= 0) return false;
      if (+d.i === g.flip) { resolve(g, seat, now); return true; }
      g.wrong.push(seat); g.cnt++;
      notify(seat, '不是這一張喔！這一回合先休息，看看別人找不找得到。');
      if (guessers(g).every(function (s) { return g.wrong.indexOf(s) >= 0; })) resolve(g, -1, now);
      return true;
    },
    botTurn: function (g, seat, lv) {
      if (g.res || g.out.indexOf(seat) >= 0) return null;
      if (g.mode === 'turn' && seat === g.flipper) return g.flip == null ? { t: 'flip', i: rint(g.table.length) } : null;
      if (g.wrong.indexOf(seat) >= 0) return null;
      var acc = [.5, .68, .84, .95][Math.max(0, Math.min(3, (lv || 1) - 1))], n = g.table.length, i = g.flip;
      if (i == null) i = 0; else if (Math.random() > acc && n > 1) i = (i + 1 + rint(n - 1)) % n;
      return { t: 'tap', i: i, r: g.rd };
    },
    botWait: function (g, seat, lv) {
      var now = Date.now();
      if (g.mode === 'turn' && seat === g.flipper) return Math.max(0, g.memAt - now) + 1500 + Math.random() * 1500;
      var base = [9000, 6500, 4500, 2800][Math.max(0, Math.min(3, (lv || 1) - 1))] + Math.random() * 2500;
      var open = g.flip != null ? g.openAt : g.memAt + 6000;
      var w = base + g.table.length * 250;
      if (g.gt) w = Math.min(w, g.gt * ([.8, .65, .5, .35][Math.max(0, Math.min(3, (lv || 1) - 1))] + Math.random() * .35));
      return Math.max(0, open - now) + w;
    },
    hintDesc: '提示會把「被翻面的那張」和另外一兩張牌一起亮黃框，答案就在裡面，範圍變小，再自己比一比。',
    tipDesc: '發呆時提醒你「一張一張看：顏色、大小、位置、方向、表情，哪一張和剛才不一樣」。',
    hint: function (g, seat) {
      if (g.res || phase(g, clk(g)) !== 'guess' || seat === g.flipper || g.wrong.indexOf(seat) >= 0 || g.out.indexOf(seat) >= 0) return null;
      var n = g.table.length, k = n <= 3 ? 2 : 3, ids = [g.flip], j = (g.flip * 7 + g.rd * 3) % n;
      while (ids.length < Math.min(k, n)) { if (ids.indexOf(j) < 0) ids.push(j); j = (j + 1) % n; }
      return { msg: '被翻面的牌，就在亮黃框的這 ' + ids.length + ' 張裡面，仔細比一比！', hl: ids.map(function (x) { return 'c' + x; }) };
    },
    nudge: function (g, seat) {
      if (g.res || phase(g, clk(g)) !== 'guess' || seat === g.flipper || g.wrong.indexOf(seat) >= 0) return null;
      return '想不起來嗎？一張一張看：顏色、大小、位置、方向、表情，哪一張和剛才不一樣？';
    },
    asset: function (k) { var p = String(k).split('|'), P = packs()[p[0]], c = P && P.cards[+p[1]]; return c ? c[p[2] === '1' ? 'b' : 'a'] : null; },
    onAsset: function (k, d) { if (d) IMG[k] = d; },
    hostView: function (g) {
      var now = clk(g), ph = phase(g, now), h = '<div class="fs-host"><div class="fs-hostrow">';
      g.table.forEach(function (x, i) { h += '<span class="fs-mini' + (i === g.flip && ph !== 'show' ? ' ans' : '') + '">' + faceHTML(g.pk, x.c, x.s) + '</span>'; });
      h += '</div><div class="fs-hostseats">';
      for (var s = 0; s < g.np; s++) h += '<span class="' + (g.out.indexOf(s) >= 0 ? 'out' : '') + '"><i style="background:' + SEATC[s] + '"></i>' + (g.out.indexOf(s) >= 0 ? '認輸' : '剩 ' + g.hand[s] + ' 張') + (g.wrong.indexOf(s) >= 0 ? ' ❌' : '') + (s === g.flipper ? ' 🙋' : '') + '</span>';
      return h + '</div></div>';
    },
    hostStatus: function (g) {
      var ph = phase(g, clk(g)), m = g.flip != null ? g.cm[g.table[g.flip].c] : null;
      return { t: '第 ' + g.rd + ' 回合・桌上 ' + g.table.length + ' 張' + (m && ph !== 'show' ? '・這回合翻的是第 ' + (g.flip + 1) + ' 張' + (m.w ? '「' + m.w + '」' : '') + '（紅框）' : ''), c: '' };
    }
  };

  /* ---------- 學生端 ---------- */
  var L = { rt: 0, cnt: -1, showEnd: 0, memEnd: 0, openEnd: 0, lastN: 0, sent: -1, syncAt: 0, timer: null, round: -1 };
  function short(tb, i) { var s = tb.seats[i]; return s.bot ? '電腦 ' + (i + 1) : s.name.replace(/（.*）/, ''); }
  function later(ctx, ms) { clearTimeout(L.timer); if (L.pz) return; L.timer = setTimeout(function () { ctx.rerender(); }, Math.max(60, ms + 40)); }
  function lph(v, now) {
    if (v.ph === 'end') return 'end';
    if (now < L.showEnd) return 'show';
    if (now < L.memEnd) return 'mem';
    if (!v.fd) return 'pick';
    if (v.ph === 'guess') return 'guess';
    if (now < L.openEnd) return 'cover';
    return 'wait';
  }
  mod.onUpdate = function (prev, tb, fx) {
    var v = tb.view, now = Date.now();
    if (L.round !== tb.round) { L.round = tb.round; L.lastN = 0; L.sent = -1; }
    L.rt = now; L.showEnd = now + v.t.show; L.memEnd = now + v.t.mem; L.openEnd = now + v.t.cover; L.guessEnd = v.t.guess >= 0 ? now + v.t.guess : 0;
    if (v.last && v.last.n !== L.lastN) {
      if (prev && prev.round === tb.round) {
        if (v.last.w === tb.seat) { fx.snd('pop'); fx.toast('答對了！你放了一張牌到桌上 🎉'); }
        else if (v.last.w >= 0) { fx.snd('cap'); fx.toast(short(tb, v.last.w) + ' 找到了！'); }
        else { fx.snd('error'); fx.toast('這回合沒有人找到'); }
      }
      L.lastN = v.last.n;
    }
    if (prev === null || (prev && prev.round !== tb.round)) fx.toast((tb.round > 1 ? '第 ' + tb.round + ' 局開始！' : '開始囉！') + '先把桌上的牌記起來');
  };
  mod.onReject = function () { L.sent = -1; };
  function cardEl(v, x, i, ctx, o) {
    o = o || {};
    var b = el('button', 'fs-card' + (o.cls ? ' ' + o.cls : '')); b.type = 'button'; b.setAttribute('data-i', i); b.setAttribute('data-h', 'c' + i);
    var f = el('span', 'fs-face'); f.innerHTML = faceHTML(v.pk, x.c, x.s, ctx); b.appendChild(f);
    if (v.txt !== '0' && x.w) { var lb = el('span', 'fs-word'); lb.innerHTML = '<b>' + esc(x.w) + '</b>' + (v.txt === '2' && x.zy ? '<small>' + esc(x.zy) + '</small>' : ''); b.appendChild(lb); }
    b.appendChild(el('span', 'fs-no', i + 1));
    if (o.badge) b.appendChild(el('span', 'fs-badge', o.badge));
    return b;
  }
  /* 把牌排滿整個區域：算出每張牌最大可以多大 */
  function layout(grid, n, tall) {
    var r = grid.getBoundingClientRect(), W = r.width, H = Math.max(160, window.innerHeight - (r.top + (window.scrollY || 0)) - 70), gap = 10, best = { s: 0, c: 1 };
    for (var c = 1; c <= n; c++) { var rows = Math.ceil(n / c), s = Math.min((W - gap * (c - 1)) / c, (H - gap * (rows - 1)) / rows / tall); if (s > best.s) best = { s: s, c: c }; }
    var s2 = Math.floor(Math.min(best.s, 460));
    grid.style.setProperty('--cs', s2 + 'px'); grid.style.gridTemplateColumns = 'repeat(' + best.c + ', ' + s2 + 'px)'; grid.style.minHeight = H + 'px';
  }
  mod.render = function (box, ctx) {
    var tb = ctx.tb, v = tb.view, seat = tb.seat; L.pz = !!tb.paused && !tb.res; if (L.pz) clearTimeout(L.timer);
    var now = L.pz ? L.rt : Date.now(), ph = tb.res ? 'end' : lph(v, now);
    if (ph === 'guess') { if (L.gRd !== v.rd) { L.gRd = v.rd; L.gAt = Date.now(); } if (!L.pz && !allReady(v) && Date.now() - L.gAt < 2500) { ph = 'cover'; L.openEnd = now + 120; } }   // 圖還沒載好就先不打開
    var out = v.out.indexOf(seat) >= 0, wrong = v.wrong.indexOf(seat) >= 0, amFlip = v.flipper === seat, canGuess = ph === 'guess' && seat >= 0 && !out && !wrong && !amFlip;
    v.table.forEach(function (x) { if (!SITE[v.pk] && v.pk !== 'demo' && !packs()[v.pk]) { need(v.pk + '|' + x.c + '|0', ctx); need(v.pk + '|' + x.c + '|1', ctx); } });
    var wrap = el('div', 'fs-table');
    var bar = el('div', 'fs-bar');
    for (var i = 0; i < v.np; i++) {
      var chip = el('span', 'fs-chip' + (i === seat ? ' me' : '') + (v.out.indexOf(i) >= 0 ? ' out' : '') + (v.wrong.indexOf(i) >= 0 && ph === 'guess' ? ' bad' : ''));
      var dot = el('i'); dot.style.background = SEATC[i]; chip.appendChild(dot);
      chip.appendChild(el('span', 'n', (i === v.flipper ? '🙋 ' : '') + (i === seat ? '我' : short(tb, i))));
      var hs = el('span', 'h'); for (var k = 0; k < v.H; k++) hs.appendChild(el('u', k < v.hand[i] ? 'on' : '')); chip.appendChild(hs);
      chip.appendChild(el('b', '', v.hand[i]));
      bar.appendChild(chip);
    }
    wrap.appendChild(bar);
    var st = el('div', 'fs-status'), secs = function (t) { return Math.max(1, Math.ceil((t - now) / 1000)); };
    if (ph === 'end') st.textContent = '這局結束了';
    else if (ph === 'show') {
      var la = v.last || {}; st.className = 'fs-status ' + (la.w >= 0 ? 'got' : 'bad');
      st.innerHTML = (la.w === seat ? '🎉 你找到了！' : la.w >= 0 ? '🎉 ' + esc(short(tb, la.w)) + ' 找到了！' : '😮 沒有人找到。') + '被翻面的是第 ' + (la.i + 1) + ' 張' + (la.word ? '「' + esc(la.word) + '」' : '') + (la.tf && la.tt ? '：<b>' + esc(la.tf) + ' ➜ ' + esc(la.tt) + '</b>' : '') + (v.newI >= 0 ? '　桌上多了一張新牌' : '') + '（' + secs(L.showEnd) + '）';
      later(ctx, Math.min(1000, L.showEnd - now));
    } else if (ph === 'mem') { st.className = 'fs-status mem'; st.textContent = '👀 把每一張牌的樣子記起來！還有 ' + secs(L.memEnd) + ' 秒' + (v.mode === 'turn' ? (amFlip ? '（等一下換你翻牌）' : '（等一下 ' + short(tb, v.flipper) + ' 會翻一張）') : ''); later(ctx, Math.min(1000, L.memEnd - now)); }
    else if (ph === 'pick') { st.className = 'fs-status go'; st.textContent = amFlip ? '🙋 大家都閉上眼睛了，點一張牌把它翻面！' : '🙈 閉上眼睛！' + short(tb, v.flipper) + ' 正在偷偷翻一張牌…'; }
    else if (ph === 'cover' || ph === 'wait') { st.className = 'fs-status cover'; st.textContent = '🙈 閉上眼睛！有一張牌被翻面了…'; if (ph === 'cover') later(ctx, L.openEnd - now); else { if (!L.pz && now - L.syncAt > 1200) { L.syncAt = now; ctx.send('sync', {}); } later(ctx, 700); } }
    else if (out) st.textContent = '你已經認輸，正在觀看';
    else if (amFlip) { st.className = 'fs-status'; st.textContent = '這回合是你翻的牌，看看誰找得到！'; }
    else if (wrong) { st.className = 'fs-status bad'; st.textContent = '❌ 這回合猜錯了，先休息，看別人找。'; }
    else { st.className = 'fs-status go'; st.textContent = '🔍 哪一張牌被翻面了？找到就點它！（只能猜一次）'; }
    if (ph === 'guess' && L.guessEnd) {
      if (now < L.guessEnd) { st.textContent += '　⏱ 剩 ' + secs(L.guessEnd) + ' 秒'; later(ctx, Math.min(1000, L.guessEnd - now)); }
      else { st.textContent += '　⏱ 時間到！'; if (!L.pz && now - L.syncAt > 1200) { L.syncAt = now; ctx.send('sync', {}); } later(ctx, 700); }
    }
    wrap.appendChild(st);

    var hidden = (ph === 'cover' || ph === 'wait' || (ph === 'pick' && !amFlip));
    var grid = el('div', 'fs-grid' + (canGuess ? ' can' : '') + (ph === 'pick' && amFlip ? ' can pick' : '') + (hidden ? ' hide' : ''));
    v.table.forEach(function (x, i) {
      var o = {};
      if (ph === 'show' && v.last && v.last.i === i) { o.cls = 'flipped'; o.badge = '🔄 翻面了'; }
      else if ((ph === 'show' || ph === 'mem') && v.newI === i) { o.cls = 'new'; o.badge = '新'; }
      if (ph === 'end' && v.last && v.last.i === i) { o.cls = 'flipped'; o.badge = '🔄 翻面了'; }
      grid.appendChild(cardEl(v, x, i, ctx, o));
    });
    if (hidden) { var cv = el('div', 'fs-cover'); cv.innerHTML = '<div><span>🙈</span><b>閉上眼睛</b><small>' + (ph === 'pick' ? '有人正在偷偷翻一張牌…' : '有一張牌被翻面了！準備找出來') + '</small></div>'; grid.appendChild(cv); }
    grid.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.fs-card'); if (!b) return;
      var i = +b.getAttribute('data-i');
      if (ph === 'pick' && amFlip) { if (L.sent === v.cnt) return; L.sent = v.cnt; ctx.snd('tap'); b.classList.add('sel'); ctx.send('flip', { i: i }); return; }
      if (!canGuess || L.sent === v.cnt) return;
      L.sent = v.cnt; ctx.snd('tap'); b.classList.add('sel'); ctx.send('tap', { i: i, r: v.rd });
    });
    wrap.appendChild(grid);
    if (!tb.res && !out) {
      var tools = el('div', 'fs-tools');
      tools.appendChild(el('span', 'fs-info', '第 ' + v.rd + ' 回合・桌上 ' + v.table.length + ' 張・牌堆剩 ' + v.left + ' 張'));
      tools.appendChild(ctx.button('fs-btn', '🏳️ 認輸', function () { if (confirm('確定要認輸嗎？')) ctx.send('resign', {}); }));
      tools.appendChild(ctx.emoteButton('fs-btn'));
      wrap.appendChild(tools);
    }
    box.appendChild(wrap);
    layout(grid, v.table.length, v.txt === '0' ? 1 : v.txt === '2' ? 1.3 : 1.2);
  };

  /* ---------- 說明 ---------- */
  var d0 = DEMO.cards[0], demo = '<figure class="g-fig fs-demo"><span class="fs-mini">' + '<span class="fs-emo">' + d0.a + '</span></span><b>➜</b><span class="fs-mini"><span class="fs-emo">' + d0.b + '</span></span><figcaption>同一張牌的正面和反面：都是「小狗」，但是一面站著、一面躺著睡覺</figcaption></figure>';
  mod.guide = {
    student: [
      { h: '怎麼玩', html: '<ol><li>每張牌都有<b>正面和反面</b>，畫的是同一個東西，但是有<b>一個地方不一樣</b>（顏色、大小、位置、方向、表情…）。</li><li>桌上先擺幾張牌。<b>先用力記住</b>每一張牌現在的樣子。</li><li>時間到，畫面會蓋起來（閉上眼睛 🙈），這時候有<b>一張牌被偷偷翻面</b>。</li><li>畫面打開後，大家搶著找：<b>哪一張牌和剛才不一樣？</b>找到就點它。</li><li><b>最快點對的人</b>，可以把自己的一張手牌放到桌上。所以桌上的牌會越來越多、越來越難！</li><li>每回合<b>只能猜一次</b>，猜錯這回合就要休息，所以要看清楚再點。</li></ol><div class="g-figs">' + demo + '</div>' },
      { h: '怎麼贏', html: '<p><b>最先把手牌全部放到桌上的人獲勝。</b></p><p>上面每個人名字旁邊的小方塊，就是他還剩幾張手牌。</p>' },
      { h: '小技巧', html: '<ul><li>記的時候可以在心裡<b>小聲說出來</b>：「小狗站著、蘋果是完整的、魚頭朝左邊…」。</li><li>新放上來的牌（有「新」的記號）要特別記。</li><li>不確定就先比一比，不要亂猜：猜錯這回合就不能再猜了。</li></ul>' },
      { h: '計分方式', html: '<table class="g-tbl"><tr><th>結果</th><th>得分</th></tr><tr><td>🏆 手牌最先出完</td><td>3 分</td></tr><tr><td>🤝 老師判和</td><td>1 分</td></tr><tr><td>💪 其他</td><td>0 分</td></tr></table><p>分數會自動加進老師大螢幕上的積分榜（和電腦玩的不列入總分）。</p>' }
    ],
    teacher: [
      { h: '主持流程', html: '<ol><li>在首頁點「大家來找碴」開房間，投影 QR code。</li><li>在 QR code 上方選好：<b>一開始桌上幾張牌</b>（預設 3 張）、<b>每人手牌幾張</b>（預設 4 張）、<b>記憶時間</b>、<b>搶答時間</b>（預設 15 秒，時間到沒人找到就公布答案、沒有人出牌）、<b>誰來翻牌</b>、<b>牌上的文字</b>，以及要用哪一個<b>圖卡包</b>。</li><li>學生掃碼輸入學號後分桌（每桌 2～6 人）。</li><li>每回合流程：記憶 ➜ 畫面蓋住、翻一張 ➜ 搶答 ➜ 公布答案（停頓秒數用左邊「訊息停頓」調整）➜ 找對的人放一張牌 ➜ 下一回合。</li><li>老師端每一桌會用<b>紅框</b>標出這回合被翻的牌，方便巡堂時提示。</li></ol><p><b>每人手牌幾張</b>可以在 QR code 上方選（3～6 張，預設 4 張）。圖卡包張數不夠時會自動減少：12 張的圖卡包，2 人一桌可以每人 4～5 張，3～4 人一桌只能每人 3 張；想讓 4 人每人 4 張要 16 張以上，6 人每人 4 張要 22 張以上。</p>' },
      { h: '教學重點', html: '<ul><li><b>視覺記憶與專注</b>：要先有系統地看過每一張牌，才找得出變化。</li><li><b>口語表達</b>：公布答案時畫面會寫出「站著 ➜ 躺著睡覺」，可以請找到的學生用完整句子說一次：「小狗本來站著，後來躺著睡覺。」</li><li><b>語詞與概念</b>：圖卡包可以換成課本語詞、相反詞、情緒、方位（上面／旁邊）等概念。</li><li><b>誰來翻牌</b>選「學生輪流翻」時，翻牌的學生要想「翻哪一張最難被發現」，是另一種思考練習。</li><li>牌上文字可切換：只有圖、圖＋語詞、圖＋語詞＋注音。</li></ul>' },
      { h: '換圖卡包', html: '<ol><li>在老師端的「🖼️ 圖卡包」按<b>「🤖 給 AI 的提示詞」</b>，複製後貼給會生圖的 AI，再告訴它這次要的語詞或概念。</li><li>AI 會幫每個語詞生<b>一張左右兩格的圖</b>（左格＝正面、右格＝反面），檔名就是語詞，例如「小狗.png」。</li><li>按<b>「➕ 匯入圖卡包」</b>，一次選取全部圖片（可以連 AI 給的「圖卡清單.txt」一起選），取個名字就能用。工具會自動把每張圖切成正反兩面。</li><li>圖卡包存在這台電腦的瀏覽器裡；按「⬇️ 下載圖卡包檔」可以存成一個檔案，帶到別台電腦再匯入。</li></ol><p>學生的裝置會在遊戲開始時自動向老師的電腦要圖片，不需要另外設定。</p>' },
      { h: '電腦對手', html: '<table class="g-tbl"><tr><th>強度</th><th>電腦的表現</th></tr><tr><td>🐣 入門</td><td>約 10 秒才猜，一半機會猜錯</td></tr><tr><td>🙂 簡單</td><td>約 7 秒，偶爾猜錯</td></tr><tr><td>🤔 普通</td><td>約 5 秒，很少猜錯</td></tr><tr><td>🔥 困難</td><td>約 3 秒，幾乎不會錯</td></tr></table><p>左側「電腦出牌速度」也會影響電腦的反應時間。</p>' }
    ]
  };

  /* ---------- 老師端：圖卡包（選擇、匯入、匯出、給 AI 的提示詞） ---------- */
  var AI_PROMPT = [
    '你是「大家來找碴（翻牌記憶版）」的圖卡製作助手。這個遊戲的每一張牌有正反兩面：兩面畫的是同一個語詞，但只有「一個關鍵地方」不一樣。請依照下面的規則，幫我把語詞清單做成圖卡。',
    '',
    '【我會給你的東西】一串語詞或一個概念（例如：課本第三課語詞、相反詞、情緒、方位）。如果我只給概念，請你先挑 12～24 個適合國小學生的語詞。',
    '',
    '【第一步：先列規劃表給我確認，不要先生圖】',
    '每個語詞一列：語詞｜注音｜正面畫什麼｜反面畫什麼｜變化類型。',
    '變化類型只能選一種：換成別的東西、顏色、大小、位置、方向、狀態（開／關、滿／空、完整／缺一塊）、表情、數量。',
    '規則：',
    '1. 一個語詞只改一個地方，而且要「一眼看得出來、但要記得才找得到」。不要改兩個以上的地方。',
    '2. 整套圖卡的變化類型要平均分配，不要全部都是換顏色。',
    '3. 正面和反面的說明各用 2～6 個字，寫成學生說得出口的話（例如：坐著／趴著睡覺）。',
    '4. 語詞如果是抽象概念（例如「開心」），用一個具體的人或物來畫，正反面可以是相反或對比的狀態。',
    '',
    '【第二步：我說可以之後才生圖】',
    '每個語詞生「一張」圖，一張圖分成左右兩格：左格＝正面、右格＝反面。',
    '每張圖的提示詞都要完整包含下面這些要求（每一張都要重寫一次，不能只寫在最前面）：',
    '- 一張圖分成左右兩格，兩格一樣大，中間留白分開，不要畫邊框。',
    '- 兩格的主角長相、顏色、畫風、大小完全相同，只有指定的那一個地方不同。',
    '- 每一格的主角畫在那一格的正中央，完整不被切到，四周留一點空白。',
    '- 純白背景，不要場景、不要其他小東西。',
    '- 畫面中不要有任何文字、數字、標籤、對話框。',
    '- 全部圖卡用同一種畫風（例如：可愛的 3D 動畫卡通風格，色彩明亮）。',
    '- 圖片比例用橫式 4:3 或 16:9。',
    '生圖管道請依照使用者的「生圖原則」的順位；開始前先告訴我總共要生幾張，超過 10 張先問我要用哪個管道。',
    '',
    '【第三步：檢查與交付】',
    '1. 每張圖生好後自己看一次：左右兩格是不是只差一個地方？有沒有出現文字？主角有沒有被切到？不合格就重生那一張。',
    '2. 檔名用語詞本身，前面加兩位數編號，例如：01_小狗.png、02_紅綠燈.png。',
    '3. 另外給我一個文字檔「圖卡清單.txt」，一行一個語詞，格式：語詞｜注音｜正面說明｜反面說明',
    '   例如：小狗｜ㄒㄧㄠˇ ㄍㄡˇ｜坐著｜趴著睡覺',
    '4. 把全部圖片和「圖卡清單.txt」放在同一個資料夾交給我，並告訴我資料夾位置。',
    '',
    '【我拿到之後怎麼用】在「桌遊對戰教室 ➜ 大家來找碴」的老師端按「➕ 匯入圖卡包」，把資料夾裡的圖片和圖卡清單.txt 一次全選匯入，工具會自動把每張圖切成正反兩面。'
  ].join('\n');
  function readImg(file, cb) { var fr = new FileReader(); fr.onload = function () { var im = new Image(); im.onload = function () { cb(im); }; im.onerror = function () { cb(null); }; im.src = fr.result; }; fr.onerror = function () { cb(null); }; fr.readAsDataURL(file); }
  /* 把一張「左右兩格」的圖切成正反兩面：去掉中間的分隔線，兩面用同一個裁切範圍（位置、大小的差別才看得出來） */
  function splitImage(im, size) {
    var W = im.naturalWidth, H = im.naturalHeight, hw = Math.floor(W / 2), cut = Math.round(W * 0.012);
    var sc = Math.min(1, 300 / hw), tw = Math.max(1, Math.round((hw - cut) * sc)), th = Math.max(1, Math.round(H * sc));
    function half(left) { var c = document.createElement('canvas'); c.width = tw; c.height = th; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, tw, th); x.drawImage(im, left ? 0 : hw + cut, 0, hw - cut, H, 0, 0, tw, th); return c; }
    var A = half(true), B = half(false), box = { x0: tw, y0: th, x1: 0, y1: 0 };
    [A, B].forEach(function (c) {
      var d = c.getContext('2d').getImageData(0, 0, tw, th).data, mx = Math.round(tw * 0.02);
      for (var y = 0; y < th; y++) for (var x = mx; x < tw - mx; x++) { var p = (y * tw + x) * 4; if (d[p] < 236 || d[p + 1] < 236 || d[p + 2] < 236) { if (x < box.x0) box.x0 = x; if (x > box.x1) box.x1 = x; if (y < box.y0) box.y0 = y; if (y > box.y1) box.y1 = y; } }
    });
    if (box.x1 <= box.x0 || box.y1 <= box.y0) box = { x0: 0, y0: 0, x1: tw - 1, y1: th - 1 };
    var bw = box.x1 - box.x0 + 1, bh = box.y1 - box.y0 + 1, side = Math.max(bw, bh) * 1.1, cx = box.x0 + bw / 2, cy = box.y0 + bh / 2;
    function out(c) { var o = document.createElement('canvas'); o.width = o.height = size; var x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, size, size); var k = size / side; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, tw, th, (side / 2 - cx) * k, (side / 2 - cy) * k, tw * k, th * k); return o.toDataURL('image/jpeg', 0.82); }
    return { a: out(A), b: out(B) };
  }
  function wordOf(name) { return name.replace(/\.[a-z0-9]+$/i, '').replace(/^[\d\s._\-、．)）]+/, '').replace(/[_\-\s]*(左右|正反|圖卡)$/, '').trim(); }
  function parseList(txt) {
    var m = {}; String(txt || '').split(/\r?\n/).forEach(function (ln) { var p = ln.split(/[｜|\t,，]/).map(function (s) { return s.trim(); }); if (p[0] && !/^(語詞|#)/.test(p[0])) m[p[0].replace(/^[\d\s._\-、．)）]+/, '')] = { zy: p[1] || '', ta: p[2] || '', tb: p[3] || '' }; });
    return m;
  }
  mod.hostPanel = function (api) {
    var box = api.el('div', 'fs-panel');
    function curId() { var c = api.cfg(); return getPack(c.pack).id; }
    function use(id) { api.cfg().pack = id; try { localStorage.setItem(LSCUR, id); } catch (e) {} api.save(); draw(); }
    function dlg(title) { var ov = api.el('div', 'fs-dlg-ov'), d = api.el('div', 'fs-dlg'); d.appendChild(api.el('h3', '', title)); ov.appendChild(d); document.body.appendChild(ov); ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); }); d.close = function () { ov.remove(); }; return d; }
    function copy(text, ok) { if (navigator.clipboard) navigator.clipboard.writeText(text).then(ok, function () { prompt('請複製：', text); }); else prompt('請複製：', text); }
    function draw() {
      box.innerHTML = '';
      var P = getPack(curId());
      box.appendChild(api.el('h3', '', '🖼️ 圖卡包：' + P.name + '（' + P.cards.length + ' 張牌）'));
      var row = api.el('div', 'fs-row');
      allPacks().forEach(function (x) { row.appendChild(api.btn('btn small' + (x.id === P.id ? ' on' : ''), x.name, function () { use(x.id); })); });
      box.appendChild(row);
      var th = api.el('div', 'fs-thumbs');
      P.cards.forEach(function (c, i) { var t = api.el('span', 'fs-pair'); t.innerHTML = '<span class="fs-mini">' + faceHTML(P.id, i, 0) + '</span><span class="fs-mini">' + faceHTML(P.id, i, 1) + '</span><small>' + esc(c.w || '') + '</small>'; t.title = (c.w || '') + (c.ta ? '：' + c.ta + ' ➜ ' + c.tb : ''); th.appendChild(t); });
      box.appendChild(th);
      box.appendChild(api.el('small', 'fs-note', '換圖卡包後，新開的桌（或下一局）才會用新的圖卡。' + (P.cards.length < 16 ? '這個圖卡包適合 2～4 人一桌；5～6 人建議準備 24 張以上。' : '')));
      var r2 = api.el('div', 'fs-row');
      r2.appendChild(api.btn('btn small', '➕ 匯入圖卡包', function () { importDlg(); }));
      r2.appendChild(api.btn('btn small', '🤖 給 AI 的提示詞', function () { promptDlg(); }));
      if (isLocal(P.id)) {
        r2.appendChild(api.btn('btn small', '⬇️ 下載圖卡包檔', function () { api.download('圖卡包_' + P.name + '.json', JSON.stringify({ flipspot: 1, name: P.name, cards: P.cards }), 'application/json'); }));
        r2.appendChild(api.btn('btn small', '🗑️ 刪除這個圖卡包', function () { if (!confirm('確定刪除「' + P.name + '」嗎？')) return; delete packs()[P.id]; savePacks(); use(DEFAULT_ID()); }));
      }
      box.appendChild(r2);
    }
    function promptDlg() {
      var d = dlg('🤖 給 AI 的提示詞（製作圖卡包）');
      d.appendChild(api.el('p', 'fs-tip', '按「複製」後貼給會生圖的 AI（Claude、ChatGPT、Gemini…），再告訴它這次要的語詞或概念。AI 做好的圖片用「➕ 匯入圖卡包」放進來。'));
      var ta = api.el('textarea'); ta.rows = 16; ta.readOnly = true; ta.value = AI_PROMPT; d.appendChild(ta);
      var row = api.el('div', 'fs-row'), cb = api.btn('btn', '📋 複製提示詞', function () { copy(AI_PROMPT, function () { cb.textContent = '✅ 已複製'; }); });
      row.appendChild(cb); row.appendChild(api.btn('btn', '關閉', function () { d.close(); })); d.appendChild(row);
    }
    function importDlg() {
      var d = dlg('➕ 匯入圖卡包'), cards = [];
      d.appendChild(api.el('p', 'fs-tip', '一次選取全部圖片（每張圖是「左右兩格」：左＝正面、右＝反面，檔名就是語詞），可以連「圖卡清單.txt」一起選。也可以選之前下載的「圖卡包檔 .json」。'));
      d.appendChild(api.el('label', '', '圖卡包名稱'));
      var nm = api.el('input'); nm.placeholder = '例如：第三課語詞'; d.appendChild(nm);
      var fl = api.el('input'); fl.type = 'file'; fl.multiple = true; fl.accept = 'image/*,.txt,.csv,.json'; d.appendChild(fl);
      var msg = api.el('p', 'fs-msg', '還沒選檔案'); d.appendChild(msg);
      var pv = api.el('div', 'fs-thumbs'); d.appendChild(pv);
      function show() {
        pv.innerHTML = ''; cards.forEach(function (c) { var t = api.el('span', 'fs-pair'); t.innerHTML = '<span class="fs-mini"><img class="fs-img" src="' + c.a + '"></span><span class="fs-mini"><img class="fs-img" src="' + c.b + '"></span><small>' + esc(c.w) + '</small>'; pv.appendChild(t); });
        msg.textContent = cards.length ? '讀到 ' + cards.length + ' 張牌（每張有正反兩面）。請檢查每一組的兩面是不是只差一個地方。' + (cards.length < 6 ? ' ⚠️ 至少要 6 張才能玩。' : '') : '沒有讀到圖片';
      }
      fl.addEventListener('change', function () {
        var files = [].slice.call(fl.files), imgs = files.filter(function (f) { return /^image\//.test(f.type); }).sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-Hant', { numeric: true }); });
        var txts = files.filter(function (f) { return /\.(txt|csv)$/i.test(f.name); }), js = files.filter(function (f) { return /\.json$/i.test(f.name); });
        cards = []; msg.textContent = '處理中…';
        if (js.length) { var r0 = new FileReader(); r0.onload = function () { try { var o = JSON.parse(r0.result); if (o && o.cards && o.cards.length) { cards = o.cards; if (!nm.value) nm.value = o.name || ''; } } catch (e) {} show(); }; r0.readAsText(js[0]); return; }
        var list = {}, left = txts.length;
        function go() {
          var i = 0;
          (function next() {
            if (i >= imgs.length) return show();
            var f = imgs[i++]; msg.textContent = '處理中… ' + i + ' / ' + imgs.length;
            readImg(f, function (im) { if (im) { var w = wordOf(f.name), s = splitImage(im, 300), m = list[w] || {}; cards.push({ w: w, zy: m.zy || '', ta: m.ta || '', tb: m.tb || '', a: s.a, b: s.b }); } setTimeout(next, 0); });
          })();
        }
        if (!left) return go();
        txts.forEach(function (t) { var r = new FileReader(); r.onload = function () { var m = parseList(r.result); Object.keys(m).forEach(function (k) { list[k] = m[k]; }); if (--left === 0) go(); }; r.readAsText(t); });
      });
      var row = api.el('div', 'fs-row');
      row.appendChild(api.btn('btn', '💾 儲存並使用', function () {
        if (cards.length < 6) { alert('至少要 6 張牌才能玩（目前 ' + cards.length + ' 張）'); return; }
        var name = nm.value.trim() || ('圖卡包 ' + new Date().toLocaleDateString()), id = 'p' + Date.now().toString(36);
        packs()[id] = { id: id, name: name, cards: cards };
        if (!savePacks()) { delete packs()[id]; alert('這台電腦的瀏覽器空間不夠了。請先刪除不用的圖卡包（可以先按「下載圖卡包檔」備份）再試一次。'); return; }
        use(id); d.close();
      }));
      row.appendChild(api.btn('btn', '取消', function () { d.close(); })); d.appendChild(row);
    }
    draw();
    return box;
  };

  BG.register('flipspot', mod);
  window.FLIPSPOT = { DEMO: DEMO, phase: phase, splitImage: splitImage, AI_PROMPT: AI_PROMPT, packs: packs };
})();
