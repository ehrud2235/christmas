(function () {
  const C = window.CONTENT || {};
  const root = document.documentElement;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const to = C.to || '너';
  const from = C.from || '나';

  root.classList.add('locked');

  /* ---------- text ---------- */
  $('#toLine').textContent = `${to}에게 작은 선물이 도착했어`;
  $('#peekTo').textContent = `To. ${to}`;
  $('#intro').textContent = C.intro || '';
  $('#closing').textContent = C.closing || '';
  $('#fromLine').textContent = `from. ${from}`;
  $('#letterBody').innerHTML = (C.letter || []).map((p) => `<p>${esc(p)}</p>`).join('') + `<p class="sign">from. ${esc(from)}</p>`;

  /* ---------- dates ---------- */
  const parse = (s) => { const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const fmt = (d) => `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}`;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysBetween = (a, b) => Math.round((b - a) / 864e5);
  const start = parse(C.startDate);
  if (start && start <= today) $('#dDays').textContent = daysBetween(start, today) + 1;
  else $('#cDays').hidden = true;
  const left = daysBetween(today, new Date(today.getFullYear(), 11, 25));
  if (left > 0) {
    $('#dXmas').textContent = left;
  } else if (left === 0) {
    $('#xLabel').textContent = '오늘이 바로';
    $('#dXmas').textContent = '크리스마스';
    $('#dXmas').classList.add('word');
    $('#xUnit').textContent = '메리 크리스마스!';
  } else {
    $('#cXmas').hidden = true;
  }

  /* ---------- album ---------- */
  const pagesEl = $('#pages');
  const memories = Array.isArray(C.memories) ? C.memories : [];
  const future = Array.isArray(C.future) ? C.future : [];
  const tilt = [-2.5, 1.8, -1.2, 2.2, -1.8];
  let html = `<article class="page cover">
      <svg width="56" height="64" viewBox="0 0 70 84" fill="none" stroke="#e3b65e" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M35 4l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z" fill="#e3b65e"/><path d="M35 22L50 42H20zM35 34L56 58H14zM35 48L62 74H8z"/><path d="M31 74h8v8h-8z"/></svg>
      <h3>우리의 첫 앨범</h3>
      <p>${start ? fmt(start) + ' ~' : ''}</p>
      <span class="swipe">옆으로 넘겨봐</span>
    </article>`;
  html += memories.map((m, i) => {
    const d = parse(m.date);
    const pic = m.photo
      ? `<img class="ph" src="${esc(m.photo)}" alt="${esc(m.title)}" loading="lazy" data-s="${i % 4}">`
      : `<span class="ph s${i % 4}" role="img" aria-label="${esc(m.title)}"></span>`;
    return `<article class="page">
        <figure class="pol" style="--r:${tilt[i % tilt.length]}deg"><i class="tape"></i>${pic}</figure>
        ${d ? `<time datetime="${esc(m.date)}">${fmt(d)}</time>` : ''}
        <h3>${esc(m.title)}</h3>
        <p class="note">${esc(m.note)}</p>
      </article>`;
  }).join('');
  if (future.length) {
    html += `<article class="page future">
        <h3>앞으로 채울 페이지</h3>
        <p class="lead">아직 사진이 없는 자리야.</p>
        <div class="frames">${future.map((f) => `<div class="frame"><i></i><span>${esc(f)}</span></div>`).join('')}</div>
        <p class="closing">${esc(C.albumEnd || '이 앨범은 너랑 같이 채울 거야.')}</p>
      </article>`;
  }
  pagesEl.innerHTML = html;
  pagesEl.querySelectorAll('img.ph').forEach((img) => {
    img.addEventListener('error', () => {
      const s = document.createElement('span');
      s.className = 'ph s' + img.dataset.s;
      img.replaceWith(s);
    });
  });

  const pages = () => Array.from(pagesEl.children);
  const prev = $('#prev');
  const next = $('#next');
  let cur = 0;
  function update() {
    const list = pages();
    const mid = pagesEl.scrollLeft + pagesEl.clientWidth / 2;
    let best = 0, bestD = Infinity;
    list.forEach((p, i) => { const d = Math.abs(p.offsetLeft + p.offsetWidth / 2 - mid); if (d < bestD) { bestD = d; best = i; } });
    cur = best;
    $('#pageNo').textContent = `${cur + 1} / ${list.length}`;
    prev.disabled = cur === 0;
    next.disabled = cur === list.length - 1;
  }
  function go(i) {
    const list = pages();
    const p = list[Math.max(0, Math.min(i, list.length - 1))];
    pagesEl.scrollTo({ left: p.offsetLeft - (pagesEl.clientWidth - p.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  }
  let ticking = false;
  pagesEl.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { update(); ticking = false; }); } });
  prev.addEventListener('click', () => go(cur - 1));
  next.addEventListener('click', () => go(cur + 1));
  pagesEl.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
  });
  window.addEventListener('resize', update);

  /* ---------- music ---------- */
  const musicBtn = $('#music');
  let audio = null;
  function playMusic() {
    if (!audio) return;
    audio.play().then(() => musicBtn.classList.add('on')).catch(() => {});
  }
  if (C.music) {
    audio = new Audio(C.music);
    audio.loop = true;
    audio.volume = 0.6;
    musicBtn.addEventListener('click', () => {
      if (audio.paused) playMusic();
      else { audio.pause(); musicBtn.classList.remove('on'); }
    });
  }

  /* ---------- gift ---------- */
  const gift = $('#gift');
  const giftHint = $('#giftHint');
  let opened = false;
  gift.addEventListener('click', () => {
    if (opened) { $('#story').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); return; }
    opened = true;
    gift.classList.add('opened');
    gift.setAttribute('aria-label', '아래로 내려가기');
    playMusic();
    setTimeout(() => {
      root.classList.remove('locked');
      if (audio) musicBtn.hidden = false;
      giftHint.textContent = '아래로 내려봐';
      giftHint.classList.add('down');
      update();
      setTimeout(() => $('#story').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), 700);
    }, reduce ? 0 : 1200);
  });

  /* ---------- letter ---------- */
  const envBtn = $('#envBtn');
  const paper = $('#paper');
  envBtn.addEventListener('click', () => {
    if (envBtn.classList.contains('open')) { paper.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); return; }
    envBtn.classList.add('open');
    envBtn.setAttribute('aria-expanded', 'true');
    $('#envHint').textContent = '천천히 읽어줘';
    setTimeout(() => {
      paper.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => paper.classList.add('show')));
    }, reduce ? 0 : 1100);
  });

  /* ---------- lights ---------- */
  const COLORS = ['#ff4d5e', '#ffd166', '#7bd389', '#6ec6ff', '#ff9ff3'];
  const svgLights = (path, ts, cls, r) => {
    const len = path.getTotalLength();
    return ts.map((t, i) => {
      const p = path.getPointAtLength(len * t);
      const c = COLORS[i % COLORS.length];
      const d = ((i * 0.37) % 1.6).toFixed(2);
      return cls === 'hero'
        ? `<g style="--d:${d}s"><circle class="halo" cx="${p.x.toFixed(1)}" cy="${(p.y + 11).toFixed(1)}" r="15" fill="${c}"/><rect x="${(p.x - 3).toFixed(1)}" y="${p.y.toFixed(1)}" width="6" height="5" fill="#46524c"/><ellipse cx="${p.x.toFixed(1)}" cy="${(p.y + 12).toFixed(1)}" rx="4.8" ry="7" fill="${c}"/></g>`
        : `<g style="--c:${c};--d:${d}s"><circle class="th" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r * 2.6}" fill="${c}"/><circle class="tl" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}"/></g>`;
    }).join('');
  };
  const heroTs = [];
  for (let t = 0.02; t < 0.99; t += 0.034) heroTs.push(t);
  $('#bulbs').innerHTML = svgLights($('#wire'), heroTs, 'hero');

  /* ---------- tree ---------- */
  const tree = $('#tree');
  $('#tlights').innerHTML = Array.from(tree.querySelectorAll('.garland'))
    .map((g) => svgLights(g, [0.05, 0.24, 0.43, 0.62, 0.81, 0.97], 'tree', 3.2)).join('');
  const ORN = [[92, 86, 5, '#c8243b'], [132, 94, 4.5, '#e3b65e'], [80, 138, 5, '#e3b65e'], [142, 140, 5.5, '#c8243b'], [112, 130, 4.5, '#c8243b'],
    [66, 196, 6, '#c8243b'], [102, 196, 5, '#e3b65e'], [150, 186, 5.5, '#e3b65e'], [178, 222, 5, '#c8243b'], [46, 226, 5, '#e3b65e'], [124, 222, 6, '#c8243b']];
  $('#orns').innerHTML = ORN.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.3}" fill="#fff" opacity=".55"/>`).join('');
  tree.addEventListener('click', () => {
    const on = tree.classList.toggle('lit');
    tree.setAttribute('aria-pressed', String(on));
    $('#treeHint').textContent = on ? '반짝반짝' : '트리를 눌러봐';
  });

  /* ---------- snow ---------- */
  if (!reduce) {
    const cv = $('#snow');
    const cx = cv.getContext('2d');
    let W = 0, H = 0, running = true;
    const flakes = [];
    const make = (anywhere) => ({
      x: Math.random() * W, y: anywhere ? Math.random() * H : -8,
      r: 0.8 + Math.random() * 2.2, s: 0.3 + Math.random() * 0.8,
      a: Math.random() * 6.28, w: 0.4 + Math.random() * 0.8, o: 0.45 + Math.random() * 0.45,
    });
    function size() {
      const d = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * d; cv.height = H * d;
      cx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.round(Math.min(130, Math.max(40, (W * H) / 12000)));
      while (flakes.length < n) flakes.push(make(true));
      flakes.length = n;
    }
    function frame() {
      cx.clearRect(0, 0, W, H);
      cx.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.s; f.a += 0.01; f.x += Math.sin(f.a) * f.w * 0.5;
        if (f.y > H + 6) Object.assign(f, make(false));
        if (f.x < -6) f.x = W + 6; else if (f.x > W + 6) f.x = -6;
        cx.globalAlpha = f.o;
        cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.283); cx.fill();
      }
      cx.globalAlpha = 1;
      if (running) requestAnimationFrame(frame);
    }
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', () => {
      const was = running;
      running = !document.hidden;
      if (running && !was) requestAnimationFrame(frame);
    });
    size();
    requestAnimationFrame(frame);
  }
})();
