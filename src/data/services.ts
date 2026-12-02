import type { Component } from 'vue'
import { BarChart2, Bot, Code2, GitMerge, Globe, Lightbulb, Mail, Monitor, Network, Printer, ShoppingBag, Store, Ticket, Wifi, Wrench, Zap } from '@lucide/vue'

/**
 * Catálogo de servicios DASTI (contenido comercial existente, sin cambios).
 *
 * Campos visuales:
 * - `layout`  composición de cada categoría en /servicios.
 * - `visual`  diagrama SVG dibujado en código que representa el área
 *             (src/components/services/visuals). Sustituye a las fotos de stock.
 * - `slug`    ancla estable de cada servicio en /servicios (#svc-<slug>).
 * - `quoteId` servicio equivalente en el cotizador (ancla /cotizador#q-<id>).
 * - `comingSoon` servicio anunciado que todavía no se vende (se muestra como
 *             «Próximamente», sin botón de cotizar y fuera de los conteos).
 * (Las fotos de stock por categoría se eliminaron: cada área usa `visual`.)
 */

export type ServiceLayout = 'feature' | 'statement' | 'split' | 'grid' | 'ink'
export type ServiceVisual = 'interface' | 'mail' | 'network' | 'diagnostic' | 'flow' | 'advisory' | 'pos'

export interface ServiceItem {
  icon: Component
  color: string
  slug: string
  quoteId?: string
  title: string
  desc: string
  included: string[]
  idealFor: string[]
  /** Aún no disponible: se anuncia como «Próximamente». */
  comingSoon?: boolean
}

export interface ServiceCategory {
  number: string
  label: string
  layout: ServiceLayout
  visual: ServiceVisual
  title: string
  desc: string
  color: string
  icon: Component
  services: ServiceItem[]
}

