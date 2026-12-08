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

/**
 * Identidad propia del aliado. La página /alianzas/<slug> se pinta con estos
 * colores y tipografías (no con los de DASTI): cada aliado se ve como su marca.
 */
export interface AllianceTheme {
  /** Fondo de página y fondo alterno de bandas. */
  bg: string
  bg2: string
  /** Superficie de tarjetas y paneles. */
  surface: string
  /** Color principal de la marca (titulares, botones). */
  accent: string
  accentLight: string
  accentDeep: string
  /** Colores secundarios de la marca (uno por grupo de servicios). */
  tones: string[]
  text: string
  textMuted: string
  line: string
  /** Texto sobre `accent`. */
  onAccent: string
  /** true = fondo oscuro (Nexora). */
  dark?: boolean
  /** Tipografía de titulares (familia de Google Fonts) y su consulta css2. */
  displayFont: string
  fontQuery: string
}

export interface Alliance {
  slug: string
  route: string
  /** Nombre comercial tal como se escribe en la marca (p. ej. NEXORA). */
  name: string
  /** Nombre para usar dentro de frases (p. ej. "Conocer a Nexora"). */
  displayName: string
  /**
   * Todos son aliados de DASTI. `independent` = despacho que presta servicios
   * bajo su propia responsabilidad profesional (lo decimos en un aviso).
   */
  relation: 'independent' | 'ally'
  specialty: string
  badge: string
  headline: string
  motto: string
  description: string
  summary: string
  /** Ruta del logotipo oficial en /public. `null` = se compone el nombre con su tipografía. */
  logo: string | null
  /** Proporción ancho/alto del logotipo (evita saltos al cargar). */
  logoRatio?: number
  /** El logotipo viene sobre fondo oscuro (se muestra en una banda de ese color). */
  logoOnDark?: boolean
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
      // Despacho contable: blanco y azul marino; el dorado sólo en detalles
      bg: '#FFFFFF',
      bg2: '#F4F6FA',
      surface: '#FFFFFF',
      accent: '#14284B',
      accentLight: '#C8A45D',
      accentDeep: '#0B1A33',
      tones: ['#A9843F', '#A9843F', '#A9843F'],
      text: '#0F1B33',
      textMuted: 'rgba(15, 27, 51, 0.68)',
      line: 'rgba(15, 27, 51, 0.14)',
      onAccent: '#FFFFFF',
      dark: false,
      displayFont: 'Public Sans',
      fontQuery: 'family=Public+Sans:wght@400..700',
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
    relation: 'ally',
    specialty: 'Impresión 3D y grabado láser',
    badge: 'Aliado de DASTI',
    headline: 'Si lo puedes dibujar, lo podemos hacer.',
    motto: 'Piezas impresas en 3D, grabados en láser y detalles con tu marca, hechos en Cuernavaca.',
    description:
      'Mándanos tu modelo o cuéntanos la idea. Te decimos en qué material conviene, cuánto cuesta y cuándo queda.',
    summary:
      'Taller de impresión 3D y grabado láser en Cuernavaca. Hacemos desde una sola pieza hasta pedidos para tu empresa, y enviamos a toda la República.',
    logo: '/img/alliances/krea-lab/logo.webp',
    logoRatio: 940 / 700,
    logoOnDark: true,
    whatsapp: { number: '527778779239', display: '+52 777 877 9239' },
    social: { facebook: 'https://www.facebook.com/profile.php?id=61597009087011' },
    coverage: 'Cuernavaca, Morelos · envíos a toda la República',
    messages: {
      general: 'Hola Krea Lab, los vi en el sitio de DASTI. Quiero cotizar una pieza.',
      service: (serviceName: string) => `Hola Krea Lab, los vi en el sitio de DASTI. Quiero cotizar: ${serviceName}.`,
    },
    serviceGroups: [
      { id: 'impresion-3d', title: 'Impresión 3D', desc: 'Piezas que se construyen capa por capa a partir de un modelo. Sirven para probar una idea, reponer una pieza o fabricar pocas unidades.' },
      { id: 'grabado-laser', title: 'Grabado láser', desc: 'Tu logotipo, un nombre o un diseño marcado con precisión en madera y otros materiales.' },
      { id: 'personalizacion', title: 'Con tu marca', desc: 'Detalles para regalar a clientes, exhibir en tu mostrador o vender.' },
    ],
    services: [
      {
        id: 'impresion-bajo-pedido',
        name: 'Impresión 3D bajo pedido',
        price: null,
        note: 'Nos mandas tu archivo o lo diseñamos contigo. El precio depende del tamaño, el material y cuántas piezas necesitas.',
        group: 'impresion-3d',
        featured: true,
      },
      { id: 'prototipos', name: 'Prototipos y piezas funcionales', price: null, note: 'Para probar una idea antes de mandarla a producir.', group: 'impresion-3d' },
      {
        id: 'grabado-laser',
        name: 'Grabado láser personalizado',
        price: null,
        note: 'Logotipos, nombres y diseños en madera y otros materiales.',
        group: 'grabado-laser',
        featured: true,
      },
      { id: 'placas-senaletica', name: 'Placas, letreros y señalética', price: null, note: 'Para la entrada de tu negocio, tu oficina o un evento.', group: 'grabado-laser' },
      { id: 'articulos-marca', name: 'Artículos con tu marca', price: null, note: 'Exhibidores, llaveros, figuras y detalles para tus clientes.', group: 'personalizacion' },
      { id: 'sublimacion', name: 'Sublimación', price: null, note: 'Tazas, playeras y más. Muy pronto.', group: 'personalizacion', comingSoon: true },
    ],
    conditions: [
      'Cada trabajo se cotiza según el modelo, el material, el acabado y la cantidad.',
      'Enviamos a toda la República; el costo del envío se confirma al cotizar.',
    ],
    disclaimer: 'Krea Lab es aliado de DASTI. Cotiza, fabrica y entrega cada pedido directamente.',
    theme: {
      // Del logotipo: azul marino #111627, verde agua #00DACE / #5CE5DB y crema #FDE8D5
      bg: '#FDF4EC',
      bg2: '#E4F7F4',
      surface: '#FFFFFF',
      accent: '#111627',
      accentLight: '#5CE5DB',
      accentDeep: '#0A0E1A',
      tones: ['#08766F', '#111627', '#0E6470'],
      text: '#111627',
      textMuted: '#4A5268',
      line: 'rgba(17, 22, 39, 0.12)',
      onAccent: '#FDE8D5',
      displayFont: 'Outfit',
      fontQuery: 'family=Outfit:wght@500..800',
    },
    seo: {
      title: 'Krea Lab · Impresión 3D y grabado láser en Cuernavaca | Aliado de DASTI',
      description:
        'Krea Lab: impresión 3D y grabado láser bajo pedido en Cuernavaca, Morelos. Prototipos, piezas, placas y artículos con tu marca, con envíos a toda la República.',
      ogTitle: 'Krea Lab · Impresión 3D y grabado láser',
      ogDesc: 'Impresión 3D y grabado láser bajo pedido en Cuernavaca, con envíos a todo México. Aliado de DASTI.',
    },
  },
  {
    slug: 'mova',
    route: '/alianzas/mova',
    name: 'MOVA',
    displayName: 'Mova',
    relation: 'ally',
    specialty: 'Atracciones y decoración para eventos',
    badge: 'Aliado de DASTI',
    headline: 'Los detalles que hacen la fiesta.',
    motto: 'Palomeras de carrito, máquina de nieves, muebles para aguas frescas, mini golf, arcos y espejos de bienvenida en renta para tus eventos.',
    description:
      'Cuéntanos qué evento estás organizando y te proponemos lo que lo hará diferente. Lo llevamos, lo montamos y al final lo recogemos.',
    summary:
      'Renta de atracciones, antojos y decoración para cumpleaños, bodas, XV años, graduaciones y eventos de empresa.',
    logo: '/img/alliances/mova/logo.webp',
    logoRatio: 1070 / 480,
    // Por ahora el contacto es el WhatsApp de DASTI; cambiar cuando Mova tenga número propio.
    whatsapp: { number: '527778779239', display: '+52 777 877 9239' },
    coverage: 'Eventos en Morelos',
    messages: {
      general: 'Hola Mova, los vi en el sitio de DASTI. Quiero cotizar para un evento.',
      service: (serviceName: string) => `Hola Mova, los vi en el sitio de DASTI. Quiero cotizar: ${serviceName}. Mi evento es el día ___ para ___ invitados.`,
    },
    serviceGroups: [
      { id: 'antojos', title: 'Antojos y bebidas', desc: 'Muebles y máquinas para servir palomitas, nieves, aguas y dulces a tus invitados.' },
      { id: 'diversion', title: 'Diversión', desc: 'Juegos para que chicos y grandes se entretengan durante el evento.' },
      { id: 'decoracion', title: 'Decoración', desc: 'Lo primero que ven tus invitados al llegar y lo que sale en todas las fotos.' },
      { id: 'confort', title: 'Invitados frescos', desc: 'Para que nadie la pase mal con el calor en eventos al aire libre.' },
    ],
    services: [
      { id: 'palomera-carrito', name: 'Palomera de carrito', price: null, note: 'Carrito grande que hace palomitas recién hechas durante tu evento.', group: 'antojos', featured: true },
      { id: 'maquina-nieves', name: 'Máquina de nieves', price: null, note: 'Nieves y raspados al momento, ideal para días de calor.', group: 'antojos' },
      { id: 'muebles-aguas', name: 'Muebles para aguas frescas', price: null, note: 'Para presentar las aguas de tu evento a la vista de todos.', group: 'antojos' },
      { id: 'rueda-dulces', name: 'Rueda de la fortuna para dulces', price: null, note: 'Un exhibidor que gira y llama la atención de los niños (y de los no tan niños).', group: 'antojos' },
      { id: 'mesa-dulces', name: 'Mesa de dulces', price: null, note: 'También la armamos, junto con lo demás.', group: 'antojos' },
      { id: 'mini-golf', name: 'Mini golf', price: null, note: 'Piezas de golf pequeñas para jugar en el jardín o en el salón.', group: 'diversion', featured: true },
      { id: 'juegos', name: 'Otros juegos para eventos', price: null, note: 'Pregúntanos qué tenemos disponible para tu fecha.', group: 'diversion' },
      { id: 'arcos', name: 'Arcos', price: null, note: 'Para la entrada, el pastel o la sesión de fotos.', group: 'decoracion', featured: true },
      { id: 'espejos', name: 'Espejos y cuadros de bienvenida', price: null, note: 'Con el nombre del festejado o el mensaje que quieras.', group: 'decoracion' },
      { id: 'adornos', name: 'Adornos para tu evento', price: null, note: 'Detalles que combinan con el tema de tu fiesta.', group: 'decoracion' },
      { id: 'nebulizacion', name: 'Sistema de riego para refrescar', price: null, note: 'Una brisa fina que mantiene frescos a tus invitados en eventos al aire libre.', group: 'confort', featured: true },
    ],
    conditions: [
      'Cada renta se cotiza según lo que elijas, la fecha, el lugar y la duración del evento.',
      'Te recomendamos apartar con anticipación, sobre todo en temporada de fiestas.',
    ],
    disclaimer: 'Mova es aliado de DASTI. Cotiza, entrega y recoge cada renta directamente.',
    theme: {
      bg: '#FDF1E1',
      bg2: '#FBE3D6',
      surface: '#FFFAF2',
      accent: '#A10E3A',
      accentLight: '#F7C64C',
      accentDeep: '#7A0A2B',
      tones: ['#A10E3A', '#BF4A17', '#C2336D'],
      text: '#3B0F1E',
      textMuted: '#6E4450',
      line: 'rgba(161, 14, 58, 0.16)',
      onAccent: '#FFFFFF',
      displayFont: 'Fraunces',
      fontQuery: 'family=Fraunces:opsz,wght,SOFT,WONK@9..144,500..800,100,1',
    },
    seo: {
      title: 'Mova Eventos · Palomeras, nieves, mini golf y decoración para eventos | Aliado de DASTI',
      description:
        'Mova Eventos: renta de palomeras de carrito, máquina de nieves, muebles para aguas frescas, rueda de dulces, mini golf, arcos, espejos de bienvenida y sistema de riego para refrescar a tus invitados en Morelos.',
      ogTitle: 'Mova Eventos · Atracciones y decoración para eventos',
      ogDesc: 'Palomeras, nieves, mini golf, arcos y espejos de bienvenida en renta para tu evento. Aliado de DASTI.',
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
  relation: 'independent' | 'ally'
}

export const upcomingAlliances: UpcomingAlliance[] = []

export function getAlliance(slug: string): Alliance | undefined {
  return alliances.find((a) => a.slug === slug)
}

/** WhatsApp del aliado (nunca el de DASTI). */
export function allianceWhatsAppUrl(alliance: Alliance, serviceName?: string): string {
  const message = serviceName ? alliance.messages.service(serviceName) : alliance.messages.general
  return buildWhatsAppLink(alliance.whatsapp.number, message)
}
