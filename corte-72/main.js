/* Corte 72 · rascunho de landing page */

// Configuração: preencher antes de lançar.
const CONFIG = {
  // Endpoint do formulário (por exemplo Formspree: https://formspree.io/f/xxxxxxx).
  formEndpoint: '',
  // Número de WhatsApp em formato internacional, sem espaços nem "+" (por exemplo 3519XXXXXXXX).
  whatsapp: '',
  whatsappText: 'Olá, tenho casamentos por editar e quero saber mais sobre a Corte 72.'
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Timecode do topo: acompanha a cabeça de leitura da timeline. */
(function timecode() {
  const el = document.querySelector('[data-tc]');
  if (!el) return;
  const target = ((0 * 60 + 21) * 60 + 34) * 25 + 12; // 00:21:34:12 a 25 fps
  const fmt = (frames) => {
    const f = frames % 25;
    const s = Math.floor(frames / 25) % 60;
    const m = Math.floor(frames / 1500) % 60;
    const h = Math.floor(frames / 90000);
    return [h, m, s, f].map((n) => String(n).padStart(2, '0')).join(':');
  };
  if (reduceMotion) { el.textContent = fmt(target); return; }
  const delay = 250;
  const duration = 3600;
  const start = performance.now() + delay;
  function tick(now) {
    const t = Math.min(Math.max((now - start) / duration, 0), 1);
    el.textContent = fmt(Math.round(target * t));
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

/* Calculadora do dinheiro parado. */
(function calculator() {
  const n = document.getElementById('calc-n');
  const v = document.getElementById('calc-v');
  if (!n || !v) return;
  const outN = document.querySelector('[data-out="n"]');
  const outV = document.querySelector('[data-out="v"]');
  const total = document.querySelector('[data-total]');
  const euros = (x) => x.toLocaleString('de-DE') + ' €'; // separador de milhares com ponto
  function fill(input) {
    const p = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty('--p', p + '%');
  }
  function update() {
    const count = Number(n.value);
    const value = Number(v.value);
    outN.textContent = count;
    outV.textContent = euros(value);
    total.textContent = euros(count * value);
    fill(n); fill(v);
  }
  n.addEventListener('input', update);
  v.addEventListener('input', update);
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
      const res = await fetch(CONFIG.formEndpoint, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(formEl)
      });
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

/* Ano no rodapé. */
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
