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
export const DEFAULT_OG_IMAGE = `${SITE_URL}/img/og/og-dasti.jpg`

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
    title: 'DASTI | Desarrollo de Aplicación y Soluciones en TI',
    description:
      'Software a medida, desarrollo web, correos corporativos, redes y WiFi, soporte técnico, equipos, automatización y sistemas de punto de venta para negocios en Cuernavaca, Morelos y todo México.',
    ogTitle: 'DASTI | Desarrollo de Aplicación y Soluciones en TI',
    ogDesc:
      'Diseñamos, implementamos y administramos la tecnología de tu empresa: software, web, correo, redes, equipos y automatización. Cuernavaca, Morelos y remoto en todo México.',
  },
  servicios: {
    path: '/servicios',
    title: 'Servicios de TI para empresas | DASTI',
    description:
      'Desarrollo de software y sitios web, correos con tu dominio, redes y WiFi mesh, soporte técnico, equipos, automatización y punto de venta para restaurantes, ferreterías y tiendas en Morelos.',
    ogImage: `${SITE_URL}/img/og/og-servicios.jpg`,
  },
  proyectos: {
    path: '/proyectos',
    title: 'Proyectos: sitios web y sistemas a la medida | DASTI',
    description:
      'Proyectos de DASTI: sitios web para CYR Agroquímica, SPP Seguridad Privada y RSA Ingeniería Integral, control de uniformes para SIESA y sistemas propios: ERP, activos con QR y NFC, asistencias, fidelización, RH y más.',
  },
  cotizador: {
    path: '/cotizador',
    title: 'Cotizador de servicios de TI | DASTI',
    description:
      'Calcula una referencia de precio para tu sitio web, software a medida, correos corporativos, redes, equipos de cómputo, automatización o soporte técnico.',
  },
  nosotros: {
    path: '/nosotros',
    title: 'Nosotros: empresa de TI en Cuernavaca | DASTI',
    description:
      'DASTI es una empresa de Morelos que desarrolla, implementa y administra soluciones de TI para empresas: software, web, correo, redes, equipos y automatización.',
  },
  contacto: {
    path: '/contacto',
    title: 'Contacto | DASTI Soluciones en TI, Cuernavaca',
    description:
      'Escríbenos por WhatsApp, correo o formulario. Asesoría en software, sitios web, correos corporativos, redes, soporte técnico y automatización en Morelos y todo México.',
  },
  productos: {
    path: '/productos',
    title: 'Productos tecnológicos | DASTI',
    description:
      'Productos desarrollados por DASTI, como tarjetas inteligentes NFC con código QR para negocios. Compra en línea o cotiza por WhatsApp.',
  },
  nfc: {
    path: '/productos/tarjetas-nfc',
    title: 'Tarjetas NFC para negocios desde $449 | DASTI',
    description:
      'Tarjetas inteligentes NFC + QR con soporte de madera para reseñas de Google, WhatsApp, redes sociales y menú digital. Precios con IVA incluido. Envíos a todo México.',
    ogImage: `${SITE_URL}/img/og/og-nfc.jpg`,
  },
  pagos: {
    path: '/metodos-de-pago',
    title: 'Formas de pago | DASTI',
    description:
      'Compra en línea con tarjeta, terminal en Morelos, transferencia a todo México o efectivo en Morelos. Emitimos factura (CFDI) o ticket de compra.',
  },
  alianzas: {
    path: '/alianzas',
    title: 'Alianzas | DASTI',
    description:
      'Empresas aliadas de DASTI para tu negocio: consultoría contable y fiscal (Nexora), impresión 3D y grabado láser con envíos a todo México (Krea Lab) y atracciones y decoración para eventos (Mova).',
  },
  tienda: {
    path: '/tienda',
    title: 'Tienda en línea: tarjetas NFC y paquetes | DASTI',
    description:
      'Compra tarjetas NFC y combos para tu negocio con precio final e IVA incluido. Recoge en Jiutepec o Cuernavaca, entrega en Morelos o envío a todo México.',
    ogImage: `${SITE_URL}/img/og/og-nfc.jpg`,
  },
  checkout: { path: '/tienda/checkout', title: 'Finalizar compra | DASTI', description: 'Finaliza tu compra en la tienda DASTI.', noindex: true },
  pedido: { path: '/tienda/pedido', title: 'Estado de tu pedido | DASTI', description: 'Consulta el estado de tu pedido en DASTI.', noindex: true },
  cuenta: { path: '/cuenta', title: 'Mi cuenta | DASTI', description: 'Inicia sesión o crea tu cuenta para seguir tus pedidos de la tienda DASTI.', noindex: true },
  cuentaPedidos: { path: '/cuenta/pedidos', title: 'Mis pedidos | DASTI', description: 'Tus pedidos de la tienda DASTI y su seguimiento.', noindex: true },
  rastreo: { path: '/rastreo', title: 'Rastrea tu pedido | DASTI', description: 'Consulta cómo va tu pedido de la tienda DASTI con tu número de pedido y tu correo.', noindex: true },
  admin: { path: '/admin/tienda', title: 'Panel de la tienda | DASTI', description: 'Panel privado.', noindex: true },
} satisfies Record<string, RouteSEO>

export type SeoKey = keyof typeof seoRoutes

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
