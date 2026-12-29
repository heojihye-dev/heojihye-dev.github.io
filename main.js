{
  const $ = id => document.getElementById(id);
  const li = a => a.map(x => `<li>${x}</li>`).join('');

  // 첫 화면: 실제 기간대로 놓은 타임라인. 왼쪽 13%는 생산관리 10년을 줄여 표시
  const T0 = 2022 * 12 + 6, SPAN = 54, CUT = 13;
  const month = s => { const [y, m] = s.split('.').map(Number); return y * 12 + m - 1; };
  const x = m => CUT + (m - T0) / SPAN * (100 - CUT);
  const box = (a, b) => `left:${x(month(a)).toFixed(2)}%;width:calc(${(x(month(b) + 1) - x(month(a))).toFixed(2)}% - 4px)`;
  const items = PROJECTS.flatMap(p => p.bars.map((b, i) => ({ p, b, i })));
  $('time').innerHTML =
    [2023, 2024, 2025, 2026].map(y => `<i class="tick" style="left:${x(y * 12)}%">${y}</i>`).join('') +
    `<div class="corp old" style="left:0;width:${CUT - 1.5}%">서호전기</div><div class="past" style="width:${CUT - 1.5}%"><strong>생산관리 약 10년</strong>2011.07 ~ 2022.02</div>` +
    JOBS.map(([n, a, b]) => `<div class="corp" style="${box(a, b)}">${n}</div>`).join('') +
    items.map(({ p, b }) => `<a class="bar r${b[3]} ${b[4] || ''}" href="#${p.id}" style="${box(b[1], b[2])}"><span>${b[0]}</span></a>`).join('');
  $('stage').innerHTML = items.map(({ p, i }) => p.cover ? `<img src="img/${p.cover}.webp" alt="">`
    : `<div><strong>${p.parts[i][1]}</strong><span>${p.parts[i][2]}</span></div>`).join('');
  const bars = [...document.querySelectorAll('.bar')], slides = [...$('stage').children];
  const pick = n => {
    [bars, slides].forEach(l => l.forEach((el, k) => el.classList.toggle('on', k === n)));
    const { p, b, i } = items[n];
    $('now').firstElementChild.textContent = p.parts ? p.parts[i][1] : p.title;
    $('now').lastElementChild.textContent = `${p.org}, ${b[1]} ~ ${b[2]}`;
    $('now').href = $('stage').href = '#' + p.id;
  };
  bars.forEach((a, n) => { a.addEventListener('pointerenter', () => pick(n)); a.addEventListener('focus', () => pick(n)); });
  pick(0);
  $('rail').scrollLeft = 9999;

  // 프로젝트 본문
  const slide = ([f, w, h, t, bg], i) => `<figure class="slide${i ? '' : ' on'}" data-k="${i}"><button type="button" style="background:${bg}"><img src="img/${f}" width="${w}" height="${h}" loading="lazy" alt="${t}"></button><figcaption>${t}</figcaption></figure>`;
  const slider = p => `<div class="shots" role="group" aria-label="${p.title} 화면">
    <div class="track" tabindex="0">${p.shots.map(slide).join('')}</div></div>`;
  $('jobs').innerHTML = PROJECTS.map(p => `<article class="job" id="${p.id}"><div class="in">
    <div class="top"><p class="org">${p.org}</p><h3>${p.title}</h3><p class="meta"><span>${p.term}</span>${p.team ? `<span>${p.team}</span>` : ''}</p></div>
    ${p.parts ? `<ul class="parts">${p.parts.map(([d, t, s]) => `<li>${d}<strong>${t}</strong>${s}</li>`).join('')}</ul>` : ''}
    <div class="facts${p.points ? '' : ' two'}"><div><h4>주요 업무</h4><ul>${li(p.work)}</ul></div>
    ${p.points ? `<div><h4>핵심 포인트</h4><ul>${p.points.map(([t, s]) => `<li><strong>${t}</strong><small>${s}</small></li>`).join('')}</ul></div>` : ''}
    <div><h4>기술 스택</h4><ul class="stack">${li(p.stack)}</ul></div></div>
    ${p.flow ? `<ol class="flow" aria-label="데이터 흐름">${li(p.flow)}</ol>` : ''}</div>
    ${p.shots.length ? slider(p) : ''}</article>`).join('');
  $('skillset').innerHTML = SKILLS.map(([t, a]) => `<div><h4>${t}</h4><ul>${li(a)}</ul></div>`).join('');

  // 자동 슬라이드: 끝없이 돌고, 화면에 보일 때만 넘어갑니다.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WAIT = 2400;
  document.querySelectorAll('.shots').forEach(box => {
    const track = box.querySelector('.track'), n = track.children.length;
    // 양옆이 항상 차 있도록 이미지를 복제해 원형으로 잇습니다.
    if (n > 1) for (const kids = [...track.children]; track.children.length < 6 || track.children.length % n;) {
      const c = kids[track.children.length % n].cloneNode(true);
      c.classList.remove('on'); c.setAttribute('aria-hidden', 'true'); track.append(c);
    }
    const list = [...track.children], len = list.length;
    let at = 0, seen = false, rest = 0, gone = 0, downX = null, dragged = false;
    const draw = () => {
      list.forEach((s, i) => {
        let d = ((i - at) % len + len) % len; if (d > len / 2) d -= len;
        s.style.setProperty('--d', Math.max(-2, Math.min(2, d)));
        s.classList.toggle('on', !d); s.classList.toggle('far', Math.abs(d) > 1);
        s.firstElementChild.tabIndex = d ? -1 : 0;
      });
    };
    const go = step => { gone = 0; at = ((at + step) % len + len) % len; draw(); };
    const user = step => { rest = Date.now() + 1500; go(step); };
    new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) box.classList.add('go'); }, { threshold: .3 }).observe(box);
    draw();

    // 가운데 이미지는 마우스를 따라 살짝 기울어집니다.
    if (!calm) track.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = track.getBoundingClientRect();
      track.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 12 + 'deg');
      track.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -9 + 'deg');
    });
    track.addEventListener('pointerleave', () => { track.style.setProperty('--ry', '0deg'); track.style.setProperty('--rx', '0deg'); });
    track.addEventListener('click', e => {
      const s = e.target.closest('.slide'); if (!s || dragged) return;
      if (s.classList.contains('on')) openView(track.children[s.dataset.k].firstElementChild);
      else user(+s.style.getPropertyValue('--d'));
    });
    if (n < 2) return;
    track.addEventListener('pointerdown', e => { downX = e.clientX; dragged = false; });
    addEventListener('pointerup', e => {
      if (downX === null) return;
      const x = e.clientX - downX; downX = null;
      if (Math.abs(x) > 40) { dragged = true; user(x < 0 ? 1 : -1); }
    });
    addEventListener('pointercancel', () => downX = null);
    track.addEventListener('dragstart', e => e.preventDefault());
    track.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); user(k); } });
    if (calm) return;
    setInterval(() => {
      if (!seen || document.hidden || downX !== null || Date.now() < rest || $('view').open) return;
      gone += 100;
      if (gone >= WAIT) go(1);
    }, 100);
  });

  // 스크롤 효과: 내용은 처음부터 보이고, 화면에 들어올 때 한 번만 움직입니다.
  if (!calm) {
    const ease = 'cubic-bezier(.2,.7,.2,1)';
    const rise = (el, i = 0) => el.animate([{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }], { duration: 750, delay: i * 70, easing: ease, fill: 'backwards' });
    const count = el => {
      const text = el.textContent, end = +text.match(/\d+/)[0], t0 = performance.now();
      const step = t => { const k = Math.min(1, (t - t0) / 1000); el.textContent = k < 1 ? text.replace(/\d+/, Math.round(end * (1 - (1 - k) ** 3))) : text; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    const enter = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach(({ target: el }) => {
      enter.unobserve(el);
      if (el.id === 'time') document.querySelectorAll('.past,.bar').forEach((b, i, all) => { const o = i ? all.length - i : 0; b.animate([{ opacity: 0, transform: 'translateX(-46px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: o * 90, easing: ease, fill: 'backwards' }); });
      else if (el.matches('.nums')) { [...el.children].forEach(rise); el.querySelectorAll('dd').forEach(count); }
      else if (el.matches('.flow,.skills,.duo,.parts')) [...el.children].forEach(rise);
      else rise(el);
    }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('#time,.about>*,.nums,.cv>*,.open .in>*,.top,.facts,.flow,.parts,.side>h2,.doc,.duo,#skills>h2,.skills,footer h2').forEach(el => { if (el.getBoundingClientRect().top > innerHeight * .9) enter.observe(el); });
  }

  // 이미지 크게 보기
  const pics = [...document.querySelectorAll('.slide:not([aria-hidden]) button,.row button')], view = $('view');
  let at = 0;
  const show = i => { at = (i + pics.length) % pics.length; const m = pics[at].firstElementChild; $('big').src = m.src; $('big').alt = $('cap').textContent = m.alt; };
  const openView = b => { show(pics.indexOf(b)); view.showModal(); };
  pics.forEach(b => { if (!b.closest('.slide')) b.addEventListener('click', () => openView(b)); });
  $('prev').onclick = () => show(at - 1);
  $('next').onclick = () => show(at + 1);
  $('close').onclick = $('big').onclick = () => view.close();
  view.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });

  $('copy').onclick = async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText('gjwlgp9904@gmail.com'); b.textContent = '복사했습니다'; }
    catch { b.textContent = '주소를 직접 선택해 주세요'; }
    setTimeout(() => b.textContent = '이메일 복사', 2000);
  };
  if (location.hash.length > 1) $(location.hash.slice(1))?.scrollIntoView();
}
