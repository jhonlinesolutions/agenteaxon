// Confere as URLs do site num domínio publicado: node scripts/check-urls.mjs https://preview.agenteaxon.pages.dev
import { LEGACY_ROUTES } from '../tests/routes.ts';

const base = process.argv[2];
const st = async (p, redirect = 'manual') => {
  const r = await fetch(base + p, { redirect });
  return `${r.status}${r.headers.get('location') ? ' -> ' + r.headers.get('location') : ''}`;
};
// Logo depois do deploy uma página nova pode levar alguns segundos para sair do 404 na Cloudflare:
// as rotas que falharem são conferidas de novo até 6 vezes, com 10 s de intervalo.
const check = (routes) =>
  Promise.all(routes.map(async (p) => [p, await st(p, 'follow').catch((e) => `erro: ${e.cause?.code ?? e.message}`)]));
let bad = (await check(LEGACY_ROUTES)).filter(([, s]) => s !== '200');
for (let i = 1; bad.length && i <= 6; i++) {
  console.log(`tentativa ${i}/6 em 10 s para`, bad);
  await new Promise((r) => setTimeout(r, 10_000));
  bad = (await check(bad.map(([p]) => p))).filter(([, s]) => s !== '200');
}
console.log(`rotas legadas: ${LEGACY_ROUTES.length - bad.length}/${LEGACY_ROUTES.length} com 200`, bad);
if (bad.length) process.exitCode = 1;
for (const p of ['/sobre', '/sobre/index.html', '/blog/como-calcular-roi-agente-ia-whatsapp', '/nao-existe/', '/sitemap.xml', '/sitemap-index.xml', '/robots.txt', '/llms.txt', '/rss.xml']) {
  console.log(p, '=>', await st(p));
}
