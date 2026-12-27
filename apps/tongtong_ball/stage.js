// 한 스테이지의 규칙. 앱의 lib/game/stage.dart를 그대로 옮긴 것이라 튀는 높이와 속도가 앱과 같다.
// 단위는 타일과 초. 맵 문자도 앱과 같다.
(function (root) {
  'use strict';

  var GRAVITY = 30;
  var BOUNCE = Math.sqrt(2 * GRAVITY * 3);
  var JUMP = Math.sqrt(2 * GRAVITY * 6);
  var MOVE = 5;
  var R = 0.38;
  var STAR_R = 0.32;
  var RESTART = 0.3;
  var ICE_GRIP = 8;
  var CONVEYOR = 3;
  var MOVER_PERIOD = 4;
  var WARP_REACH = 0.5;
  var STEP = 1 / 240;
  var EPS = 1e-6;

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function parseMovers(map) {
    var movers = [];
    map.forEach(function (row, r) {
      var c = 0;
      while (c < row.length) {
        if (row[c] !== 'M' && row[c] !== '-') { c++; continue; }
        var start = c;
        while (c < row.length && (row[c] === 'M' || row[c] === '-')) c++;
        var run = row.slice(start, c);
        var first = run.indexOf('M');
        if (first < 0) continue;
        var width = run.lastIndexOf('M') - first + 1;
        var m = { row: r, width: width, minX: start, maxX: c - width, startX: start + first };
        m.travel = m.maxX - m.minX;
        m.speed = 2 * m.travel / MOVER_PERIOD;
        m.dir = m.startX >= m.maxX ? -1 : 1;
        movers.push(m);
      }
    });
    return movers;
  }

  function phaseOf(m, clock) {
    var p0 = (m.startX - m.minX) / m.travel;
    return ((m.dir > 0 ? p0 : 2 - p0) + 2 * clock / MOVER_PERIOD) % 2;
  }

  function Stage(level) {
    this.level = level;
    this.rows = level.map.length;
    this.cols = level.map[0].length;
    this.movers = parseMovers(level.map);
    this.holes = [];
    this.exit = null;
    for (var r = 0; r < this.rows; r++) {
      for (var c = 0; c < this.cols; c++) {
        if (level.map[r][c] === 'O') this.holes.push({ c: c, r: r });
        if (level.map[r][c] === 'o') this.exit = { c: c, r: r };
      }
    }
    this.deaths = 0;
    this.input = 0;
    this.events = [];
    this.reset();
  }

  Stage.R = R;

  Stage.moverLeft = function (m, clock) {
    if (!m.travel) return m.startX;
    var p = phaseOf(m, clock);
    return m.minX + m.travel * (p <= 1 ? p : 2 - p);
  };

  Stage.prototype = {
    reset: function () {
      var map = this.level.map;
      this.tiles = map.map(function (row) {
        return row.split('').map(function (ch) { return '#JC^I<>SDdOo'.indexOf(ch) >= 0 ? ch : '.'; });
      });
      this.stars = [];
      this.gold = null;
      for (var r = 0; r < this.rows; r++) {
        for (var c = 0; c < this.cols; c++) {
          var ch = map[r][c];
          if (ch === '*') this.stars.push({ x: c + 0.5, y: r + 0.5, taken: false });
          if (ch === 'G') this.gold = { x: c + 0.5, y: r + 0.5, taken: false };
          if (ch === 'B') { this.x = c + 0.5; this.y = r + 1 - R; }
        }
      }
      this.vx = 0;
      this.vy = 0;
      this.clock = 0;
      this.blue = false;
      this.onSwitch = false;
      this.rider = -1;
      this.standOn(this.tileAt(Math.floor(this.x), Math.round(this.y + R)));
      this.time = 0;
      this.timing = false;
      this.phase = 'playing';
    },

    restart: function () { this.deaths = 0; this.reset(); },

    emit: function (type, x, y) { this.events.push({ type: type, x: x, y: y }); },

    drain: function () { var out = this.events; this.events = []; return out; },

    tileAt: function (c, r) {
      return c < 0 || c >= this.cols || r < 0 || r >= this.rows ? '.' : this.tiles[r][c];
    },

    solid: function (t) {
      if (t === '.' || t === '^' || t === 'O' || t === 'o') return false;
      if (t === 'D') return !this.blue;
      if (t === 'd') return this.blue;
      return true;
    },

    taken: function () { return this.stars.filter(function (s) { return s.taken; }).length; },

    update: function (dt) {
      dt = Math.min(dt, 0.05);
      if (this.phase === 'cleared') return;
      if (this.phase === 'dying') {
        this.dyingLeft -= dt;
        if (this.dyingLeft <= 0) { this.reset(); this.emit('spawn', this.x, this.y); }
        return;
      }
      if (this.input) this.timing = true;
      if (this.timing) this.time += dt;
      var left = dt;
      while (left > 0 && this.phase === 'playing') {
        var h = Math.min(STEP, left);
        this.tick(h);
        left -= h;
      }
    },

    tick: function (h) {
      this.move(h);
      if (this.phase !== 'playing') return;
      this.warp();
      if (this.onSpike() || this.y - R > this.rows) { this.die(); return; }

      var reach = R + STAR_R;
      var self = this;
      function near(s) {
        var dx = s.x - self.x, dy = s.y - self.y;
        return !s.taken && dx * dx + dy * dy < reach * reach;
      }
      if (this.gold && near(this.gold)) { this.gold.taken = true; this.emit('gold', this.gold.x, this.gold.y); }
      this.stars.forEach(function (s) {
        if (near(s)) { s.taken = true; self.emit('star', s.x, s.y); }
      });
      if (this.taken() === this.stars.length) { this.phase = 'cleared'; this.emit('cleared', this.x, this.y); }
    },

    move: function (h) {
      this.clock += h;
      if (this.movers.length) {
        this.carried();
        if (this.phase === 'dying') return;
      }

      var carry = this.rider >= 0 ? this.moverVelocity(this.rider) : this.drift;
      var target = this.input * MOVE + carry;
      this.vx = this.slippery ? this.vx + clamp(target - this.vx, -ICE_GRIP * h, ICE_GRIP * h) : target;
      this.vy += GRAVITY * h;

      this.x += this.vx * h;
      if (this.x < R || this.x > this.cols - R) { this.x = clamp(this.x, R, this.cols - R); this.vx = 0; }
      var hit = this.overlaps();
      if (hit.length) {
        if (this.vx > 0) this.x = Math.min.apply(null, hit.map(function (b) { return b.l; })) - R - EPS;
        else if (this.vx < 0) this.x = Math.max.apply(null, hit.map(function (b) { return b.r; })) + R + EPS;
        this.vx = 0;
      }

      this.y += this.vy * h;
      hit = this.overlaps();
      if (!hit.length) return;
      if (this.vy > 0) {
        var top = Math.min.apply(null, hit.map(function (b) { return b.t; }));
        this.y = top - R - EPS;
        var under = hit.filter(function (b) { return b.t === top; });
        var x = this.x;
        this.land(under.filter(function (b) { return b.l <= x && x < b.r; })[0] || under[0], under);
      } else if (this.vy < 0) {
        this.y = Math.max.apply(null, hit.map(function (b) { return b.b; })) + R + EPS;
        this.vy = 0;
        this.emit('bonk', this.x, this.y - R);
      }
    },

    moverVelocity: function (i) {
      var m = this.movers[i];
      if (!m.travel) return 0;
      return phaseOf(m, this.clock) < 1 ? m.speed : -m.speed;
    },

    land: function (main, under) {
      var surface = main.mover >= 0 ? '#' : this.tiles[main.row][main.col];
      this.vy = -(surface === 'J' ? JUMP : BOUNCE);
      this.standOn(surface);
      this.rider = main.mover;
      this.emit(surface === 'J' ? 'jump' : 'bounce', this.x, this.y + R);
      var onSwitch = false;
      for (var i = 0; i < under.length; i++) {
        var b = under[i];
        if (b.mover >= 0) continue;
        var t = this.tiles[b.row][b.col];
        if (t === 'C') { this.tiles[b.row][b.col] = '.'; this.emit('crack', b.col + 0.5, b.row + 0.5); }
        if (t === 'S') onSwitch = true;
      }
      if (onSwitch && !this.onSwitch) {
        this.blue = !this.blue;
        this.emit('toggle', this.x, this.y + R);
        if (this.phase === 'playing' && this.overlaps(true).length) this.die();
      }
      this.onSwitch = onSwitch;
    },

    carried: function () {
      for (var i = 0; i < this.movers.length; i++) {
        var m = this.movers[i];
        var l = Stage.moverLeft(m, this.clock), r = l + m.width, t = m.row, b = t + 1;
        if (!(this.x + R - EPS > l && this.x - R < r && this.y + R - EPS > t && this.y - R < b)) continue;
        if (this.y < t) {
          this.y = t - R - EPS;
          if (this.vy > 0) this.land({ l: l, t: t, r: r, b: b, mover: i }, []);
        } else if (this.y > b) {
          this.y = b + R + EPS;
          if (this.vy < 0) { this.vy = 0; this.emit('bonk', this.x, this.y - R); }
        } else {
          this.x = this.moverVelocity(i) >= 0 ? r + R + EPS : l - R - EPS;
          if ((this.x < R || this.x > this.cols - R || this.overlaps(true).length) && this.phase === 'playing') {
            this.x = clamp(this.x, R, this.cols - R);
            this.die();
            return;
          }
        }
      }
    },

    warp: function () {
      if (!this.exit) return;
      for (var i = 0; i < this.holes.length; i++) {
        var o = this.holes[i];
        var dx = o.c + 0.5 - this.x, dy = o.r + 0.5 - this.y;
        if (dx * dx + dy * dy >= WARP_REACH * WARP_REACH) continue;
        this.emit('warp', o.c + 0.5, o.r + 0.5);
        this.x += this.exit.c - o.c;
        this.y += this.exit.r - o.r;
        this.rider = -1;
        this.drift = 0;
        this.emit('warpOut', this.exit.c + 0.5, this.exit.r + 0.5);
        return;
      }
    },

    standOn: function (t) {
      this.slippery = t === 'I';
      this.drift = t === '<' ? -CONVEYOR : t === '>' ? CONVEYOR : 0;
    },

    overlaps: function (tilesOnly) {
      var out = [];
      var x = this.x, y = this.y;
      var c1 = Math.floor(x + R - EPS), r1 = Math.floor(y + R - EPS);
      for (var row = Math.floor(y - R); row <= r1; row++) {
        for (var c = Math.floor(x - R); c <= c1; c++) {
          if (this.solid(this.tileAt(c, row))) out.push({ l: c, t: row, r: c + 1, b: row + 1, col: c, row: row, mover: -1 });
        }
      }
      if (tilesOnly) return out;
      for (var i = 0; i < this.movers.length; i++) {
        var m = this.movers[i];
        var l = Stage.moverLeft(m, this.clock), rr = l + m.width, t = m.row;
        if (x + R - EPS > l && x - R < rr && y + R - EPS > t && y - R < t + 1) out.push({ l: l, t: t, r: rr, b: t + 1, mover: i });
      }
      return out;
    },

    onSpike: function () {
      var r = R * 0.85;
      for (var row = Math.floor(this.y - r); row <= Math.floor(this.y + r); row++) {
        for (var c = Math.floor(this.x - r); c <= Math.floor(this.x + r); c++) {
          if (this.tileAt(c, row) !== '^') continue;
          var dx = this.x - clamp(this.x, c + 0.12, c + 0.88);
          var dy = this.y - clamp(this.y, row + 0.35, row + 1);
          if (dx * dx + dy * dy < r * r) return true;
        }
      }
      return false;
    },

    die: function () {
      this.phase = 'dying';
      this.deaths++;
      this.dyingLeft = RESTART;
      this.emit('died', this.x, Math.min(this.y, this.rows - 0.5));
    }
  };

  // 앱의 힌트와 같은 방식으로 정답 경로(0.1초마다 L·N·R)를 따라가는 공.
  function Guide(level) {
    this.level = level;
    this.restart();
  }
  Guide.prototype = {
    restart: function () { this.stage = new Stage(this.level); this.carry = 0; this.ticks = 0; this.rest = 0; },
    update: function (dt) {
      if (this.stage.phase !== 'playing') { this.rest += dt; return; }
      this.carry += dt;
      while (this.carry >= 0.025 && this.stage.phase === 'playing') {
        this.carry -= 0.025;
        var ch = this.level.path[this.ticks >> 2];
        this.stage.input = ch === 'L' ? -1 : ch === 'R' ? 1 : 0;
        this.stage.update(0.025);
        this.ticks++;
      }
    }
  };

  var LEVELS = [
    {
      label: '1-5', world: 'meadow', target: 12,
      path: 'RRRRRRRRRRRNRRRRRRRRRRRRRRLLRRRRRNRRRRRRRRR',
      map: [
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '..........G.........',
        '....................',
        '.....*......*.......',
        '....................',
        '.........###........',
        'B.....^^.......^^..*',
        '####################'
      ]
    },
    {
      label: '2-3', world: 'glacier', target: 12,
      path: 'NNRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR',
      map: [
        '....................',
        '....................',
        '..........G......*..',
        '....................',
        '..............III...',
        '....................',
        '..........III.......',
        '.......*............',
        '......III...........',
        '....................',
        'B..III..^^^^^^^^^^^^',
        '####################'
      ]
    },
    {
      label: '3-7', world: 'factory', target: 10,
      path: 'NRRRRRRRRRRRRRRRRRRRRRN',
      map: [
        '....................',
        '..........G.........',
        '....................',
        '........o...........',
        '..................*.',
        '....................',
        '...........*........',
        '..*.................',
        '.......MMM------###.',
        '...O................',
        'B......^^^^^^^^^^^^^',
        '####################'
      ]
    }
  ];

  root.Tongtong = { Stage: Stage, Guide: Guide, LEVELS: LEVELS };
})(typeof window === 'undefined' ? module.exports : window);
