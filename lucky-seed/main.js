/* Lucky Seed · interações da landing page */
(() => {
  'use strict';
  const doc = document.documentElement;
  doc.classList.remove('no-js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- Hero: vídeo controlado pelo scroll (sequência de fotogramas) ---------- */
  const VARIANTS = {
    // focus: onde está a planta na imagem (0 a 1). Em ecrã largo: zoom, sx (posição da planta no ecrã) e ay (alinhamento vertical).
    semente:  { dir: 'frames/semente/',  count: 97, focus: 0.74, bg: '#070E0A', zoom: 1,    sx: 0.74, ay: 0.5 },
    solo:     { dir: 'frames/solo/',     count: 97, focus: 0.50, bg: '#06120C', zoom: 1.25, sx: 0.70, ay: 0.12 },
    anuncios: { dir: 'frames/anuncios/', count: 97, focus: 0.66, bg: '#070E0B', zoom: 1,    sx: 0.66, ay: 0.5 }
  };
  const hero = $('.hero');
  const header = $('.site-header');
  const canvas = $('.hero-canvas');
  const ctx = canvas.getContext('2d');
  const cache = {};
  let current = 'semente';
  let progress = reduce ? 1 : 0;
  let lastDrawn = -1;
  let rafPending = false;
  let forceNext = false;

  const fromUrl = new URLSearchParams(location.search).get('v');
  if (VARIANTS[fromUrl]) current = fromUrl;

  const pad = (n) => String(n).padStart(3, '0');

  function load(name) {
    if (cache[name]) return;
    const v = VARIANTS[name];
    const frames = cache[name] = new Array(v.count).fill(null);
    // Primeiro o início e o fim, depois do mais grosso para o mais fino
    const order = [0, v.count - 1];
    for (let step = 32; step >= 1; step >>= 1) {
      for (let i = 0; i < v.count; i += step) if (!order.includes(i)) order.push(i);
    }
    if (reduce) order.unshift(v.count - 1);
    let inFlight = 0;
    let next = 0;
    const pump = () => {
      while (inFlight < 6 && next < order.length) {
        const k = order[next++];
        const img = new Image();
        img.decoding = 'async';
        inFlight++;
        img.onload = () => { frames[k] = img; inFlight--; if (name === current) requestDraw(true); pump(); };
        img.onerror = () => { inFlight--; pump(); };
        img.src = v.dir + pad(k + 1) + '.webp';
      }
    };
    pump();
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    requestDraw(true);
  }

  const frameIndex = () => {
    const n = VARIANTS[current].count;
    return Math.min(n - 1, Math.max(0, Math.round(progress * (n - 1))));
  };

  function nearest(frames, i) {
    if (frames[i]) return frames[i];
    for (let d = 1; d < frames.length; d++) {
      if (frames[i - d]) return frames[i - d];
      if (frames[i + d]) return frames[i + d];
    }
    return null;
  }

  function draw(force) {
    const frames = cache[current];
    if (!frames) return;
    const i = frameIndex();
    if (!force && i === lastDrawn) return;
    const img = nearest(frames, i);
    if (!img) return;
    lastDrawn = img === frames[i] ? i : -1;

    const v = VARIANTS[current];
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const portrait = W / H < 1;

    ctx.fillStyle = v.bg;
    ctx.fillRect(0, 0, W, H);

    // Desktop: cobre o ecrã. Telemóvel: a imagem ocupa a parte de baixo e o texto fica por cima.
    const s = portrait ? Math.max(W / iw, (H * 0.62) / ih) : Math.max(W / iw, H / ih) * v.zoom;
    const dw = iw * s;
    const dh = ih * s;
    const x = Math.min(0, Math.max(W - dw, W * (portrait ? 0.5 : v.sx) - v.focus * dw));
    const y = portrait ? H - dh : (H - dh) * v.ay;
    ctx.drawImage(img, x, y, dw, dh);

    if (portrait) {
      const g = ctx.createLinearGradient(0, y, 0, y + dh * 0.45);
      g.addColorStop(0, v.bg);
      g.addColorStop(1, 'rgba(7,14,10,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, W, dh * 0.45);
    }
  }

  function requestDraw(force) {
    if (force) forceNext = true;
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      const f = forceNext;
      forceNext = false;
      draw(f);
    });
  }

  function onScroll() {
    if (!reduce) {
      const total = hero.offsetHeight - window.innerHeight;
      const top = hero.getBoundingClientRect().top;
      progress = total > 0 ? Math.min(1, Math.max(0, -top / total)) : 1;
    }
    hero.style.setProperty('--p', progress.toFixed(4));
    hero.classList.toggle('show-end', progress > 0.66);
    const max = doc.scrollHeight - window.innerHeight;
    header.style.setProperty('--page', max > 0 ? (window.scrollY / max).toFixed(4) : '0');
    requestDraw(false);
  }

  function setVariant(name) {
    if (!VARIANTS[name]) return;
    current = name;
    $$('.variant-switch button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.variant === name)));
    load(name);
    lastDrawn = -1;
    requestDraw(true);
    const url = new URL(location.href);
    url.searchParams.set('v', name);
    history.replaceState(null, '', url);
  }

  $$('.variant-switch button').forEach((b) => b.addEventListener('click', () => setVariant(b.dataset.variant)));
  setVariant(current);
  resize();
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { resize(); onScroll(); });

  /* ---------- Secções que aparecem ao fazer scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  $$('.reveal').forEach((el) => io.observe(el));

  /* ---------- Criativos em leque (abrem sozinhos no telemóvel) ---------- */
  const fan = $('.fan');
  if (fan) {
    let t;
    new IntersectionObserver(([e]) => {
      clearTimeout(t);
      if (e.isIntersecting) t = setTimeout(() => fan.classList.add('open'), 700);
      else fan.classList.remove('open');
    }, { threshold: 0.6 }).observe(fan);
    fan.addEventListener('click', () => fan.classList.toggle('open'));
  }

  /* ---------- Método Semente ---------- */
  const panel = $('.step-panel');
  const stepBtns = $$('.step');
  const stepTexts = $$('.step-text');
  const stem = $('.stem');
  let step = 0;
  let manual = false;
  let methodVisible = false;

  function setStep(n) {
    step = n;
    panel.dataset.step = String(n);
    stepBtns.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.step) === n)));
    stepTexts.forEach((t) => {
      const on = Number(t.dataset.step) === n;
      t.hidden = !on;
      t.classList.toggle('is-on', on);
    });
    stem.style.strokeDashoffset = String(300 - (n + 1) * 75);
  }
  stepBtns.forEach((b) => b.addEventListener('click', () => { manual = true; setStep(Number(b.dataset.step)); }));
  new IntersectionObserver(([e]) => { methodVisible = e.isIntersecting; }, { threshold: 0.3 }).observe(panel);
  if (!reduce) setInterval(() => { if (!manual && methodVisible) setStep((step + 1) % 4); }, 3800);
  setStep(0);

  /* ---------- Simulador de investimento ---------- */
  const range = $('#orcamento');
  const out = $('.budget-value');
  const recName = $('.budget-rec b');
  const plans = $$('.plan');
  const names = ['Semente', 'Rebento', 'Colheita'];
  function updateBudget() {
    const b = Number(range.value);
    out.textContent = b >= 10000 ? 'Mais de 10 000 €' : b.toLocaleString('pt-PT') + ' €';
    const r = b < 1000 ? 0 : b < 5000 ? 1 : 2;
    recName.textContent = names[r];
    plans.forEach((p, i) => p.classList.toggle('is-rec', i === r));
  }
  range.addEventListener('input', updateBudget);
  updateBudget();

  /* ---------- Formulário (rascunho: ainda não envia) ---------- */
  const form = $('#form');
  const thanks = $('.thanks');
  const err = $('.form-error');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const nome = $('#nome').value.trim();
    const email = $('#email').value.trim();
    if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.hidden = false; return; }
    err.hidden = true;
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
  });
})();
