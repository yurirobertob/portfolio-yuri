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
