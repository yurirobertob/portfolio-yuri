// Uso: node tools/gravar-vitrine.mjs [slug ...]  (sem argumento grava todos)
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITES = [
  { slug: 'ppacheco', url: 'https://ppachecoimoveis.com.br' },
  { slug: 'dozeplast', url: 'https://dozeplast.com.br' },
  // GoScout fora: o serviço está em pausa e o site mostra "fora do ar". Voltar quando reabrir.
  { slug: 'rubineiro', url: 'https://rubineiro.com.br' },
];
const SAIDA = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'vitrine');
const TMP = join(SAIDA, '_tmp');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const pedidos = process.argv.slice(2);
const alvo = pedidos.length ? SITES.filter((s) => pedidos.includes(s.slug)) : SITES;

mkdirSync(TMP, { recursive: true });
const browser = await chromium.launch();
for (const { slug, url } of alvo) {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 }, userAgent: UA,
    recordVideo: { dir: TMP, size: { width: 1280, height: 800 } },
  });
  const t0 = Date.now();
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await page.waitForTimeout(4000); // animações de entrada
  const poster = join(TMP, `${slug}.png`);
  await page.screenshot({ path: poster });
  const inicio = ((Date.now() - t0) / 1000).toFixed(2);
  // Rolagem suave até 70% da página, ~7 s.
  const alt = await page.evaluate(() => Math.max(0, document.documentElement.scrollHeight - innerHeight) * 0.7);
  for (let i = 1; i <= 140; i++) { await page.evaluate((y) => scrollTo(0, y), (alt * i) / 140); await page.waitForTimeout(50); }
  await page.waitForTimeout(500);
  await ctx.close();
  const bruto = readdirSync(TMP).find((f) => f.endsWith('.webm'));
  const origem = join(TMP, `${slug}.src.webm`);
  renameSync(join(TMP, bruto), origem);
  const f = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' });
  const esc = 'scale=960:-2';
  f('-ss', inicio, '-t', '8', '-i', origem, '-vf', esc, '-c:v', 'libvpx-vp9', '-crf', '40', '-b:v', '0', '-an', join(SAIDA, `${slug}.webm`));
  f('-ss', inicio, '-t', '8', '-i', origem, '-vf', `${esc},format=yuv420p`, '-c:v', 'libx264', '-crf', '28', '-movflags', '+faststart', '-an', join(SAIDA, `${slug}.mp4`));
  f('-i', poster, '-vf', esc, '-q:v', '4', join(SAIDA, `${slug}.jpg`));
  rmSync(origem);
  for (const e of ['webm', 'mp4', 'jpg']) console.log(slug, e, (statSync(join(SAIDA, `${slug}.${e}`)).size / 1024).toFixed(0), 'KB');
}
await browser.close();
rmSync(TMP, { recursive: true, force: true });
