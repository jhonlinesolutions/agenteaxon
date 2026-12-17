import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { BLOG_POSTS, LEGACY_ROUTES } from './routes';
import { allDistFiles, ldOfType, loadPage, readPage } from './helpers';

const routes = LEGACY_ROUTES;

describe('tracking em todas as páginas', () => {
  it.each(routes)('%s carrega GA4, Ads e os dois Pixels', (r) => {
    const html = readPage(r);
    for (const id of ['G-PMMHJSMB95', 'AW-18148907605', '1031313369581014', '1436673954717854']) expect(html).toContain(id);
  });
});

describe('menu', () => {
  it.each(['/', '/blog/', '/sobre/'])('%s tem EUA com bandeira no menu do computador e do celular', (r) => {
    const links = loadPage(r).querySelectorAll('header a[href="/eua/"]');
    expect(links.length).toBe(2);
    for (const a of links) expect(a.querySelector('svg[data-bandeira-eua]')).toBeTruthy();
  });
});

describe('novidade EUA no blog', () => {
  it.each(['/blog/', ...BLOG_POSTS])('%s mostra o selo com bandeira antes do h1', (r) => {
    const a = loadPage(r).querySelector('[data-novidade]');
    expect(a?.getAttribute('href')).toBe('/eua/');
    expect(a!.querySelector('svg[data-bandeira-eua]')).toBeTruthy();
    const html = readPage(r);
    expect(html.indexOf('data-novidade')).toBeLessThan(html.indexOf('<h1'));
  });
});

describe('rodapé', () => {
  it.each(routes)('%s tem crédito da JH e CNPJ da matriz', (r) => {
    const footer = loadPage(r).querySelector('footer')?.toString() ?? '';
    expect(footer).toContain('href="https://jhonlinesolutions.com.br"');
    expect(footer).toContain('tecnologia que move o seu negócio adiante');
    expect(footer).toContain('48.194.871/0001-10');
  });
});

describe('JSON-LD', () => {
  it.each(routes)('%s tem Organization válido', (r) => {
    expect(ldOfType(loadPage(r), 'Organization').length).toBeGreaterThan(0);
  });
});

describe('robustez de movimento', () => {
  it.each(routes)('%s não esconde conteúdo no HTML estático', (r) => {
    expect(loadPage(r).querySelectorAll('.is-hidden').length).toBe(0);
  });

  it('CSS respeita prefers-reduced-motion e evita rolagem horizontal', () => {
    const css = allDistFiles('.css').map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(css).toContain('prefers-reduced-motion');
    expect(css).toMatch(/overflow-x:\s*clip/);
  });
});

describe('performance', () => {
  it('pré-carrega as fontes do título e do texto', () => {
    const preloads = loadPage('/').querySelectorAll('link[rel="preload"][as="font"]');
    expect(preloads.length).toBeGreaterThanOrEqual(2);
  });

  it('scripts de tracking não são carregados de forma bloqueante no HTML', () => {
    const page = loadPage('/');
    expect(page.querySelector('script[src*="googletagmanager.com"]')).toBeNull();
    expect(readPage('/')).toContain('fbevents.js'); // carregado sob demanda pelo loader
  });
});

describe('WhatsApp', () => {
  it.each(routes)('%s tem botão flutuante com origem', (r) => {
    const a = loadPage(r).querySelector('[data-wa-float]');
    expect(a?.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/5511963765638\?text=/);
    expect(a?.getAttribute('data-wa-origem')).toBeTruthy();
  });
});

describe('mensagens do WhatsApp no site', () => {
  it.each(LEGACY_ROUTES)('%s não expõe o código de origem no texto da mensagem', (r) => {
    for (const a of loadPage(r).querySelectorAll('a[data-wa-origem]')) {
      const text = new URL(a.getAttribute('href')!).searchParams.get('text') ?? '';
      expect(text).not.toContain(`(${a.getAttribute('data-wa-origem')})`);
    }
  });
});
