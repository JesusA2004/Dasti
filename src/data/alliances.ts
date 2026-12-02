import { buildWhatsAppLink } from '@/config/contact'

/**
 * ALIANZAS ESTRATÉGICAS
 * ------------------------------------------------------------------
 * Empresas INDEPENDIENTES con las que DASTI colabora comercialmente.
 * Sus servicios NO forman parte del catálogo de DASTI y se contratan
 * directamente con cada aliado, bajo sus propias condiciones.
 *
 * Para agregar un aliado: añade un objeto a `alliances`. La ruta
 * `/alianzas/<slug>`, su tarjeta en la home y en /alianzas, y su página
 * de detalle se generan automáticamente a partir de estos datos.
 */

export interface AllianceService {
  id: string
  name: string
  /** Importe de referencia en MXN. `null` = cotización personalizada. */
  price: number | null
  /** Texto previo al importe, p. ej. "Desde". */
  prefix?: string
  /** Periodicidad, p. ej. "al mes", "por cuatrimestre". */
  unit?: string
  note?: string
  group: string
  featured?: boolean
  /** Servicio anunciado que aún no está disponible. */
  comingSoon?: boolean
}

export interface AllianceTheme {
  /** Fondo principal (azul marino profundo / casi negro). */
  bg: string
  bg2: string
  /** Color de acento principal (dorado). */
  accent: string
  accentLight: string
  accentDeep: string
  text: string
  textMuted: string
  line: string
}

export interface Alliance {
  slug: string
  route: string
  /** Nombre comercial tal como se escribe en la marca (p. ej. NEXORA). */
  name: string
  /** Nombre para usar dentro de frases (p. ej. "Conocer a Nexora"). */
  displayName: string
  /**
   * independent = despacho/empresa externa (servicios bajo su propia responsabilidad).
   * group = empresa del grupo DASTI, con respaldo de DASTI.
   */
  relation: 'independent' | 'group'
  specialty: string
  badge: string
  headline: string
  motto: string
  description: string
  summary: string
  /** Ruta del logotipo oficial en /public. `null` = espacio reservado. */
  logo: string | null
  whatsapp: { number: string; display: string }
  /** Sitio web propio del aliado (cuando exista). La página en dasti.cloud es una presentación breve. */
  website?: string
  /** Redes oficiales del aliado. */
  social?: { facebook?: string; instagram?: string; tiktok?: string }
  /** Sede y cobertura, en una frase corta. */
  coverage?: string
  messages: { general: string; service: (serviceName: string) => string }
  serviceGroups: { id: string; title: string; desc: string }[]
  services: AllianceService[]
  conditions: string[]
  disclaimer: string
  theme: AllianceTheme
  seo: { title: string; description: string; ogTitle: string; ogDesc: string }
}

