/**
 * Post-build SEO: escribe dist/<ruta>/index.html para cada página con:
 *  1. Su <head> propio (título, descripción, canonical, Open Graph, Twitter).
 *  2. Datos estructurados (JSON-LD) de esa página: negocio, servicios,
 *     software, producto, preguntas frecuentes y migas.
 *  3. El contenido principal de la página en HTML (título, textos, listas y
 *     enlaces) dentro de #app. Vue lo reemplaza al montar; mientras tanto lo
 *     leen Google, Bing y las vistas previas de WhatsApp, Facebook y LinkedIn,
 *     que no ejecutan JavaScript o lo hacen tarde.
 * Y regenera sitemap.xml (con imagen por página).
 *
 * Fuente única: src/data/*.ts (se cargan con Vite para resolver los alias @/).
 * Uso: se ejecuta solo dentro de `npm run build-only`.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, process.env.OUT_DIR || 'dist')

const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
const load = (p) => vite.ssrLoadModule(p)
const [{ seoRoutes, resolveSeo, systemSeo, SITE_URL }, { serviceCategories }, { dastiSystems, statusLabel }, { projects }, { faqs }, { alliances }, { softwareProducts }, { nfcIndividual, NFC_COMBOS_FROM }, { CONTACT_CONFIG, SOCIAL_LINKS }] =
  await Promise.all([
    load('/src/data/seo.ts'),
    load('/src/data/services.ts'),
    load('/src/data/dastiSystems.ts'),
    load('/src/data/projects.ts'),
    load('/src/data/faq.ts'),
    load('/src/data/alliances.ts'),
    load('/src/data/softwareProducts.ts'),
    load('/src/data/nfc.ts'),
    load('/src/config/contact.ts'),
  ])
await vite.close()

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const ORG = { '@id': `${SITE_URL}/#organization` }
const template = readFileSync(join(dist, 'index.html'), 'utf8')

function setTag(html, re, replacement) {
  if (!re.test(html)) throw new Error(`seo-pages: no se encontró ${re}`)
  return html.replace(re, replacement)
}

/* ───────────────────────── Bloques de contenido ───────────────────────── */
const a = (href, text) => `<a href="${href}">${esc(text)}</a>`
const ul = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`
const NAV = [
  ['/', 'Inicio'],
  ['/servicios', 'Servicios de TI'],
  ['/sistemas', 'Sistemas para empresas'],
  ['/proyectos', 'Proyectos'],
  ['/productos/tarjetas-nfc', 'Tarjetas NFC'],
  ['/tienda', 'Tienda en línea'],
  ['/cotizador', 'Cotizador'],
  ['/nosotros', 'Nosotros'],
  ['/alianzas', 'Alianzas'],
  ['/contacto', 'Contacto'],
]
const nav = `<nav aria-label="Secciones">${ul(NAV.map(([h, t]) => a(h, t)))}</nav>`
const footer = `<footer><p>DASTI · Desarrollo de Aplicación y Soluciones en TI. ${esc(CONTACT_CONFIG.location)}. Atención en Morelos y remota en todo México.</p><p>WhatsApp ${a(`https://wa.me/${CONTACT_CONFIG.whatsappNumber}`, CONTACT_CONFIG.whatsappDisplay)} · ${esc(CONTACT_CONFIG.businessHours)}</p></footer>`

const servicesBlock = (full) =>
  serviceCategories
    .map(
      (c) =>
        `<section><h2>${a(`/servicios#cat-${c.number}`, c.title)}</h2><p>${esc(c.desc)}</p>${ul(
          c.services.map((s) => (full ? `<strong>${esc(s.title)}</strong>: ${esc(s.desc)}` : esc(s.title))),
        )}</section>`,
    )
    .join('')
const systemsBlock = () =>
  ul(dastiSystems.map((s) => `${a(`/sistemas/${s.id}`, s.name)} (${esc(statusLabel[s.status])}): ${esc(s.line)}`))
const projectsBlock = () =>
  projects
    .map(
      (p) =>
        `<section><h2>${esc(p.client)}: ${esc(p.title)}</h2><p>${esc(p.sector)}. ${esc(p.summary)}</p>${ul(p.delivered.map(esc))}${
          p.link ? `<p>${a(p.link, `Visitar ${p.link.replace(/^https?:\/\//, '').replace(/\/$/, '')}`)}</p>` : ''
        }</section>`,
    )
    .join('')

/* ───────────────────────── Datos estructurados ───────────────────────── */
const crumbs = (trail) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [['/', 'Inicio'], ...trail].map(([path, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}` })),
})
const servicesLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Servicios de TI de DASTI',
  itemListElement: serviceCategories
    .flatMap((c) => c.services)
    .map((s, i) => ({ '@type': 'Service', position: i + 1, name: s.title, description: s.desc, serviceType: s.title, provider: ORG, areaServed: 'MX', url: `${SITE_URL}/servicios` })),
})
const softwareLd = (s) => ({
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: s.name,
  description: s.seoDesc,
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web, Android, iOS',
  url: `${SITE_URL}/sistemas/${s.id}`,
  image: `${SITE_URL}/img/og/sistemas/${s.id}.jpg`,
  featureList: s.features.join(', '),
  creator: ORG,
  publisher: ORG,
  inLanguage: 'es-MX',
})
const systemsListLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Sistemas de DASTI para empresas',
  itemListElement: dastiSystems.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/sistemas/${s.id}`, name: s.name })),
})
const businessLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${SITE_URL}/#business`,
  name: 'DASTI · Desarrollo de Aplicación y Soluciones en TI',
  url: SITE_URL,
  image: `${SITE_URL}/img/og/og-inicio.jpg`,
  logo: `${SITE_URL}/img/logo.png`,
  telephone: '+52-777-877-9239',
  email: CONTACT_CONFIG.email,
  priceRange: '$$',
  address: { '@type': 'PostalAddress', addressLocality: 'Cuernavaca', addressRegion: 'Morelos', addressCountry: 'MX' },
  areaServed: ['Cuernavaca', 'Jiutepec', 'Temixco', 'Emiliano Zapata', 'Morelos', 'Ciudad de México', 'Estado de México', 'Puebla', 'México'],
  openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00' },
  sameAs: SOCIAL_LINKS.map((l) => l.href),
  parentOrganization: ORG,
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Soluciones de TI',
    itemListElement: serviceCategories.map((c) => ({
      '@type': 'OfferCatalog',
      name: c.title,
      itemListElement: c.services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, description: s.desc } })),
    })),
  },
})
const faqLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
})
const nfcLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: 'Tarjeta inteligente NFC + QR con soporte de madera',
  description: seoRoutes.nfc.description,
  brand: { '@type': 'Brand', name: 'DASTI' },
  image: `${SITE_URL}/img/og/og-tarjetas-nfc.jpg`,
  url: `${SITE_URL}/productos/tarjetas-nfc`,
  offers: {
    '@type': 'AggregateOffer',
    priceCurrency: 'MXN',
    lowPrice: nfcIndividual.prices.lista,
    highPrice: Math.max(NFC_COMBOS_FROM, nfcIndividual.prices.disenamos),
    availability: 'https://schema.org/InStock',
    seller: ORG,
  },
})

