// MVP Plumbing & Heating site behaviour (Reelio motion): quick letter preloader, entrances, header state, menu,
// word-by-word fill, count-ups, and a scroll fallback where CSS scroll timelines are missing. Nothing runs while the page is at rest.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const root = document.documentElement, EASE = 'cubic-bezier(.16,1,.3,1)';
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  let lenis = null;
  if (fine && window.Lenis) { try { lenis = window.__lenis = new Lenis({ lerp: .1 }); } catch (e) {} }
  if (lenis) { const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }

  // preloader (home, first visit of the session): letters step in, the card lifts; hero copy rises as it clears
  const pre = $('#pre'); let first = false;
  try { first = !!pre && !sessionStorage.getItem('mvp-seen'); sessionStorage.setItem('mvp-seen', '1'); } catch (e) {}
  let lead = 0;
  const drop = () => { if (pre && pre.parentNode) pre.parentNode.removeChild(pre); };
  if (first) {
    root.classList.add('first'); lead = 520;
    $$('.word span', pre).forEach((s, i) => { s.style.opacity = 1; s.animate([{ opacity: 0, transform: 'translateX(50px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 60 + i * 80, easing: 'cubic-bezier(.22,1.12,.36,1)', fill: 'backwards' }); });
    const lift = pre.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }], { duration: 800, delay: 480, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' });
    lift.finished.then(drop, drop); setTimeout(drop, 1800);
  } else drop();
  $$('.appear').forEach(el => { el.style.opacity = 1; el.animate([{ opacity: .001, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 1000, delay: lead + (+el.dataset.d || 0), easing: EASE, fill: 'backwards' }); });

  // header: clear over the opening dark card, frosted after it
  const nav = $('#nav'), firstSec = $('main > section'), darkTop = firstSec && (firstSec.id === 'hero' || firstSec.classList.contains('ph'));
  const darks = $$('#feat, #svc, #area, .ft');
  const setBar = () => { const h = nav.offsetHeight, over = darkTop && scrollY <= firstSec.offsetHeight - h, top = over && scrollY < 8;
    const onDark = !top && (over || darks.some(d => { const r = d.getBoundingClientRect(); return r.top <= h * .5 && r.bottom > h * .5; }));
    nav.classList.toggle('bar', !top && !onDark); nav.classList.toggle('ond', onDark); };
  const menuBtn = $('#nav .menu');
  const setMenu = o => { document.body.classList.toggle('mo', o); menuBtn.setAttribute('aria-expanded', o); if (lenis) o ? lenis.stop() : lenis.start(); };
  menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('mo')));
  $$('.sheet a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  // word-by-word fill
  const para = $('#para'); let words = [];
  if (para) { $$('p', para).forEach(p => { p.innerHTML = p.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(''); }); words = $$('span', para); }
  const fill = () => { if (!para) return; const r = para.getBoundingClientRect(), vh = innerHeight;
    const prog = clamp((vh - r.top) / (r.height + vh * .45)); const n = r.bottom < 0 ? 0 : Math.floor(prog * words.length * 1.15 + .0001);
    words.forEach((w, i) => w.classList.toggle('on', i < n)); };

  // count-ups, once in view
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target, to = +el.dataset.to, t0 = performance.now(), D = 1600, from = to > 1000 ? to - 60 : 0;
    const step = t => { const p = Math.min(1, (t - t0) / D); el.textContent = Math.round(from + (to - from) * (1 - (1 - p) ** 4)); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step); }), { threshold: .3 });
  $$('.stat .n[data-to]').forEach(n => io.observe(n));

  // inner-page reveals
  const rise = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; rise.unobserve(e.target);
    e.target.animate([{ opacity: .001, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 900, easing: EASE }); }), { threshold: .12 });
  $$('.lr, .sl, .psteps li, .feed blockquote, .grow, .glead, .qa, .story > *, .plat li, .quotes li').forEach(el => rise.observe(el));

  // gallery: one kind of work at a time; "Show all" opens the rest of that kind
  const gtabs = $$('.gtabs button'), gcats = $$('.gcat');
  if (gtabs.length) { const pickCat = c => { gtabs.forEach(b => b.setAttribute('aria-selected', b.dataset.cat === c)); gcats.forEach(f => f.classList.toggle('off', f.dataset.cat !== c)); };
    gtabs.forEach(b => b.addEventListener('click', () => { pickCat(b.dataset.cat); if (lenis) lenis.resize(); })); pickCat('0');
    $$('.gmore').forEach(b => b.addEventListener('click', () => { b.previousElementSibling.classList.add('all'); if (lenis) lenis.resize(); })); }

  // service-area map: when it scrolls into view the outline draws itself, the covered area lights up, then the towns land one by one
  const amap = $('.amap');
  if (amap) { const pins = $$('.pin', amap), minor = $$('.am-minor', amap), lit = $('.am-lit', amap), trace = $('.am-trace', amap);
    const play = () => { amap.classList.add('on'); const o = { easing: EASE, fill: 'backwards' };
      $$('img', amap).forEach(i => i.animate([{ transform: 'scale(1.08)' }, { transform: 'none' }], { ...o, duration: 2600 }));
      trace.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1500, delay: 150, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' });
      lit.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1200, delay: 1100, easing: 'ease-out', fill: 'backwards' });
      pins.forEach((g, i) => g.animate([{ opacity: 0, transform: 'translateY(-22px)' }, { opacity: 1, transform: 'none' }], { ...o, duration: 650, delay: 2000 + i * 170 }));
      minor.forEach((g, i) => g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 2750 + i * 70, easing: 'ease-out', fill: 'backwards' })); };
    new IntersectionObserver((es, ob) => { if (!es[0].isIntersecting) return; ob.disconnect(); play(); }, { threshold: .45 }).observe(amap);
    const light = (t, on) => { $$('.alist li').forEach(li => li.classList.toggle('hot', on && li.dataset.town === t)); pins.forEach(g => g.classList.toggle('hot', on && g.dataset.town === t)); };
    $$('.alist li').forEach(li => { li.addEventListener('pointerenter', () => light(li.dataset.town, true)); li.addEventListener('pointerleave', () => light('', false)); li.addEventListener('click', () => light(li.dataset.town, true)); }); }

  // fallback for browsers without CSS scroll timelines (same maths as the stylesheet)
  const cssTimelines = CSS.supports('animation-timeline: view()');
  const heroMedia = $('#heroMedia'), wm = $('#wm'), wmText = $('#wmText'), figs = $$('.prow figure img'), stats = $$('.stat');
  const fallback = () => { const y = scrollY, vh = innerHeight;
    if (heroMedia && y < vh * 1.3) heroMedia.style.transform = `translateY(${(clamp(y / 1200) * 240).toFixed(1)}px)`;
    if (wm) { const p = clamp(y / 520); wm.style.transform = `translateY(${(-120 * (1 - p)).toFixed(1)}px)`; wmText.style.opacity = p.toFixed(3); }
    figs.forEach(img => { const r = img.parentElement.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return; img.style.transform = `scale(${(1 + .2 * clamp((r.top - vh * .15) / (vh * .7))).toFixed(4)})`; });
    stats.forEach((s, i) => { const r = s.getBoundingClientRect(); s.style.opacity = clamp((vh - r.top) / (vh * .45) - i * .12).toFixed(3); });
 };

  let queued = false;
  const frame = () => { queued = false; setBar(); fill(); if (!cssTimelines) fallback(); };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); frame();

  // prefetch a page when the pointer or finger reaches its link
  const done = new Set();
  const preF = e => { const a = e.target.closest && e.target.closest('a[href^="/"]'); if (!a || done.has(a.href) || a.href === location.href) return; done.add(a.href);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.appendChild(l); };
  addEventListener('pointerover', preF, { passive: true }); addEventListener('touchstart', preF, { passive: true });
})();