export const alliances: Alliance[] = [
  {
    slug: 'nexora',
    route: '/alianzas/nexora',
    name: 'NEXORA',
    displayName: 'Nexora',
    relation: 'independent',
    specialty: 'Consultoría Contable & Fiscal',
    badge: 'Aliado estratégico independiente',
    headline: 'Haz crecer tu empresa con respaldo contable y fiscal.',
    motto: 'Tu tranquilidad financiera, nuestro compromiso.',
    description:
      'Soluciones para cumplimiento, contabilidad e impuestos con atención profesional y personalizada.',
    summary:
      'Despacho independiente especializado en contabilidad, cumplimiento REPSE, nóminas y asesoría fiscal para empresas.',
    // Coloca el archivo oficial en public/img/alliances/nexora/ y asigna p. ej. '/img/alliances/nexora/logo.svg'
    logo: null,
    whatsapp: { number: '527774178753', display: '+52 777 417 8753' },
    messages: {
      general:
        'Hola, conocí Nexora a través del sitio web de DASTI y me gustaría recibir información sobre sus servicios contables y fiscales.',
      service: (serviceName: string) =>
        `Hola, conocí Nexora a través del sitio web de DASTI y me interesa recibir una cotización del servicio de ${serviceName}.`,
    },
    serviceGroups: [
      { id: 'repse', title: 'Cumplimiento REPSE', desc: 'Registro, renovación y obligaciones informativas.' },
      { id: 'contabilidad', title: 'Contabilidad', desc: 'Planes mensuales según el tamaño y la complejidad de tu operación.' },
      { id: 'fiscal', title: 'Fiscal y nóminas', desc: 'Declaraciones, asesoría especializada y seguridad social.' },
    ],
    services: [
      {
        id: 'repse-icsoe-sisub',
        name: 'REPSE · ICSOE + SISUB',
        price: 15000,
        prefix: 'Desde',
        unit: 'por cuatrimestre',
        note: 'Incluye la referencia a hasta 1,000 trabajadores, sujeto a evaluación previa.',
        group: 'repse',
        featured: true,
      },
      { id: 'repse-registro', name: 'Registro o renovación REPSE', price: 6500, prefix: 'Desde', group: 'repse' },
      { id: 'contabilidad-basica', name: 'Contabilidad básica', price: 2500, prefix: 'Desde', unit: 'al mes', group: 'contabilidad' },
      { id: 'contabilidad-empresarial', name: 'Contabilidad empresarial', price: 5500, prefix: 'Desde', unit: 'al mes', group: 'contabilidad' },
      { id: 'contabilidad-fiscal-integral', name: 'Contabilidad fiscal integral', price: 9500, prefix: 'Desde', unit: 'al mes', group: 'contabilidad' },
      {
        id: 'declaracion-anual',
        name: 'Declaración anual empresarial',
        price: null,
        note: 'Cotización personalizada según cantidad de declaraciones, movimientos y complejidad del servicio.',
        group: 'fiscal',
      },
      { id: 'asesoria-fiscal', name: 'Asesoría fiscal especializada', price: 1500, prefix: 'Desde', unit: 'por consulta', group: 'fiscal' },
      { id: 'nominas', name: 'Nóminas y seguridad social', price: null, note: 'Cotización personalizada.', group: 'fiscal' },
    ],
    conditions: [
      'Los importes son precios de referencia en MXN más IVA cuando corresponda.',
      'Las tarifas están sujetas a revisión según información, número de registros, movimientos y complejidad del servicio.',
    ],
    disclaimer:
      'Nexora es un despacho independiente y aliado estratégico de DASTI. Los servicios contables y fiscales son prestados directamente por Nexora, bajo sus propias condiciones y responsabilidad.',
    theme: {
      bg: '#070B14',
      bg2: '#0C1322',
      accent: '#C8A45D',
      accentLight: '#E7CD92',
      accentDeep: '#9A7738',
      text: '#F5F1E8',
      textMuted: 'rgba(245, 241, 232, 0.66)',
      line: 'rgba(200, 164, 93, 0.24)',
    },
    seo: {
      title: 'Nexora · Consultoría Contable & Fiscal | Aliado estratégico de DASTI',
      description:
        'Nexora es un despacho independiente de consultoría contable y fiscal, aliado estratégico de DASTI: REPSE, contabilidad, declaraciones, asesoría fiscal y nóminas. Servicios prestados directamente por Nexora.',
      ogTitle: 'Nexora · Consultoría Contable & Fiscal',
      ogDesc:
        'Despacho contable y fiscal independiente, aliado estratégico de DASTI. Contacto directo con Nexora por WhatsApp.',
    },
  },
  {
    slug: 'krea-lab',
    route: '/alianzas/krea-lab',
    name: 'KREA LAB',
    displayName: 'Krea Lab',
    relation: 'group',
    specialty: 'Impresión 3D, grabado láser y personalización',
    badge: 'Empresa aliada con respaldo DASTI',
    headline: 'Lo que imaginas, impreso en 3D o grabado en láser.',
    motto: 'Piezas, prototipos, grabados y artículos personalizados para tu empresa.',
    description:
      'Impresión 3D y grabado láser bajo pedido para empresas y emprendedores: prototipos, piezas, exhibidores, placas y artículos con tu marca. Próximamente, sublimación.',
    summary:
      'Taller de impresión 3D y grabado láser en Morelos con envíos a toda la República. Próximamente, sublimación y más servicios de personalización.',
    logo: null,
    // Contacto a través del WhatsApp de DASTI (empresa del grupo)
    whatsapp: { number: '527778779239', display: '+52 777 877 9239' },
    social: { facebook: 'https://www.facebook.com/profile.php?id=61597009087011' },
    coverage: 'Sede en Morelos · envíos a toda la República',
    messages: {
      general: 'Hola, vi Krea Lab en el sitio de DASTI y me gustaría información sobre impresión 3D y grabado láser.',
      service: (serviceName: string) => `Hola, vi Krea Lab en el sitio de DASTI y me interesa cotizar: ${serviceName}.`,
    },
    serviceGroups: [
      { id: 'impresion-3d', title: 'Impresión 3D', desc: 'Piezas y objetos fabricados capa por capa a partir de un modelo digital.' },
      { id: 'grabado-laser', title: 'Grabado láser', desc: 'Tu logotipo o diseño grabado con precisión en madera y otros materiales.' },
      { id: 'personalizacion', title: 'Personalización', desc: 'Artículos con tu marca para regalar, exhibir o vender.' },
    ],
    services: [
      {
        id: 'impresion-bajo-pedido',
        name: 'Impresión 3D bajo pedido',
        price: null,
        note: 'Cotización según tamaño, material, acabado y cantidad. Envíamos tu modelo o lo diseñamos contigo.',
        group: 'impresion-3d',
        featured: true,
      },
      { id: 'prototipos', name: 'Prototipos y piezas funcionales', price: null, note: 'Para probar una idea antes de producirla.', group: 'impresion-3d' },
      {
        id: 'grabado-laser',
        name: 'Grabado láser personalizado',
        price: null,
        note: 'Logotipos, nombres y diseños grabados. Cotización según material, tamaño y cantidad.',
        group: 'grabado-laser',
        featured: true,
      },
      { id: 'placas-senaletica', name: 'Placas, letreros y señalética', price: null, note: 'Para tu negocio, oficina o eventos.', group: 'grabado-laser' },
      { id: 'articulos-marca', name: 'Artículos personalizados con tu marca', price: null, note: 'Exhibidores, llaveros, figuras y detalles para clientes.', group: 'personalizacion' },
      { id: 'sublimacion', name: 'Sublimación', price: null, note: 'Muy pronto.', group: 'personalizacion', comingSoon: true },
    ],
    conditions: [
      'Cada trabajo se cotiza según el modelo, el material, el acabado y la cantidad.',
      'Envíos a toda la República; el costo se confirma al cotizar.',
    ],
    disclaimer: 'Krea Lab es una empresa aliada que forma parte del grupo DASTI y cuenta con su respaldo.',
    theme: {
      bg: '#FFF1E6',
      bg2: '#FFE4CF',
      accent: '#E0661B',
      accentLight: '#F59A5B',
      accentDeep: '#B54C0E',
      text: '#0F1B33',
      textMuted: '#46536A',
      line: 'rgba(224, 102, 27, 0.22)',
    },
    seo: {
      title: 'Krea Lab · Impresión 3D y grabado láser en Morelos | DASTI',
      description:
        'Krea Lab: impresión 3D y grabado láser bajo pedido, prototipos, placas y artículos personalizados para empresas. Sede en Morelos y envíos a toda la República. Próximamente, sublimación.',
      ogTitle: 'Krea Lab · Impresión 3D, grabado láser y personalización',
      ogDesc: 'Impresión 3D y grabado láser bajo pedido en Morelos, con envíos a todo México. Empresa del grupo DASTI.',
    },
  },
]

/**
 * Alianzas anunciadas que aún no tienen página propia (se muestran como
 * «Próximamente» en /alianzas). Cuando tengan nombre y servicios, se pasan a
 * `alliances`.
 */
export interface UpcomingAlliance {
  id: string
  /** Nombre comercial; `null` mientras se define. */
  name: string | null
  specialty: string
  summary: string
  relation: 'independent' | 'group'
}

export const upcomingAlliances: UpcomingAlliance[] = [
  {
    id: 'eventos',
    name: null,
    specialty: 'Eventos para empresas',
    summary: 'Una nueva empresa del grupo DASTI dedicada a eventos. Muy pronto te contamos más.',
    relation: 'group',
  },
]

export function getAlliance(slug: string): Alliance | undefined {
  return alliances.find((a) => a.slug === slug)
}

/** WhatsApp del aliado (nunca el de DASTI). */
export function allianceWhatsAppUrl(alliance: Alliance, serviceName?: string): string {
  const message = serviceName ? alliance.messages.service(serviceName) : alliance.messages.general
  return buildWhatsAppLink(alliance.whatsapp.number, message)
}
