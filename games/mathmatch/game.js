/* 算式配對（四則運算配對桌遊）
   玩法 mode：ans＝手牌是答案、桌上是算式（預設）；q＝手牌是算式、桌上是答案。
   勝負 win：order＝比誰先出完（用幾個自己的回合，同樣回合並列，預設）；score＝比分數。
   - 手牌是「算式卡」（例如 3＋6，不寫答案），桌上翻開的是「答案卡」（例如 9）。
   - 輪到你：手上的算式能配到桌上的答案 → 兩張收到自己面前（左邊），一組 10 分。
     配不到 → 選一張手牌蓋在自己面前（右邊）。
     不管有沒有配到，最後都從答案牌堆翻一張到桌上，換下一位。
   - 手牌出完 → 把自己蓋著的牌拿回手上繼續玩。手牌和蓋牌都沒了 → 輪到他時只幫忙翻一張牌。
   - 所有人的手牌和蓋牌都用完就結算；答案牌堆翻完、而且已經沒有人能再配對，也結算（剩下的牌不算分）。
   - 配錯不扣分：跳出正確算法，那張算式留在手上，這回合改成蓋一張牌。
   - 答案牌：預設只放約 75% 算式的答案＋約 20% 隨機答案（有輸贏）；老師可改成每張都有答案。 */
