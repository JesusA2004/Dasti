/**
 * SEO de DASTI: fuente única de títulos, descripciones e imágenes por ruta.
 * - La usa el router (cambia <head> al navegar).
 * - La usa scripts/seo-pages.mjs tras `vite build` para escribir un HTML por
 *   ruta con su <head> correcto (Google, WhatsApp, Facebook, LinkedIn y X leen
 *   esas etiquetas sin ejecutar JavaScript).
 *
 * Reglas: título ≤ 60 caracteres, descripción 120–160, español de México,
 * servicios reales, nada de datos inventados.
 */
export const SITE_URL = 'https://dasti.cloud'
export const SITE_NAME = 'DASTI'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/img/og/og-inicio.jpg`

export interface RouteSEO {
  title: string
  description: string
  /** Ruta canónica (sin dominio) */
  path: string
  ogTitle?: string
  ogDesc?: string
  ogImage?: string
  noindex?: boolean
}

export const seoRoutes = {
  home: {
    path: '/',
    title: 'Soluciones de TI y software para empresas en Cuernavaca | DASTI',
    description:
      'DASTI: soluciones de TI para empresas. Software a medida, desarrollo web, sistemas ERP y punto de venta, correos corporativos, redes WiFi, soporte técnico y automatización en Cuernavaca, Morelos y todo México.',
    ogTitle: 'DASTI | Soluciones de TI y software para empresas',
    ogDesc:
      'Diseñamos, implementamos y administramos la tecnología de tu empresa: software, web, correo, redes, equipos y automatización. Cuernavaca, Morelos y remoto en todo México.',
  },
  servicios: {
    path: '/servicios',
    title: 'Servicios de TI: software, web, redes y soporte | DASTI',
    description:
      'Servicios de tecnología para empresas: desarrollo de software y páginas web, correos con tu dominio, redes y WiFi mesh, soporte técnico, equipos de cómputo, automatización y punto de venta en Morelos.',
    ogImage: `${SITE_URL}/img/og/og-servicios-ti.jpg`,
  },
  proyectos: {
    path: '/proyectos',
    title: 'Proyectos de software y desarrollo web | DASTI',
    description:
      'Sitios web y sistemas hechos por DASTI: CYR Agroquímica, SPP Seguridad Privada, RSA Ingeniería, control de uniformes de SIESA y 16 sistemas propios: ERP, asistencias, activos con QR y NFC, RH y más.',
    ogImage: `${SITE_URL}/img/og/og-proyectos.jpg`,
  },
  sistemas: {
    path: '/sistemas',
    title: 'Sistemas para empresas: ERP, RH, POS e inventarios | DASTI',
    description:
      'Software para empresas hecho en México: ERP para seguridad privada y colegios, control de asistencias, recursos humanos, punto de venta, inventarios, facturación electrónica, flotillas y más.',
    ogImage: `${SITE_URL}/img/og/og-sistemas.jpg`,
  },
  cotizador: {
    path: '/cotizador',
    title: 'Cotizador de software, páginas web y servicios de TI | DASTI',
    description:
      'Calcula en minutos una referencia de precio para tu página web, software a medida, correos corporativos, redes, equipos de cómputo, automatización o soporte técnico.',
  },
  nosotros: {
    path: '/nosotros',
    title: 'Empresa de TI en Cuernavaca, Morelos | Nosotros · DASTI',
    description:
      'DASTI (Desarrollo de Aplicación y Soluciones en TI) es una empresa de Cuernavaca que desarrolla, implementa y administra tecnología para empresas: software, web, correo, redes, equipos y automatización.',
  },
  contacto: {
    path: '/contacto',
    title: 'Contacto: asesoría de TI y software en Cuernavaca | DASTI',
    description:
      'Escríbenos por WhatsApp, correo o formulario. Asesoría en software a medida, páginas web, correos corporativos, redes, soporte técnico y automatización en Morelos y todo México.',
  },
  productos: {
    path: '/productos',
    title: 'Tarjetas NFC y software listo para tu negocio | DASTI',
    description:
      'Productos de DASTI: tarjetas inteligentes NFC con QR para reseñas de Google, WhatsApp y menú digital, y sistemas listos como control de asistencia, RH y control escolar.',
  },
  nfc: {
    path: '/productos/tarjetas-nfc',
    title: 'Tarjetas NFC para negocios: reseñas Google y WhatsApp | DASTI',
    description:
      'Tarjetas inteligentes NFC + QR con soporte de madera para reseñas de Google, WhatsApp, Instagram y menú digital. Desde $449 con IVA incluido. Envíos a todo México.',
    ogImage: `${SITE_URL}/img/og/og-tarjetas-nfc.jpg`,
  },
  pagos: {
    path: '/metodos-de-pago',
    title: 'Formas de pago y facturación CFDI | DASTI',
    description:
      'Paga en línea con tarjeta, con terminal en Morelos, por transferencia a todo México o en efectivo en Morelos. Emitimos factura (CFDI) o ticket de compra.',
  },
  alianzas: {
    path: '/alianzas',
    title: 'Alianzas: contabilidad, impresión 3D y eventos | DASTI',
    description:
      'Empresas aliadas de DASTI: consultoría contable y fiscal (Nexora), impresión 3D y grabado láser con envíos a todo México (Krea Lab) y atracciones y decoración para eventos (Mova).',
  },
  tienda: {
    path: '/tienda',
    title: 'Tienda en línea: tarjetas NFC y paquetes | DASTI',
    description:
      'Compra tarjetas NFC y combos para tu negocio con precio final e IVA incluido. Recoge en Jiutepec o Cuernavaca, entrega en Morelos o envío a todo México.',
    ogImage: `${SITE_URL}/img/og/og-tarjetas-nfc.jpg`,
  },
  checkout: { path: '/tienda/checkout', title: 'Finalizar compra | DASTI', description: 'Finaliza tu compra en la tienda DASTI.', noindex: true },
  pedido: { path: '/tienda/pedido', title: 'Estado de tu pedido | DASTI', description: 'Consulta el estado de tu pedido en DASTI.', noindex: true },
  cuenta: { path: '/cuenta', title: 'Mi cuenta | DASTI', description: 'Inicia sesión o crea tu cuenta para seguir tus pedidos de la tienda DASTI.', noindex: true },
  cuentaPedidos: { path: '/cuenta/pedidos', title: 'Mis pedidos | DASTI', description: 'Tus pedidos de la tienda DASTI y su seguimiento.', noindex: true },
  rastreo: { path: '/rastreo', title: 'Rastrea tu pedido | DASTI', description: 'Consulta cómo va tu pedido de la tienda DASTI con tu número de pedido y tu correo.', noindex: true },
  admin: { path: '/admin/tienda', title: 'Panel de la tienda | DASTI', description: 'Panel privado.', noindex: true },
} satisfies Record<string, RouteSEO>

export type SeoKey = keyof typeof seoRoutes

/** SEO de la página de un sistema (/sistemas/<id>). */
export function systemSeo(s: { id: string; seoTitle: string; seoDesc: string; name: string }): RouteSEO {
  const title = `${s.seoTitle} | DASTI`
  return {
    path: `/sistemas/${s.id}`,
    title,
    description: s.seoDesc,
    ogTitle: `${s.name} · Sistema de DASTI`,
    ogImage: `${SITE_URL}/img/og/sistemas/${s.id}.jpg`,
  }
}

/** Completa los campos derivados (canonical absoluto, og por defecto). */
export function resolveSeo(seo: RouteSEO) {
  return {
    ...seo,
    canonical: `${SITE_URL}${seo.path === '/' ? '/' : seo.path}`,
    ogTitle: seo.ogTitle ?? seo.title,
    ogDesc: seo.ogDesc ?? seo.description,
    ogImage: seo.ogImage ?? DEFAULT_OG_IMAGE,
  }
}
