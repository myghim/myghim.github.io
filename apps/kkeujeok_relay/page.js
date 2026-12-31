// 그려 보기: 앱과 같은 규칙(20초, 굵기, 다섯 가지 깜짝 미션)으로 종이 한 장만 해 본다.
(() => {
  const $ = (id) => document.getElementById(id);
  const box = $('try'), pad = $('pad'), ctx = pad.getContext('2d');
  const INK = '#2b2a33', SECONDS = 20;
  const COLORS = [['빨강', '#f0525b'], ['주황', '#ff7a59'], ['초록', '#2bb673'], ['파랑', '#4d8dff'], ['보라', '#9b7bf0'], ['갈색', '#a0612b']];
  const WORDS = ['붕어빵', '눈사람', '기린', '우산', '수박', '문어', '자전거', '선풍기', '낚시', '피라미드', '고슴도치', '햄버거', '등대', '줄넘기', '달팽이', '로켓', '양치질', '캠핑장'];
  const MISSIONS = {
    oneStroke: ['한붓그리기', () => '선 하나로 그려요. 손을 떼면 끝!'],
    oneColor: ['한 색만', () => `${color[0]} 한 가지 색으로만 그려요.`],
    bigBrush: ['왕붓', () => '아주 굵은 붓으로만 그려요.'],
    invisibleInk: ['투명 잉크', () => '손을 떼면 그린 선이 안 보여요.'],
    lightning: ['번개', () => `시간이 절반! ${SECONDS / 2}초 안에 그려요.`],
  };
  let word = WORDS[0], mission = '', color = COLORS[3], strokes = [], active = null, ends = 0, raf = 0, shown = true;

  const limit = () => (mission === 'lightning' ? SECONDS / 2 : SECONDS);
  const state = (s) => { box.dataset.state = s; };
  const is = (s) => box.dataset.state === s;

  function draw() {
    ctx.clearRect(0, 0, 800, 800);
    ctx.lineCap = ctx.lineJoin = 'round';
    const list = is('draw') && mission === 'invisibleInk' ? (active ? [active] : []) : strokes;
    for (const s of list) {
      ctx.strokeStyle = ctx.fillStyle = s.color;
      ctx.lineWidth = s.width * 800;
      ctx.beginPath();
      if (s.pts.length === 1) { ctx.arc(s.pts[0][0], s.pts[0][1], s.width * 400, 0, 7); ctx.fill(); continue; }
      s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  }
  function labels() {
    $('word').innerHTML = shown ? '제시어 <strong></strong>' : '이 그림은 <strong>무엇일까요?</strong>';
    if (shown) $('word').querySelector('strong').textContent = word;
    $('badge').hidden = !mission;
    if (mission) $('badge').textContent = MISSIONS[mission][0];
  }
  function ready(say) {
    cancelAnimationFrame(raf);
    strokes = []; active = null; shown = true;
    state('ready'); draw(); labels();
    $('clock').textContent = `${limit()}초`;
    $('time').style.transform = '';
    $('go').textContent = '그리기 시작';
    $('swap').textContent = '다른 단어'; $('swap').disabled = false;
    $('missions').disabled = false;
    $('say').textContent = say || (mission ? MISSIONS[mission][1]() : `그리기 시작을 누르면 ${limit()}초가 흘러요.`);
  }
  function start() {
    state('draw'); box.classList.add('used');
    strokes = []; draw();
    $('go').textContent = '다 그렸어요';
    $('swap').disabled = true; $('missions').disabled = true;
    $('say').textContent = mission ? MISSIONS[mission][1]() : '글자나 숫자를 쓰면 반칙이에요.';
    ends = performance.now() + limit() * 1000;
    raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    const left = Math.max(0, ends - now);
    $('clock').textContent = `${Math.ceil(left / 1000)}초`;
    $('time').style.transform = `scaleX(${left / (limit() * 1000)})`;
    if (left <= 0) return finish('시간이 다 됐어요! ');
    raf = requestAnimationFrame(tick);
  }
  function finish(lead = '') {
    cancelAnimationFrame(raf);
    active = null;
    if (!strokes.length) return ready(`${lead}아직 아무것도 안 그렸어요. 다시 해 볼까요?`);
    shown = false;
    state('done'); draw(); labels();
    $('say').textContent = `${lead}옆 사람에게 보여 주고 뭔지 물어보세요. 앱에서는 15초 안에 맞혀야 해요.`;
    $('go').textContent = '한 장 더';
    $('swap').textContent = '정답 보기'; $('swap').disabled = false;
  }
  function next() {
    const rest = WORDS.filter((w) => w !== word);
    word = rest[Math.floor(Math.random() * rest.length)];
    if (mission === 'oneColor') color = COLORS[Math.floor(Math.random() * COLORS.length)];
    box.classList.add('used');
    ready();
  }

  $('go').onclick = () => (is('ready') ? start() : is('draw') ? finish() : next());
  $('swap').onclick = () => {
    if (is('ready')) return next();
    shown = true; labels();
    $('swap').disabled = true;
    $('say').textContent = `정답은 ‘${word}’였어요.`;
  };
  $('missions').onchange = (e) => {
    mission = e.target.value;
    if (mission === 'oneColor') color = COLORS[Math.floor(Math.random() * COLORS.length)];
    ready();
  };

  const at = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 800, (e.clientY - r.top) / r.height * 800]; };
  pad.onpointerdown = (e) => {
    if (!is('draw') || active || (mission === 'oneStroke' && strokes.length)) return;
    e.preventDefault();
    try { pad.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ }
    active = { id: e.pointerId, color: mission === 'oneColor' ? color[1] : INK, width: mission === 'bigBrush' ? 0.07 : 0.018, pts: [at(e)] };
    strokes.push(active); draw();
  };
  pad.onpointermove = (e) => {
    if (!active || active.id !== e.pointerId) return;
    const moves = e.getCoalescedEvents?.() ?? [];
    for (const p of moves.length ? moves : [e]) active.pts.push(at(p));
    draw();
  };
  pad.onpointerup = pad.onpointercancel = (e) => {
    if (!active || active.id !== e.pointerId) return;
    active = null; draw();
    if (is('draw') && mission === 'oneStroke') finish();
  };
  const kept = document.querySelector('input[name=m]:checked');
  mission = kept ? kept.value : '';
  ready();
})();