(function () {
  'use strict';
  var SEATC = ['#e63946', '#2a7bd4', '#2a9d6f', '#e0a020', '#8e5bd6', '#d6568f'];
  var REASONS = { most: '分數最高', first: '最少回合出完牌', otie: '大家同一輪出完，並列第 1 名', stuck: '牌堆翻完，沒有人能再配對了', tie: '分數一樣，平手', resign: '其他人都認輸了', left: '其他人都離開了', teacher: '老師判和' };
  var PTS = 10;
  var OPW = { '+': '加', '-': '減', '×': '乘以', '÷': '除以' }, OPS = { '+': '＋', '-': '－', '×': '×', '÷': '÷' };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function cardOf(list, id) { for (var i = 0; i < list.length; i++) if (list[i].i === id) return list[i]; return null; }
  function qtext(c) { return c.a + ' ' + OPS[c.op] + ' ' + c.b; }
  function qplain(c) { return c.a + OPS[c.op] + c.b; }

  /* ---------- 題型 ---------- */
  var KINDS = [
    ['add10', '小一｜10 以內加法'], ['sub10', '小一｜10 以內減法'], ['as10', '小一｜10 以內加減混合'],
    ['add20', '小一｜20 以內進位加法'], ['sub20', '小一｜20 以內退位減法'], ['as20', '小一｜20 以內加減混合'],
    ['add2', '小二｜二位數加法（可進位）'], ['add2n', '小二｜二位數加法（不進位）'], ['sub2', '小二｜二位數減法（可退位）'], ['sub2n', '小二｜二位數減法（不退位）'],
    ['mul', '小二｜九九乘法'], ['mul2d', '小二｜答案是二位數的乘法'],
    ['div', '小三｜除法（整除，除數 1 位數）'], ['mul21', '小三｜二位數乘一位數'],
    ['mix', '混合｜四則混合'], ['custom', '自訂｜老師在左邊設定運算和範圍']
  ];
  function P(a, op, b) { var v = op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : a / b; return { a: a, op: op, b: b, v: v }; }
  function addPool(max, min) { var o = []; for (var a = 1; a <= max; a++) for (var b = 1; a + b <= max; b++) if (a + b >= (min || 0)) o.push(P(a, '+', b)); return o; }
  function subPool(max) { var o = []; for (var a = 2; a <= max; a++) for (var b = 1; b <= a; b++) o.push(P(a, '-', b)); return o; }
  function tabs(x) { var t = (x && x.tabs && x.tabs.length) ? x.tabs : [2, 3, 4, 5, 6, 7, 8, 9]; return t.map(Number).filter(function (n) { return n >= 1 && n <= 10; }); }
  function pool(kind, x) {
    var o = [], a, b, t;
    if (kind === 'add10') return addPool(10, 2);
    if (kind === 'sub10') return subPool(10);
    if (kind === 'as10') return addPool(10, 2).concat(subPool(10));
    if (kind === 'add20') { for (a = 2; a <= 9; a++) for (b = 2; b <= 9; b++) if (a + b >= 11) o.push(P(a, '+', b)); for (a = 10; a <= 18; a++) for (b = 1; a + b <= 20; b++) if (Math.random() < .25) o.push(P(a, '+', b)); return o; }
    if (kind === 'sub20') { for (a = 11; a <= 18; a++) for (b = 2; b <= 9; b++) if (a % 10 < b && a - b < 10) o.push(P(a, '-', b)); return o; }
    if (kind === 'as20') return pool('add20', x).concat(pool('sub20', x));
    if (kind === 'add2' || kind === 'add2n') { for (a = 10; a <= 89; a++) for (b = 10; a + b <= 99; b++) if (kind === 'add2' || (a % 10) + (b % 10) < 10) o.push(P(a, '+', b)); return o; }
    if (kind === 'sub2' || kind === 'sub2n') { for (a = 20; a <= 99; a++) for (b = 10; b < a; b++) if (kind === 'sub2' || (a % 10) >= (b % 10)) o.push(P(a, '-', b)); return o; }
    if (kind === 'mul' || kind === 'mul2d') { tabs(x).forEach(function (d) { for (var q = 1; q <= 9; q++) if (kind === 'mul' || d * q >= 10) o.push(P(d, '×', q)); }); return o.length ? o : pool('mul', {}); }
    if (kind === 'div') { tabs(x).forEach(function (d) { for (var q = 1; q <= 9; q++) o.push(P(d * q, '÷', d)); }); return o; }
    if (kind === 'mul21') { for (a = 11; a <= 99; a++) for (b = 2; b <= 9; b++) o.push(P(a, '×', b)); return o; }
    if (kind === 'mix') { var p1 = shuffle(pool('as20', x)).slice(0, 40), p2 = shuffle(pool('mul', x)).slice(0, 40), p3 = shuffle(pool('div', x)).slice(0, 40); return p1.concat(p2, p3); }
    if (kind === 'custom') {
      var ops = (x && x.ops && x.ops.length) ? x.ops : ['+', '-'], mx = Math.max(5, Math.min(1000, +(x && x.max) || 20));
      if (ops.indexOf('+') >= 0) o = o.concat(addPool(Math.min(mx, 200), 2));
      if (ops.indexOf('-') >= 0) o = o.concat(subPool(Math.min(mx, 200)));
      if (ops.indexOf('×') >= 0) tabs(x).forEach(function (d) { for (var q = 1; q <= 9; q++) if (d * q <= mx) o.push(P(d, '×', q)); });
      if (ops.indexOf('÷') >= 0) tabs(x).forEach(function (d) { for (var q = 1; q <= 9; q++) if (d * q <= mx) o.push(P(d * q, '÷', d)); });
      return o.length ? o : addPool(10, 2);
    }
    return addPool(10, 2);
  }
  function kindName(k) { for (var i = 0; i < KINDS.length; i++) if (KINDS[i][0] === k) return KINDS[i][1].replace(/^.*｜/, ''); return ''; }

  function score(g, s) { return g.won[s].length * PTS; }
  function alive(g) { var a = []; for (var s = 0; s < g.np; s++) if (g.out.indexOf(s) < 0) a.push(s); return a; }
  function nextSeat(g, s) { for (var k = 1; k <= g.np; k++) { var n = (s + k) % g.np; if (g.out.indexOf(n) < 0) return n; } return s; }
  function cardsOf(g, s) { return g.hands[s].length + g.down[s].length; }
  function canMatch(g, list) { return list.some(function (c) { return g.table.some(function (t) { return t.v === c.v; }); }); }
  function anyMatch(g) { return alive(g).some(function (s) { return canMatch(g, g.hands[s]) || canMatch(g, g.down[s]); }); }
  function HN(g) { return g.mode === 'ans' ? '答案' : '算式'; }
  function TN(g) { return g.mode === 'ans' ? '算式' : '答案'; }
  /* 比誰先出完：用了幾個自己的回合（越少越好，同樣回合數並列）；還沒出完的排在後面 */
  function ranks(g) {
    var key = [];
    for (var s = 0; s < g.np; s++) key.push(g.out.indexOf(s) >= 0 ? 1e9 : g.fin[s] != null ? g.fin[s] : 1e6 + cardsOf(g, s));
    return key.map(function (k) { return 1 + key.filter(function (x) { return x < k; }).length; });
  }
  function finish(g, why) {
    var a = alive(g), top = [], note = '';
    g.rest = a.reduce(function (n, s) { return n + cardsOf(g, s); }, 0);
    if (g.win === 'order') {
      var rk = ranks(g); top = a.filter(function (s) { return rk[s] === 1; });
      if (g.fin[top[0]] != null) { note = '用 ' + g.fin[top[0]] + ' 個回合出完'; if (why === 'most') why = 'first'; }
    } else {
      var bv = -1;
      a.forEach(function (s) { var v = score(g, s); if (v > bv) { bv = v; top = [s]; } else if (v === bv) top.push(s); });
      note = bv + ' 分';
    }
    if (top.length === a.length && a.length > 1) g.res = { w: -1, why: g.win === 'order' ? 'otie' : 'tie' };
    else if (top.length > 1) g.res = { ws: top, why: why, note: note };
    else g.res = { w: top[0], why: why, note: note };
    for (var s = 0; s < g.np; s++) g.evq.push({ k: 'end', seat: s, win: g.res.w === s || (g.res.ws && g.res.ws.indexOf(s) >= 0) });
  }
  function flip(g) { if (!g.deck.length) return null; var c = g.deck.pop(); g.table.push(c); return c; }
  /* 換人：跳過沒牌可做的人；手牌空了就把蓋牌拿回手上 */
  function advance(g, s) {
    g.cnt++; g.turns++; g.must = null;
    if (g.fin[s] == null && !cardsOf(g, s)) g.fin[s] = g.own[s];
    var a = alive(g);
    if (a.every(function (x) { return !cardsOf(g, x); })) { finish(g, 'most'); return; }
    if (!g.deck.length && !anyMatch(g)) { finish(g, 'stuck'); return; }
    if (g.turns > g.np * 80) { finish(g, 'most'); return; }
    var n = s, guard = 0;
    do { n = nextSeat(g, n); guard++; } while (guard <= g.np && !cardsOf(g, n) && !g.deck.length);
    g.turn = n;
    if (!g.hands[n].length && g.down[n].length) { g.hands[n] = g.down[n]; g.down[n] = []; g.pick = { s: n, k: g.cnt }; }
  }
  function knock(g, seat, why) {
    if (g.out.indexOf(seat) >= 0) return;
    g.out.push(seat); g.hands[seat] = []; g.down[seat] = [];
    var a = alive(g); if (a.length <= 1) { g.res = { w: a.length ? a[0] : -1, why: why }; return; }
    if (g.turn === seat) advance(g, seat);
  }

  var mod = {
    seats: 4, seatOptions: [2, 3, 4, 5, 6], seatDefault: 4, botSeats: [1, 5], botDelay: 1300,
    reasons: REASONS,
    levelDesc: ['常常看不到可以配的牌', '大部分會配，偶爾漏看', '看到能配的一定配', '一定配，還會先拿別人也需要的牌'],
    opts: [
      { k: 'kind', label: '題型：', list: KINDS },
      { k: 'mode', label: '玩法：', list: [['ans', '🔢 手牌是答案'], ['q', '➕ 手牌是算式']], note: '手牌是答案：桌上翻開的是算式，大家一起算桌上的算式。手牌是算式：桌上翻開的是答案' },
      { k: 'win', label: '勝負方式：', list: [['order', '🏁 比誰先出完'], ['score', '⭐ 比分數']], note: '比誰先出完：每張牌都配得到，用最少回合出完的人第 1 名，同一輪出完的人並列。比分數：大約 8 成的牌配得到，一組 10 分' },
      { k: 'hand', label: '每人手牌：', list: [['5', '5 張'], ['3', '3 張'], ['4', '4 張'], ['6', '6 張'], ['7', '7 張'], ['8', '8 張']] },
      { k: 'tn', label: '開局桌上翻幾張：', list: [['auto', '自動'], ['4', '4 張'], ['5', '5 張'], ['6', '6 張'], ['8', '8 張']], note: '自動：2～3 人翻 4 張，4～6 人翻 6 張' },
      { k: 'dots', label: '圖像輔助（花片圖）：', list: [['no', '不顯示'], ['yes', '🔴 顯示圓點']], note: '10 以內的加減、積在 30 以內的乘法，算式下面會畫出圓點' },
      { k: 'voice', label: '唸題語音：', list: [['no', '不用'], ['yes', '🔊 要用']], note: '學生點算式就會唸出來，可暫停、可調 0.5～2 倍速' }
    ],
    seatName: function (i) { return '第 ' + (i + 1) + ' 位'; },
    seatColor: function (i) { return SEATC[i]; },
    init: function (n, o) {
      o = o || {}; n = Math.max(2, Math.min(6, n || 4));
      var x = o._x || {}, kind = o.kind || 'add10', hn = +o.hand || 5, tn = o.tn === 'auto' || !o.tn ? (n <= 3 ? 4 : 6) : +o.tn;
      var mode = o.mode === 'q' ? 'q' : 'ans', win = o.win === 'score' ? 'score' : 'order';
      var pl = shuffle(pool(kind, x)), id = 0, need = n * hn, qs = [];
      while (qs.length < need) { var src = shuffle(pl.slice()); for (var i = 0; i < src.length && qs.length < need; i++) qs.push(src[i]); }
      var hand, deck, extra = Math.max(2, Math.round(need * .2)), part = win === 'order' ? qs : shuffle(qs.slice()).slice(0, Math.max(1, Math.round(need * .75)));
      if (mode === 'q') {   // 手牌＝算式、牌堆＝答案
        hand = qs.map(function (q) { return Object.assign({ i: id++ }, q); });
        deck = part.map(function (q) { return { i: id++, v: q.v }; });
        for (var e = 0; e < extra; e++) deck.push({ i: id++, v: pl[rnd(pl.length)].v });
      } else {              // 手牌＝答案、牌堆＝算式（同一個答案可以配不同的算式）
        hand = qs.map(function (q) { return { i: id++, v: q.v }; });
        var used = {}; part.forEach(function (q) { used[qplain(q)] = (used[qplain(q)] || 0) + 1; });
        deck = part.map(function (q) {   // 盡量換成「答案一樣、但不同的算式」，讓學生發現很多算式答案一樣
          var alt = pl.filter(function (p) { return p.v === q.v && !used[qplain(p)]; });
          var pick = alt.length && Math.random() < .7 ? alt[rnd(alt.length)] : q; used[qplain(pick)] = 1;
          return Object.assign({ i: id++ }, pick);
        });
        for (var e2 = 0; e2 < extra; e2++) deck.push(Object.assign({ i: id++ }, pl[rnd(pl.length)]));
      }
      shuffle(deck); shuffle(hand);
      var g = { kind: kind, mode: mode, win: win, np: n, hn: hn, tn: tn, dots: o.dots === 'yes', voice: o.voice === 'yes', deck: deck, hands: [], down: [], won: [], table: [], out: [], turn: rnd(n),
        last: null, cnt: 0, turns: 0, res: null, must: null, wrong: null, pick: null, rest: 0, evq: [], total: need, own: [], fin: [] };
      for (var s = 0; s < n; s++) { g.hands.push(hand.splice(0, hn)); g.down.push([]); g.won.push([]); g.own.push(0); g.fin.push(null); }
      for (var t = 0; t < tn && g.deck.length; t++) flip(g);
      return g;
    },
    turnSeat: function (g) { return g.turn; },
    forfeit: function (g, seat) { knock(g, seat, 'left'); },
    teacherDraw: function (g) { g.res = { w: -1, why: 'teacher' }; },
    view: function (g, seat) {
      return { kind: g.kind, mode: g.mode, win: g.win, np: g.np, hn: g.hn, turn: g.turn, table: g.table, hand: seat >= 0 ? g.hands[seat] : null,
        counts: g.hands.map(function (h) { return h.length; }), downs: g.down.map(function (h) { return h.length; }),
        won: g.won.map(function (w) { return w.length; }), mywon: seat >= 0 ? g.won[seat] : [], scores: g.won.map(function (w, s) { return score(g, s); }),
        own: g.own, fin: g.fin, ranks: ranks(g),
        left: g.deck.length, last: g.last, out: g.out, cnt: g.cnt, res: !!g.res, rest: g.rest, dots: g.dots, voice: g.voice,
        must: g.must === seat, wrong: g.wrong && g.wrong.s === seat ? g.wrong : null, pick: g.pick && g.pick.s === seat ? g.pick.k : null,
        allWon: g.res ? g.won : null };
    },
    act: function (g, seat, d, notify) {
      if (g.res || g.out.indexOf(seat) >= 0) return false;
      if (d.t === 'resign') { notify(seat, '你已經認輸，可以繼續觀看'); knock(g, seat, 'resign'); g.cnt++; return true; }
      if (d.t !== 'play' || g.turn !== seat || d.n !== g.cnt) return false;
      var h = g.hands[seat];
      if (d.flip) {   // 沒牌的人：幫忙翻一張
        if (h.length) return false;
        var f0 = flip(g); g.last = { s: seat, k: 'flip', f: f0 || null };
        advance(g, seat); return true;
      }
      var c = cardOf(h, d.c); if (!c) return false;
      if (d.take != null) {
        if (g.must === seat) return false;
        var t = cardOf(g.table, d.take); if (!t) return false;
        var eq = c.op ? c : t, other = c.op ? t : c;
        if (t.v !== c.v) {   // 配錯：不扣分，這回合改成蓋一張牌
          g.must = seat; g.wrong = { s: seat, q: qplain(eq), v: eq.v, p: other.v, k: g.cnt + 1 };
          g.evq.push({ k: 'wrong', seat: seat, q: qplain(eq), p: other.v, v: eq.v });
          g.last = { s: seat, k: 'wrong' }; g.cnt++;
          return true;
        }
        h.splice(h.indexOf(c), 1); g.table.splice(g.table.indexOf(t), 1);
        g.won[seat].push([qplain(eq), eq.v]); g.own[seat]++;
        g.evq.push({ k: 'ok', seat: seat, q: qplain(eq) });
        var f1 = flip(g);
        g.last = { s: seat, k: 'match', q: qplain(eq), v: eq.v, f: f1 || null };
      } else {
        h.splice(h.indexOf(c), 1); g.down[seat].push(c); g.own[seat]++;
        var f2 = flip(g);
        g.last = { s: seat, k: 'cover', f: f2 || null };
      }
      advance(g, seat);
      return true;
    },
    botTurn: function (g, seat, lv) {
      if (g.res || g.turn !== seat) return null;
      var h = g.hands[seat];
      if (!h.length) return { t: 'play', flip: 1, n: g.cnt };
      var ps = [];
      if (g.must !== seat) h.forEach(function (c) { g.table.forEach(function (t) { if (t.v === c.v) ps.push({ c: c, t: t }); }); });
      var miss = lv <= 1 ? .5 : lv === 2 ? .15 : 0;
      if (ps.length && Math.random() >= miss) {
        if (lv >= 4) {   // 先拿別人手上也需要的牌
          ps.forEach(function (p) { p.w = 0; for (var s = 0; s < g.np; s++) if (s !== seat) g.hands[s].concat(g.down[s]).forEach(function (x) { if (x.v === p.t.v) p.w++; }); });
          ps.sort(function (a, b) { return b.w - a.w; });
        } else shuffle(ps);
        return { t: 'play', c: ps[0].c.i, take: ps[0].t.i, n: g.cnt };
      }
      return { t: 'play', c: h[rnd(h.length)].i, take: null, n: g.cnt };
    },
    autoPlay: function (g, seat) {   // 思考時間到：不幫學生配對，只幫他蓋一張（或翻牌）
      if (g.res || g.turn !== seat) return null;
      var h = g.hands[seat]; if (!h.length) return { t: 'play', flip: 1, n: g.cnt };
      return { t: 'play', c: h[rnd(h.length)].i, take: null, n: g.cnt };
    },
    hintDesc: '只會把「在桌上找得到配對」的手牌框起來，不會告訴學生要配桌上哪一張，學生還是要自己算。',
    tipDesc: '輪到學生卻還沒動作時，提醒他怎麼操作（不會說出答案）。',
    acting: function (g) { return g.res ? [] : [g.turn]; },
    hint: function (g, seat) {
      if (g.res || g.turn !== seat || g.out.indexOf(seat) >= 0) return null;
      var h = g.hands[seat];
      if (!h.length) return { msg: '👉 你的牌都用完了，按「翻一張牌」幫大家翻牌就好。', hl: [], dur: 6000 };
      if (g.must === seat) return { msg: '👉 剛剛配錯了，這回合要蓋一張牌：點一張手牌，再按「蓋到我面前」。', hl: [], dur: 6000 };
      var ok = h.filter(function (c) { return g.table.some(function (t) { return t.v === c.v; }); });
      if (!ok.length) return { msg: '👉 這一輪你的手牌在桌上都配不到，選一張蓋到你面前吧。', hl: [], dur: 6000 };
      return { msg: g.mode === 'ans' ? '👉 亮框的答案，桌上有算式算出來就是它！把桌上的算式一題一題算算看。' : '👉 亮框的算式，桌上找得到它的答案！先算算看等於多少，再去桌上找那張牌。', hl: ok.map(function (c) { return String(c.i); }), dur: 7000 };
    },
    nudge: function (g, seat) {
      if (g.res || g.turn !== seat || g.out.indexOf(seat) >= 0) return null;
      if (!g.hands[seat].length) return '輪到你了：你已經沒有牌，按「翻一張牌」幫大家翻牌。';
      return g.mode === 'ans' ? '輪到你了：算一算桌上的算式，有沒有哪一題的答案在你手上？有的話先點手上的答案、再點桌上的算式；沒有的話，選一張手牌蓋到你面前。'
        : '輪到你了：先算一算手上的算式等於多少。桌上有答案的話，先點算式、再點桌上的答案；沒有的話，選一張算式蓋到你面前。';
    },
    drain: function (g) { var e = g.evq || []; g.evq = []; return e; },
    hostRecord: function (gx, e, who) {
      if (!who.sid || who.bot) return;
      gx.rec = gx.rec || {};
      var r = gx.rec[who.sid] = gx.rec[who.sid] || { sid: who.sid, name: who.name, ok: 0, bad: 0, wq: {}, rounds: 0, wins: 0 };
      r.name = who.name;
      if (e.k === 'ok') r.ok++;
      else if (e.k === 'wrong') { r.bad++; var k = e.q + '＝' + e.v; r.wq[k] = r.wq[k] || { n: 0, p: [] }; r.wq[k].n++; r.wq[k].p.push(e.p); }
      else if (e.k === 'end') { r.rounds++; if (e.win) r.wins++; }
    },
    hostView: function (g) {
      var rk = ranks(g);
      var h = '<div class="mm-host"><div class="mm-host-tb">' + g.table.map(function (c) { return '<span class="mm-mini">' + (c.op ? esc(qplain(c)) : c.v) + '</span>'; }).join('') + '</div><div class="mm-host-seats">';
      for (var s = 0; s < g.np; s++) h += '<span class="mm-hs' + (g.out.indexOf(s) >= 0 ? ' out' : '') + '"><i style="background:' + SEATC[s] + '"></i>' + (g.out.indexOf(s) >= 0 ? '認輸' :
        (g.win === 'order' ? (g.fin[s] != null ? '🏁 第 ' + rk[s] + ' 名' : '第 ' + g.own[s] + ' 回合') : score(g, s) + ' 分') + '・手 ' + g.hands[s].length + '・蓋 ' + g.down[s].length) + '</span>';
      return h + '</div></div>';
    },
    hostStatus: function (g) { return { t: kindName(g.kind) + '｜' + (g.mode === 'ans' ? '手牌是答案' : '手牌是算式') + '｜牌堆剩 ' + g.deck.length + ' 張', c: '' }; }
  };

  /* ---------- 老師端：題目細節＋學習紀錄 ---------- */
  mod.hostPanel = function (api) {
    var box = api.el('div', 'panel mm-panel');
    function draw() {
      var cfg = api.cfg(); box.innerHTML = '';
      var det = api.el('details'); det.open = !!box._open; det.addEventListener('toggle', function () { box._open = det.open; });
      det.appendChild(api.el('summary', '', '🔢 題目細節設定・📋 學習紀錄'));
      det.appendChild(api.el('h4', '', '乘法、除法只出這幾段（九九乘法、答案二位數的乘法、除法、四則混合、自訂都會用到）'));
      var row = api.el('div', 'mm-chk'), cur = tabs(cfg);
      for (var d = 1; d <= 10; d++) (function (d) {
        var l = api.el('label'), i = api.el('input'); i.type = 'checkbox'; i.checked = cur.indexOf(d) >= 0;
        i.addEventListener('change', function () { var t = tabs(api.cfg()).slice(), k = t.indexOf(d); if (i.checked && k < 0) t.push(d); if (!i.checked && k >= 0) t.splice(k, 1); if (!t.length) { i.checked = true; return; } api.cfg().tabs = t.sort(function (a, b) { return a - b; }); api.save(); });
        l.appendChild(i); l.appendChild(document.createTextNode(d + ' 的乘法')); row.appendChild(l);
      })(d);
      det.appendChild(row);
      det.appendChild(api.el('h4', '', '自訂題型（題型選「自訂」時才會用到）'));
      var r2 = api.el('div', 'mm-chk'), ops = cfg.ops && cfg.ops.length ? cfg.ops : ['+', '-'];
      ['+', '-', '×', '÷'].forEach(function (op) {
        var l = api.el('label'), i = api.el('input'); i.type = 'checkbox'; i.checked = ops.indexOf(op) >= 0;
        i.addEventListener('change', function () { var t = (api.cfg().ops && api.cfg().ops.length ? api.cfg().ops : ['+', '-']).slice(), k = t.indexOf(op); if (i.checked && k < 0) t.push(op); if (!i.checked && k >= 0) t.splice(k, 1); if (!t.length) { i.checked = true; return; } api.cfg().ops = t; api.save(); });
        l.appendChild(i); l.appendChild(document.createTextNode(OPS[op] + ' ' + { '+': '加法', '-': '減法', '×': '乘法', '÷': '除法' }[op])); r2.appendChild(l);
      });
      var ml = api.el('label', 'mm-max'); ml.appendChild(document.createTextNode('答案（加法、乘法）或被減數、被除數最大到：'));
      var sel = api.el('select'); [10, 20, 30, 50, 81, 100].forEach(function (n) { var op = api.el('option', '', String(n)); op.value = n; if ((+cfg.max || 20) === n) op.selected = true; sel.appendChild(op); });
      sel.addEventListener('change', function () { api.cfg().max = +sel.value; api.save(); });
      ml.appendChild(sel); r2.appendChild(ml);
      det.appendChild(r2);
      det.appendChild(api.el('small', 'empty', '改了設定以後，新開的桌（或下一局）才會用新的題目。'));
      var r3 = api.el('div', 'row');
      r3.appendChild(api.btn('btn small', '📋 看學習紀錄', function () { showRec(api); }));
      r3.appendChild(api.btn('btn small', '⬇️ 下載學習紀錄（Excel）', function () { report(api); }));
      det.appendChild(r3);
      box.appendChild(det);
    }
    draw(); box._draw = draw; return box;
  };
  function recRows(api) { var rec = api.gx().rec || {}; return Object.keys(rec).sort().map(function (k) { return rec[k]; }); }
  function wqText(r) { return Object.keys(r.wq).sort(function (a, b) { return r.wq[b].n - r.wq[a].n; }).map(function (k) { return k + '（錯 ' + r.wq[k].n + ' 次，選了 ' + r.wq[k].p.join('、') + '）'; }); }
  function showRec(api) {
    var rows = recRows(api), ov = api.el('div', 'overlay'), bx = api.el('div', 'panel mm-rec'); ov.appendChild(bx);
    var hd = api.el('div', 'row'); hd.style.justifyContent = 'space-between'; hd.appendChild(api.el('h2', '', '📋 學習紀錄')); hd.lastChild.style.margin = '0';
    hd.appendChild(api.btn('btn small', '✕ 關閉', function () { ov.remove(); })); bx.appendChild(hd);
    if (!rows.length) bx.appendChild(api.el('p', 'empty', '還沒有紀錄。學生玩過之後才會有資料（電腦玩家不記錄）。'));
    else {
      var tb = api.el('table'); tb.innerHTML = '<tr><th>學號</th><th>名字</th><th>局數</th><th>配對成功</th><th>配錯</th><th>配錯的題目</th></tr>' + rows.map(function (r) {
        return '<tr><td>' + esc(r.sid) + '</td><td>' + esc(r.name) + '</td><td>' + r.rounds + '</td><td>' + r.ok + '</td><td' + (r.bad ? ' class="bad"' : '') + '>' + r.bad + '</td><td>' + (wqText(r).map(esc).join('<br>') || '—') + '</td></tr>';
      }).join(''); bx.appendChild(tb);
      var all = {}; rows.forEach(function (r) { Object.keys(r.wq).forEach(function (k) { all[k] = (all[k] || 0) + r.wq[k].n; }); });
      var top = Object.keys(all).sort(function (a, b) { return all[b] - all[a]; }).slice(0, 10);
      if (top.length) bx.appendChild(api.el('p', 'mm-top', '全班最常錯的題目：' + top.map(function (k) { return k + '（' + all[k] + ' 次）'; }).join('、')));
    }
    ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
  }
  function csvCell(x) { x = String(x == null ? '' : x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }
  function report(api) {
    var rows = recRows(api); if (!rows.length) { alert('還沒有紀錄。學生玩過之後才會有資料。'); return; }
    var out = [['學號', '名字', '玩了幾局', '贏了幾局', '配對成功（組）', '配錯次數', '配錯的題目']].concat(rows.map(function (r) { return [r.sid, r.name, r.rounds, r.wins, r.ok, r.bad, wqText(r).join('；')]; }));
    var d = new Date(); api.download('算式配對_學習紀錄_' + d.getFullYear() + (d.getMonth() + 1) + d.getDate() + '.csv', '\ufeff' + out.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n'));
  }

  /* ---------- 唸題語音（Google 台灣國語優先；0.5～2 倍速，同一個聲音；暫停停在當下那個字） ---------- */
  var TTS = { rate: 1, text: '', pos: 0, base: 0, paused: false, speaking: false, u: null };
  try { TTS.rate = +localStorage.getItem('mm-rate') || 1; } catch (e) {}
  function voice() {
    var vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    return vs.filter(function (v) { return /google/i.test(v.name) && /zh[-_]TW/i.test(v.lang); })[0] || vs.filter(function (v) { return /zh[-_]TW/i.test(v.lang); })[0] || vs.filter(function (v) { return /^zh/i.test(v.lang); })[0] || null;
  }
  if (window.speechSynthesis) { speechSynthesis.getVoices(); try { speechSynthesis.addEventListener('voiceschanged', function () {}); } catch (e) {} }
  function sayFrom(i) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    var rest = TTS.text.slice(i); if (!rest) { TTS.speaking = false; return; }
    var u = new SpeechSynthesisUtterance(rest), v = voice(); if (v) u.voice = v; u.lang = v ? v.lang : 'zh-TW'; u.rate = TTS.rate;
    TTS.base = i; TTS.pos = i; TTS.paused = false; TTS.speaking = true; TTS.u = u;
    u.onboundary = function (e) { if (TTS.u === u) TTS.pos = TTS.base + (e.charIndex || 0); };
    u.onend = function () { if (TTS.u === u && !TTS.paused) { TTS.speaking = false; syncBtn(); } };
    speechSynthesis.speak(u); syncBtn();
  }
  function say(t) { TTS.text = t; sayFrom(0); }
  function pauseToggle() {
    if (!TTS.text) return;
    if (TTS.paused) { sayFrom(TTS.pos); return; }
    if (!TTS.speaking) { sayFrom(0); return; }
    TTS.paused = true; TTS.u = null; speechSynthesis.cancel(); syncBtn();
  }
  function syncBtn() { var b = document.querySelector('.mm-pause'); if (b) b.textContent = TTS.paused ? '▶️ 繼續' : '⏸️ 暫停'; }
  function speakQ(c) { return c.a + OPW[c.op] + c.b + '，等於多少？'; }

  /* ---------- 學生端 ---------- */
  var L = { sel: null, round: -1, sent: -1, key: '', order: null, newIds: {}, wk: null };
  function short(tb, i) { var s = tb.seats[i]; return s.bot ? '電腦 ' + (i + 1) : s.name.replace(/（.*）/, ''); }
  function who(tb, i) { return i === tb.seat ? '你' : short(tb, i); }
  function dotsOf(c) {
    if (c.op === '+' && c.a <= 10 && c.b <= 10) return { g: [[c.a, 'r'], [c.b, 'b']] };
    if (c.op === '-' && c.a <= 10) return { g: [[c.a - c.b, 'r'], [c.b, 'x']] };
    if (c.op === '×' && c.a * c.b <= 30) { var gs = []; for (var k = 0; k < c.b; k++) gs.push([c.a, k % 2 ? 'b' : 'r']); return { g: gs, grp: 1 }; }
    return null;
  }
  function qcard(c, cls, w, dots) {
    var b = el('button', 'mm-q' + (cls ? ' ' + cls : '')); b.type = 'button'; b.setAttribute('data-c', String(c.i)); b.style.setProperty('--cw', w + 'px');
    var len = qtext(c).replace(/ /g, '').length; b.style.setProperty('--fs', (len <= 3 ? .3 : len <= 5 ? .24 : len <= 7 ? .2 : .16) + '');
    b.appendChild(el('b', 'mm-qt', qtext(c)));
    var d = dots ? dotsOf(c) : null;
    if (d) {
      var dv = el('span', 'mm-dots' + (d.grp ? ' grp' : ''));
      d.g.forEach(function (gp) { var s = el('span', 'mm-dg'); s.style.gridTemplateColumns = 'repeat(' + Math.max(1, Math.min(5, gp[0])) + ', auto)'; for (var k = 0; k < gp[0]; k++) s.appendChild(el('i', gp[1])); dv.appendChild(s); });
      b.appendChild(dv); b.classList.add('hasdots');
    }
    return b;
  }
  function acard(c, cls, w) {
    var b = el('button', 'mm-a' + (cls ? ' ' + cls : '')); b.type = 'button'; b.setAttribute('data-c', String(c.i)); b.style.setProperty('--cw', w + 'px');
    var len = String(c.v).length; b.style.setProperty('--fs', (len <= 1 ? .62 : len === 2 ? .5 : .38) + '');
    b.appendChild(el('b', '', String(c.v))); return b;
  }
  /* 在區塊裡算出能排下 n 張牌的最大牌寬（ar＝高/寬） */
  function fit(n, W, H, max, ar, min) {
    var gap = 8, cw = max;
    for (; cw > (min || 40); cw -= 2) { var cols = Math.max(1, Math.floor((W + gap) / (cw + gap))), rows = Math.ceil(Math.max(1, n) / cols); if (rows * (cw * ar + gap) <= H) break; }
    return cw;
  }
  function card(c, cls, w, dots) { return c.op ? qcard(c, cls, w, dots) : acard(c, cls, w); }
  function cardTxt(c) { return c.op ? qplain(c) : String(c.v); }
  mod.onUpdate = function (prev, tb, fx) {
    var v = tb.view;
    if (L.round !== tb.round) { L.round = tb.round; L.sel = null; L.sent = -1; L.key = ''; L.order = null; L.newIds = {}; L.wk = null; L.fin = null; }
    var key = v.cnt + ':' + (v.last ? v.last.k : '');
    if (prev && key !== L.key && v.last) {
      var ls = v.last;
      if (ls.k === 'match') { fx.snd('cap'); if (ls.s !== tb.seat) fx.toast(who(tb, ls.s) + ' 配對成功：' + ls.q + '＝' + ls.v + (v.win === 'score' ? '，得 ' + PTS + ' 分' : '')); }
      else if (ls.k === 'wrong') { fx.snd('error'); if (ls.s !== tb.seat) fx.toast(who(tb, ls.s) + ' 配錯了，這回合改成蓋一張牌'); }
      else fx.snd('move');
      if (v.turn === tb.seat && !tb.res && ls.k !== 'wrong') setTimeout(function () { fx.snd('turn'); }, 400);
    }
    if (v.wrong && L.wk !== v.wrong.k) { L.wk = v.wrong.k; showWrong(v.wrong); }
    if (v.pick != null && prev && L.pk !== v.pick) { L.pk = v.pick; fx.toast('手牌用完了，把蓋在面前的牌拿回來繼續玩！'); L.order = null; }
    if (v.win === 'order' && v.fin[tb.seat] != null && L.fin == null && prev) { L.fin = 1; fx.snd('win'); fx.toast('🏁 你出完了！目前是第 ' + v.ranks[tb.seat] + ' 名，接下來輪到你時幫大家翻牌就好'); }
    L.key = key;
    if (prev === null || (prev && prev.round !== tb.round)) fx.toast((tb.round > 1 ? '第 ' + tb.round + ' 局開始！' : '開始囉！') + (v.mode === 'ans' ? '算一算桌上的算式，答案在你手上就能配對' : '算一算手上的算式，桌上有答案就能配對'));
  };
  function showWrong(w) {
    var ov = el('div', 'mm-wrongov');
    ov.innerHTML = '<div class="mm-wrongbox"><div class="ic">🤔</div><b>差一點點！</b><p class="eq">' + esc(w.q) + ' ＝ <span>' + w.v + '</span></p><p>不是 ' + w.p + ' 喔。沒關係，不扣分！</p><p class="sm">你的牌留在手上，這回合請選一張牌<b>蓋到你面前</b>。</p><button type="button" class="pk-btn go">我知道了</button></div>';
    ov.querySelector('button').addEventListener('click', function () { ov.remove(); });
    document.body.appendChild(ov);
    setTimeout(function () { ov.remove(); }, 6000);
  }
  function seatTag(v, i) {
    if (v.win === 'order') return v.fin[i] != null ? '🏁 第 ' + v.ranks[i] + ' 名' : '用了 ' + v.own[i] + ' 回合｜蓋 ' + v.downs[i];
    return '⭐ ' + v.scores[i] + '｜蓋 ' + v.downs[i];
  }
  mod.render = function (box, ctx) {
    var tb = ctx.tb, v = tb.view, seat = tb.seat, out = v.out.indexOf(seat) >= 0, myTurn = !tb.res && !out && v.turn === seat && L.sent !== v.cnt;
    var hand = v.hand || [], sel = L.sel != null ? cardOf(hand, L.sel) : null; if (!sel) L.sel = null;
    var VW = window.innerWidth || 390, VH = window.innerHeight || 800, wide = VW > VH * 1.1, W = VW - 36;
    var ansMode = v.mode === 'ans', HNm = ansMode ? '答案' : '算式', TNm = ansMode ? '算式' : '答案';
    var wrap = el('div', 'pk-table mm-table');
    var st = el('div', 'pk-status');
    if (tb.res) st.textContent = '這局結束了';
    else if (out) st.textContent = '你已經認輸，正在觀看';
    else if (myTurn) {
      st.className = 'pk-status me';
      st.textContent = !hand.length ? '輪到你：你沒有牌了，幫大家翻一張牌' : v.must ? '剛剛配錯了：選一張手牌蓋到你面前' : !sel ? '輪到你：先點一張' + HNm + '手牌' : '點桌上的' + TNm + '來配對，或把這張蓋到你面前';
    } else st.textContent = '輪到 ' + who(tb, v.turn);
    wrap.appendChild(st);
    wrap.appendChild(PKUI.opps(tb, { np: v.np, counts: v.counts, out: v.out, turn: v.turn }, seat, function (i) { return seatTag(v, i); }, short));
    var felt = el('div', 'pk-felt mm-felt');
    var info = el('div', 'mm-info');
    info.appendChild(el('span', 'mm-chip', '📘 ' + kindName(v.kind)));
    info.appendChild(el('span', 'mm-chip', '🂠 ' + TNm + '牌堆 ' + v.left + ' 張'));
    info.appendChild(el('span', 'mm-chip', v.win === 'order' ? '🏁 比誰先出完' : '⭐ 比分數'));
    felt.appendChild(info);
    var lg = el('div', 'mm-log'), ls = v.last;
    if (ls) {
      var fl = ls.f ? '，翻出 <b class="mm-big">' + esc(cardTxt(ls.f)) + '</b>' : (ls.k !== 'wrong' ? '（牌堆翻完了）' : '');
      if (ls.k === 'match') lg.innerHTML = esc(who(tb, ls.s)) + ' 配對：<b class="mm-big">' + esc(ls.q) + '＝' + ls.v + '</b>' + (v.win === 'score' ? '（+' + PTS + ' 分）' : '') + fl;
      else if (ls.k === 'cover') lg.innerHTML = esc(who(tb, ls.s)) + ' 蓋了一張牌' + fl;
      else if (ls.k === 'flip') lg.innerHTML = esc(who(tb, ls.s)) + ' 幫忙翻牌' + fl;
      else if (ls.k === 'wrong') lg.innerHTML = esc(who(tb, ls.s)) + ' 配錯了，這回合改成蓋一張牌';
    } else lg.textContent = '桌上翻開 ' + v.table.length + ' 張' + TNm + '牌';
    if (tb.res && v.rest) lg.innerHTML += '<br>還有 ' + v.rest + ' 張牌沒配到';
    felt.appendChild(lg);
    var tAreaH = Math.round(VH * (ansMode ? (wide ? .32 : .32) : (wide ? .27 : .24)));
    var tcw = ansMode ? fit(v.table.length, W - 20, tAreaH, wide ? 210 : 140, v.dots ? .78 : .58, 74) : fit(v.table.length, W - 20, tAreaH, wide ? 120 : 92, 1.25, 44);
    var tbl = el('div', 'mm-board'); tbl.style.minHeight = tAreaH + 'px';
    v.table.forEach(function (c) {
      var b = card(c, ls && ls.f && ls.f.i === c.i ? 'new' : '', tcw, v.dots);
      b.addEventListener('click', function () {
        if (c.op && v.voice && (!myTurn || !sel)) say(speakQ(c));
        if (!myTurn) return;
        if (!hand.length) { ctx.toast('你沒有牌了，按「翻一張牌」'); return; }
        if (v.must) { ctx.toast('剛剛配錯了，這回合要蓋一張牌'); return; }
        if (!sel) { ctx.toast('先點一張自己的' + HNm + '手牌，再點桌上的' + TNm); return; }
        send({ t: 'play', c: sel.i, take: c.i });
      });
      tbl.appendChild(b);
    });
    if (!v.table.length) tbl.appendChild(el('div', 'pk-empty', '桌上沒有牌'));
    felt.appendChild(tbl);
    wrap.appendChild(felt);
    function send(d) { d.n = v.cnt; L.sent = v.cnt; L.sel = null; L.newIds = {}; ctx.snd(d.take != null ? 'tap' : 'move'); ctx.send('play', d); ctx.rerender(); }

    var me = el('div', 'pk-me mm-me' + (myTurn ? ' turn' : ''));
    var top = el('div', 'pk-me-top'), dot = el('i'); dot.style.background = SEATC[seat]; top.appendChild(dot);
    top.appendChild(el('span', 'n', '我的' + HNm + '手牌（' + hand.length + ' 張）'));
    me.appendChild(top);
    // 我的面前：左邊＝配對成功、右邊＝蓋著的牌
    var mine = el('div', 'mm-mine');
    var wl = el('div', 'mm-wonbox');
    wl.appendChild(el('span', 'mm-lbl', '✅ 配對成功 ' + v.won[seat] + ' 組' + (v.win === 'score' ? '（' + v.scores[seat] + ' 分）' : v.fin[seat] != null ? '　🏁 出完了！第 ' + v.ranks[seat] + ' 名（用了 ' + v.fin[seat] + ' 回合）' : '・用了 ' + v.own[seat] + ' 回合')));
    var wls = el('div', 'mm-wonlist'); (v.mywon || []).slice(-6).forEach(function (x) { wls.appendChild(el('span', 'mm-wp', x[0] + '＝' + x[1])); }); if ((v.mywon || []).length > 6) wls.appendChild(el('span', 'mm-wp more', '…共 ' + v.mywon.length + ' 組'));
    wl.appendChild(wls); mine.appendChild(wl);
    var dr = el('div', 'mm-downbox'); dr.appendChild(el('span', 'mm-lbl', '🂠 蓋著 ' + v.downs[seat] + ' 張'));
    var dpile = el('div', 'mm-dpile'); for (var k = 0; k < Math.min(v.downs[seat], 6); k++) dpile.appendChild(el('i')); dr.appendChild(dpile);
    mine.appendChild(dr);
    var hAreaH = Math.round(VH * (ansMode ? (wide ? .17 : .14) : (wide ? .22 : .2))), hn = Math.max(v.hn, hand.length);
    var hcw = ansMode ? fit(hn, W - 20, hAreaH, wide ? 140 : 100, 1.25, 50) : fit(hn, W - 20, hAreaH, wide ? 230 : 150, v.dots ? .78 : .58, 70);
    var hd = el('div', 'mm-hand'); hd.style.minHeight = hAreaH + 'px';
    if (!L.order) L.order = hand.map(function (c) { return c.i; });
    else { L.order = L.order.filter(function (id) { return cardOf(hand, id); }); hand.forEach(function (c) { if (L.order.indexOf(c.i) < 0) { L.order.push(c.i); L.newIds[c.i] = 1; } }); }
    L.order.map(function (id) { return cardOf(hand, id); }).forEach(function (c) {
      var b = card(c, (sel && sel.i === c.i ? 'sel' : '') + (L.newIds[c.i] ? ' newc' : ''), hcw, v.dots);
      b.addEventListener('click', function () {
        if (c.op && v.voice) say(speakQ(c));
        if (!myTurn) return;
        if (L.sel === c.i) return;
        L.sel = c.i; ctx.snd('tap'); ctx.rerender();
      });
      hd.appendChild(b);
    });
    if (!hand.length) hd.appendChild(el('div', 'pk-empty', v.downs[seat] ? '手牌用完了，輪到你時會把蓋著的牌拿回來' : '你的牌都用完了，輪到你時幫忙翻牌就好'));
    me.appendChild(hd);
    me.appendChild(mine);
    wrap.appendChild(me);
    if (!tb.res && !out) {
      var tools = el('div', 'pk-tools mm-tools');
      if (myTurn && !hand.length) tools.appendChild(ctx.button('pk-btn go big', '🂠 翻一張牌', function () { send({ t: 'play', flip: 1 }); }));
      if (myTurn && sel) tools.appendChild(ctx.button('pk-btn go', '🂠 蓋到我面前', function () { send({ t: 'play', c: sel.i, take: null }); }));
      if (v.voice) {
        tools.appendChild(ctx.button('pk-btn', ansMode ? '🔊 唸桌上的算式' : '🔊 唸題', function () {
          if (ansMode) { var qs = v.table.filter(function (c) { return c.op; }); if (!qs.length) { ctx.toast('桌上沒有算式'); return; } say(qs.map(function (c, j) { return '第' + (j + 1) + '題，' + c.a + OPW[c.op] + c.b + '。'; }).join('')); }
          else if (sel) say(speakQ(sel)); else ctx.toast('先點一張算式手牌');
        }));
        tools.appendChild(ctx.button('pk-btn mm-pause', TTS.paused ? '▶️ 繼續' : '⏸️ 暫停', function () { pauseToggle(); }));
        var sp = el('select', 'mm-rate');
        [.5, .75, 1, 1.25, 1.5, 1.75, 2].forEach(function (r) { var o = el('option', '', r + 'x'); o.value = r; if (r === TTS.rate) o.selected = true; sp.appendChild(o); });
        sp.addEventListener('change', function () { TTS.rate = +sp.value; try { localStorage.setItem('mm-rate', TTS.rate); } catch (e) {} if (TTS.speaking && !TTS.paused) sayFrom(TTS.pos); });
        tools.appendChild(sp);
      }
      tools.appendChild(ctx.button('pk-btn', '🏳️', function () { if (confirm('確定要認輸嗎？')) ctx.send('resign', {}); }));
      tools.appendChild(ctx.emoteButton('pk-btn'));
      wrap.appendChild(tools);
    }
    box.appendChild(wrap);
  };
  mod.resultNote = function (tb, nm) {
    var v = tb.view, r = tb.res; if (!v || !r) return null;
    var lines = [], h = '<div class="mm-sum">', s;
    if (v.win === 'order') {
      lines.push(r.ws ? '🏆 並列第 1 名：' + r.ws.map(nm).join('、') : r.w >= 0 ? '🏆 第 1 名：' + nm(r.w) : '🤝 大家同一輪出完，全部並列第 1 名');
      var order = []; for (s = 0; s < v.np; s++) order.push(s); order.sort(function (a, b) { return v.ranks[a] - v.ranks[b]; });
      order.forEach(function (s) { h += '<div class="mm-sumrow"><b>第 ' + v.ranks[s] + ' 名　' + esc(nm(s)) + '：' + (v.out.indexOf(s) >= 0 ? '認輸' : v.fin[s] != null ? '用 ' + v.fin[s] + ' 個回合出完' : '沒有出完') + '</b>' + (v.allWon ? v.allWon[s].map(function (x) { return '<span class="mm-wp">' + esc(x[0]) + '＝' + x[1] + '</span>'; }).join('') : '') + '</div>'; });
    } else {
      lines.push(r.ws ? '🏆 並列最高分，一起獲勝：' + r.ws.map(nm).join('、') + '（' + v.scores[r.ws[0]] + ' 分）' : r.w >= 0 ? '🏆 獲勝：' + nm(r.w) + '（' + v.scores[r.w] + ' 分）' : '🤝 大家分數一樣，平手');
      for (s = 0; s < v.np; s++) h += '<div class="mm-sumrow"><b>' + esc(nm(s)) + '：' + v.scores[s] + ' 分（' + v.won[s] + ' 組）</b>' + (v.allWon ? v.allWon[s].map(function (x) { return '<span class="mm-wp">' + esc(x[0]) + '＝' + x[1] + '</span>'; }).join('') : '') + '</div>';
    }
    lines.push({ html: h + '</div>' });
    if (v.rest) lines.push('還有 ' + v.rest + ' 張牌沒配到' + (v.win === 'score' ? '，不算分' : ''));
    return lines;
  };
  mod.onReject = function () { L.sent = -1; };

  BG.register('math-match', mod);
  mod.guide = {
    student: [
      { h: '怎麼玩', html: '<p>老師會選一種玩法：</p><ul><li><b>手牌是答案</b>（預設）：你手上是數字（例如 9），桌上翻開的是算式（例如 3＋6）。</li><li><b>手牌是算式</b>：你手上是算式（例如 3＋6），桌上翻開的是答案（例如 9）。</li></ul>' +
        '<ol><li>輪到你時，算一算。手牌和桌上的牌<b>答案一樣</b>，就<b>先點手牌、再點桌上那張</b>，兩張一起收到你面前（左邊「配對成功」）。</li>' +
        '<li>配不到，就點一張手牌，按<b>「🂠 蓋到我面前」</b>，把它蓋在你面前（右邊）。</li>' +
        '<li>不管有沒有配到，系統都會從牌堆<b>翻一張新的牌</b>到桌上，然後換下一位。</li>' +
        '<li>手牌用完了，輪到你時會把<b>蓋著的牌拿回手上</b>繼續玩。</li>' +
        '<li>手牌和蓋著的牌都用完了，就是<b>出完了</b>！之後輪到你時只要按<b>「翻一張牌」</b>幫大家翻牌。</li></ol>' },
      { h: '怎麼算輸贏', html: '<p><b>🏁 比誰先出完</b>（預設）：每張牌都配得到。系統會算你<b>用了幾個自己的回合</b>才把牌全部出完，用得最少的是第 1 名；回合數一樣（同一輪出完）就並列。所以不管你是第幾個出牌，都一樣公平。算錯或漏看都會多用一個回合，<b>算得又對又快的人就會贏</b>！</p>' +
        '<p><b>⭐ 比分數</b>：大約 8 成的牌配得到，配對一組 10 分，最後分數最高的人贏，沒配到的牌不算分。</p>' },
      { h: '配錯了怎麼辦？', html: '<p>配錯<b>不扣分</b>！畫面會告訴你正確的算法，例如「3＋6＝9，不是 8」。你的牌會留在手上，這回合改成<b>蓋一張牌</b>到你面前。</p>' },
      { h: '小技巧', html: '<ul><li>同一個答案可能有好幾種算式，例如 2＋7、4＋5、3×3 都等於 9。</li><li>老師有開「圖像輔助」時，算式下面會畫出圓點，可以數一數。</li><li>老師有開「唸題語音」時，點一下算式就會唸出來，也可以按「🔊」、「⏸️ 暫停」，旁邊可以調速度（0.5x～2x）。</li><li>卡住了可以按「💡 提示」，它會把配得到的手牌框起來，但不會告訴你要配哪一張。</li></ul>' }
    ],
    teacher: [
      { h: '主持流程', html: '<ol><li>首頁「數學」→「算式配對」開房間。</li><li>QR code 上方選<b>題型</b>（依年級單元：10 以內加減、20 以內進退位、二位數加減、九九乘法、除法、四則混合、自訂…）、<b>玩法</b>（手牌是答案／手牌是算式）、<b>勝負方式</b>（比誰先出完／比分數）、每人手牌張數、開局翻幾張、要不要圖像輔助和唸題語音。</li>' +
        '<li>左邊「🔢 題目細節設定」可以勾選<b>乘法、除法只出哪幾段</b>（例如只出 2、5、10 的乘法），以及「自訂」題型的運算和數字範圍。</li><li>每桌 2～6 人，人數不夠可以讓電腦補位。</li><li>老師端每桌看得到桌上的牌、每個人的名次或分數、手牌和蓋牌張數。</li><li>遊戲中或下課後按「📋 看學習紀錄」：每位學生配對成功幾組、配錯幾次、<b>配錯了哪些題目</b>，還有全班最常錯的題目；可以下載成 Excel。</li></ol>' },
      { h: '規則細節', html: '<p>依老師的構想設計，下面幾點是 Claude 補上的，可以再調整：</p><ul>' +
        '<li><b>比誰先出完</b>：牌堆一定有每張手牌的配對，再多放約 2 成的干擾牌。名次看「用了幾個自己的回合才出完」（配對、蓋牌各算一個回合，幫忙翻牌不算），回合數一樣就並列，這樣先出牌的人不會占便宜（電腦模擬：直接比先後的話，第一個出牌的人約 77% 會先出完）。</li>' +
        '<li><b>比分數</b>：牌堆只放大約 7～8 成手牌的配對，再加約 2 成隨機牌，所以有些牌配不到，誰先配到誰得分。（如果每張都配得到又比分數，大家最後都同分。）</li>' +
        '<li>手牌是答案時，桌上的算式會盡量換成「答案一樣但不同的算式」，讓學生發現很多算式答案一樣。</li><li>一回合只能配一組。</li>' +
        '<li>配錯不扣分：顯示正確算法給配錯的學生看（其他人只看到「配錯了」），牌退回手上，這回合改成蓋一張。配錯會記進學習紀錄。</li>' +
        '<li>牌堆翻完、而且所有人都配不到桌上的牌時，直接結算。</li>' +
        '<li>思考倒數時間到：系統幫學生蓋一張牌（不會替他配對）。</li>' +
        '<li>手牌用完時，蓋著的牌會在輪到他時自動拿回手上。</li></ul>' }
    ]
  };
})();
