/**
 * Sistemas propios de DASTI (portafolio completo en /proyectos).
 *
 * Cada uno lleva una pantalla ilustrativa (datos de ejemplo, nunca datos
 * reales de clientes): cifras rápidas arriba y una lista con estado.
 * `status` sólo cambia la etiqueta discreta del renglón; cuando un sistema
 * se termina, basta cambiarlo a 'listo'.
 */
export type SystemStatus = 'listo' | 'ampliando' | 'desarrollo' | 'pronto'

export interface DastiSystem {
  /** También es su dirección: /sistemas/<id> */
  id: string
  name: string
  /** Título y descripción para buscadores */
  seoTitle: string
  seoDesc: string
  /** Lo que hace (página propia) */
  features: string[]
  /** Para quién es */
  audience: string[]
  /** Para quién es / qué resuelve, en una línea. */
  line: string
  status: SystemStatus
  /** Lo que viene en la siguiente versión (sistemas por ampliar). */
  next?: string
  mock: {
    url: string
    title: string
    kpis: { label: string; value: string }[]
    cols: [string, string, string]
    rows: { a: string; b: string; tag: string; hot?: boolean }[]
  }
}

export const statusLabel: Record<SystemStatus, string> = {
  listo: 'Disponible',
  ampliando: 'En ampliación',
  desarrollo: 'En desarrollo',
  pronto: 'Próximamente',
}

export const systemById = (id: string) => dastiSystems.find((x) => x.id === id)

