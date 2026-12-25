{
  // REDU TOYS: renders works.json into the shelf and grid, routes #work-id to a detail or play overlay.
  // #<id> opens a work (games start playing), #<id>-info opens a game's detail page.
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const dlg = $('dialog.detail'), play = $('.play');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const behavior = () => reduce.matches ? 'auto' : 'smooth';
  let works = [], byId = new Map(), newestId = '';
  let pushed = false;      // the open overlay added a history entry, so closing goes back
  let routing = false;     // closing because the hash changed: do not touch history again
  let returnFocus = null;

  const fmtDate = d => { const [y, m, dd] = d.split('-').map(Number); return `${y}. ${m}. ${dd}.` };
  const chip = c => `<span class="chip" data-cat="${esc(c)}">${esc(c)}</span>`;

  function card(w, big) {
    const isGame = w.type === 'game';
    return `<article class="card" data-id="${esc(w.id)}" data-cat="${esc(w.category)}" tabindex="0" role="button" aria-label="${esc(w.title)} ${isGame ? '플레이하기' : '자세히 보기'}">
      ${w.id === newestId && !big ? '<img class="c-new" src="assets/brand/lb-new-sticker.webp" alt="새로 올라옴">' : ''}
      <div class="thumb"><img src="${esc(w.thumb)}" alt="" loading="lazy"></div>
      <div class="c-body">
        <p class="c-meta">${chip(w.category)}<span>${esc(w.series)} ${esc(w.no)}</span>${w.badge ? `<span class="c-badge">${esc(w.badge)}</span>` : ''}</p>
        <h3>${esc(w.title)}</h3>
        ${big ? `<p class="c-sum">${esc(w.summary)}</p><div class="c-acts"><span class="btn btn-play c-play">지금 플레이</span><a class="c-info" href="#${esc(w.id)}-info">자세히 보기 · 제작 프롬프트</a></div>` : ''}
      </div>
    </article>`;
  }

  function render() {
    const games = works.filter(w => w.type === 'game');
    $('#shelf').innerHTML = games.map(w => card(w, true)).join('') +
      `<div class="card-soon" aria-hidden="true"><img src="assets/brand/redu-side.webp" alt=""><p>다음 장난감 만드는 중</p><span>레두가 새 게임을 조립하고 있어요</span></div>`;
    $('#grid').innerHTML = works.map(w => card(w, false)).join('');
  }

  function filter(cat) {
    let shown = 0;
    $$('#grid .card').forEach(c => { const on = cat === 'ALL' || c.dataset.cat === cat; c.hidden = !on; if (on) shown++ });
    $$('.tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === cat)));
    $('#grid-empty').hidden = shown > 0;
  }

  function mediaHTML(w) {
    let h = '';
    if (w.download) { const d = w.download; h += `<section class="d-dl" aria-labelledby="dl-title">
      <div class="dl-head"><img src="assets/brand/redu-front.webp" alt=""><div><h3 id="dl-title">${esc(d.head || '무료로 받아서 바로 써 보세요')}</h3><p>${esc(d.os)} · 설치 없이 실행 · v${esc(d.version)} · ${esc(d.size)}</p></div></div>
      <a class="btn btn-dl" href="${esc(d.url)}" download="${esc(d.file)}">${esc(d.label)}</a>
      <p class="dl-pc">휴대폰에서는 실행되지 않아요. PC에서 이 페이지를 열어 받아 주세요.</p>
      <ol class="dl-steps"><li>${d.first ? esc(d.first) : `받은 <b>${esc(d.file)}</b> 파일을 더블클릭해요.`}</li><li>파란 창 <b>"Windows의 PC 보호"</b>가 뜨면 <b>추가 정보 → 실행</b>을 눌러요. ${esc(d.what || '개인이 만든 새 프로그램')}이라 처음에 한 번 보이는 안내예요.</li><li>${esc(d.last || '정리할 폴더를 창에 끌어다 놓으면 끝!')}</li></ol>
      <p class="dl-safe">${esc(d.safe || '인터넷 연결 없이 내 PC에서만 동작하고, 파일을 외부로 보내지 않아요. 파일은 지우지 않고 옮기기만 해요.')}</p>
      <details class="dl-sha"><summary>파일 확인값 (SHA-256)</summary><code>${esc(d.sha256)}</code></details>
    </section>` }
    if (w.video) h += `<video src="${esc(w.video)}" controls playsinline preload="metadata" poster="${esc(w.thumb)}"></video>`;
    if (w.videos?.length) h += `<div class="slides-wrap"><div class="slides vids" tabindex="0" aria-label="영상 넘겨 보기">${w.videos.map(v => `<figure><video src="${esc(v.src)}" poster="${esc(v.poster)}" controls playsinline preload="none"></video><figcaption>${esc(v.label)}</figcaption></figure>`).join('')}</div>
      <div class="rail-bar"><button type="button" class="rail-btn" data-step="-1" aria-label="이전 영상"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="rail-track" aria-hidden="true"><span class="rail-thumb"></span></div><button type="button" class="rail-btn" data-step="1" aria-label="다음 영상"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div>`;
    if (w.slides?.length) h += `<div class="slides-wrap"><div class="slides" tabindex="0" aria-label="카드 넘겨 보기">${w.slides.map((s, i) => `<img src="${esc(s)}" alt="${esc(w.title)} ${i + 1}번째 카드" loading="lazy">`).join('')}</div>
      <div class="rail-bar"><button type="button" class="rail-btn" data-step="-1" aria-label="이전 카드"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="rail-track" aria-hidden="true"><span class="rail-thumb"></span></div><button type="button" class="rail-btn" data-step="1" aria-label="다음 카드"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div>`;
    if (w.type === 'game') h += `<img class="d-thumb" src="${esc(w.thumb)}" alt="${esc(w.title)} 게임 화면"><button type="button" class="btn btn-play" data-open="${esc(w.id)}">지금 플레이</button>`;
    if (w.prompt) h += `<section class="d-prompt" aria-labelledby="dp-title"><div class="dp-head"><h3 id="dp-title">${esc(w.prompt.title)}</h3><button type="button" class="dp-copy" data-copy="${esc(w.id)}">프롬프트 복사</button></div>
      ${w.prompt.sections.map(s => `<h4>${esc(s.h)}</h4><p>${esc(s.t)}</p>`).join('')}</section>`;
    return h;
  }

  function showDetail(w) {
    teardownPlay();
    $('.d-meta', dlg).innerHTML = `${chip(w.category)}<span>${esc(w.series)} ${esc(w.no)}</span><span>${esc(fmtDate(w.date))}</span>`;
    $('#d-title').textContent = w.title;
    $('.d-sum', dlg).textContent = w.summary;
    $('.d-media', dlg).innerHTML = mediaHTML(w); requestAnimationFrame(syncAll);
    $('.d-links', dlg).innerHTML = (w.links || []).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('') +
      `<a class="d-ig" href="${esc(w.instagram)}" target="_blank" rel="noopener"><svg class="ig" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle class="ig-dot" cx="17.3" cy="6.7" r="1.2"/></svg>인스타그램에서 보기</a>`;
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  }

  function showPlay(w) {
    if (dlg.open) { dlg.dataset.silent = '1'; dlg.close() }
    if (play.hidden) returnFocus = document.activeElement;
    $('.play-title', play).textContent = w.title;
    $('.pb-tab', play).href = w.play;
    const fr = document.createElement('iframe');
    fr.src = w.play; fr.title = w.title + ' 게임'; fr.allow = 'autoplay; fullscreen';
    fr.addEventListener('load', () => {     // Escape typed inside the game closes it too (same origin)
      try { fr.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape') closePlay() }) } catch { }
    });
    $('.play-stage', play).replaceChildren(fr);
    play.hidden = false; play.classList.add('on');
    for (const el of $$('body > header, body > main, body > footer')) el.inert = true;
    document.documentElement.style.overflow = 'hidden';
    $('.pb-close', play).focus();
  }

  function teardownPlay() {                 // removing the iframe stops the game and its audio
    if (play.hidden) return false;
    $('.play-stage', play).replaceChildren();
    play.hidden = true; play.classList.remove('on');
    for (const el of $$('body > header, body > main, body > footer')) el.inert = false;
    document.documentElement.style.overflow = '';
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { });
    const f = returnFocus; returnFocus = null;
    if (f && document.contains(f)) f.focus({ preventScroll: true });
    return true;
  }

  // leave the overlay's history entry: back if open() pushed one, otherwise just drop the hash
  function leave() {
    if (routing) return;
    if (pushed) { pushed = false; history.back() }
    else if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  function closePlay() { if (teardownPlay()) leave() }

  function resolve(id) {
    if (byId.has(id)) return { w: byId.get(id), info: false };
    const base = id.replace(/-info$/, '');
    if (id.endsWith('-info') && byId.has(base)) return { w: byId.get(base), info: true };
    return null;
  }

  function show(id) {
    const r = resolve(id); if (!r) return false;
    r.w.type === 'game' && !r.info ? showPlay(r.w) : showDetail(r.w);
    return true;
  }

  function open(id) {
    if (!resolve(id)) return false;
    if (location.hash === '#' + id) return show(id);
    // switching between overlays replaces the entry, so one back always returns to the page
    if (pushed) { history.replaceState(null, '', '#' + id); return show(id) }
    pushed = true; location.hash = id;      // adds a history entry; hashchange → route() shows it
    return true;
  }

  function route() {
    const id = location.hash.slice(1);
    if (id && resolve(id)) { show(id); return }
    routing = true;
    if (dlg.open) { dlg.dataset.silent = '1'; dlg.close() }
    teardownPlay();
    routing = false;
    pushed = false;
  }

  // events
  document.addEventListener('click', e => {
    if (e.target.closest('.c-info')) { e.preventDefault(); open(e.target.closest('.c-info').getAttribute('href').slice(1)); return }
    const c = e.target.closest('.card'); if (c) { open(c.dataset.id); return }
    const o = e.target.closest('[data-open]'); if (o) { open(o.dataset.open); return }
    const cat = e.target.closest('.cats button, .tabs button');
    if (cat) { filter(cat.dataset.cat); if (cat.closest('.cats')) $('#toybox').scrollIntoView({ behavior: behavior() }) }
    const step = e.target.closest('.rail-btn');
    if (step) { const r = railOf(step); r.scrollBy({ left: Math.sign(+step.dataset.step) * r.clientWidth * .8, behavior: behavior() }) }
    const tr = e.target.closest('.rail-track');
    if (tr) { const r = railOf(tr), b = tr.getBoundingClientRect(); r.scrollTo({ left: (e.clientX - b.left) / b.width * (r.scrollWidth - r.clientWidth), behavior: behavior() }) }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !play.hidden) { e.preventDefault(); closePlay() }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('card')) { e.preventDefault(); open(e.target.dataset.id) }
    if (dlg.open && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && $('.slides', dlg)) { const r = $('.slides', dlg); r.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * r.clientWidth * .8, behavior: behavior() }) }
  });
  $('.d-close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close() });   // backdrop click
  dlg.addEventListener('click', async e => {
    const b = e.target.closest('.dp-copy'); if (!b) return;
    const p = works.find(w => w.id === b.dataset.copy).prompt;
    const text = [p.title, ...p.sections.map(s => `${s.h}\n${s.t}`)].join('\n\n');
    const fallback = () => {   // older browsers, or when the clipboard permission is refused
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
      b.after(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok;
    };
    let ok; try { await navigator.clipboard.writeText(text); ok = true } catch { ok = fallback() }
    b.textContent = ok ? '복사했어요 ✓' : '복사가 막혔어요. 직접 선택해 주세요';
    setTimeout(() => { b.textContent = '프롬프트 복사' }, 2000);
  });
  // close fires as a task, after route()/showPlay() return, so silent closes are marked on the dialog
  // rails: native scrollbar hidden; a toy-style track and arrows below follow the scroll position
  const railOf = el => el.closest('.rail-bar').previousElementSibling;
  function syncRail(r) {
    const bar = r?.nextElementSibling; if (!bar?.classList.contains('rail-bar')) return;
    const max = r.scrollWidth - r.clientWidth, w = Math.min(1, r.clientWidth / r.scrollWidth), k = max > 0 ? r.scrollLeft / max : 0;
    const th = $('.rail-thumb', bar); th.style.width = (w * 100) + '%'; th.style.left = (k * (1 - w) * 100) + '%';
    const [p, n] = $$('.rail-btn', bar); p.disabled = k < .01; n.disabled = k > .99; bar.hidden = max <= 1;
  }
  const syncAll = () => $$('.intro-rail, .slides').forEach(syncRail);
  const isRail = t => t?.classList && (t.classList.contains('intro-rail') || t.classList.contains('slides'));
  document.addEventListener('scroll', e => { if (isRail(e.target)) syncRail(e.target) }, true);
  document.addEventListener('load', e => { if (e.target.tagName === 'IMG' || e.target.tagName === 'VIDEO') syncRail(e.target.closest('.intro-rail, .slides')) }, true);
  addEventListener('resize', syncAll); addEventListener('load', syncAll); syncAll();

  // one video at a time in a video strip
  dlg.addEventListener('play', e => $$('video', dlg).forEach(v => { if (v !== e.target) v.pause() }), true);
  dlg.addEventListener('close', () => { $('.d-media', dlg).innerHTML = ''; if (dlg.dataset.silent) delete dlg.dataset.silent; else leave() });
  $('.pb-close').addEventListener('click', () => closePlay());
  $('.pb-full').addEventListener('click', async () => { try { await $('.play-stage iframe')?.requestFullscreen() } catch { } });
  addEventListener('hashchange', route);

  // header height drives the anchor offset, so headings never land under the sticky header
  const top = $('.top');
  const pad = () => document.documentElement.style.scrollPaddingTop = Math.ceil(top.getBoundingClientRect().height + 12) + 'px';
  const ro = new ResizeObserver(pad); ro.observe(top); pad();

  // one reveal per section as it scrolls in
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce.matches) {
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target) } }), { rootMargin: '0px 0px -10% 0px' });
    reveals.forEach(r => io.observe(r));
  } else reveals.forEach(r => r.classList.add('in'));

  const ready = fetch('data/works.json').then(r => { if (!r.ok) throw new Error('works.json ' + r.status); return r.json() }).then(list => {
    works = list.slice().sort((a, b) => b.date.localeCompare(a.date));
    byId = new Map(works.map(w => [w.id, w]));
    newestId = works[0]?.id || '';
    render(); filter('ALL'); route();
  }).catch(err => {
    $('#grid').innerHTML = `<p class="empty">작업물 목록을 불러오지 못했어요. 페이지를 새로 고쳐 주세요. (${esc(err.message)})</p>`;
  });

  window.__toys = { ready, open, close: () => { if (dlg.open) dlg.close(); closePlay() }, filter };
}
