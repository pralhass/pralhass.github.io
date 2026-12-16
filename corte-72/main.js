/* Corte 72 · landing page */

// Configuração: preencher antes de lançar.
const CONFIG = {
  // Endpoint do formulário (por exemplo Formspree: https://formspree.io/f/xxxxxxx).
  formEndpoint: '',
  // Número de WhatsApp em formato internacional, sem espaços nem "+" (por exemplo 3519XXXXXXXX).
  whatsapp: '',
  whatsappText: 'Olá, tenho casamentos por editar e quero saber mais sobre a Corte 72.',
  // Fim da oferta de lançamento (hora de Lisboa).
  offerEnd: '2027-03-31T23:59:59+01:00',
  // ID do Meta Pixel (só números). Só carrega depois de a pessoa aceitar os cookies.
  metaPixelId: ''
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
const pad = (n) => String(n).padStart(2, '0');

/* Sala de edição do topo: a cabeça de leitura monta o filme e o relógio conta as 72 horas até à entrega. */
(function suite() {
  const root = document.querySelector('[data-suite]');
  if (!root) return;
  const playhead = root.querySelector('[data-playhead]');
  const clock = root.querySelector('[data-clock]');
  const tc = root.querySelector('[data-tc]');
  const sceneEl = root.querySelector('[data-scene]');
  const monitor = root.querySelector('[data-monitor]');
  const clips = Array.from(root.querySelectorAll('.clip')).map((el) => ({
    el,
    x: parseFloat(el.style.getPropertyValue('--x')),
    w: parseFloat(el.style.getPropertyValue('--w')),
    scene: el.dataset.sceneName || null
  }));
  const scenes = clips.filter((c) => c.scene);
  // Cor do monitor: a cor do degradê por baixo da cabeça de leitura.
  const stops = ['#4FC2C0', '#5CADE8', '#9D8CE6', '#DA81C3', '#FA8682', '#F2A33A'];
  const tintAt = (p) => stops[Math.min(stops.length - 1, Math.floor(p * stops.length))];
  const filmFrames = ((0 * 60 + 21) * 60 + 34) * 25 + 12; // 00:21:34:12 a 25 fps
  const fmtTc = (f) => [Math.floor(f / 90000), Math.floor(f / 1500) % 60, Math.floor(f / 25) % 60, f % 25].map(pad).join(':');
  const fmtClock = (secs) => [Math.floor(secs / 3600), Math.floor(secs / 60) % 60, secs % 60].map(pad).join(':');

  let lastScene = '';
  function render(p) {
    playhead.style.setProperty('--p', p);
    const at = p * 100;
    clips.forEach((c) => c.el.style.setProperty('--k', clamp((at - c.x) / c.w, 0, 1)));
    clock.textContent = fmtClock(Math.round((1 - p) * 72 * 3600));
    tc.textContent = fmtTc(Math.round(filmFrames * p));
    const current = scenes.filter((c) => at >= c.x).pop() || scenes[0];
    if (current.scene !== lastScene) { sceneEl.textContent = current.scene; lastScene = current.scene; }
    monitor.style.setProperty('--tint', tintAt(Math.min(p, 0.999)));
  }

  if (reduceMotion) { render(1); root.classList.add('is-done'); return; }

  // Só anima quando a sala de edição está à vista; fica em "Entregue" uns segundos e repete.
  const DELAY = 400;     // pausa antes de a cabeça de leitura arrancar
  const DURATION = 5200; // das 72 horas até à entrega
  const HOLD = 6000;     // tempo em "Entregue" antes de repetir
  let raf = 0, timers = [], start = null, running = false, holding = false, visible = false;
  const clearAll = () => { cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; };

  function reset() {
    clearAll();
    running = false; holding = false;
    root.classList.remove('is-done');
    render(0);
  }
  function tick(now) {
    if (start === null) start = now + DELAY;
    const p = clamp((now - start) / DURATION, 0, 1);
    render(p);
    if (p < 1) { raf = requestAnimationFrame(tick); return; }
    running = false; holding = true;
    timers.push(setTimeout(() => root.classList.add('is-done'), 250));
    timers.push(setTimeout(() => { reset(); if (visible) play(); }, 250 + HOLD));
  }
  function play() {
    if (running || holding) return;
    clearAll();
    root.classList.remove('is-done');
    running = true; start = null;
    raf = requestAnimationFrame(tick);
  }

  render(0);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        visible = e.isIntersecting;
        if (visible) play();
        else reset(); // saiu do ecrã: volta ao início, para recomeçar quando voltar a aparecer
      });
    }, { threshold: 0.4 }).observe(root);
  } else {
    visible = true; play();
  }
})();

/* Dias que faltam para o fim da oferta. */
(function offerDays() {
  const el = document.querySelector('[data-days]');
  if (!el) return;
  const end = new Date(CONFIG.offerEnd).getTime();
  const days = Math.ceil((end - Date.now()) / 86400000);
  if (days < 0) return;
  el.textContent = days === 0 ? 'Último dia' : days === 1 ? 'Falta 1 dia' : 'Faltam ' + days + ' dias';
  el.hidden = false;
})();

