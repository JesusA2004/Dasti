/**
 * Post-build SEO: escribe dist/<ruta>/index.html con el <head> correcto de
 * cada página (título, descripción, canonical, Open Graph, Twitter) y
 * regenera dist/sitemap.xml.
 *
 * Por qué: WhatsApp, Facebook, LinkedIn y X NO ejecutan JavaScript; leen el
 * HTML tal como lo entrega el servidor. Sin esto, todas las rutas mostrarían
 * la vista previa de la portada. Google también indexa más rápido.
 *
 * Fuente única: src/data/seo.ts (+ el bloque `seo` de src/data/alliances.ts).
 * Uso: se ejecuta solo dentro de `npm run build-only`.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const { seoRoutes, resolveSeo, SITE_URL } = await import('../src/data/seo.ts')

// Aliados: se leen del bloque `seo` de alliances.ts sin ejecutar el módulo
const alliancesSrc = readFileSync(join(root, 'src/data/alliances.ts'), 'utf8')
const allianceRoutes = []
for (const m of alliancesSrc.matchAll(/route: '([^']+)'[\s\S]*?seo: \{([\s\S]*?)\n    \}/g)) {
  const field = (k) => m[2].match(new RegExp(`${k}:\\s*\\n?\\s*'([^']*)'`))?.[1]
  allianceRoutes.push({ path: m[1], title: field('title'), description: field('description'), ogTitle: field('ogTitle'), ogDesc: field('ogDesc') })
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const template = readFileSync(join(dist, 'index.html'), 'utf8')

function setTag(html, re, replacement) {
  if (!re.test(html)) throw new Error(`seo-pages: no se encontró ${re}`)
  return html.replace(re, replacement)
}

function render(seo) {
  const s = resolveSeo(seo)
  let html = template
  html = setTag(html, /<title>[^<]*<\/title>/, `<title>${esc(s.title)}</title>`)
  html = setTag(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(s.description)}" />`)
  html = setTag(html, /<meta name="robots" content="[^"]*" \/>/, `<meta name="robots" content="${s.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}" />`)
  html = setTag(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${s.canonical}" />`)
  html = setTag(html, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${s.canonical}" />`)
  html = setTag(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(s.ogTitle)}" />`)
  html = setTag(html, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(s.ogDesc)}" />`)
  html = setTag(html, /<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${s.ogImage}" />`)
  html = setTag(html, /<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(s.ogTitle)}" />`)
  html = setTag(html, /<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${esc(s.ogDesc)}" />`)
  html = setTag(html, /<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${s.ogImage}" />`)
  return { s, html }
}

const pages = [...Object.values(seoRoutes), ...allianceRoutes].filter((p) => !p.path.includes(':'))
const indexable = []
for (const page of pages) {
  const { s, html } = render(page)
  const file = page.path === '/' ? join(dist, 'index.html') : join(dist, page.path.slice(1), 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
  if (!s.noindex) indexable.push(s)
}

// sitemap.xml
const today = new Date().toISOString().slice(0, 10)
const priority = (p) => (p === '/' ? '1.0' : ['/servicios', '/cotizador', '/contacto'].includes(p) ? '0.9' : '0.7')
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${indexable
  .map((s) => `  <url>\n    <loc>${SITE_URL}${s.path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${priority(s.path)}</priority>\n  </url>`)
  .join('\n')}
</urlset>
`
writeFileSync(join(dist, 'sitemap.xml'), sitemap)
writeFileSync(join(root, 'public/sitemap.xml'), sitemap)
console.log(`seo-pages: ${pages.length} páginas con <head> propio, ${indexable.length} en sitemap.xml`)
