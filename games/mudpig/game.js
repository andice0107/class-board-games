/* 泥巴豬農場（原創角色與牌圖，玩法類似「髒小豬」）
   每人有幾隻乾淨的小豬。輪到你時打出一張牌（或把手牌全部換掉），再補到 3 張。
   第一個讓自己的小豬「全部變髒」的人獲勝。
   牌：泥巴(21) 下雨(4) 豬舍(9) 閃電(4) 避雷針(4) 農夫洗豬(8) 鎖門(4) 共 54 張 */
(function () {
  'use strict';
  var SEATC = ['#e63946', '#1d7dd8', '#f4a300', '#2a9d5c', '#8e44ad', '#e76f51'];
  var CARDS = {
    mud: { n: '泥巴', d: '讓自己一隻乾淨的小豬變髒', k: 21 },
    rain: { n: '下雨', d: '所有人沒在豬舍裡的髒小豬，全部被洗乾淨', k: 4 },
    barn: { n: '豬舍', d: '幫自己一隻小豬蓋豬舍，下雨淋不到', k: 9 },
    bolt: { n: '閃電', d: '打掉別人的一間豬舍（有避雷針就打不掉）', k: 4 },
    rod: { n: '避雷針', d: '裝在自己的豬舍上，閃電打不壞', k: 4 },
    farmer: { n: '農夫洗豬', d: '把別人一隻髒小豬洗乾淨（鎖了門的豬舍洗不到）', k: 8 },
    lock: { n: '鎖門', d: '鎖上自己的豬舍，農夫進不去', k: 4 },
    bow: { n: '蝴蝶結', d: '幫自己一隻小豬戴上蝴蝶結變漂亮，泥巴、下雨、農夫都碰不到牠', k: 16 },
    scis: { n: '剪刀', d: '剪掉任何一隻小豬的蝴蝶結（小豬回到原來的乾淨或髒）', k: 12 },
    bird: { n: '報喜鳥', d: '把手牌全部丟掉，換一手新的，而且這回合還可以再出一張牌', k: 4 },
    spare: { n: '備用泥巴', d: '反擊牌！別人用農夫或下雨洗你的髒小豬時，馬上打出來，保住一隻髒小豬，再抽 1 張', k: 2 },
    spray: { n: '定型噴霧', d: '反擊牌！別人用剪刀剪你的蝴蝶結時，馬上打出來擋下，再抽 1 張', k: 2 }
  };
  var ORDER = ['mud', 'rain', 'barn', 'bolt', 'rod', 'farmer', 'lock'];
  var ORDER1 = ORDER.concat(['bow', 'scis', 'bird']), ORDER2 = ORDER1.concat(['spare', 'spray']);
  function orderOf(v) { return v >= 2 ? ORDER2 : v === 1 ? ORDER1 : ORDER; }
  function isCtr(c) { return c === 'spare' || c === 'spray'; }
  function ctrOf(c) { return c === 'scis' ? 'spray' : 'spare'; }
  var IMG = function (k) { return 'games/mudpig/img/' + k + '.jpg' + (BG.VER ? '?v=' + BG.VER : ''); };
  var REASONS = { dirty: '小豬全部變髒了！', pretty: '小豬全部變漂亮了！', resign: '其他人都認輸了', left: '其他人都離開了', teacher: '老師結束這局' };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function alive(g) { var a = []; for (var s = 0; s < g.np; s++) if (g.out.indexOf(s) < 0) a.push(s); return a; }
  function nxt(g, s) { for (var k = 1; k <= g.np; k++) { var n = (s + k) % g.np; if (g.out.indexOf(n) < 0) return n; } return s; }
  function pigsFor(n, x) { return x ? 3 : n <= 2 ? 4 : n <= 4 ? 3 : 2; }
  function draw(g) { if (!g.deck.length) { g.deck = shuffle(g.disc); g.disc = []; } return g.deck.pop(); }
  /* 這張牌可以打給誰：回傳 [{s, p}]；下雨回傳 [{}] */
  function targets(g, seat, c) {
    var r = [];
    if (c === 'rain' || c === 'bird') return [{}];
    for (var s = 0; s < g.np; s++) {
      if (g.out.indexOf(s) >= 0) continue;
      var mine = s === seat;
      g.pigs[s].forEach(function (p, i) {
        var ok = false;
        if (c === 'mud') ok = mine && !p.d && !p.pr;
        else if (c === 'barn') ok = mine && !p.barn;
        else if (c === 'rod') ok = mine && p.barn && !p.rod;
        else if (c === 'lock') ok = mine && p.barn && !p.lock && (!g.ext || p.d);
        else if (c === 'bolt') ok = !mine && p.barn && !p.rod;
        else if (c === 'farmer') ok = !mine && p.d && !p.pr && !(p.barn && p.lock);
        else if (c === 'bow') ok = mine && !p.pr && !(p.d && p.barn && p.lock);
        else if (c === 'scis') ok = !!p.pr;
        if (ok) r.push({ s: s, p: i });
      });
    }
    return r;
  }
  function holdLeft(g) { return g.hold ? Math.max(0, g.hold - Date.now()) : 0; }
  function pushLog(g) { if (!g.logs) g.logs = []; g.logs.push(g.log); if (g.logs.length > 6) g.logs.shift(); }
  function dirtyCount(g, s) { return g.pigs[s].filter(function (p) { return p.d && !p.pr; }).length; }
  function prettyCount(g, s) { return g.pigs[s].filter(function (p) { return p.pr; }).length; }
  function washable(g, s) { var r = []; g.pigs[s].forEach(function (p, i) { if (p.d && !p.barn && !p.pr) r.push(i); }); return r; }
  function winOf(g, s) { var n = g.pigs[s].length; if (dirtyCount(g, s) === n) return 'dirty'; if (g.ext && prettyCount(g, s) === n) return 'pretty'; return null; }
  function hasC(g, s, c) { return g.hands[s].indexOf(c) >= 0; }
  /* 這次攻擊可以用反擊牌的座位（豪華版） */
  function victimsOf(g, seat, c, t) {
    var v = [];
    if (g.ext < 2) return v;
    if (c === 'farmer') { if (hasC(g, t.s, 'spare')) v.push(t.s); }
    else if (c === 'scis') { if (t.s !== seat && hasC(g, t.s, 'spray')) v.push(t.s); }
    else if (c === 'rain') { for (var k = 1; k <= g.np; k++) { var s = (seat + k) % g.np; if (g.out.indexOf(s) < 0 && hasC(g, s, 'spare') && washable(g, s).length) v.push(s); } }
    return v;
  }
  function useCtr(g, P, s) {
    var h = g.hands[s], i = h.indexOf(ctrOf(P.c)); h.splice(i, 1); g.disc.push(ctrOf(P.c)); h.push(draw(g));
    if (P.c === 'rain') P.saved.push({ s: s, p: washable(g, s).filter(function (p) { return !P.saved.some(function (x) { return x.s === s && x.p === p; }); })[0] });
    else P.saved.push({ s: P.t.s, p: P.t.p });
    P.cn.push(s);
  }
  /* 把這張牌的效果真正生效（反擊都問完以後） */
  function fin(g, P) {
    var c = P.c, seat = P.s, t = P.t, washed = 0, pig = t && t.s != null ? g.pigs[t.s][t.p] : null;
    function sv(s, p) { return P.saved.some(function (x) { return x.s === s && x.p === p; }); }
    if (c === 'mud') pig.d = true;
    else if (c === 'barn') pig.barn = true;
    else if (c === 'rod') pig.rod = true;
    else if (c === 'lock') pig.lock = true;
    else if (c === 'bow') pig.pr = true;
    else if (c === 'bolt') { pig.barn = false; pig.rod = false; pig.lock = false; }
    else if (c === 'farmer') { if (!sv(t.s, t.p)) pig.d = false; }
    else if (c === 'scis') { if (!sv(t.s, t.p)) pig.pr = false; }
    else if (c === 'rain') g.pigs.forEach(function (ps, s) { if (g.out.indexOf(s) < 0) ps.forEach(function (p, i) { if (p.d && !p.barn && !p.pr && !sv(s, i)) { p.d = false; washed++; } }); });
    g.log = { k: c, s: seat, t: t, washed: washed, cn: P.cn }; pushLog(g);
    g.pend = null;
    var w = winOf(g, seat);
    if (w) { g.res = { w: seat, why: w }; g.cnt++; return; }
    if (c !== 'bird') g.turn = nxt(g, seat);
    g.cnt++;
    if (c !== 'mud') g.hold = Date.now() + BG.holdMs();
  }
  var mod = {
    seats: 4, seatOptions: [2, 3, 4, 5, 6], seatDefault: 4, botSeats: [1, 5], botDelay: 1300, ver: 1,
    reasons: REASONS, holdLeft: holdLeft, onResume: function (g, d) { if (g.hold) g.hold += d; },
    levelDesc: ['隨便出牌', '會先讓自己的豬變髒', '會阻止快贏的人', '很會保護豬，也很會搗蛋'],
    seatName: function (i) { return '第 ' + (i + 1) + ' 位'; },
    seatColor: function (i) { return SEATC[i]; },
    opts: [
      { k: 'ver', label: '版本：', list: [['std', '標準版（原本的玩法）'], ['pretty', '選美版'], ['deluxe', '豪華版']], note: '標準版：原本的泥巴豬農場。選美版：多了「蝴蝶結、剪刀、報喜鳥」，每人 3 隻小豬，可以讓小豬全部變髒，也可以讓小豬全部戴上蝴蝶結變漂亮，兩種都算贏。豪華版：選美版再加上「備用泥巴、定型噴霧」兩種反擊牌，可以在別人攻擊你的時候擋下來。' },
      { k: 'hs', label: '手牌張數：', list: [['3', '3 張（一般）'], ['4', '4 張（閃電版，牌多一點更好玩）']], note: '每人手上拿幾張牌，補牌也補到這個數字。' }
    ],
    init: function (n, o) {
      o = o || {};
      n = Math.max(2, Math.min(6, n || 4));
      var ext = o.ver === 'deluxe' ? 2 : o.ver === 'pretty' ? 1 : 0, hs = +o.hs === 4 ? 4 : 3;
      var deck = []; orderOf(ext).forEach(function (k) { for (var i = 0; i < CARDS[k].k; i++) deck.push(k); });
      var g = { np: n, deck: shuffle(deck), disc: [], hands: [], pigs: [], turn: Math.floor(Math.random() * n), log: null, logs: [], out: [], cnt: 0, res: null, ext: ext, hs: hs, pend: null, bots: o._bots || [] };
      for (var s = 0; s < n; s++) {
        g.hands.push([]); g.pigs.push([]);
        for (var p = 0; p < pigsFor(n, ext); p++) g.pigs[s].push({ d: false, barn: false, rod: false, lock: false, pr: false });
      }
      for (var k = 0; k < hs; k++) for (s = 0; s < n; s++) g.hands[s].push(draw(g));
      return g;
    },
    turnSeat: function (g) { return g.pend ? g.pend.q[0] : g.turn; },
    autoAct: function (g, seat) { return g.pend && !g.res && g.pend.q[0] === seat ? { a: { t: 'pass', n: g.cnt }, wait: 15000 } : null; },
    forfeit: function (g, seat) { knock(g, seat, 'left'); },
    teacherDraw: function (g) { g.res = { w: -1, why: 'teacher' }; },
    view: function (g, seat) {
      return { np: g.np, turn: g.turn, pigs: g.pigs, hand: seat >= 0 ? g.hands[seat] : null, deck: g.deck.length, top: g.disc[g.disc.length - 1] || null, log: g.log, logs: g.logs, out: g.out, cnt: g.cnt, hold: holdLeft(g), ext: g.ext, hs: g.hs, pend: g.pend ? { c: g.pend.c, s: g.pend.s, t: g.pend.t, q0: g.pend.q[0], nq: g.pend.q.length } : null };
    },
    act: function (g, seat, d, notify) {
      if (g.res || g.out.indexOf(seat) >= 0) return false;
      if (d.t === 'resign') { notify(seat, '你已經認輸，可以繼續觀看'); knock(g, seat, 'resign'); g.cnt++; return true; }
      if (g.pend) {   // 正在問反擊牌
        var P = g.pend;
        if ((d.t !== 'counter' && d.t !== 'pass') || P.q[0] !== seat || d.n !== g.cnt) return false;
        if (d.t === 'counter') { if (!hasC(g, seat, ctrOf(P.c))) return false; useCtr(g, P, seat); }
        P.q.shift();
        if (!P.q.length) fin(g, P); else g.cnt++;
        return true;
      }
      if (g.turn !== seat || d.n !== g.cnt) return false;
      if (holdLeft(g) > 150) return false;   // 功能牌特效還在播，全員暫停
      var h = g.hands[seat], hs = g.hs || 3;
      if (d.t === 'swap') {
        g.disc = g.disc.concat(h); g.hands[seat] = []; for (var k = 0; k < hs; k++) g.hands[seat].push(draw(g));
        g.log = { k: 'swap', s: seat }; pushLog(g); g.turn = nxt(g, seat); g.cnt++; return true;
      }
      if (d.t === 'drop') {   // 反擊牌自己回合用不到，可以丟掉換 1 張
        var di = d.i | 0, dc = h[di]; if (!dc || !isCtr(dc)) return false;
        h.splice(di, 1); g.disc.push(dc); h.push(draw(g));
        g.log = { k: 'drop', s: seat, c: dc }; pushLog(g); g.turn = nxt(g, seat); g.cnt++; return true;
      }
      if (d.t !== 'play') return false;
      var i = d.i | 0, c = h[i]; if (!c) return false;
      var tg = targets(g, seat, c), t = null;
      if (c !== 'rain' && c !== 'bird') { t = tg.filter(function (x) { return x.s === d.s && x.p === d.p; })[0]; if (!t) return false; }
      else if (!tg.length) return false;
      h.splice(i, 1); g.disc.push(c);
      if (c === 'bird') {
        g.disc = g.disc.concat(h); h.length = 0; for (var q = 0; q < hs; q++) h.push(draw(g));
      } else h.push(draw(g));
      var P2 = { c: c, s: seat, t: t, q: [], saved: [], cn: [] };
      victimsOf(g, seat, c, t).forEach(function (v) { if (g.bots && g.bots[v]) useCtr(g, P2, v); else P2.q.push(v); });
      if (P2.q.length) { g.pend = P2; g.cnt++; return true; }
      fin(g, P2);
      return true;
    },
    hintDesc: '會亮出你手上「現在用得出去」的牌（有可以打的小豬或豬舍）；如果你的牌都沒辦法用，會亮出「換手牌」按鈕。也會順便提醒你的髒小豬有沒有被保護、有沒有人快贏了。',
    tipDesc: '手牌都沒辦法用時，提醒你按「換手牌」；其他時候提醒你怎麼出牌（先點牌，再點發光的小豬）。',
    hint: function (g, seat) {
      if (g.pend && g.pend.q[0] === seat) return { msg: '有人攻擊你！你手上有反擊牌，按亮黃框的「用反擊牌擋下來」就能保住，不想用就按「不用」。', hl: ['ctr'] };
      if (g.res || g.pend || g.turn !== seat || g.out.indexOf(seat) >= 0) return null;
      var h = g.hands[seat], ok = [];
      h.forEach(function (c, i) { if (targets(g, seat, c).length) ok.push('c' + i); });
      if (!ok.length) return { msg: '你手上的牌現在都沒辦法用（沒有可以打的小豬或豬舍）。請按亮黃框的「🔄 換手牌」，換 3 張新的。', hl: ['swap'] };
      var unprot = g.pigs[seat].filter(function (p) { return p.d && !p.barn; }).length, extra = '';
      var danger = alive(g).filter(function (s) { return s !== seat && dirtyCount(g, s) >= g.pigs[s].length - 1; });
      if (danger.length) extra = '小心！第 ' + (danger[0] + 1) + ' 位的小豬快全部變髒了，想辦法用農夫洗乾淨他的豬，或用閃電打壞他的豬舍。';
      else if (unprot) extra = '你有 ' + unprot + ' 隻髒小豬還沒有豬舍保護，一下雨就會被洗乾淨，可以考慮先蓋豬舍。';
      return { msg: '亮黃框的牌現在都用得出去。' + extra, hl: ok };
    },
    nudge: function (g, seat) {
      if (g.pend && g.pend.q[0] === seat) return '有人攻擊你！可以按「用反擊牌擋下來」，或按「不用」（15 秒沒按會自動不用）。';
      if (g.res || g.pend || g.turn !== seat || g.out.indexOf(seat) >= 0) return null;
      var any = g.hands[seat].some(function (c) { return targets(g, seat, c).length > 0; });
      return any ? '輪到你了：先點一張手牌，再點發光的小豬（下雨牌不用選小豬，按「下雨」就好）。' : '你的手牌現在都沒辦法用，請按「🔄 換手牌」換 3 張新的牌。';
    },
    botTurn: function (g, seat, lv) {
      if (g.res || g.pend || g.turn !== seat) return null;
      var h = g.hands[seat], n = g.cnt, opts = [];
      h.forEach(function (c, i) { targets(g, seat, c).forEach(function (t) { opts.push({ c: c, i: i, t: t }); }); });
      if (!opts.length) return { t: 'swap', n: n };
      function A(o) { return { t: 'play', i: o.i, s: o.t.s, p: o.t.p, n: n }; }
      if (lv <= 1) return A(opts[Math.floor(Math.random() * opts.length)]);
      // 對手當中最危險的（髒豬最多）
      var lead = -1, ld = -1; for (var s = 0; s < g.np; s++) if (s !== seat && g.out.indexOf(s) < 0) { var dc = Math.max(dirtyCount(g, s), prettyCount(g, s)) / g.pigs[s].length; if (dc > ld) { ld = dc; lead = s; } }
      var myUnprot = washable(g, seat).length, theirUnprot = 0, myPr = prettyCount(g, seat), myD = dirtyCount(g, seat), goalPretty = g.ext && myPr > 0 && myPr >= myD;
      g.pigs.forEach(function (ps, s) { if (s !== seat && g.out.indexOf(s) < 0) ps.forEach(function (p) { if (p.d && !p.barn && !p.pr) theirUnprot++; }); });
      function score(o) {
        var c = o.c, p = o.t.s != null ? g.pigs[o.t.s][o.t.p] : null, v = 0;
        if (c === 'mud') v = goalPretty ? -8 : 50 + (p.barn ? 10 : 0);
        else if (c === 'bow') v = goalPretty ? 55 : myD === 0 ? 20 : 0;
        else if (c === 'bird') v = 4;
        else if (c === 'scis') { var oth = o.t.s !== seat; v = oth ? 26 + 25 * prettyCount(g, o.t.s) / g.pigs[o.t.s].length + (lv >= 3 && prettyCount(g, o.t.s) >= g.pigs[o.t.s].length - 1 ? 45 : 0) : (goalPretty ? -30 : 12); }
        else if (c === 'barn') v = p.d ? 40 : 12;
        else if (c === 'rod') v = p.d ? 30 : 8;
        else if (c === 'lock') v = p.d ? 32 : 8;
        else if (c === 'farmer') v = 25 + (o.t.s === lead ? 20 * ld : 0) + (lv >= 3 && ld >= .99 ? 40 : 0);
        else if (c === 'bolt') v = 18 + (o.t.s === lead ? 15 : 0) + (g.pigs[o.t.s][o.t.p].d ? 10 : 0);
        else if (c === 'rain') v = (theirUnprot - myUnprot * 1.5) * 15 + (lv >= 3 && ld >= .99 ? 30 : 0) - 5;
        if (lv === 2 && (c === 'rod' || c === 'lock')) v -= 10;
        return v + Math.random() * (lv === 2 ? 15 : 6);
      }
      opts.sort(function (a, b) { return score(b) - score(a); });
      if (score(opts[0]) < 0 && lv >= 3) return { t: 'swap', n: n };
      return A(opts[0]);
    },
    hostView: function (g) {
      var h = '<div class="mp-host">';
      for (var s = 0; s < g.np; s++) {
        h += '<div class="mp-hrow' + (g.out.indexOf(s) >= 0 ? ' out' : '') + '"><i style="background:' + SEATC[s] + '"></i>';
        g.pigs[s].forEach(function (p) { h += '<span class="' + (p.d ? 'd' : '') + (p.barn ? ' b' : '') + '">' + (p.pr ? '🎀' : p.d ? '🟤' : '🩷') + (p.barn ? '🏠' : '') + '</span>'; });
        h += '</div>';
      }
      return h + '</div>';
    },
    hostStatus: function (g) { return { t: '牌堆還有 ' + g.deck.length + ' 張', c: '' }; }
  };
  function knock(g, seat, why) {
    if (g.out.indexOf(seat) >= 0) return;
    g.out.push(seat); g.disc = g.disc.concat(g.hands[seat]); g.hands[seat] = [];
    if (g.pend) {
      if (g.pend.s === seat) g.pend = null;
      else { g.pend.q = g.pend.q.filter(function (x) { return x !== seat; }); if (!g.pend.q.length) { var PP = g.pend; fin(g, PP); } }
    }
    var a = alive(g); if (a.length <= 1) { g.res = { w: a.length ? a[0] : -1, why: why }; return; }
    if (g.turn === seat) g.turn = nxt(g, seat);
  }

  /* ---------- 學生端 ---------- */
  var L = { holdUntil: 0, sel: -1, sent: -1, round: -1, key: -1 };
  function short(tb, i) { var s = tb.seats[i]; return s.bot ? '電腦 ' + (i + 1) : s.name.replace(/（.*）/, ''); }
  function who(tb, i) { return i === tb.seat ? '你' : short(tb, i); }
  function ctrTxt(tb, lg) { return lg.cn && lg.cn.length ? '，但 ' + lg.cn.map(function (x) { return who(tb, x); }).join('、') + ' 用' + (lg.k === 'scis' ? '定型噴霧' : '備用泥巴') + '擋下了！🛡️' : ''; }
  function logText(tb, lg) {
    if (!lg) return '';
    var a = who(tb, lg.s), t = lg.t && lg.t.s != null ? (lg.t.s === lg.s ? '自己的' : who(tb, lg.t.s) + '的') + '第 ' + (lg.t.p + 1) + ' 隻' : '', tb2 = t ? t + '豬的' : '';
    switch (lg.k) {
      case 'swap': return a + ' 換了一手新牌';
      case 'mud': return a + ' 把' + t + '小豬丟進泥巴 🟤';
      case 'rain': return a + ' 讓天空下雨 🌧️ 洗乾淨 ' + lg.washed + ' 隻小豬' + ctrTxt(tb, lg);
      case 'barn': return a + ' 幫' + t + '小豬蓋了豬舍 🏠';
      case 'bolt': return a + ' 用閃電打壞' + tb2 + '豬舍 ⚡';
      case 'rod': return a + ' 在' + tb2 + '豬舍裝上避雷針';
      case 'farmer': return a + ' 叫農夫把' + t + '小豬洗乾淨 🧽' + ctrTxt(tb, lg);
      case 'lock': return a + ' 把' + tb2 + '豬舍鎖起來 🔒' + ctrTxt(tb, lg);
      case 'bow': return a + ' 幫' + t + '小豬戴上蝴蝶結 🎀';
      case 'scis': return a + ' 剪掉' + t + '小豬的蝴蝶結 ✂️' + ctrTxt(tb, lg);
      case 'bird': return a + ' 叫來報喜鳥 🐦 換了一手新牌';
      case 'drop': return a + ' 丟掉一張' + CARDS[lg.c].n + '，換 1 張';
    }
    return '';
  }
  function pigEl(p, small, no) {
    var w = el('div', 'mp-pig' + (p.pr ? ' pretty' : p.d ? ' dirty' : '') + (p.barn ? ' barn' : '') + (small ? ' sm' : ''));
    var im = el('img'); im.src = IMG(p.pr ? 'pig-pretty' : p.d ? 'pig-dirty' : 'pig-clean'); im.alt = p.pr ? '漂亮小豬' : p.d ? '髒小豬' : '乾淨小豬'; im.draggable = false; w.appendChild(im);
    if (p.pr) w.appendChild(el('span', 'mp-under', '底下：' + (p.d ? '🟤髒' : '🩷乾淨'))); if (no) w.appendChild(el('em', 'mp-no', no));
    if (p.barn) { var roof = el('div', 'mp-roof'); roof.innerHTML = '<span>豬舍</span>' + (p.rod ? '<b title="避雷針">⚡🛡️</b>' : '') + (p.lock ? '<b title="鎖門">🔒</b>' : ''); w.appendChild(roof); }
    return w;
  }
  mod.onUpdate = function (prev, tb, fx) {
    var v = tb.view;
    if (L.round !== tb.round) { L.round = tb.round; L.sel = -1; L.sent = -1; L.key = -1; }
    if (prev && v.cnt !== L.key && v.pend && v.pend.q0 === tb.seat) fx.snd('turn');
    if (prev && v.cnt !== L.key && v.log) {
      var lg = v.log;
      fx.snd(lg.k === 'mud' ? 'pop' : lg.k === 'bolt' || lg.k === 'farmer' ? 'cap' : 'move');
      if (lg.s !== tb.seat) fx.toast(logText(tb, lg));
      if (v.turn === tb.seat && !tb.res) setTimeout(function () { fx.snd('turn'); }, 450);
    }
    L.holdUntil = v.hold > 0 ? Date.now() + v.hold : 0;
    if (prev && v.cnt !== L.key && v.log && CARDS[v.log.k] && v.log.k !== 'mud' && v.hold > 0 && !tb.res) {
      var lg2 = v.log, cd = CARDS[lg2.k], tg2 = lg2.t ? '（對象：' + (lg2.t.s === tb.seat ? '你' : short(tb, lg2.t.s)) + ' 的第 ' + (lg2.t.p + 1) + ' 隻小豬）' : lg2.k === 'bird' ? '' : lg2.k === 'rain' ? '（' + (lg2.washed ? lg2.washed + ' 隻髒小豬被洗乾淨' : '沒有小豬被洗乾淨') + '）' : '';
      BG.fxOverlay({ icon: { rain: '🌧️', barn: '🏠', bolt: '⚡', rod: '🛡️', farmer: '🧑‍🌾', lock: '🔒', bow: '🎀', scis: '✂️', bird: '🐦' }[lg2.k] || '🐷', title: (lg2.s === tb.seat ? '你' : short(tb, lg2.s)) + ' 打出「' + cd.n + '」', html: cd.d + tg2 + ctrTxt(tb, lg2), ms: v.hold });
    }
    L.key = v.cnt;
    if (L.sel >= (v.hand ? v.hand.length : 0)) L.sel = -1;
    if (prev === null || (prev && prev.round !== tb.round)) fx.toast((tb.round > 1 ? '第 ' + tb.round + ' 局開始！' : '開始囉！') + '讓你的小豬全部變髒就贏了 🐷');
  };
  mod.render = function (box, ctx) {
    var tb = ctx.tb, v = tb.view, seat = tb.seat, out = v.out.indexOf(seat) >= 0, held = Date.now() < L.holdUntil, myTurn = !tb.res && !out && !held && !v.pend && v.turn === seat && L.sent !== v.cnt, pendMe = !tb.res && !out && v.pend && v.pend.q0 === seat && L.sent !== v.cnt;
    if (held && !tb.res) { clearTimeout(L.ht); L.ht = setTimeout(function () { ctx.rerender(); }, L.holdUntil - Date.now() + 80); }
    var g = { np: v.np, pigs: v.pigs, out: v.out, ext: v.ext };
    var selCard = myTurn && L.sel >= 0 ? v.hand[L.sel] : null, tg = selCard ? targets(g, seat, selCard) : [];
    function isT(s, p) { return tg.some(function (x) { return x.s === s && x.p === p; }); }
    function send(t, d) { d = d || {}; d.n = v.cnt; L.sent = v.cnt; L.sel = -1; ctx.send(t, d); ctx.rerender(); }
    var wrap = el('div', 'mp-table');
    var st = el('div', 'mp-status');
    if (tb.res) st.textContent = '這局結束了';
    else if (out) st.textContent = '你已經認輸，正在觀看';
    else if (pendMe) { st.className = 'mp-status me'; st.textContent = '⚠️ ' + who(tb, v.pend.s) + ' 在攻擊你！要用反擊牌嗎？'; }
    else if (v.pend) st.textContent = who(tb, v.pend.s) + ' 打出「' + CARDS[v.pend.c].n + '」，等 ' + who(tb, v.pend.q0) + ' 決定要不要反擊…';
    else if (myTurn) { st.className = 'mp-status me'; st.textContent = !selCard ? '輪到你了！選一張牌' : selCard === 'rain' ? '確定要讓天空下雨嗎？' : selCard === 'bird' ? '確定要叫報喜鳥換新手牌嗎？' : isCtr(selCard) ? '這是反擊牌，自己回合用不到，可以丟掉換 1 張' : tg.length ? '點一隻發光的小豬' : '這張牌現在沒辦法用，換一張'; }
    else st.textContent = '輪到 ' + who(tb, v.turn) + '…';
    wrap.appendChild(st);
    // 對手
    var opps = el('div', 'mp-opps n' + (v.np - 1) + ' pc' + v.pigs[seat].length);
    for (var k = 1; k < v.np; k++) {
      var s = (seat + k) % v.np, row = el('div', 'mp-opp' + (v.turn === s && !tb.res ? ' turn' : '') + (v.out.indexOf(s) >= 0 ? ' out' : ''));
      row.setAttribute('data-seat', s);
      var nm = el('div', 'mp-name'), dot = el('i'); dot.style.background = SEATC[s]; nm.appendChild(dot); nm.appendChild(el('span', '', short(tb, s)));
      var sm = el('small'); sm.innerHTML = dirtyCount(g, s) + '/' + v.pigs[s].length + '<u> 髒</u>'; nm.appendChild(sm); row.appendChild(nm);
      var pr = el('div', 'mp-pigs');
      v.pigs[s].forEach(function (p, i) {
        var pe = pigEl(p, true, i + 1);
        if (isT(s, i)) { pe.classList.add('tg'); pe.addEventListener('click', (function (s, i) { return function () { ctx.snd('tap'); send('play', { i: L.sel, s: s, p: i }); }; })(s, i)); }
        pr.appendChild(pe);
      });
      row.appendChild(pr); opps.appendChild(row);
    }
    wrap.appendChild(opps);
    // 中間：牌堆、棄牌、最後動作
    var mid = el('div', 'mp-mid');
    var dk = el('div', 'mp-deck'); dk.innerHTML = '<img src="' + IMG('back') + '" alt="牌堆"><b>' + v.deck + '</b>'; mid.appendChild(dk);
    if (v.top) { var tp = el('div', 'mp-top'); tp.innerHTML = '<img src="' + IMG(v.top) + '" alt=""><span>' + CARDS[v.top].n + '</span>'; mid.appendChild(tp); }
    var lgBox = el('div', 'mp-log'), lgs = (v.logs || (v.log ? [v.log] : [])).slice(-4).reverse();
    if (!lgs.length) lgBox.appendChild(el('div', 'mp-li', '大家好！先讓小豬變髒吧'));
    lgs.forEach(function (lg, i) {
      var hitMe = lg.t && lg.t.s === seat && lg.s !== seat, li = el('div', 'mp-li' + (i === 0 ? ' new' : '') + (hitMe ? ' hit' : ''));
      var d = el('i'); d.style.background = SEATC[lg.s]; li.appendChild(d); li.appendChild(document.createTextNode(logText(tb, lg)));
      lgBox.appendChild(li);
    });
    mid.appendChild(lgBox);
    wrap.appendChild(mid);
    // 我的小豬
    var me = el('div', 'mp-me' + (myTurn ? ' turn' : ''));
    me.setAttribute('data-seat', seat);
    var mn = el('div', 'mp-name'), md = el('i'); md.style.background = SEATC[seat]; mn.appendChild(md); mn.appendChild(document.createTextNode('我的小豬'));
    mn.appendChild(el('small', '', dirtyCount(g, seat) + '/' + v.pigs[seat].length + ' 髒')); me.appendChild(mn);
    var mp = el('div', 'mp-pigs big');
    v.pigs[seat].forEach(function (p, i) {
      var pe = pigEl(p, false, i + 1);
      if (isT(seat, i)) { pe.classList.add('tg'); pe.addEventListener('click', function () { ctx.snd('tap'); send('play', { i: L.sel, s: seat, p: i }); }); }
      mp.appendChild(pe);
    });
    me.appendChild(mp);
    // 手牌
    if (v.hand && !out) {
      var hand = el('div', 'mp-hand' + (v.hand.length > 3 ? ' h4' : ''));
      // 新抽到的牌會在最右邊並標「新」（伺服器也是把新牌放最後，所以順序一致）
      var ho = BG.handOrder(BG.handKey(tb, 'mudpig'), v.hand, function (h) { return h; }), nf = ho.fresh.filter(Boolean).length;
      v.hand.forEach(function (c, i) {
        var usable = targets(g, seat, c).length > 0 || (pendMe && c === ctrOf(v.pend.c));
        var b = el('button', 'mp-card' + (L.sel === i ? ' sel' : '') + (myTurn && !usable ? ' dim' : '') + (i >= v.hand.length - nf ? ' fresh-card' : '')); b.type = 'button'; b.setAttribute('data-h', 'c' + i);
        b.innerHTML = '<img src="' + IMG(c) + '" alt=""><b>' + CARDS[c].n + '</b><small>' + CARDS[c].d + '</small>';
        b.addEventListener('click', function () { if (!myTurn) { ctx.toast(CARDS[c].n + '：' + CARDS[c].d); return; } L.sel = L.sel === i ? -1 : i; ctx.snd('tap'); ctx.rerender(); });
        hand.appendChild(b);
      });
      me.appendChild(hand);
    }
    wrap.appendChild(me);
    if (!tb.res && !out) {
      var tools = el('div', 'mp-tools');
      if (myTurn && selCard === 'rain') tools.appendChild(ctx.button('mp-btn go', '🌧️ 下雨！', function () { send('play', { i: L.sel }); }));
      if (myTurn && selCard === 'bird') tools.appendChild(ctx.button('mp-btn go', '🐦 叫報喜鳥！', function () { send('play', { i: L.sel }); }));
      if (myTurn && selCard && isCtr(selCard)) tools.appendChild(ctx.button('mp-btn go', '🗑️ 丟掉換 1 張', function () { send('drop', { i: L.sel }); }));
      if (pendMe) {
        var ci = v.hand.indexOf(ctrOf(v.pend.c)), cb = ctx.button('mp-btn go', '🛡️ 用' + CARDS[ctrOf(v.pend.c)].n + '擋下來', function () { send('counter'); });
        cb.setAttribute('data-h', 'ctr'); if (ci < 0) cb.disabled = true; tools.appendChild(cb);
        tools.appendChild(ctx.button('mp-btn', '不用', function () { send('pass'); }));
      }
      if (myTurn) { var swb = ctx.button('mp-btn', '🔄 換手牌', function () { if (confirm('把 ' + v.hs + ' 張手牌全部丟掉，換 ' + v.hs + ' 張新的？（這回合就結束）')) send('swap'); }); swb.setAttribute('data-h', 'swap'); tools.appendChild(swb); }
      tools.appendChild(ctx.button('mp-btn', '🏳️', function () { if (confirm('確定要認輸嗎？')) ctx.send('resign', {}); }));
      tools.appendChild(ctx.emoteButton('mp-btn'));
      wrap.appendChild(tools);
    }
    box.appendChild(wrap);
  };
  function cardFig(k) { return '<figure class="g-fig mp-gfig"><img src="' + IMG(k) + '" alt=""><figcaption><b>' + CARDS[k].n + '</b>（' + CARDS[k].k + ' 張）<br>' + CARDS[k].d + '</figcaption></figure>'; }
  mod.guide = {
    student: [
      { h: '怎麼玩', html: '<ol><li>每個人有幾隻<b>乾淨的小豬</b>（2 人各 4 隻、3～4 人各 3 隻、5～6 人各 2 隻），手上有 3 張牌。</li><li>輪到你時，<b>打出一張牌</b>：先點手上的牌，再點一隻發光的小豬。打完自動補到 3 張。</li><li>手上的牌都不好用時，可以按「🔄 換手牌」，把 3 張全部換新（這回合就結束）。</li><li><b>第一個讓自己的小豬全部變髒的人獲勝！</b>（選美版、豪華版：全部變髒，或全部戴蝴蝶結都算贏）</li></ol>' },
      { h: '牌的種類（標準版）', html: '<div class="g-figs">' + ORDER.map(cardFig).join('') + '</div>' },
      { h: '選美版、豪華版多的牌', html: '<p>老師開桌時選「選美版」或「豪華版」才會有。每人都是 <b>3 隻小豬</b>，贏的方法有兩種：<b>小豬全部變髒</b>，或是<b>小豬全部戴上蝴蝶結</b>（不能一半一半）。</p><div class="g-figs">' + ['bow', 'scis', 'bird'].map(cardFig).join('') + '</div><p><b>戴了蝴蝶結的小豬：</b>泥巴、下雨、農夫都碰不到。蝴蝶結底下是髒還是乾淨會顯示在小豬下方；剪掉蝴蝶結後，小豬就回到原本的樣子。已經鎖了門的髒豬舍不能戴蝴蝶結；鎖門只能鎖在髒小豬的豬舍上。</p><p><b>豪華版</b>再加兩張<b>反擊牌</b>，別人攻擊你的時候可以馬上打出來（不用等輪到你），打完再抽 1 張：</p><div class="g-figs">' + ['spare', 'spray'].map(cardFig).join('') + '</div><p>有人對你用農夫、下雨或剪刀時，畫面會問你要不要用反擊牌；15 秒沒回答就算「不用」。反擊牌自己回合用不到，可以選它再按「丟掉換 1 張」。</p>' },
      { h: '小技巧', html: '<ul><li>髒小豬先蓋豬舍，下雨就淋不到。</li><li>豬舍再裝避雷針、鎖門，就完全安全了。</li><li>看到別人快贏了，用農夫或閃電搗蛋！</li></ul><table class="g-tbl"><tr><th>結果</th><th>得分</th></tr><tr><td>🏆 第一個全部變髒</td><td>3 分</td></tr><tr><td>💪 其他</td><td>0 分</td></tr></table><p>和電腦玩的不列入總分。</p>' }
    ],
    teacher: [
      { h: '主持流程', html: '<ol><li>首頁「牌類」→「泥巴豬農場」，每桌 2～6 人（3～4 人最好玩），一局約 10 分鐘。</li><li>老師端每一桌會顯示每個人的小豬：🩷 乾淨、🟤 髒、🎀 戴蝴蝶結、🏠 在豬舍裡。</li><li>開桌前可以選版本：標準版、選美版、豪華版，以及手牌 3 張或 4 張（閃電版）。</li></ol>' },
      { h: '教學重點', html: '<ul><li>規則簡單，適合低年級：認識「保護」和「攻擊」的策略。</li><li>每張牌都有文字說明，可以練習閱讀理解；也可以討論「被搗蛋時怎麼調整心情」。</li><li>牌圖為原創插畫（Canva 生成），玩法參考市售「髒小豬」類遊戲。</li></ul>' }
    ]
  };
  /* 老師端不接受剛剛的動作時，解除「送出中」，讓學生可以重新操作 */
  if (!mod.onReject) mod.onReject = function () { if (typeof L !== 'undefined' && L) { if ('sent' in L) L.sent = -1; if ('pending' in L) L.pending = null; } };
  BG.register('mudpig', mod);
})();