/* ───────────────────────── Páginas ───────────────────────── */
const H = (title, desc) => `<h1>${esc(title)}</h1><p>${esc(desc)}</p>`
const pages = []
const add = (seo, body, ld = [], trail = null) => pages.push({ seo, body, ld: trail ? [...ld, crumbs(trail)] : ld })

add(
  seoRoutes.home,
  `${H('Soluciones de TI y software para empresas en Cuernavaca, Morelos', 'DASTI (Desarrollo de Aplicación y Soluciones en Tecnologías de la Información) diseña, implementa y administra la tecnología de tu empresa: software a medida, desarrollo web, correos corporativos, redes y WiFi, equipos, soporte técnico y automatización, con un solo equipo responsable.')}
<h2>Lo que hacemos</h2>${servicesBlock(false)}
<h2>Sistemas para empresas</h2>${systemsBlock()}
<h2>Proyectos</h2>${ul(projects.map((p) => `${esc(p.client)}: ${esc(p.title)}`))}<p>${a('/proyectos', 'Ver todos los proyectos')}</p>
<h2>Tarjetas NFC para negocios</h2><p>Tarjetas inteligentes NFC con QR para reseñas de Google, WhatsApp y menú digital, desde $${nfcIndividual.prices.lista} MXN. ${a('/productos/tarjetas-nfc', 'Ver tarjetas NFC')}</p>`,
  [businessLd(), servicesLd()],
)
add(seoRoutes.servicios, `${H('Servicios de TI para empresas', seoRoutes.servicios.description)}${servicesBlock(true)}<p>${a('/cotizador', 'Cotizar una solución')}</p>`, [servicesLd()], [['/servicios', 'Servicios']])
add(
  seoRoutes.proyectos,
  `${H('Proyectos de software y desarrollo web de DASTI', 'Sitios web que puedes visitar hoy y sistemas que nuestros clientes usan todos los días.')}${projectsBlock()}<h2>${a('/sistemas', 'Sistemas DASTI')}</h2>${systemsBlock()}`,
  [systemsListLd()],
  [['/proyectos', 'Proyectos']],
)
add(
  seoRoutes.sistemas,
  `${H('Sistemas para empresas, hechos por DASTI', seoRoutes.sistemas.description)}${dastiSystems
    .map((s) => `<section><h2>${a(`/sistemas/${s.id}`, s.name)}</h2><p>${esc(statusLabel[s.status])}. ${esc(s.line)}</p>${ul(s.features.map(esc))}</section>`)
    .join('')}`,
  [systemsListLd()],
  [['/sistemas', 'Sistemas']],
)
for (const s of dastiSystems) {
  const others = dastiSystems.filter((o) => o.id !== s.id).slice(0, 6)
  add(
    systemSeo(s),
    `<h1>${esc(s.name)}</h1><p>${esc(statusLabel[s.status])}. ${esc(s.line)}</p>${s.next ? `<p>${esc(s.next)}</p>` : ''}
<h2>Qué hace</h2>${ul(s.features.map(esc))}
<h2>Para quién es</h2>${ul(s.audience.map(esc))}
<p>Lo instalamos y lo adaptamos a cómo trabaja tu empresa. ${a('/contacto', 'Pedir información')} · ${a('/cotizador', 'Cotizar solución')}</p>
<h2>Otros sistemas de DASTI</h2>${ul(others.map((o) => a(`/sistemas/${o.id}`, o.name)))}`,
    [softwareLd(s)],
    [['/sistemas', 'Sistemas'], [`/sistemas/${s.id}`, s.name]],
  )
}
add(seoRoutes.cotizador, `${H('Cotizador de software, páginas web y servicios de TI', seoRoutes.cotizador.description)}${servicesBlock(false)}`, [], [['/cotizador', 'Cotizador']])
add(
  seoRoutes.nosotros,
  `${H('DASTI: empresa de TI en Cuernavaca, Morelos', seoRoutes.nosotros.description)}<h2>Preguntas frecuentes</h2>${faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}`,
  [faqLd()],
  [['/nosotros', 'Nosotros']],
)
add(seoRoutes.contacto, `${H('Contacto: asesoría de TI y software', seoRoutes.contacto.description)}<p>WhatsApp ${esc(CONTACT_CONFIG.whatsappDisplay)} · ${esc(CONTACT_CONFIG.businessHours)} · ${esc(CONTACT_CONFIG.location)}</p>`, [], [['/contacto', 'Contacto']])
add(
  seoRoutes.productos,
  `${H('Productos de DASTI: tarjetas NFC y software listo', seoRoutes.productos.description)}<h2>${a('/productos/tarjetas-nfc', 'Tarjetas NFC para negocios')}</h2><p>Desde $${nfcIndividual.prices.lista} MXN con IVA incluido.</p><h2>Sistemas listos</h2>${ul(
    softwareProducts.map((p) => `<strong>${esc(p.name)}</strong>: ${esc(p.tagline)}`),
  )}`,
  [],
  [['/productos', 'Productos']],
)
add(seoRoutes.nfc, `${H('Tarjetas NFC para negocios: reseñas de Google, WhatsApp y menú digital', seoRoutes.nfc.description)}<p>${a('/tienda', 'Comprar en la tienda en línea')}</p>`, [nfcLd()], [['/productos', 'Productos'], ['/productos/tarjetas-nfc', 'Tarjetas NFC']])
add(seoRoutes.tienda, `${H('Tienda en línea de DASTI', seoRoutes.tienda.description)}`, [nfcLd()], [['/tienda', 'Tienda']])
add(seoRoutes.pagos, `${H('Formas de pago y facturación', seoRoutes.pagos.description)}`, [], [['/metodos-de-pago', 'Formas de pago']])
add(
  seoRoutes.alianzas,
  `${H('Alianzas de DASTI', seoRoutes.alianzas.description)}${ul(alliances.map((x) => `${a(x.route, x.displayName)}: ${esc(x.specialty)}`))}`,
  [],
  [['/alianzas', 'Alianzas']],
)
for (const x of alliances) {
  add(
    { path: x.route, ...x.seo },
    `<h1>${esc(x.displayName)}: ${esc(x.specialty)}</h1><p>${esc(x.headline)} ${esc(x.description)}</p>${ul(x.services.map((s) => esc(s.name)))}<p>${esc(x.disclaimer)}</p>`,
    [],
    [['/alianzas', 'Alianzas'], [x.route, x.displayName]],
  )
}
// Privadas: sólo su <head> (noindex), sin contenido
for (const k of ['checkout', 'pedido', 'cuenta', 'cuentaPedidos', 'rastreo', 'admin']) add(seoRoutes[k], '')