export const dastiSystems: DastiSystem[] = [
  {
    id: 'erp-seguridad-privada',
    name: 'ERP para seguridad privada',
    line: 'Guardias, puestos, turnos, rondines e incidencias de cada servicio en un solo lugar.',
    seoTitle: "ERP para empresas de seguridad privada",
    seoDesc: "Software para empresas de seguridad privada: guardias, puestos, turnos, rondines, incidencias y servicios por cliente en un solo sistema. Hecho por DASTI en México.",
    features: ["Expediente de cada guardia con documentos y capacitaciones", "Puestos, turnos y rotaciones por cliente", "Rondines e incidencias registradas desde el celular", "Reportes por servicio para tus clientes", "Control de altas, bajas y asignaciones"],
    audience: ["Empresas de seguridad privada con varios clientes", "Supervisores que coordinan turnos y rondines", "Áreas de operación que hoy llevan todo en Excel"],
    status: 'listo',
    mock: {
      url: 'erp.seguridad.mx',
      title: 'Puestos de hoy',
      kpis: [{ label: 'Guardias en turno', value: '48' }, { label: 'Servicios', value: '12' }, { label: 'Incidencias', value: '2' }],
      cols: ['Puesto', 'Guardia', 'Estado'],
      rows: [
        { a: 'Plaza Norte · Acceso 1', b: 'Turno 24 × 24', tag: 'Cubierto' },
        { a: 'Bodega Jiutepec', b: 'Turno 12 h', tag: 'Cubierto' },
        { a: 'Residencial Las Palmas', b: 'Rondín 22:00', tag: 'Pendiente', hot: true },
        { a: 'Oficinas Centro', b: 'Turno 12 h', tag: 'Cubierto' },
      ],
    },
  },
  {
    id: 'gestion-de-activos-qr-nfc',
    name: 'Gestión de activos con QR y NFC',
    line: 'Cada equipo, mueble o herramienta con su etiqueta: quién lo tiene, dónde está y su historial.',
    seoTitle: "Sistema de gestión de activos con QR y NFC",
    seoDesc: "Controla equipos, mobiliario y herramientas con etiquetas QR y NFC: responsable, ubicación, mantenimiento e historial de cada activo. Software de DASTI.",
    features: ["Etiqueta QR o NFC por activo", "Responsable, área y ubicación al escanear", "Historial de asignaciones y reparaciones", "Inventario físico rápido desde el celular", "Reportes de activos por área"],
    audience: ["Empresas con equipo de cómputo y mobiliario", "Almacenes y talleres con herramienta", "Escuelas, oficinas y corporativos"],
    status: 'listo',
    mock: {
      url: 'activos.tuempresa.mx',
      title: 'Activos',
      kpis: [{ label: 'Registrados', value: '1,284' }, { label: 'Asignados', value: '1,102' }, { label: 'En reparación', value: '7' }],
      cols: ['Activo', 'Responsable', 'Estado'],
      rows: [
        { a: 'Laptop · A-0102', b: 'Contabilidad', tag: 'Asignado' },
        { a: 'Impresora · A-0311', b: 'Recepción', tag: 'Asignado' },
        { a: 'Taladro · H-0045', b: 'Almacén', tag: 'Reparación', hot: true },
        { a: 'Escritorio · M-0220', b: 'Dirección', tag: 'Asignado' },
      ],
    },
  },
  {
    id: 'erp-para-colegios',
    name: 'ERP para colegios privados',
    line: 'Inscripciones, colegiaturas, calificaciones y avisos a padres de familia.',
    seoTitle: "ERP para colegios privados: control escolar",
    seoDesc: "Sistema de control escolar para colegios privados: inscripciones, colegiaturas, calificaciones, asistencias y avisos a padres de familia.",
    features: ["Inscripciones y reinscripciones en línea", "Colegiaturas, recargos y estado de cuenta", "Calificaciones y boletas", "Asistencias y reportes por grupo", "Avisos a padres de familia"],
    audience: ["Colegios privados de preescolar a preparatoria", "Áreas de control escolar y cobranza", "Direcciones que quieren datos al día"],
    status: 'listo',
    mock: {
      url: 'escuela.colegio.mx',
      title: 'Colegiaturas · diciembre',
      kpis: [{ label: 'Alumnos', value: '612' }, { label: 'Pagadas', value: '87%' }, { label: 'Por cobrar', value: '79' }],
      cols: ['Alumno', 'Grupo', 'Pago'],
      rows: [
        { a: 'Alumno de ejemplo 1', b: '3° B primaria', tag: 'Pagado' },
        { a: 'Alumno de ejemplo 2', b: '1° A secundaria', tag: 'Pagado' },
        { a: 'Alumno de ejemplo 3', b: '5° A primaria', tag: 'Vencido', hot: true },
        { a: 'Alumno de ejemplo 4', b: '2° C secundaria', tag: 'Pagado' },
      ],
    },
  },
  {
    id: 'sistema-de-fidelizacion',
    name: 'Sistema de fidelización de clientes',
    line: 'Puntos, sellos y premios para que tus clientes regresen.',
    seoTitle: "Sistema de fidelización y lealtad de clientes",
    seoDesc: "Programa de lealtad para tu negocio: puntos, sellos digitales y premios para que tus clientes regresen. Sistema de fidelización de DASTI.",
    features: ["Puntos o sellos por compra", "Premios y niveles de cliente", "Registro rápido del cliente en caja", "Mensajes y promociones a clientes frecuentes", "Reportes de visitas y recompra"],
    audience: ["Cafeterías, restaurantes y tiendas", "Negocios con clientes que regresan", "Marcas que quieren conocer a sus clientes"],
    status: 'listo',
    mock: {
      url: 'lealtad.tunegocio.mx',
      title: 'Clientes frecuentes',
      kpis: [{ label: 'Clientes', value: '2,340' }, { label: 'Puntos dados', value: '86 k' }, { label: 'Premios', value: '412' }],
      cols: ['Cliente', 'Visitas', 'Nivel'],
      rows: [
        { a: 'Cliente de ejemplo 1', b: '24 visitas', tag: 'Oro' },
        { a: 'Cliente de ejemplo 2', b: '9 visitas', tag: 'Plata' },
        { a: 'Cliente de ejemplo 3', b: '10 visitas', tag: 'Premio listo', hot: true },
        { a: 'Cliente de ejemplo 4', b: '3 visitas', tag: 'Nuevo' },
      ],
    },
  },
  {
    id: 'jornalia-control-de-asistencias',
    name: 'Jornalia',
    line: 'Control de asistencias y cumplimiento laboral: entradas, retardos, faltas y horas extra.',
    seoTitle: "Jornalia: control de asistencias y cumplimiento laboral",
    seoDesc: "Jornalia es el sistema de DASTI para controlar asistencias: entradas, retardos, faltas, horas extra e incidencias, con reportes listos para nómina.",
    features: ["Registro de entrada y salida", "Retardos, faltas y horas extra", "Incidencias, permisos y vacaciones", "Reportes por periodo listos para nómina", "Varias sucursales en un mismo sistema"],
    audience: ["Empresas con personal por turnos", "Áreas de recursos humanos y nómina", "Negocios con varias sucursales"],
    status: 'listo',
    mock: {
      url: 'jornalia.mx',
      title: 'Asistencia de hoy',
      kpis: [{ label: 'Presentes', value: '131' }, { label: 'Retardos', value: '6' }, { label: 'Faltas', value: '3' }],
      cols: ['Colaborador', 'Entrada', 'Estado'],
      rows: [
        { a: 'Colaborador de ejemplo 1', b: '08:57', tag: 'A tiempo' },
        { a: 'Colaborador de ejemplo 2', b: '09:14', tag: 'Retardo', hot: true },
        { a: 'Colaborador de ejemplo 3', b: '08:49', tag: 'A tiempo' },
        { a: 'Colaborador de ejemplo 4', b: '—', tag: 'Falta' },
      ],
    },
  },
  {
    id: 'redirecciones-dinamicas-qr-nfc',
    name: 'Redirecciones dinámicas QR y NFC',
    line: 'Cambia a dónde lleva un código QR o una tarjeta NFC sin volver a imprimirla.',
    seoTitle: "Redirecciones dinámicas para códigos QR y tarjetas NFC",
    seoDesc: "Cambia a dónde lleva tu código QR o tarjeta NFC sin reimprimir: WhatsApp, reseñas de Google, menú digital o redes. Con conteo de toques.",
    features: ["Cambia el destino en segundos", "Un panel para todas tus tarjetas", "Conteo de toques y escaneos", "Funciona con QR y con NFC", "Sin reimprimir nada"],
    audience: ["Negocios con tarjetas NFC de DASTI", "Restaurantes con menú digital", "Marcas que piden reseñas en Google"],
    status: 'listo',
    mock: {
      url: 'redirecciones.dasti.cloud',
      title: 'Mis enlaces',
      kpis: [{ label: 'Tarjetas', value: '340' }, { label: 'Toques este mes', value: '9,812' }, { label: 'Cambios', value: '57' }],
      cols: ['Tarjeta', 'Lleva a', 'Toques'],
      rows: [
        { a: 'Mostrador', b: 'WhatsApp', tag: '1,204' },
        { a: 'Mesa 4', b: 'Menú digital', tag: '866' },
        { a: 'Caja', b: 'Reseñas en Google', tag: '2,310', hot: true },
        { a: 'Entrada', b: 'Instagram', tag: '418' },
      ],
    },
  },
  {
    id: 'rh-gestion',
    name: 'RH Gestión',
    line: 'Recursos humanos completo: expedientes, contratos, vacaciones, incidencias y organigrama.',
    seoTitle: "RH Gestión: sistema de recursos humanos",
    seoDesc: "RH Gestión, el sistema de recursos humanos de DASTI: expedientes, contratos, vacaciones, incidencias y organigrama. Próximamente nómina, timbrado y finiquitos.",
    features: ["Expediente digital de cada colaborador", "Contratos y vencimientos", "Vacaciones e incidencias", "Organigrama y puestos", "Próximamente: nómina, timbrado, finiquitos y dispersión bancaria"],
    audience: ["Empresas de 20 a 500 colaboradores", "Áreas de recursos humanos", "Despachos que administran personal de clientes"],
    status: 'ampliando',
    next: 'Siguiente versión: cálculo de nómina, timbrado fiscal, finiquitos, liquidaciones y dispersión bancaria.',
    mock: {
      url: 'rh.tuempresa.mx',
      title: 'Colaboradores',
      kpis: [{ label: 'Activos', value: '214' }, { label: 'Vacaciones', value: '9' }, { label: 'Contratos por vencer', value: '4' }],
      cols: ['Colaborador', 'Área', 'Estado'],
      rows: [
        { a: 'Colaborador de ejemplo 1', b: 'Operaciones', tag: 'Activo' },
        { a: 'Colaborador de ejemplo 2', b: 'Ventas', tag: 'Vacaciones' },
        { a: 'Colaborador de ejemplo 3', b: 'Almacén', tag: 'Contrato vence', hot: true },
        { a: 'Colaborador de ejemplo 4', b: 'Administración', tag: 'Activo' },
      ],
    },
  },
  {
    id: 'punto-de-venta',
    name: 'Punto de venta',
    line: 'Cobra rápido, imprime tickets, cierra caja y ve lo que más vendes.',
    seoTitle: "Sistema de punto de venta (POS)",
    seoDesc: "Sistema de punto de venta para restaurantes, cafeterías, ferreterías y tiendas: cobro con ticket, cortes de caja, inventario y reportes de ventas.",
    features: ["Cobro rápido con ticket", "Cortes de caja y arqueos", "Inventario conectado a las ventas", "Reportes de lo que más vendes", "Varias cajas y usuarios"],
    audience: ["Restaurantes y cafeterías", "Ferreterías y tiendas", "Negocios con una o varias sucursales"],
    status: 'desarrollo',
    mock: {
      url: 'caja.tunegocio.mx',
      title: 'Ventas de hoy',
      kpis: [{ label: 'Vendido', value: '$18,420' }, { label: 'Tickets', value: '146' }, { label: 'Ticket promedio', value: '$126' }],
      cols: ['Producto', 'Vendidos', 'Total'],
      rows: [
        { a: 'Café americano', b: '62', tag: '$2,356' },
        { a: 'Pan de elote', b: '41', tag: '$1,722' },
        { a: 'Agua mineral', b: '38', tag: '$950' },
        { a: 'Sándwich', b: '27', tag: '$2,295', hot: true },
      ],
    },
  },
  {
    id: 'inventarios-y-almacenes',
    name: 'Inventarios y almacenes',
    line: 'Entradas, salidas, traspasos entre almacenes y aviso cuando algo se acaba.',
    seoTitle: "Sistema de inventarios y almacenes",
    seoDesc: "Software de inventarios: entradas, salidas, traspasos entre almacenes, existencias en tiempo real y aviso cuando algo se acaba.",
    features: ["Entradas, salidas y traspasos", "Existencias por almacén", "Aviso de productos por surtir", "Lotes y caducidades", "Reportes de rotación"],
    audience: ["Distribuidoras y comercios", "Empresas con varios almacenes", "Talleres y fábricas"],
    status: 'desarrollo',
    mock: {
      url: 'inventario.tuempresa.mx',
      title: 'Existencias',
      kpis: [{ label: 'Productos', value: '3,560' }, { label: 'Almacenes', value: '4' }, { label: 'Por surtir', value: '18' }],
      cols: ['Producto', 'Almacén', 'Existencia'],
      rows: [
        { a: 'Tornillo 1/4"', b: 'Central', tag: '320 pzas' },
        { a: 'Cinta de aislar', b: 'Sucursal 2', tag: '48 pzas' },
        { a: 'Brocha 2"', b: 'Central', tag: '6 pzas', hot: true },
        { a: 'Pintura 4 L', b: 'Sucursal 1', tag: '22 cubetas' },
      ],
    },
  },
  {
    id: 'calidad-qms-ehs',
    name: 'Calidad y excelencia operativa',
    line: 'Gestión de calidad, seguridad y medio ambiente (QMS + EHS): auditorías, hallazgos y acciones.',
    seoTitle: "Sistema de gestión de calidad y seguridad (QMS + EHS)",
    seoDesc: "Software de calidad, seguridad y medio ambiente (QMS + EHS): auditorías, hallazgos, acciones correctivas e indicadores de excelencia operativa.",
    features: ["Auditorías y listas de verificación", "Hallazgos con responsable y fecha", "Acciones correctivas y preventivas", "Indicadores de calidad y seguridad", "Evidencias con foto desde el celular"],
    audience: ["Plantas e industrias", "Empresas certificadas o por certificarse", "Áreas de calidad y seguridad e higiene"],
    status: 'desarrollo',
    mock: {
      url: 'calidad.tuempresa.mx',
      title: 'Hallazgos abiertos',
      kpis: [{ label: 'Auditorías', value: '14' }, { label: 'Abiertos', value: '9' }, { label: 'Cerrados', value: '63' }],
      cols: ['Hallazgo', 'Área', 'Estado'],
      rows: [
        { a: 'Extintor vencido', b: 'Planta 1', tag: 'Urgente', hot: true },
        { a: 'Etiquetado de lote', b: 'Empaque', tag: 'En proceso' },
        { a: 'Bitácora incompleta', b: 'Mantenimiento', tag: 'En proceso' },
        { a: 'Ruta de evacuación', b: 'Oficinas', tag: 'Cerrado' },
      ],
    },
  },
  {
    id: 'erp-microfinancieras',
    name: 'ERP para microfinancieras',
    line: 'Créditos, calendarios de pago, cobranza y cartera vencida.',
    seoTitle: "ERP para microfinancieras",
    seoDesc: "Sistema para microfinancieras y cajas: solicitudes de crédito, calendarios de pago, cobranza, cartera vencida y reportes.",
    features: ["Solicitudes y aprobación de créditos", "Calendarios de pago", "Cobranza en campo", "Cartera vencida y recargos", "Reportes por asesor y sucursal"],
    audience: ["Microfinancieras", "Cajas de ahorro", "Empresas que otorgan créditos a clientes"],
    status: 'desarrollo',
    mock: {
      url: 'creditos.financiera.mx',
      title: 'Cartera',
      kpis: [{ label: 'Créditos activos', value: '1,078' }, { label: 'Al corriente', value: '94%' }, { label: 'Cobranza hoy', value: '$86 k' }],
      cols: ['Crédito', 'Pago', 'Estado'],
      rows: [
        { a: 'Crédito de ejemplo 1', b: '$1,250 semanal', tag: 'Al corriente' },
        { a: 'Crédito de ejemplo 2', b: '$2,400 quincenal', tag: 'Al corriente' },
        { a: 'Crédito de ejemplo 3', b: '$980 semanal', tag: '2 atrasos', hot: true },
        { a: 'Crédito de ejemplo 4', b: '$3,100 mensual', tag: 'Liquidado' },
      ],
    },
  },
  {
    id: 'facturacion-electronica-api',
    name: 'Facturación electrónica y API fiscal',
    line: 'Factura (CFDI) desde el sistema o conéctala a tu software con una API.',
    seoTitle: "Facturación electrónica CFDI y API fiscal",
    seoDesc: "Factura electrónica (CFDI 4.0) desde un panel o conéctala a tu software con una API fiscal: timbrado, cancelación y complementos de pago.",
    features: ["Timbrado de CFDI 4.0", "Cancelaciones y complementos de pago", "API para conectarlo a tu sistema", "Envío automático por correo", "Reportes de facturación"],
    audience: ["Empresas que facturan mucho", "Desarrolladores que necesitan una API fiscal", "Negocios que quieren facturar desde su sistema"],
    status: 'desarrollo',
    mock: {
      url: 'facturas.tuempresa.mx',
      title: 'Facturas del mes',
      kpis: [{ label: 'Emitidas', value: '842' }, { label: 'Canceladas', value: '5' }, { label: 'Por API', value: '61%' }],
      cols: ['Folio', 'Cliente', 'Estado'],
      rows: [
        { a: 'A-1042', b: 'Cliente de ejemplo 1', tag: 'Timbrada' },
        { a: 'A-1043', b: 'Cliente de ejemplo 2', tag: 'Timbrada' },
        { a: 'A-1044', b: 'Cliente de ejemplo 3', tag: 'Cancelada', hot: true },
        { a: 'A-1045', b: 'Cliente de ejemplo 4', tag: 'Timbrada' },
      ],
    },
  },
  {
    id: 'administracion-de-flotillas',
    name: 'Administración de flotillas',
    line: 'Vehículos, choferes, combustible, servicios y verificaciones al día.',
    seoTitle: "Sistema para administración de flotillas vehiculares",
    seoDesc: "Software para flotillas: vehículos, choferes, combustible, mantenimientos, verificaciones y documentos de cada unidad.",
    features: ["Expediente de cada unidad", "Choferes y asignaciones", "Combustible y kilometraje", "Mantenimientos y verificaciones", "Alertas de vencimientos"],
    audience: ["Empresas con vehículos de reparto", "Constructoras y servicios en campo", "Flotillas de transporte de personal"],
    status: 'pronto',
    mock: {
      url: 'flotilla.tuempresa.mx',
      title: 'Vehículos',
      kpis: [{ label: 'Unidades', value: '36' }, { label: 'En ruta', value: '21' }, { label: 'Servicio próximo', value: '3' }],
      cols: ['Unidad', 'Chofer', 'Estado'],
      rows: [
        { a: 'Unidad 07 · Pick up', b: 'Chofer de ejemplo 1', tag: 'En ruta' },
        { a: 'Unidad 12 · Van', b: 'Chofer de ejemplo 2', tag: 'En ruta' },
        { a: 'Unidad 03 · Camión', b: 'Taller', tag: 'Servicio', hot: true },
        { a: 'Unidad 18 · Sedán', b: 'Chofer de ejemplo 3', tag: 'Disponible' },
      ],
    },
  },
  {
    id: 'gestion-de-taxis',
    name: 'Gestión y monitoreo de taxis',
    line: 'Unidades, concesiones, cuentas diarias y ubicación de cada taxi.',
    seoTitle: "Plataforma de gestión y monitoreo de taxis",
    seoDesc: "Sistema para sitios y flotillas de taxis: unidades, concesiones, choferes, cuentas diarias y ubicación de cada taxi.",
    features: ["Unidades y concesiones", "Choferes y turnos", "Cuentas diarias", "Ubicación de cada unidad", "Reportes por unidad y chofer"],
    audience: ["Sitios de taxis", "Dueños de varias unidades", "Agrupaciones de transporte"],
    status: 'desarrollo',
    mock: {
      url: 'taxis.sitio.mx',
      title: 'Unidades en servicio',
      kpis: [{ label: 'Unidades', value: '58' }, { label: 'En servicio', value: '41' }, { label: 'Cuentas del día', value: '39' }],
      cols: ['Unidad', 'Zona', 'Cuenta'],
      rows: [
        { a: 'Taxi 104', b: 'Centro', tag: 'Entregada' },
        { a: 'Taxi 117', b: 'Temixco', tag: 'Entregada' },
        { a: 'Taxi 122', b: 'Jiutepec', tag: 'Pendiente', hot: true },
        { a: 'Taxi 130', b: 'Burgos', tag: 'Entregada' },
      ],
    },
  },
  {
    id: 'marketplace-de-eventos',
    name: 'Marketplace de eventos, espacios y mobiliario',
    line: 'Renta de salones, mobiliario y servicios para eventos, con reservas en línea.',
    seoTitle: "Marketplace de eventos, espacios y mobiliario",
    seoDesc: "Plataforma para rentar salones, jardines, mobiliario y servicios para eventos, con reservas y pagos en línea.",
    features: ["Catálogo de espacios y proveedores", "Reservas con calendario", "Pagos y anticipos en línea", "Calificaciones de proveedores", "Panel para cada proveedor"],
    audience: ["Salones y jardines", "Renta de mobiliario", "Proveedores de eventos"],
    status: 'desarrollo',
    mock: {
      url: 'eventos.mx',
      title: 'Reservas',
      kpis: [{ label: 'Proveedores', value: '84' }, { label: 'Reservas', value: '213' }, { label: 'Este fin', value: '17' }],
      cols: ['Servicio', 'Fecha', 'Estado'],
      rows: [
        { a: 'Jardín para 150', b: 'Sáb 14', tag: 'Confirmada' },
        { a: '20 mesas y sillas', b: 'Sáb 14', tag: 'Confirmada' },
        { a: 'Carpa 10 × 20 m', b: 'Dom 15', tag: 'Por pagar', hot: true },
        { a: 'Mesa de dulces', b: 'Dom 15', tag: 'Confirmada' },
      ],
    },
  },
  {
    id: 'marketplace-de-servicios-a-domicilio',
    name: 'Marketplace de profesionales a domicilio',
    line: 'Plomeros, electricistas, técnicos y más: contratación, citas y calificaciones.',
    seoTitle: "Marketplace de profesionales y servicios a domicilio",
    seoDesc: "Plataforma para contratar plomeros, electricistas, técnicos y más a domicilio: citas, pagos y calificaciones.",
    features: ["Perfiles de profesionales verificados", "Citas y seguimiento", "Pagos en línea", "Calificaciones y reseñas", "Panel para cada profesional"],
    audience: ["Profesionales independientes", "Empresas de servicios a domicilio", "Emprendimientos de plataforma"],
    status: 'desarrollo',
    mock: {
      url: 'servicios.mx',
      title: 'Citas de hoy',
      kpis: [{ label: 'Profesionales', value: '326' }, { label: 'Citas', value: '58' }, { label: 'Calificación', value: '4.8' }],
      cols: ['Servicio', 'Hora', 'Estado'],
      rows: [
        { a: 'Electricista', b: '10:00', tag: 'En camino' },
        { a: 'Plomería', b: '11:30', tag: 'Confirmada' },
        { a: 'Aire acondicionado', b: '13:00', tag: 'Sin asignar', hot: true },
        { a: 'Cerrajería', b: '16:00', tag: 'Confirmada' },
      ],
    },
  },
]