/* Calculadora do dinheiro parado, com a pilha de casamentos. */
(function calculator() {
  const n = document.getElementById('calc-n');
  const v = document.getElementById('calc-v');
  if (!n || !v) return;
  const outN = document.querySelector('[data-out="n"]');
  const outV = document.querySelector('[data-out="v"]');
  const total = document.querySelector('[data-total]');
  const pile = document.querySelector('[data-pile]');
  const max = Number(n.max);
  const cells = [];
  for (let i = 0; i < max; i++) {
    const s = document.createElement('span');
    s.style.backgroundPosition = ((i % 12) / 11) * 100 + '% 0';
    pile.appendChild(s);
    cells.push(s);
  }
  const euros = (x) => x.toLocaleString('de-DE') + ' €'; // separador de milhares com ponto
  function fill(input) {
    input.style.setProperty('--p', ((input.value - input.min) / (input.max - input.min)) * 100 + '%');
  }
  function update() {
    const count = Number(n.value);
    const value = Number(v.value);
    outN.textContent = count;
    outV.textContent = euros(value);
    total.textContent = euros(count * value);
    cells.forEach((c, i) => c.classList.toggle('on', i < count));
    fill(n); fill(v);
  }
  n.addEventListener('input', update);
  v.addEventListener('input', update);
  update();
})();

/* Cabeçalho com fundo depois do topo e barra de progresso da página. */
(function scroll() {
  const header = document.querySelector('[data-header]');
  const bar = document.querySelector('[data-progress]');
  let ticking = false;
  function update() {
    const y = window.scrollY;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    if (header) header.classList.toggle('is-solid', y > 24);
    if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? clamp(y / h, 0, 1) : 0) + ')';
    ticking = false;
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();

/* Botões dos packs escolhem o pack no formulário. */
document.querySelectorAll('[data-pack]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const select = document.getElementById('f-pack');
    if (!select) return;
    const option = Array.from(select.options).find((o) => o.text === btn.dataset.pack);
    if (option) select.value = option.value || option.text;
  });
});

/* WhatsApp: só aparece quando o número estiver configurado. */
(function whatsapp() {
  const link = document.querySelector('[data-wa]');
  if (!link || !CONFIG.whatsapp) return;
  link.href = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(CONFIG.whatsappText);
  link.target = '_blank';
  link.rel = 'noopener';
  link.hidden = false;
  link.addEventListener('click', () => { if (window.fbq) window.fbq('track', 'Contact'); });
})();

/* Formulário. */
(function form() {
  const formEl = document.querySelector('[data-form]');
  if (!formEl) return;
  const status = formEl.querySelector('[data-status]');
  const button = formEl.querySelector('button[type="submit"]');

  formEl.addEventListener('submit', async (event) => {
    event.preventDefault();
    let firstInvalid = null;
    formEl.querySelectorAll('input, select').forEach((field) => {
      const ok = field.checkValidity();
      field.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) {
      status.textContent = 'Falta preencher alguns campos. Revê os campos assinalados.';
      firstInvalid.focus();
      return;
    }
    if (!CONFIG.formEndpoint) {
      status.textContent = 'O formulário ainda não está ligado. Por agora, contacta-nos pelo WhatsApp ou por email.';
      return;
    }
    button.disabled = true;
    status.textContent = 'A enviar o pedido...';
    try {
      const res = await fetch(CONFIG.formEndpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(formEl) });
      if (!res.ok) throw new Error(String(res.status));
      formEl.reset();
      status.textContent = 'Pedido enviado. Respondemos num dia útil.';
      if (window.fbq) window.fbq('track', 'Lead');
    } catch (err) {
      status.textContent = 'O pedido não foi enviado. Tenta outra vez ou fala connosco pelo WhatsApp.';
    } finally {
      button.disabled = false;
    }
  });
})();

/* Cookies: nada de medição antes de a pessoa escolher. O Meta Pixel só carrega com "Aceitar". */
(function cookies() {
  const KEY = 'corte72-cookies';
  const box = document.querySelector('[data-cookies]');
  if (!box) return;
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* sem armazenamento: pergunta outra vez na próxima visita */ } };
  function loadPixel() {
    if (!CONFIG.metaPixelId || window.fbq) return;
    /* eslint-disable */
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    /* eslint-enable */
    window.fbq('init', CONFIG.metaPixelId);
    window.fbq('track', 'PageView');
  }
  function choose(v) {
    save(v);
    box.hidden = true;
    if (v === 'aceite') loadPixel();
  }
  box.querySelector('[data-cookies-accept]').addEventListener('click', () => choose('aceite'));
  box.querySelector('[data-cookies-reject]').addEventListener('click', () => choose('recusado'));
  document.querySelectorAll('[data-cookies-open]').forEach((b) => b.addEventListener('click', () => { box.hidden = false; box.querySelector('[data-cookies-accept]').focus(); }));
  const choice = read();
  if (choice === 'aceite') loadPixel();
  else if (choice !== 'recusado') box.hidden = false;
})();

/* Ano no rodapé. */
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