/* ───────────────────────── Escritura ───────────────────────── */
function render({ seo, body, ld }) {
  const s = resolveSeo(seo)
  let html = template
  html = setTag(html, /<title>[^<]*<\/title>/, `<title>${esc(s.title)}</title>`)
  html = setTag(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(s.description)}" />`)
  html = setTag(html, /<meta name="robots" content="[^"]*" \/>/, `<meta name="robots" content="${s.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'}" />`)
  html = setTag(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${s.canonical}" />`)
  html = setTag(html, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${s.canonical}" />`)
  html = setTag(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(s.ogTitle)}" />`)
  html = setTag(html, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(s.ogDesc)}" />`)
  html = setTag(html, /<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${s.ogImage}" />`)
  html = setTag(html, /<meta property="og:image:alt" content="[^"]*" \/>/, `<meta property="og:image:alt" content="${esc(s.ogTitle)}" />`)
  html = setTag(html, /<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(s.ogTitle)}" />`)
  html = setTag(html, /<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${esc(s.ogDesc)}" />`)
  html = setTag(html, /<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${s.ogImage}" />`)
  if (ld.length) {
    const json = ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n    ')
    html = html.replace('</head>', `    ${json}\n  </head>`)
  }
  if (body) {
    html = setTag(html, /<div id="app"><\/div>/, `<div id="app"><div class="seo-pre"><main>${body}</main>${nav}${footer}</div></div>`)
  }
  return { s, html }
}

const indexable = []
for (const page of pages) {
  const { s, html } = render(page)
  const file = page.seo.path === '/' ? join(dist, 'index.html') : join(dist, page.seo.path.slice(1), 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
  if (!s.noindex) indexable.push(s)
}

// sitemap.xml (con la imagen de cada página)
const today = new Date().toISOString().slice(0, 10)
const priority = (p) =>
  p === '/' ? '1.0' : ['/servicios', '/sistemas', '/proyectos', '/cotizador', '/contacto', '/productos/tarjetas-nfc'].includes(p) ? '0.9' : p.startsWith('/sistemas/') ? '0.8' : '0.7'
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${indexable
  .map(
    (s) =>
      `  <url>\n    <loc>${SITE_URL}${s.path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${s.path === '/' ? 'weekly' : 'monthly'}</changefreq>\n    <priority>${priority(s.path)}</priority>\n    <image:image><image:loc>${s.ogImage}</image:loc></image:image>\n  </url>`,
  )
  .join('\n')}
</urlset>
`
writeFileSync(join(dist, 'sitemap.xml'), sitemap)
writeFileSync(join(root, 'public/sitemap.xml'), sitemap)
console.log(`seo-pages: ${pages.length} páginas con <head> y contenido propio, ${indexable.length} en sitemap.xml`)
