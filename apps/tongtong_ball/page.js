// 맨 위의 해 보는 스테이지와 공 고르기. 그림은 앱의 lib/game/art.dart와 같은 모양과 색으로 그린다.
(function () {
  'use strict';
  var T = window.Tongtong;
  var screen = document.getElementById('screen');
  if (!T || !screen) return;

  var $ = function (id) { return document.getElementById(id); };
  var TAU = Math.PI * 2;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 그리기 ---------- */

  function rounded(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }

  function starPath(g, x, y, r) {
    g.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5;
      var d = i % 2 ? r * 0.5 : r;
      g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    g.closePath();
  }

  function drawStar(g, x, y, r, fill, edge) {
    starPath(g, x, y, r);
    g.fillStyle = fill || '#ffc633';
    g.fill();
    g.lineWidth = r * 0.14;
    g.lineJoin = 'round';
    g.strokeStyle = edge || '#e3a400';
    g.stroke();
  }

  function drawGold(g, x, y, r, clock) {
    var halo = r * 2.1 * (1 + 0.08 * Math.sin(clock * 4));
    var glow = g.createRadialGradient(x, y, 0, x, y, halo);
    glow.addColorStop(0, 'rgba(255,224,138,.7)');
    glow.addColorStop(1, 'rgba(255,224,138,0)');
    g.fillStyle = glow;
    circle(g, x, y, halo);
    g.fill();
    g.strokeStyle = 'rgba(255,159,28,.75)';
    g.lineWidth = r * 0.12;
    g.lineCap = 'round';
    for (var i = 0; i < 8; i++) {
      var a = clock * 0.9 + i * Math.PI / 4, len = i % 2 ? 1.5 : 1.75;
      g.beginPath();
      g.moveTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3);
      g.lineTo(x + Math.cos(a) * r * len, y + Math.sin(a) * r * len);
      g.stroke();
    }
    var body = g.createLinearGradient(0, y - r, 0, y + r);
    body.addColorStop(0, '#ffe08a');
    body.addColorStop(1, '#ff9f1c');
    drawStar(g, x, y, r, body, '#c86a00');
    starPath(g, x, y, r * 0.42);
    g.fillStyle = 'rgba(255,255,255,.7)';
    g.fill();
  }

  var SKIES = { meadow: ['#cde9ff', '#f4faff'], glacier: ['#b9e1f4', '#f1faff'], factory: ['#e2ddf3', '#fff3e2'] };
  var GROUND = {
    meadow: ['#c98b4e', '#6bcb5b', '#a86f3a', '#8a5a2b'],
    glacier: ['#93aecb', '#f8fcff', '#7792b1', '#5b7796'],
    factory: ['#8b93ab', '#b7bed2', '#666e88', '#545c76']
  };

  function drawSky(g, x, y, w, h, world) {
    var sky = g.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, SKIES[world][0]);
    sky.addColorStop(1, SKIES[world][1]);
    g.fillStyle = sky;
    g.fillRect(x, y, w, h);
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    if (world === 'glacier') {
      [[0.16, 0.42, 0.24], [0.52, 0.30, 0.3], [0.86, 0.48, 0.2]].forEach(function (m) {
        var px = x + w * m[0], py = y + h * m[1], half = w * m[2], tall = y + h - py;
        g.fillStyle = '#d5eaf6';
        g.beginPath(); g.moveTo(px, py); g.lineTo(px - half, y + h); g.lineTo(px + half, y + h); g.fill();
        var ch = tall * 0.18, cw = half * 0.18;
        g.fillStyle = 'rgba(255,255,255,.9)';
        g.beginPath(); g.moveTo(px, py); g.lineTo(px - cw, py + ch); g.lineTo(px - cw * 0.3, py + ch * 0.75);
        g.lineTo(px + cw * 0.25, py + ch); g.lineTo(px + cw, py + ch); g.fill();
      });
    }
    if (world === 'factory') {
      [[0.14, 0.78, 0.26, 10], [0.6, 0.3, 0.2, 9], [0.92, 0.72, 0.3, 12]].forEach(function (k) {
        var cx = x + w * k[0], cy = y + h * k[1], r = h * k[2], n = k[3];
        g.fillStyle = 'rgba(211,204,233,.7)';
        g.beginPath();
        for (var i = 0; i < n * 2; i++) {
          var rad = i % 2 ? r * 0.82 : r;
          [-0.3, 0.3].forEach(function (off) {
            var a = (i + off) * Math.PI / n;
            g.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
          });
        }
        g.fill();
        g.fillStyle = '#e9e4f5';
        circle(g, cx, cy, r * 0.34);
        g.fill();
      });
    }
    g.restore();
  }

  function drawTile(g, ch, x, y, s, world, clock) {
    var pad = s * 0.03, k = s / 64;
    function box(fill, edge) {
      rounded(g, x + pad, y + pad, s - pad * 2, s - pad * 2, s * 0.16);
      if (fill) { g.fillStyle = fill; g.fill(); }
      if (edge) { g.strokeStyle = edge; g.lineWidth = s * 0.05; g.stroke(); }
    }
    function top(color, part) {
      g.save();
      rounded(g, x + pad, y + pad, s - pad * 2, s - pad * 2, s * 0.16);
      g.clip();
      g.fillStyle = color;
      g.fillRect(x, y, s, s * part);
      g.restore();
    }
    g.lineJoin = g.lineCap = 'round';
    if (ch === '#') {
      var c = GROUND[world];
      box(c[0]);
      top(c[1], 0.3);
      g.fillStyle = c[2];
      circle(g, x + 20 * k, y + 40 * k, s * 0.05); g.fill();
      circle(g, x + 44 * k, y + 50 * k, s * 0.05); g.fill();
      box(null, c[3]);
    } else if (ch === 'I') {
      box('#c4eeff');
      top('#e6f8ff', 0.22);
      g.strokeStyle = 'rgba(255,255,255,.9)';
      g.lineWidth = s * 0.07;
      g.beginPath(); g.moveTo(x + 14 * k, y + 46 * k); g.lineTo(x + 30 * k, y + 22 * k); g.stroke();
      g.lineWidth = s * 0.05;
      g.beginPath(); g.moveTo(x + 30 * k, y + 50 * k); g.lineTo(x + 40 * k, y + 36 * k); g.stroke();
      box(null, '#4fb3e3');
    } else if (ch === '^') {
      g.beginPath();
      for (var i = 0; i < 2; i++) {
        var l = x + s * (0.04 + i * 0.48);
        g.moveTo(l, y + s); g.lineTo(l + s * 0.22, y + s * 0.32); g.lineTo(l + s * 0.44, y + s); g.closePath();
      }
      g.fillStyle = '#b8bdcc'; g.fill();
      g.strokeStyle = '#5b6075'; g.lineWidth = s * 0.05; g.stroke();
    } else if (ch === 'O' || ch === 'o') {
      var enter = ch === 'O', rgb = enter ? '138,92,246' : '22,184,166', mx = x + s / 2, my = y + s / 2;
      g.fillStyle = 'rgba(' + rgb + ',.18)'; circle(g, mx, my, s * 0.46); g.fill();
      g.fillStyle = 'rgba(' + rgb + ',' + (enter ? 0.95 : 0.35) + ')'; circle(g, mx, my, s * 0.2); g.fill();
      g.lineWidth = s * 0.06;
      for (var j = 0; j < 3; j++) {
        var t = (clock * 0.9 + j / 3) % 1;
        if (enter) t = 1 - t;
        g.strokeStyle = 'rgba(' + rgb + ',' + (0.85 * (enter ? t : 1 - t) + 0.1) + ')';
        circle(g, mx, my, s * (0.14 + 0.32 * t));
        g.stroke();
      }
    }
  }

  function drawMover(g, x, y, w, s) {
    var pad = s * 0.03;
    rounded(g, x + pad, y + pad, w - pad * 2, s - pad * 2, s * 0.2);
    g.fillStyle = '#6a7290'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#ffb648'; g.fillRect(x, y, w, s * 0.3); g.restore();
    g.fillStyle = 'rgba(255,255,255,.9)';
    [-1, 1].forEach(function (d) {
      var cx = d < 0 ? x + s * 0.42 : x + w - s * 0.42, cy = y + s * 0.64;
      g.beginPath(); g.moveTo(cx + d * s * 0.16, cy); g.lineTo(cx - d * s * 0.1, cy - s * 0.15); g.lineTo(cx - d * s * 0.1, cy + s * 0.15); g.fill();
    });
    rounded(g, x + pad, y + pad, w - pad * 2, s - pad * 2, s * 0.2);
    g.strokeStyle = '#454c66'; g.lineWidth = s * 0.05; g.stroke();
  }

  function drawTrack(g, x, y, w, s) {
    var my = y + s / 2;
    g.strokeStyle = 'rgba(142,148,170,.45)'; g.lineWidth = s * 0.08; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x + s * 0.2, my); g.lineTo(x + w - s * 0.2, my); g.stroke();
    g.fillStyle = 'rgba(142,148,170,.7)';
    circle(g, x + s * 0.2, my, s * 0.1); g.fill();
    circle(g, x + w - s * 0.2, my, s * 0.1); g.fill();
  }

  var SKINS = {
    classic: ['#ff5a36', '#d93a1a'], mint: ['#3fd0b0', '#1e9c82'], lemon: ['#ffd84a', '#d9a800'],
    grape: ['#9b6bff', '#6c3fd6'], watermelon: ['#5bc467', '#2f8f3f'], kitty: ['#fff1da', '#b8905e'],
    robot: ['#bcc5d8', '#5c6680'], golden: ['#ff9f1c', '#c86a00'], rainbow: ['#ff8fb1', '#5b6075']
  };
  var RAINBOW = ['#ff5a5a', '#ffa23a', '#ffe04a', '#5bd06a', '#4aa8ff', '#9b6bff'];

  function drawBall(g, x, y, r, skin, squash, look) {
    var body = SKINS[skin][0], edge = SKINS[skin][1];
    var sy = 1 - 0.2 * squash;
    function dot(cx, cy, w, h, color) { g.beginPath(); g.ellipse(cx, cy, w / 2, h / 2, 0, 0, TAU); g.fillStyle = color; g.fill(); }
    function outline() { g.strokeStyle = edge; g.lineWidth = r * 0.08; g.lineJoin = 'round'; g.stroke(); }
    g.save();
    g.translate(x, y + r * (1 - sy));
    g.scale(1 + 0.2 * squash, sy);
    g.lineCap = 'round';
    if (skin === 'kitty') {
      [-1, 1].forEach(function (d) {
        g.beginPath(); g.moveTo(d * r * 0.25, -r * 0.82); g.lineTo(d * r * 0.82, -r * 1.22); g.lineTo(d * r * 0.92, -r * 0.42); g.closePath();
        g.fillStyle = body; g.fill(); outline();
      });
    }
    if (skin === 'robot') {
      g.strokeStyle = edge; g.lineWidth = r * 0.1;
      g.beginPath(); g.moveTo(0, -r * 0.9); g.lineTo(0, -r * 1.3); g.stroke();
      dot(0, -r * 1.36, r * 0.26, r * 0.26, '#ff5a36');
    }
    circle(g, 0, 0, r);
    if (skin === 'golden') {
      var gold = g.createLinearGradient(0, -r, 0, r);
      gold.addColorStop(0, '#ffe08a'); gold.addColorStop(1, '#ff9f1c');
      g.fillStyle = gold;
    } else g.fillStyle = body;
    g.fill();
    if (skin === 'rainbow' || skin === 'watermelon') {
      g.save(); g.clip();
      if (skin === 'rainbow') {
        RAINBOW.forEach(function (c, i) { g.fillStyle = c; g.fillRect(-r, -r + i * r / 3, r * 2, r / 3 + 0.5); });
      } else {
        g.strokeStyle = edge; g.lineWidth = r * 0.2;
        [-0.55, 0, 0.55].forEach(function (sx) { g.beginPath(); g.moveTo(r * sx, -r); g.quadraticCurveTo(r * sx * 1.5, 0, r * sx, r); g.stroke(); });
      }
      g.restore();
    }
    circle(g, 0, 0, r);
    outline();
    if (skin === 'golden') {
      var q = -r * 0.42, a = r * 0.3;
      g.beginPath(); g.moveTo(q, q - a); g.quadraticCurveTo(q, q, q + a, q); g.quadraticCurveTo(q, q, q, q + a);
      g.quadraticCurveTo(q, q, q - a, q); g.quadraticCurveTo(q, q, q, q - a);
      g.fillStyle = 'rgba(255,255,255,.95)'; g.fill();
    } else dot(-r * 0.4, -r * 0.42, r * 0.6, r * 0.4, 'rgba(255,255,255,' + (skin === 'kitty' ? 0.9 : 0.75) + ')');
    if (skin === 'robot') {
      rounded(g, r * (0.18 * look - 0.55), -r * 0.33, r * 1.1, r * 0.5, r * 0.18); g.fillStyle = '#2c3145'; g.fill();
      g.fillStyle = '#6fe3ff';
      [-0.2, 0.2].forEach(function (d) { rounded(g, r * (d + 0.2 * look - 0.11), -r * 0.21, r * 0.22, r * 0.26, r * 0.05); g.fill(); });
    } else {
      [-0.17, 0.17].forEach(function (d) { dot(r * (d + 0.22 * look), -r * 0.08, r * 0.2, r * 0.34, '#1e2033'); });
    }
    if (skin === 'kitty') {
      var nx = r * 0.22 * look, ny = r * 0.18;
      dot(nx, ny, r * 0.16, r * 0.16, '#ff8fa3');
      g.strokeStyle = edge; g.lineWidth = r * 0.05;
      [-1, 1].forEach(function (d) {
        [-0.06, 0.1].forEach(function (dy) { g.beginPath(); g.moveTo(nx + d * r * 0.2, ny + r * dy * 0.5); g.lineTo(nx + d * r * 0.55, ny + r * dy); g.stroke(); });
      });
    }
    g.restore();
  }

  /* ---------- 해 보는 스테이지 ---------- */

  var canvas = $('stage');
  var g = canvas.getContext('2d');
  var size = { w: 0, h: 0 };

  var index = 0;
  var level = T.LEVELS[0];
  var guide = new T.Guide(level);   // 정답 경로를 따라가는 공
  var stage = guide.stage;          // 화면에 보이는 스테이지
  var playing = false;
  var paused = calm.matches;
  var hinting = false;
  var visible = true;
  var skin = 'classic';

  var clock = 0, squash = 0, look = 1, shake = 0, finale = 0, spawn = 0;
  var fx = [];

  function shards(x, y, n, colors, speed) {
    for (var i = 0; i < n; i++) {
      var a = TAU * i / n + Math.random() * 0.6, v = speed * (0.6 + Math.random() * 0.6);
      fx.push({ kind: 'shard', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, r: 0.1 + Math.random() * 0.1, spin: Math.random() * 10 - 5, color: colors[i % colors.length], life: 0.6, age: 0 });
    }
  }

  function react(s) {
    s.drain().forEach(function (e) {
      if (e.type === 'bounce' || e.type === 'jump') squash = 1;
      if (calm.matches) return;
      if (e.type === 'jump' || e.type === 'warp' || e.type === 'warpOut' || e.type === 'toggle') {
        fx.push({ kind: 'ring', x: e.x, y: e.y, color: e.type === 'warp' ? '138,92,246' : e.type === 'warpOut' ? '22,184,166' : '47,191,113', life: 0.35, age: 0 });
      }
      if (e.type === 'star') shards(e.x, e.y, 9, ['#ffc633', '#ffffff'], 4);
      if (e.type === 'gold') shards(e.x, e.y, 14, ['#ff9f1c', '#ffe08a', '#ffffff'], 5);
      if (e.type === 'crack') shards(e.x, e.y, 5, ['#ebcb9b'], 2.5);
      if (e.type === 'died') { shake = 1; fx.push({ kind: 'pop', x: e.x, y: e.y, color: '255,90,54', life: 0.35, age: 0 }); }
      if (e.type === 'spawn') spawn = 1;
    });
  }

  function draw() {
    var W = size.w, H = size.h;
    if (!W) return;
    var s = Math.min(W / stage.cols, H / stage.rows);
    var ox = (W - stage.cols * s) / 2, oy = (H - stage.rows * s) / 2;
    g.fillStyle = '#d1deea';
    g.fillRect(0, 0, W, H);
    g.save();
    if (shake > 0) g.translate(Math.sin(clock * 97) * s * 0.09 * shake, Math.cos(clock * 71) * s * 0.09 * shake);
    drawSky(g, ox, oy, stage.cols * s, stage.rows * s, level.world);

    stage.movers.forEach(function (m) { drawTrack(g, ox + m.minX * s, oy + m.row * s, (m.travel + m.width) * s, s); });
    for (var r = 0; r < stage.rows; r++) {
      for (var c = 0; c < stage.cols; c++) {
        if (stage.tiles[r][c] !== '.') drawTile(g, stage.tiles[r][c], ox + c * s, oy + r * s, s, level.world, clock);
      }
    }
    stage.movers.forEach(function (m) { drawMover(g, ox + T.Stage.moverLeft(m, stage.clock) * s, oy + m.row * s, m.width * s, s); });
    stage.stars.forEach(function (st, i) {
      if (!st.taken) drawStar(g, ox + st.x * s, oy + (st.y + Math.sin(clock * 3 + i) * 0.06) * s, s * 0.36);
    });
    if (stage.gold && !stage.gold.taken) drawGold(g, ox + stage.gold.x * s, oy + (stage.gold.y + Math.sin(clock * 2.4) * 0.07) * s, s * 0.42, clock);

    fx.forEach(function (p) {
      var t = p.age / p.life, fade = 1 - t;
      if (p.kind === 'shard') {
        g.save();
        g.globalAlpha = fade;
        g.translate(ox + (p.x + p.vx * p.age) * s, oy + (p.y + p.vy * p.age + 6.75 * p.age * p.age) * s);
        g.rotate(p.spin * p.age);
        drawStar(g, 0, 0, s * p.r * (0.4 + 0.6 * fade) * 1.4, p.color);
        g.restore();
      } else if (p.kind === 'ring') {
        g.strokeStyle = 'rgba(' + p.color + ',' + fade + ')';
        g.lineWidth = s * 0.08 * fade;
        circle(g, ox + p.x * s, oy + p.y * s, s * (0.3 + t * 0.9));
        g.stroke();
      } else {
        g.fillStyle = 'rgba(' + p.color + ',' + fade + ')';
        for (var i = 0; i < 8; i++) {
          var d = s * (0.15 + t * 0.9);
          circle(g, ox + p.x * s + Math.cos(i * TAU / 8) * d, oy + p.y * s + Math.sin(i * TAU / 8) * d, s * 0.12 * fade);
          g.fill();
        }
      }
    });

    if (playing && hinting && stage.phase !== 'cleared') {
      g.globalAlpha = 0.45;
      drawBall(g, ox + guide.stage.x * s, oy + guide.stage.y * s, s * T.Stage.R, skin, 0, 1);
      g.globalAlpha = 1;
    }
    if (stage.phase !== 'dying') {
      drawBall(g, ox + stage.x * s, oy + stage.y * s, s * T.Stage.R * (1 - 0.55 * spawn * spawn), skin, squash, look);
    }
    g.restore();
  }

  function clockText(t) {
    var tenths = Math.floor(t * 10 + 1e-6);
    var sec = Math.floor(tenths / 10);
    return ('0' + Math.floor(sec / 60)).slice(-2) + ':' + ('0' + sec % 60).slice(-2) + '.' + tenths % 10;
  }

  function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

  function hud() {
    setText($('hud-stage'), level.label);
    setText($('hud-time'), clockText(stage.time));
    setText($('hud-stars'), stage.taken() + ' / ' + stage.stars.length);
    $('hud-gold').classList.toggle('on', !!(stage.gold && stage.gold.taken));
  }

  /* ---------- 상태 바꾸기 ---------- */

  function setPaused(on) {
    paused = on;
    screen.classList.toggle('paused', on);
    $('pause').setAttribute('aria-label', on ? '이어서 하기' : '멈추기');
  }

  function load(i) {
    index = i;
    level = T.LEVELS[i];
    guide = new T.Guide(level);
    stage = playing ? new T.Stage(level) : guide.stage;
    fx = [];
    finale = shake = squash = spawn = 0;
    look = 1;
    $('clear').hidden = true;
    setText($('clear-target'), level.target + '초 안에');
    Array.prototype.forEach.call($('tabs').children, function (b, n) { b.setAttribute('aria-pressed', String(n === i)); });
    release();
    hud();
    draw();
  }

  function setHint(on) {
    hinting = on;
    $('hint').setAttribute('aria-pressed', String(on));
    if (on) { stage.reset(); guide.restart(); }
  }

  function start() {
    playing = true;
    screen.classList.add('playing');
    setPaused(false);
    $('start').textContent = '처음부터';
    $('hint').hidden = false;
    load(index);
    setHint(hinting);
  }

  function showClear() {
    var fast = stage.time <= level.target, clean = stage.deaths === 0, gold = !!(stage.gold && stage.gold.taken);
    var marks = [true, fast, clean, gold];
    Array.prototype.forEach.call($('clear-stars').children, function (li, i) { li.classList.toggle('on', marks[i]); });
    setText($('clear-time'), '기록 ' + clockText(stage.time));
    $('clear').hidden = false;
    $('next').focus({ preventScroll: true });
    setText($('say'), '클리어! 별 ' + (1 + fast + clean) + '개' + (gold ? '와 황금 별' : '') + ', 기록 ' + (Math.floor(stage.time * 10 + 1e-6) / 10).toFixed(1) + '초');
  }

  /* ---------- 조작 ---------- */

  var keys = {};       // 누르고 있는 키 → 방향
  var touches = {};    // 누르고 있는 손가락 → 방향

  function steer() {
    var dir = 0;
    [keys, touches].forEach(function (held) { Object.keys(held).forEach(function (k) { dir = held[k]; }); });
    if (playing) stage.input = dir;
    if (dir && playing) look = dir;
    Array.prototype.forEach.call($('pads').children, function (b) { b.classList.toggle('held', playing && +b.dataset.dir === dir); });
  }

  function release() { keys = {}; touches = {}; steer(); }

  var KEY_DIR = { ArrowLeft: -1, ArrowRight: 1, KeyA: -1, KeyD: 1 };

  window.addEventListener('keydown', function (e) {
    var dir = KEY_DIR[e.key] || KEY_DIR[e.code];
    if (!dir || !visible || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (!$('clear').hidden) return;
    if (!playing) {
      if (e.code === 'KeyA' || e.code === 'KeyD') return;
      start();
    }
    if (paused) setPaused(false);
    delete keys[e.code];
    keys[e.code] = dir;
    steer();
    e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { delete keys[e.code]; steer(); });
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', release);

  function side(e) {
    var box = canvas.getBoundingClientRect();
    return e.clientX < box.left + box.width / 2 ? -1 : 1;
  }
  canvas.addEventListener('click', function () { if (!playing) start(); });
  canvas.addEventListener('pointerdown', function (e) {
    if (!playing || e.button) return;
    if (paused) setPaused(false);
    canvas.setPointerCapture(e.pointerId);
    touches[e.pointerId] = side(e);
    steer();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (e.pointerId in touches && touches[e.pointerId] !== side(e)) { touches[e.pointerId] = side(e); steer(); }
  });
  function lift(e) { delete touches[e.pointerId]; steer(); }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) {
    canvas.addEventListener(n, lift);
    $('pads').addEventListener(n, lift);
  });
  $('pads').addEventListener('pointerdown', function (e) {
    var pad = e.target.closest('button');
    if (!pad || !$('clear').hidden) return;
    if (!playing) start();
    if (paused) setPaused(false);
    pad.setPointerCapture(e.pointerId);
    touches[e.pointerId] = +pad.dataset.dir;
    steer();
  });
  [canvas, $('pads')].forEach(function (el) { el.addEventListener('contextmenu', function (e) { if (playing) e.preventDefault(); }); });

  $('start').addEventListener('click', start);
  $('again').addEventListener('click', function () { load(index); $('start').focus({ preventScroll: true }); });
  $('next').addEventListener('click', function () { load((index + 1) % T.LEVELS.length); $('start').focus({ preventScroll: true }); });
  $('hint').addEventListener('click', function () { if (!$('clear').hidden) load(index); setHint(!hinting); });
  $('pause').addEventListener('click', function () { setPaused(!paused); release(); });
  $('tabs').addEventListener('click', function (e) {
    var tab = e.target.closest('button');
    if (!tab) return;
    load(+tab.dataset.stage);
    if (paused && !calm.matches) setPaused(false);
  });

  /* ---------- 공 고르기 ---------- */

  function paintBalls() {
    var ratio = Math.min(window.devicePixelRatio || 1, 3);
    Array.prototype.forEach.call($('balls').children, function (b) {
      var c = b.querySelector('canvas'), q = c.getContext('2d');
      c.width = 76 * ratio;
      c.height = 92 * ratio;
      q.scale(ratio, ratio);
      drawBall(q, 38, 66, 25, b.dataset.skin, 0, 1);
    });
  }
  $('balls').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    skin = b.dataset.skin;
    Array.prototype.forEach.call(this.children, function (o) { o.setAttribute('aria-pressed', String(o === b)); });
    draw();
  });

  /* ---------- 돌리기 ---------- */

  function fit() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    size.w = screen.clientWidth;
    size.h = screen.clientHeight;
    canvas.width = Math.round(size.w * ratio);
    canvas.height = Math.round(size.h * ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }

  function advance(dt) {
    clock += dt;
    squash = Math.max(0, squash - dt * 7);
    shake = Math.max(0, shake - dt * 4);
    spawn = Math.max(0, spawn - dt * 6);
    fx = fx.filter(function (p) { p.age += dt; return p.age < p.life; });

    if (!playing) {
      guide.update(dt);
      stage = guide.stage;
      look = stage.input || look;
      react(stage);
      if (stage.phase === 'cleared' && guide.rest > 1.4) load((index + 1) % T.LEVELS.length);
      return;
    }
    if (hinting && stage.phase !== 'cleared') {
      guide.update(dt);
      guide.stage.drain();
      // 발판이 있는 스테이지에서는 내 발판과 박자가 맞을 때 다시 출발한다.
      if (guide.rest > 0.8 && (!stage.movers.length || stage.clock % 4 < dt)) guide.restart();
    }
    var was = stage.phase, deaths = stage.deaths;
    stage.update(dt);
    react(stage);
    if (hinting && stage.deaths !== deaths) guide.restart();
    if (stage.phase === 'cleared') {
      if (was !== 'cleared') finale = 0.7;
      else if (finale > 0) {
        finale -= dt;
        // 마지막 별 뒤에는 앱처럼 잠깐 느리게 더 움직인 다음 결과가 나온다.
        for (var left = Math.min(dt, 0.05) * 0.35; left > 0; left -= 1 / 240) stage.move(Math.min(left, 1 / 240));
        stage.drain();
        if (finale <= 0) showClear();
      }
    }
  }

  var last = 0;
  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (visible && !paused) { advance(dt); hud(); draw(); }
    requestAnimationFrame(frame);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (list) {
      visible = list[list.length - 1].intersectionRatio > 0.35;
      if (!visible) release();
    }, { threshold: [0, 0.35, 0.7] }).observe(screen);
  }
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(screen);
  else window.addEventListener('resize', fit);

  setPaused(paused);
  load(0);
  fit();
  paintBalls();
  requestAnimationFrame(function (now) { last = now; frame(now); });
})();
