// 고른 번호 여섯 개를 1회부터 모든 추첨과 맞춰 본다. 앱의 NumberHistory / rankOf와 같은 규칙.
(function () {
  'use strict';
  var data = window.LOTTO_DRAWS;
  if (!data) return;

  var A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghi';
  var DAY = 86400000;
  var FIRST = Date.UTC(2002, 11, 7); // 제1회. 그 뒤로 매주 토요일.
  var FIRST_YEAR = 2002;
  var SVG = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };

  var draws = [];
  for (var i = 0; i < data.length; i += 7) {
    var nums = [];
    for (var j = 0; j < 7; j++) nums.push(A.indexOf(data[i + j]) + 1);
    var date = new Date(FIRST + (i / 7) * 7 * DAY);
    var year = date.getUTCFullYear();
    draws.push({
      no: i / 7 + 1,
      date: date,
      row: year - FIRST_YEAR,
      col: Math.floor((date - Date.UTC(year, 0, 1)) / DAY / 7),
      numbers: nums.slice(0, 6),
      bonus: nums[6]
    });
  }
  var rows = draws[draws.length - 1].row + 1;

  function rankOf(ticket, d) {
    var m = ticket.filter(function (n) { return d.numbers.indexOf(n) >= 0; }).length;
    if (m === 6) return 1;
    if (m === 5) return ticket.indexOf(d.bonus) >= 0 ? 2 : 3;
    if (m === 4) return 4;
    if (m === 3) return 5;
    return 0;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function ball(n, dim) {
    var b = el('span', 'ball', n);
    if (!dim) b.dataset.c = Math.min(5, Math.ceil(n / 10));
    return b;
  }
  function fmtDate(d) {
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getUTCFullYear() + '.' + p(d.getUTCMonth() + 1) + '.' + p(d.getUTCDate());
  }
  function fmt(n) { return n.toLocaleString('ko-KR'); }

  // 상태
  var picks = [3, 9, 15, 23, 34, 41];
  var isSample = true; // 처음 보이는 예시. 새 번호를 누르면 비우고 시작한다.
  var ranks = [];      // 회차별 등수 (0 = 낙첨)
  var wins = [];       // 5등 안에 든 회차의 인덱스
  var shown = -1;

  // 용지
  var cells = [];
  for (var n = 1; n <= 45; n++) (function (n) {
    var b = el('button', 'cell');
    b.type = 'button';
    b.appendChild(el('span', '', n));
    b.addEventListener('click', function () { toggle(n); });
    cells[n] = b;
    $('cells').appendChild(b);
  })(n);
  [['무작위', random], ['지우기', function () { set([]); }]].forEach(function (k) {
    var b = el('button', 'slip-key', k[0]);
    b.type = 'button';
    b.addEventListener('click', k[1]);
    $('cells').appendChild(b);
  });

  function toggle(n) {
    var at = picks.indexOf(n);
    if (at >= 0) return set(picks.filter(function (p) { return p !== n; }));
    if (isSample) return set([n]);
    if (picks.length === 6) {
      $('verdict').textContent = '여섯 개를 다 골랐어요. 바꾸려면 고른 번호를 눌러 하나 빼 주세요.';
      return;
    }
    set(picks.concat(n));
  }
  function random() {
    var pool = [];
    for (var n = 1; n <= 45; n++) pool.push(n);
    for (var i = 0; i < 6; i++) {
      var j = i + Math.floor(Math.random() * (45 - i));
      var t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    set(pool.slice(0, 6));
  }
  function set(next) {
    isSample = false;
    picks = next.slice().sort(function (a, b) { return a - b; });
    render(true);
  }

  // 추첨판: 한 줄이 1년, 점 하나가 토요일
  var svg = $('field'), dots = [], ring, geo;
  function layout() {
    var w = Math.floor($('field-box').clientWidth);
    if (!w || (geo && geo.w === w)) return;
    var left = 40, top = 22;
    var px = (w - left) / 53;
    var py = Math.max(px * 0.94, 9);
    geo = { w: w, left: left, top: top, px: px, py: py, r: Math.min(px * 0.36, 4) };
    var h = Math.ceil(top + rows * py + 4);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.setAttribute('height', h);
    svg.textContent = '';
    dots = [];
    [[0, '1월'], [13, '4월'], [26, '7월'], [39, '10월']].forEach(function (m) {
      label(left + m[0] * px, 12, m[1], 'start');
    });
    for (var y = 0; y < rows; y += 4) label(0, cy(y) + 4, FIRST_YEAR + y, 'start');
    draws.forEach(function (d) {
      var c = document.createElementNS(SVG, 'circle');
      c.setAttribute('cx', cx(d.col));
      c.setAttribute('cy', cy(d.row));
      dots.push(svg.appendChild(c));
    });
    ring = document.createElementNS(SVG, 'circle');
    ring.setAttribute('class', 'ring');
    svg.appendChild(ring);
    paint(false);
    show(shown);
  }
  function cx(col) { return geo.left + (col + 0.5) * geo.px; }
  function cy(row) { return geo.top + (row + 0.5) * geo.py; }
  function label(x, y, text, anchor) {
    var t = document.createElementNS(SVG, 'text');
    t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('text-anchor', anchor);
    t.textContent = text;
    svg.appendChild(t);
  }
  function radius(rank) {
    if (!rank) return geo.r;
    if (rank === 5) return Math.max(geo.r * 1.35, 3);
    if (rank === 4) return Math.max(geo.r * 1.9, 4.5);
    return Math.max(geo.r * 2.4, 6);
  }
  function paint(sweep) {
    if (!geo) return;
    svg.classList.remove('sweep');
    dots.forEach(function (c, i) {
      var r = ranks[i] || 0;
      c.setAttribute('class', r ? 'w w' + Math.max(r, 3) : '');
      c.setAttribute('r', radius(r));
      if (r) c.style.setProperty('--d', Math.round(i / dots.length * 700) + 'ms');
    });
    // 큰 점이 옆 점에 가리지 않게 맨 위로
    wins.slice().sort(function (a, b) { return ranks[b] - ranks[a]; }).forEach(function (i) { svg.insertBefore(dots[i], ring); });
    if (sweep) { void svg.getBoundingClientRect(); svg.classList.add('sweep'); }
  }

  function render(sweep) {
    for (var n = 1; n <= 45; n++) {
      var on = picks.indexOf(n) >= 0;
      cells[n].setAttribute('aria-pressed', on);
      cells[n].setAttribute('aria-label', n + '번');
    }
    var box = $('picked');
    box.textContent = '';
    for (var i = 0; i < 6; i++) box.appendChild(picks[i] ? ball(picks[i]) : el('span', 'ball empty'));

    var full = picks.length === 6;
    var count = [0, 0, 0, 0, 0, 0];
    ranks = full ? draws.map(function (d) { return rankOf(picks, d); }) : [];
    wins = [];
    var best = -1;
    ranks.forEach(function (r, i) {
      if (!r) return;
      count[r]++;
      wins.push(i);
      if (best < 0 || r <= ranks[best]) best = i; // 같은 등수면 최근 회차
    });

    $('verdict').textContent = !full
      ? (picks.length ? '좋아요. ' + (6 - picks.length) + '개만 더 골라 주세요.' : '용지에서 번호 여섯 개를 골라 주세요.')
      : wins.length
        ? fmt(draws.length) + '번 중 ' + fmt(wins.length) + '번 5등 안에 들었고, 최고는 ' + ranks[best] + '등이에요.'
        : fmt(draws.length) + '번 동안 5등 안에 든 적이 없어요.';

    var ul = $('ranks');
    ul.textContent = '';
    for (var r = 1; r <= 5; r++) {
      var li = el('li');
      li.appendChild(el('i'));
      li.appendChild(document.createTextNode(r + '등 '));
      li.appendChild(el('b', '', full ? fmt(count[r]) + '회' : '-'));
      ul.appendChild(li);
    }
    svg.setAttribute('aria-label', full
      ? '2002년부터 지금까지의 추첨 ' + fmt(draws.length) + '번을 연도별로 늘어놓은 그림. 4등 ' + count[4] + '번, 5등 ' + count[5] + '번이 표시됨.'
      : '2002년부터 지금까지의 추첨 ' + fmt(draws.length) + '번을 연도별로 늘어놓은 그림.');
    paint(sweep && full);
    show(best >= 0 ? best : draws.length - 1);
  }

  // 짚은 회차
  function show(i) {
    if (i < 0) return;
    shown = i;
    var d = draws[i], r = ranks[i];
    var full = picks.length === 6;
    $('draw-title').textContent = '제' + d.no + '회 (' + fmtDate(d.date) + ')' + (full ? (r ? ' ' + r + '등' : ' 낙첨') : '');
    var box = $('draw-balls');
    box.textContent = '';
    d.numbers.forEach(function (n) { box.appendChild(ball(n, full && picks.indexOf(n) < 0)); });
    box.appendChild(el('span', 'plus', '+'));
    box.appendChild(ball(d.bonus, full && picks.indexOf(d.bonus) < 0));
    $('prev').disabled = !wins.some(function (w) { return w < i; });
    $('next').disabled = !wins.some(function (w) { return w > i; });
    if (!geo) return;
    ring.setAttribute('cx', cx(d.col));
    ring.setAttribute('cy', cy(d.row));
    ring.setAttribute('r', radius(r) + 3);
  }
  $('prev').addEventListener('click', function () {
    show(wins.filter(function (w) { return w < shown; }).pop());
  });
  $('next').addEventListener('click', function () {
    show(wins.filter(function (w) { return w > shown; })[0]);
  });

  function point(e) {
    var box = svg.getBoundingClientRect();
    var x = e.clientX - box.left, y = e.clientY - box.top;
    var best = -1, dist = Infinity;
    draws.forEach(function (d, i) {
      // 당첨된 점은 조금 더 쉽게 잡힌다.
      var q = Math.hypot(cx(d.col) - x, cy(d.row) - y) - (ranks[i] ? geo.px * 0.6 : 0);
      if (q < dist) { dist = q; best = i; }
    });
    if (dist < 24 && best !== shown) show(best);
  }
  svg.addEventListener('pointermove', point);
  svg.addEventListener('pointerdown', point);

  $('range').textContent = '제1회부터 제' + draws.length + '회(' + fmtDate(draws[draws.length - 1].date) + ')까지의 당첨번호 기준이에요.';
  render(false);
  layout();
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe($('field-box'));
  else window.addEventListener('resize', layout);
})();
