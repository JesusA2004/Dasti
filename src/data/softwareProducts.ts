/**
 * Sistemas listos de DASTI: software ya construido que se instala y se adapta
 * a cada empresa (más rápido y económico que empezar de cero).
 * Se muestran en /productos (SoftwareShowcase.vue). Sin precios publicados:
 * se cotizan según usuarios, sedes y ajustes; se ofrece demostración.
 *
 * Nota legal (asistencia): reforma a la Ley Federal del Trabajo publicada en el
 * DOF el 1 de mayo de 2026. Art. 132, fr. XXXIV: registrar de forma electrónica
 * la jornada de cada trabajador (inicio y fin); obligatorio desde el 1 de enero
 * de 2027. La jornada máxima baja de 48 h (2026) a 40 h (2030) de forma gradual.
 * La STPS emitirá reglas de detalle; no prometer cumplimiento de reglas que aún
 * no se publican.
 */
export interface SoftwareProduct {
  slug: string
  name: string
  /** Frase corta: qué resuelve. */
  tagline: string
  desc: string
  /** Para quién es. */
  forWho: string
  modules: string[]
  /** Aviso destacado (p. ej. la reforma laboral). */
  highlight?: { title: string; text: string }
  /** Pantalla de ejemplo (datos ficticios, rotulados como ejemplo). */
  screen: {
    title: string
    columns: string[]
    rows: string[][]
    /** Índice de columna que se pinta como estado. */
    statusCol?: number
  }
  whatsapp: string
}

export const softwareProducts: SoftwareProduct[] = [
  {
    slug: 'control-de-asistencia',
    name: 'Control de asistencia',
    tagline: 'Entradas, salidas y horas extra registradas sin papel.',
    desc:
      'Tus colaboradores registran su entrada y salida, y tú ves retardos, faltas y horas extra al día. Los reportes salen listos para nómina o para mostrarlos si te los piden.',
    forWho: 'Empresas con personal en oficina, tienda, obra o en varias sucursales.',
    modules: [
      'Registro de entrada y salida desde el celular o un equipo en la entrada',
      'Horarios y turnos por persona o por área',
      'Retardos, faltas, permisos e incapacidades',
      'Horas extra por semana, con aviso cuando se acercan al límite',
      'Reportes por periodo listos para nómina',
      'Historial que se guarda y no se puede alterar a mano',
    ],
    highlight: {
      title: 'Listo para la reforma laboral',
      text:
        'Con la reforma a la Ley Federal del Trabajo, a partir del 1 de enero de 2027 las empresas deben registrar de forma electrónica la hora de entrada y salida de cada trabajador. La jornada máxima, además, baja poco a poco de 48 a 40 horas a la semana. Te ayudamos a tenerlo funcionando antes de esa fecha.',
    },
    screen: {
      title: 'Asistencia de hoy',
      columns: ['Persona', 'Entrada', 'Salida', 'Estado'],
      rows: [
        ['Ana López', '08:57', '—', 'A tiempo'],
        ['Luis Pérez', '09:14', '—', 'Retardo'],
        ['María Gómez', '08:50', '—', 'A tiempo'],
        ['Jorge Ruiz', '—', '—', 'Permiso'],
      ],
      statusCol: 3,
    },
    whatsapp: 'Hola DASTI, me interesa el sistema de control de asistencia. ¿Me pueden dar una demostración?',
  },
  {
    slug: 'control-de-rh',
    name: 'Control de RH',
    tagline: 'Todo lo de tu personal en un solo lugar.',
    desc:
      'Expedientes, contratos, vacaciones y permisos en un sistema en lugar de carpetas y hojas de cálculo. Cada quien ve lo que le toca y tú tienes el panorama completo.',
    forWho: 'Empresas que ya pasaron de unas cuantas personas y llevan RH en Excel o en papel.',
    modules: [
      'Expediente digital de cada colaborador',
      'Altas, bajas y cambios de puesto',
      'Vacaciones y permisos con solicitud y autorización',
      'Contratos y documentos con aviso de vencimiento',
      'Organigrama por área',
      'Se conecta con el control de asistencia',
    ],
    screen: {
      title: 'Solicitudes de vacaciones',
      columns: ['Persona', 'Área', 'Días', 'Estado'],
      rows: [
        ['Carla Díaz', 'Ventas', '3', 'Por autorizar'],
        ['Pedro Sánchez', 'Almacén', '5', 'Autorizada'],
        ['Lucía Torres', 'Administración', '2', 'Autorizada'],
        ['Raúl Mendoza', 'Ventas', '1', 'Por autorizar'],
      ],
      statusCol: 3,
    },
    whatsapp: 'Hola DASTI, me interesa el sistema de control de RH. ¿Me pueden dar una demostración?',
  },
  {
    slug: 'control-escolar',
    name: 'Control escolar',
    tagline: 'Inscripciones, calificaciones y colegiaturas sin perseguir papeles.',
    desc:
      'La escuela lleva alumnos, grupos, calificaciones y pagos en un mismo sistema, y los padres saben qué pasa sin tener que llamar.',
    forWho: 'Escuelas, colegios, academias e institutos.',
    modules: [
      'Alumnos, inscripciones y reinscripciones',
      'Grupos, materias y horarios',
      'Captura de calificaciones y boletas',
      'Colegiaturas, pagos y adeudos',
      'Avisos a padres de familia',
      'Acceso para docentes y dirección',
    ],
    screen: {
      title: 'Colegiaturas · 2.º B',
      columns: ['Alumno', 'Mes', 'Monto', 'Estado'],
      rows: [
        ['Sofía Ramírez', 'Diciembre', '$2,800', 'Pagado'],
        ['Diego Herrera', 'Diciembre', '$2,800', 'Pendiente'],
        ['Valeria Castro', 'Diciembre', '$2,800', 'Pagado'],
        ['Mateo Flores', 'Diciembre', '$2,800', 'Pagado'],
      ],
      statusCol: 3,
    },
    whatsapp: 'Hola DASTI, me interesa el sistema de control escolar. ¿Me pueden dar una demostración?',
  },
]
