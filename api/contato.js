// Recebe o formulário do /pt e envia para design@yuriroberto.com via Resend.
// Precisa de RESEND_API_KEY nas variáveis da Vercel e do domínio yuriroberto.com verificado no Resend.
const PARA = 'design@yuriroberto.com';
const DE = 'Site yuriroberto.com <contato@yuriroberto.com>';

const limpar = (v, max) => String(v ?? '').trim().slice(0, max);
const escapar = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function validar(body) {
  const d = {
    nome: limpar(body.nome, 120),
    email: limpar(body.email, 200),
    whatsapp: limpar(body.whatsapp, 40),
    detalhes: limpar(body.detalhes, 5000),
  };
  if (limpar(body.site, 200)) return { spam: true }; // honeypot: campo escondido que humano não preenche
  if (!d.nome || !d.detalhes) return { erro: 'Preencha nome e detalhes.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return { erro: 'E-mail inválido.' };
  return { dados: d };
}

const WHATS = 'https://wa.me/5562981194490?text=';

// Sem JS o navegador posta form-urlencoded: responde com redirecionamento em vez de JSON cru.
function responder(req, res, status, corpo) {
  if (String(req.headers['content-type'] || '').includes('application/json')) return res.status(status).json(corpo);
  if (corpo.ok) return res.redirect(303, '/pt?enviado=1#contato');
  const b = req.body || {};
  const txt = 'Oi Yuri, vim pelo seu portfólio.\nNome: ' + limpar(b.nome, 120) + '\n\n' + limpar(b.detalhes, 1500);
  return res.redirect(303, WHATS + encodeURIComponent(txt));
}

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false, erro: 'Método não permitido.' });
  if (!process.env.RESEND_API_KEY) return responder(req, res, 503, { ok: false, erro: 'Envio por e-mail indisponível.' });

  const v = validar(req.body || {});
  if (v.spam) return responder(req, res, 200, { ok: true });
  if (v.erro) return responder(req, res, 400, { ok: false, erro: v.erro });
  const d = v.dados;

  const html = `<p><b>Nome:</b> ${escapar(d.nome)}<br><b>E-mail:</b> ${escapar(d.email)}<br><b>WhatsApp:</b> ${escapar(d.whatsapp || '-')}</p><p>${escapar(d.detalhes).replace(/\n/g, '<br>')}</p>`;
  const text = `Nome: ${d.nome}\nE-mail: ${d.email}\nWhatsApp: ${d.whatsapp || '-'}\n\n${d.detalhes}`;

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: DE, to: [PARA], reply_to: d.email, subject: `Pedido de proposta: ${d.nome}`, html, text }),
  });
  if (!r.ok) {
    console.error('resend', r.status, await r.text());
    return responder(req, res, 502, { ok: false, erro: 'Falha ao enviar.' });
  }
  return responder(req, res, 200, { ok: true });
}

module.exports = handler;
module.exports.validar = validar;