export const serviceCategories: ServiceCategory[] = [
  {
    number: '01',
    label: 'Software',
    layout: 'feature',
    visual: 'interface',
    title: 'Desarrollo digital',
    desc: 'Software personalizado y presencia web para empresas que necesitan soluciones propias.',
    color: '#3B82F6',
    icon: Code2,
    services: [
      {
        icon: Code2, color: '#3B82F6',
        slug: 'software-a-medida', quoteId: 'software',
        title: 'Desarrollo de software a medida',
        desc: 'Sistemas propios: control de información, gestión de usuarios, reportes automáticos y paneles administrativos adaptados a tu operación.',
        included: ['Panel administrativo con roles y permisos', 'Módulos de carga y procesamiento de datos', 'Reportes automáticos y exportación', 'Integración con otras herramientas', 'Documentación técnica entregada'],
        idealFor: ['Empresas con procesos operativos propios', 'Equipos que quieren dejar de usar Excel para todo', 'Negocios que manejan información compleja'],
      },
      {
        icon: Globe, color: '#818CF8',
        slug: 'desarrollo-web', quoteId: 'web',
        title: 'Desarrollo web',
        desc: 'Sitios web modernos, responsivos y profesionales que transmiten confianza y facilitan el contacto con clientes.',
        included: ['Diseño responsivo para móvil y escritorio', 'Secciones de servicios, contacto y presentación', 'Formulario de contacto funcional', 'Panel de administración básico', 'Entrega optimizada para velocidad'],
        idealFor: ['Empresas sin presencia web', 'Negocios con sitio desactualizado', 'Profesionales que buscan imagen digital'],
      },
    ],
  },
  {
    number: '02',
    label: 'Correos',
    layout: 'statement',
    visual: 'mail',
    title: 'Comunicación empresarial',
    desc: 'Correo corporativo con dominio propio, seguridad avanzada y gestión continua.',
    color: '#F472B6',
    icon: Mail,
    services: [
      {
        icon: Mail, color: '#F472B6',
        slug: 'correos-corporativos', quoteId: 'email',
        title: 'Correos corporativos administrados',
        desc: 'Correos con tu propio dominio, organizados por área, con seguridad técnica avanzada y administración continua.',
        included: ['Correos con dominio propio (@tuempresa.com)', 'Cuentas organizadas por área o puesto', 'Configuración SPF, DKIM y DMARC', 'Acceso desde cualquier dispositivo', 'Administración y soporte continuo'],
        idealFor: ['Empresas que usan correos gratuitos', 'Negocios que quieren imagen profesional', 'Equipos que necesitan control de cuentas por área'],
      },
    ],
  },
  {
    number: '03',
    label: 'Redes',
    layout: 'split',
    visual: 'network',
    title: 'Infraestructura y conectividad',
    desc: 'Redes estables, seguras y con cobertura total para tu espacio de trabajo.',
    color: '#60A5FA',
    icon: Wifi,
    services: [
      {
        icon: Wifi, color: '#60A5FA',
        slug: 'redes-e-infraestructura', quoteId: 'network',
        title: 'Redes e infraestructura',
        desc: 'Redes empresariales con switches, routers y puntos de acceso para cobertura estable y segura en todo tu espacio.',
        included: ['Diagnóstico de red actual', 'Configuración de equipos de red', 'Segmentación por área o tipo de usuario', 'Documentación de red', 'Soporte posterior'],
        idealFor: ['Oficinas con conectividad inestable', 'Empresas que instalan nuevos espacios', 'Negocios que cambian de sede o amplían'],
      },
      {
        icon: Network, color: '#38BDF8',
        slug: 'sistemas-mesh', quoteId: 'network',
        title: 'Sistemas mesh con roaming',
        desc: 'WiFi de cobertura total con roaming automático. Sin puntos muertos, sin desconexiones al moverse dentro del espacio.',
        included: ['Instalación de puntos de acceso mesh', 'Configuración de roaming automático', 'Red unificada bajo un solo nombre', 'Cobertura en áreas difíciles', 'Puesta en marcha y pruebas'],
        idealFor: ['Empresas con múltiples espacios o plantas', 'Oficinas con zonas sin señal', 'Personal que se mueve frecuentemente'],
      },
    ],
  },
  {
    number: '04',
    label: 'Equipos',
    layout: 'grid',
    visual: 'diagnostic',
    title: 'Equipos y soporte técnico',
    desc: 'Equipos listos para operar, mantenimiento y soporte cuando lo necesitas.',
    color: '#FB923C',
    icon: Monitor,
    services: [
      {
        icon: Wrench, color: '#A78BFA',
        slug: 'soporte-tecnico', quoteId: 'support',
        title: 'Soporte técnico',
        desc: 'Diagnóstico, mantenimiento preventivo, optimización y resolución de fallas en equipos, impresoras y sistemas.',
        included: ['Diagnóstico de hardware y software', 'Mantenimiento preventivo', 'Configuración de equipos y periféricos', 'Optimización de sistema operativo', 'Resolución de fallas'],
        idealFor: ['Equipos con rendimiento bajo', 'Mantenimiento preventivo periódico', 'Configuración de nuevos equipos'],
      },
      {
        icon: Monitor, color: '#FB923C',
        slug: 'actualizacion-de-equipos', quoteId: 'equipment',
        title: 'Actualización y mejora de equipos',
        desc: 'Mejoramos equipos con SSD, RAM y optimización del sistema para extender su vida útil a una fracción del costo de uno nuevo.',
        included: ['Diagnóstico de estado del equipo', 'Cambio de SSD o ampliación de RAM', 'Limpieza interna y mantenimiento', 'Optimización del sistema operativo', 'Entrega lista para operar'],
        idealFor: ['Equipos de 3 a 6 años con rendimiento bajo', 'Presupuesto limitado', 'Equipos que aún pueden aprovecharse'],
      },
      {
        icon: ShoppingBag, color: '#FBBF24',
        slug: 'suministro-de-equipos', quoteId: 'equipment',
        title: 'Venta y suministro de equipos',
        desc: 'Selección, suministro y configuración completa de equipos nuevos según el perfil de uso de cada área.',
        included: ['Selección por perfil de uso', 'Configuración completa desde cero', 'Instalación de software necesario', 'Entrega lista para operar', 'Descuentos por volumen'],
        idealFor: ['Empresas que abren nuevas posiciones', 'Renovación de equipos por área', 'Compras de 2 o más equipos'],
      },
      {
        icon: Printer, color: '#2DD4BF',
        slug: 'impresoras-y-perifericos', quoteId: 'printers',
        title: 'Impresoras y periféricos',
        desc: 'Suministro, instalación y configuración de impresoras y periféricos multimarca en red para toda la empresa.',
        included: ['Cotización multimarca', 'Instalación y configuración básica', 'Configuración en red', 'Soporte y diagnóstico', 'Orientación técnica'],
        idealFor: ['Empresas que necesitan impresoras en red', 'Cambio de equipos de impresión', 'Configuración de periféricos por área'],
      },
    ],
  },
  {
    number: '05',
    label: 'Automatización',
    layout: 'ink',
    visual: 'flow',
    title: 'Automatización e integración',
    desc: 'Flujos automáticos, conexión de plataformas y asistentes digitales.',
    color: '#34D399',
    icon: Zap,
    services: [
      {
        icon: Zap, color: '#34D399',
        slug: 'automatizacion-de-procesos', quoteId: 'automation',
        title: 'Automatización de procesos',
        desc: 'Reducimos tareas repetitivas, generamos reportes automáticos y optimizamos flujos de trabajo internos.',
        included: ['Análisis de proceso actual', 'Diseño e implementación de automatización', 'Reportes y notificaciones automáticas', 'Pruebas y ajustes', 'Documentación entregada'],
        idealFor: ['Procesos manuales que consumen tiempo', 'Equipos con tareas repetitivas', 'Reportes periódicos automáticos'],
      },
      {
        icon: GitMerge, color: '#4ADE80',
        slug: 'integracion-de-sistemas', quoteId: 'automation',
        title: 'Integración de sistemas',
        desc: 'Conectamos plataformas y bases de datos para que la información fluya entre áreas sin trabajo manual.',
        included: ['Análisis de sistemas actuales', 'Conexión vía APIs o bases de datos', 'Automatización de flujos de datos', 'Validación y pruebas', 'Documentación técnica'],
        idealFor: ['Múltiples plataformas desconectadas', 'Información duplicada entre sistemas', 'Consolidación de datos'],
      },
      {
        icon: Bot, color: '#FBBF24',
        slug: 'chatbots', quoteId: 'chatbot',
        title: 'Chatbots y asistentes digitales',
        desc: 'Chatbots para atención inicial, respuestas frecuentes, captación de prospectos y seguimiento automatizado.',
        included: ['Flujos de conversación personalizados', 'Integración con WhatsApp, web u otros canales', 'Captación y registro de datos', 'Integración con sistemas internos', 'Pruebas y ajustes'],
        idealFor: ['Alta demanda de atención inicial', 'Captación automática de leads', 'Canales digitales con tráfico frecuente'],
      },
    ],
  },
  {
    number: '06',
    label: 'Asesoría',
    layout: 'split',
    visual: 'advisory',
    title: 'Asesoramiento y estrategia',
    desc: 'Orientación tecnológica clara para tomar mejores decisiones en TI.',
    color: '#E879F9',
    icon: Lightbulb,
    services: [
      {
        icon: Lightbulb, color: '#E879F9',
        slug: 'asesoria-ti',
        title: 'Asesoramiento en TI',
        desc: 'Orientación para tomar mejores decisiones tecnológicas: qué implementar, cómo estructurar la infraestructura y cómo planificar la inversión.',
        included: ['Diagnóstico de situación tecnológica actual', 'Identificación de necesidades y brechas', 'Propuesta de priorización', 'Orientación sobre proveedores y herramientas', 'Sin compromiso de contratación'],
        idealFor: ['Empresas que no saben por dónde empezar', 'Tecnología desorganizada', 'Directivos que toman decisiones en TI'],
      },
      {
        icon: BarChart2, color: '#2DD4BF',
        slug: 'presencia-digital',
        title: 'Presencia digital y redes sociales',
        desc: 'Estructura de comunicación digital, recursos para redes sociales y herramientas para mejorar la imagen en línea.',
        included: ['Revisión de presencia digital actual', 'Estructura básica de comunicación', 'Recursos y plantillas digitales', 'Orientación sobre plataformas', 'Herramientas de apoyo'],
        idealFor: ['Empresas sin estrategia digital', 'Negocios que quieren mejorar imagen online', 'Equipos que necesitan estructura de comunicación'],
      },
    ],
  },
  {
    number: '07',
    label: 'Punto de venta',
    layout: 'split',
    visual: 'pos',
    title: 'Punto de venta y lealtad',
    desc: 'Sistemas para cobrar, llevar tu inventario y cerrar caja sin cuentas a mano, adaptados al tipo de negocio.',
    color: '#4D7C0F',
    icon: Store,
    services: [
      {
        icon: Store, color: '#4D7C0F',
        slug: 'punto-de-venta', quoteId: 'software',
        title: 'Sistemas de punto de venta',
        desc: 'Un sistema para cobrar en mostrador o en mesa, imprimir el ticket y saber qué tienes en existencia. Lo configuramos según tu giro: comandas y mesas en un restaurante, catálogo con muchos artículos y códigos en una ferretería.',
        included: ['Ventas y cobro con ticket', 'Inventario y existencias', 'Cortes de caja', 'Reportes de ventas', 'Usuarios por rol (cajero, encargado, dueño)', 'Configuración según tu giro'],
        idealFor: ['Restaurantes y cafeterías', 'Ferreterías y tlapalerías', 'Tiendas y abarrotes', 'Papelerías, farmacias y otros negocios de mostrador'],
      },
      {
        icon: Ticket, color: '#65A30D',
        slug: 'programa-lealtad',
        comingSoon: true,
        title: 'Programa de lealtad para tus clientes',
        desc: 'Estamos preparando un programa para que premies a los clientes que regresan: juntan puntos o beneficios con cada compra y los canjean en tu negocio. Está pensado para funcionar junto con tu punto de venta.',
        included: ['Puntos o beneficios por cada compra', 'Recompensas que tú decides', 'Conectado con tu punto de venta'],
        idealFor: ['Negocios con clientes que vuelven seguido', 'Restaurantes, cafeterías y tiendas de barrio', 'Empresas que quieren premiar a sus clientes'],
      },
    ],
  },
]
