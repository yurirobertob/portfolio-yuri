// Vídeos da vitrine: tocam só quando visíveis e nunca com "reduzir movimento".
(() => {
  const videos = document.querySelectorAll('.cartao video');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((itens) => {
    for (const { target, isIntersecting } of itens) {
      if (isIntersecting) target.play().catch(() => {});
      else target.pause();
    }
  }, { threshold: 0.25 });
  videos.forEach((v) => io.observe(v));
})();

// Menu off-canvas: trava o scroll, fecha com Esc, clique fora ou em link, foco preso dentro.
(() => {
  const botao = document.querySelector('.menu-btn');
  const menu = document.getElementById('menu');
  if (!botao || !menu) return;
  const focaveis = () => [botao, ...menu.querySelectorAll('a')];

  const abrir = (sim) => {
    botao.setAttribute('aria-expanded', String(sim));
    botao.setAttribute('aria-label', sim ? 'Fechar menu' : 'Abrir menu');
    menu.classList.toggle('aberto', sim);
    document.body.style.overflow = sim ? 'hidden' : '';
    document.querySelector('main').inert = sim; // leitor de tela não alcança o conteúdo atrás do menu
    if (sim) menu.querySelector('a').focus();
  };
  const aberto = () => botao.getAttribute('aria-expanded') === 'true';

  botao.addEventListener('click', () => abrir(!aberto()));
  menu.addEventListener('click', (e) => {
    if (e.target === menu || e.target.closest('a')) abrir(false);
  });
  document.addEventListener('keydown', (e) => {
    if (!aberto()) return;
    if (e.key === 'Escape') { abrir(false); botao.focus(); return; }
    if (e.key !== 'Tab') return;
    const f = focaveis();
    const i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
})();

// Formulário: tenta /api/contato (e-mail via Resend). Erro de validação (400) aparece no form;
// qualquer outra falha (503 sem chave, 502, rede, rodando local) cai no WhatsApp com a mensagem pronta.
const WHATS = 'https://wa.me/5562981194490?text=';

function mensagemWhats(d) {
  return `Oi Yuri, vim pelo seu portfólio.\nNome: ${d.nome}\nE-mail: ${d.email}\nWhatsApp: ${d.whatsapp}\n\n${d.detalhes}`;
}

async function enviar(dados) {
  try {
    const r = await fetch('/api/contato', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dados),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ok) return { ok: true };
    if (r.status === 400) return { ok: false, erro: j.erro || 'Confira os campos.' };
  } catch { /* rede: cai no WhatsApp */ }
  const url = WHATS + encodeURIComponent(mensagemWhats(dados));
  // Sem 'noopener' no open: com ele o retorno é sempre null. Pop-up bloqueado (após o await) navega na aba.
  const aba = window.open(url, '_blank');
  if (aba) aba.opener = null; else location.href = url;
  return { ok: true, whats: true };
}

(() => {
  const form = document.querySelector('.form');
  if (!form) return;
  const botao = form.querySelector('.enviar');
  const aviso = form.querySelector('.aviso');
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); // o navegador já validou required/type antes de disparar o submit
    const dados = Object.fromEntries(new FormData(form));
    const texto = botao.textContent;
    botao.disabled = true;
    botao.textContent = 'Enviando…';
    aviso.textContent = '';
    const r = await enviar(dados);
    botao.disabled = false;
    botao.textContent = texto;
    if (!r.ok) { aviso.textContent = r.erro; return; }
    aviso.textContent = r.whats
      ? 'Abri o WhatsApp com a sua mensagem pronta. É só enviar.'
      : 'Recebi seu pedido. Respondo em breve no seu e-mail ou WhatsApp.';
    if (!r.whats) form.reset(); // no fallback mantém o texto, caso a pessoa feche o WhatsApp sem enviar
  });
})();

// ---------- Motion (só com html.anim, que o <head> liga quando não há "reduzir movimento") ----------
(() => {
  if (!document.documentElement.classList.contains('anim')) return;

  // Máquina de escrever: leitor de tela recebe o texto inteiro de uma vez; o visível é digitado.
  function digitar(el, msPorLetra, atrasoMs = 0, aoTerminar) {
    const texto = el.textContent;
    el.textContent = '';
    const sr = Object.assign(document.createElement('span'), { className: 'sr', textContent: texto });
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    const on = document.createElement('span');
    const cursor = Object.assign(document.createElement('span'), { className: 'tw-cursor' });
    const off = Object.assign(document.createElement('span'), { className: 'tw-off', textContent: texto });
    vis.append(on, cursor, off);
    el.append(sr, vis);
    let i = 0;
    setTimeout(function passo() {
      i++;
      on.textContent = texto.slice(0, i);
      off.textContent = texto.slice(i);
      if (i < texto.length) setTimeout(passo, msPorLetra * (/[.,:]/.test(texto[i - 1]) ? 6 : 1));
      else { el.classList.add('tw-fim'); if (aoTerminar) aoTerminar(); }
    }, atrasoMs);
  }

  const h1 = document.querySelector('.hero h1');
  if (h1) digitar(h1, 60, 600);

  const manifesto = document.querySelector('.manifesto p');
  if (manifesto) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      digitar(manifesto, 28, 0, () => setTimeout(() => manifesto.classList.add('brilha'), 400));
    }, { threshold: 0.4 });
    io.observe(manifesto);
  }

  // Revela um por um: quem entra junto na tela ganha atraso escalonado.
  const alvos = document.querySelectorAll('.bloco h2, .bloco .lead, .cartao, .pilares li, .claro-texto > p, .claro-texto > .botao, .numeros li, .auto-titulo, .auto-lista li');
  alvos.forEach((el) => el.classList.add('revela'));
  document.querySelectorAll('.numero[data-alvo]').forEach((el) => { el.textContent = (el.dataset.prefixo || '') + (el.dataset.de || 0) + (el.dataset.sufixo || ''); });
  const ioRevela = new IntersectionObserver((itens) => {
    itens.filter((e) => e.isIntersecting).forEach((e, n) => {
      e.target.style.setProperty('--atraso', `${n * 0.3}s`);
      e.target.classList.add('visivel');
      ioRevela.unobserve(e.target);
      const num = e.target.querySelector('.numero[data-alvo]');
      if (num) setTimeout(() => contar(num), n * 300 + 200);
    });
  }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
  alvos.forEach((el) => ioRevela.observe(el));

  // Contador: vai de data-de (padrão 0) até data-alvo com desaceleração.
  function contar(el) {
    const alvo = +el.dataset.alvo, de = +(el.dataset.de || 0), pre = el.dataset.prefixo || '', suf = el.dataset.sufixo || '';
    const ms = 1800, t0 = performance.now();
    (function quadro(t) {
      const p = Math.min((t - t0) / ms, 1), ease = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + Math.round(de + (alvo - de) * ease).toLocaleString('pt-BR') + suf;
      if (p < 1) requestAnimationFrame(quadro);
    })(t0);
  }
})();
