/**
 * Proyectos reales de DASTI.
 *
 * - Sitios públicos: se muestran con captura (escritorio y celular) y enlace.
 *   Capturas en /public/img/projects/<slug>-1440.webp, -800.webp y -movil.webp.
 * - Sistemas privados (de uso interno del cliente): NUNCA se enlazan ni se
 *   muestran capturas reales; sólo se explica qué resuelven, con una
 *   representación ilustrativa rotulada como tal.
 */
export type ProjectKind = 'web' | 'sistema'

export interface Project {
  slug: string
  client: string
  kind: ProjectKind
  /** Giro y ciudad del cliente, en pocas palabras. */
  sector: string
  title: string
  summary: string
  /** Lo que entregamos, en frases cortas. */
  delivered: string[]
  /** Sitio público (sólo proyectos web). */
  link?: string
  /** Capturas propias del sitio publicado (sólo proyectos web). */
  shots?: { desktop: string; desktopSm: string; mobile: string }
}

const shots = (slug: string) => ({
  desktop: `/img/projects/${slug}-1440.webp`,
  desktopSm: `/img/projects/${slug}-800.webp`,
  mobile: `/img/projects/${slug}-movil.webp`,
})

export const projects: Project[] = [
  {
    slug: 'cyr-agroquimica',
    client: 'CYR Agroquímica',
    kind: 'web',
    sector: 'Productos para el campo · Jiutepec, Morelos',
    title: 'Catálogo en línea con fichas técnicas y hojas de seguridad',
    summary:
      'Un sitio donde los agricultores y distribuidores encuentran cada producto por su línea (biofungicidas, bioestimulantes, coadyuvantes y aminoácidos) y descargan su ficha técnica y su hoja de seguridad.',
    delivered: ['Catálogo por líneas de producto', 'Descarga de fichas técnicas y hojas de seguridad', 'Cuentas de usuario', 'Diseño para celular y computadora'],
    link: 'https://cyr-agroquimica.com/',
    shots: shots('cyr-agroquimica'),
  },
  {
    slug: 'seguridad-privada-spp',
    client: 'SPP Seguridad Privada',
    kind: 'web',
    sector: 'Seguridad privada · Cuernavaca, Morelos',
    title: 'Sitio corporativo para una empresa con más de 20 años',
    summary:
      'Presenta sus servicios de guardias, escoltas, cámaras y cercas eléctricas, su filosofía y su autorización estatal, y lleva a los visitantes a pedir una cotización.',
    delivered: ['Páginas de servicios y filosofía empresarial', 'Solicitud de cotización', 'Posicionamiento en buscadores para Cuernavaca', 'Diseño para celular y computadora'],
    link: 'https://seguridadprivadaspp.com/',
    shots: shots('seguridad-privada-spp'),
  },
  {
    slug: 'rsa-ingenieria',
    client: 'RSA Ingeniería Integral',
    kind: 'web',
    sector: 'Seguridad electrónica',
    title: 'Sitio con servicios, productos y acceso para clientes',
    summary:
      'Explica sus servicios de cámaras, alarmas, GPS, cercas eléctricas y control de acceso, muestra sus productos y permite a sus clientes iniciar sesión.',
    delivered: ['Páginas por servicio con solicitud de cotización', 'Sección de productos', 'Inicio de sesión para clientes', 'Diseño para celular y computadora'],
    link: 'https://rsaingenieria.com/',
    shots: shots('rsa-ingenieria'),
  },
  {
    slug: 'siesa-uniformes',
    client: 'SIESA',
    kind: 'sistema',
    sector: 'Sistema interno',
    title: 'Sistema para controlar los uniformes del personal',
    summary:
      'Un sistema web a la medida para llevar el control de los uniformes: qué prendas y tallas tiene cada colaborador, qué se entregó y cuándo, y cuánto queda en existencia para reponer a tiempo.',
    delivered: ['Uniformes asignados por colaborador', 'Registro de entregas', 'Existencias por prenda y talla', 'Acceso con usuario y contraseña'],
  },
]
