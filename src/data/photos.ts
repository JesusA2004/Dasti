/**
 * Fotografías del sitio DASTI.
 *
 * - `real`: fotos propias de DASTI (producto real). Prioridad máxima.
 * - `stock`: fotografía de ambiente con licencia Unsplash (uso comercial libre,
 *   sin atribución obligatoria). Son ilustrativas: NO representan clientes ni
 *   proyectos de DASTI y no deben presentarse como tales.
 *
 * Cada foto existe en /img/fotos/<id>-800.webp y -1600.webp (stock) o en las
 * rutas indicadas (reales). Usa <SitePhoto> (src/components/ui/SitePhoto.vue)
 * para servir srcset, lazy loading y dimensiones (evita CLS).
 *
 * Regla de presentación (cliente): fotos completas y rectangulares, radio
 * suave, sin recortes con formas, máscaras raras ni blobs.
 */
export interface Photo {
  id: string
  /** srcset listo para <img> */
  srcset: string
  /** src por defecto (tamaño medio) */
  src: string
  width: number
  height: number
  alt: string
  kind: 'real' | 'stock'
  /** object-position sugerido si el contenedor recorta */
  focus?: string
}

const stock = (id: string, width: number, height: number, alt: string, focus?: string): Photo => ({
  id,
  src: `/img/fotos/${id}-800.webp`,
  srcset: `/img/fotos/${id}-800.webp 800w, /img/fotos/${id}-1600.webp 1600w`,
  width,
  height,
  alt,
  kind: 'stock',
  focus,
})

export const photos = {
  /* ── Fotos reales de DASTI ─────────────────────────────────────── */
  nfcSoportes: {
    id: 'nfcSoportes',
    src: '/img/products/nfc/fotos/tarjetas-nfc-soportes-madera-1080.webp',
    srcset:
      '/img/products/nfc/fotos/tarjetas-nfc-soportes-madera-640.webp 640w, /img/products/nfc/fotos/tarjetas-nfc-soportes-madera-1080.webp 1080w',
    width: 1200,
    height: 1600,
    alt: 'Tarjetas NFC hechas por DASTI para negocios, cada una en su soporte de madera, sobre una mesa al aire libre',
    kind: 'real',
    focus: '50% 70%',
  },
  nfcRedes: {
    id: 'nfcRedes',
    src: '/img/products/nfc/fotos/tarjetas-nfc-redes-sociales-902.webp',
    srcset:
      '/img/products/nfc/fotos/tarjetas-nfc-redes-sociales-640.webp 640w, /img/products/nfc/fotos/tarjetas-nfc-redes-sociales-902.webp 902w',
    width: 902,
    height: 1600,
    alt: 'Tarjetas NFC de DASTI para WhatsApp, WiFi, TikTok, Instagram y Facebook en soportes de madera',
    kind: 'real',
    focus: '50% 35%',
  },

  /* ── Ambiente (Unsplash) ───────────────────────────────────────── */
  equipoPizarron: stock('equipo-pizarron', 2000, 1125, 'Equipo de trabajo planeando un proyecto frente a un pizarrón con plantas', '50% 40%'),
  oficinaLuz: stock('oficina-luz-natural', 2000, 1334, 'Reunión de trabajo en una oficina con luz natural y plantas'),
  ideasPizarron: stock('ideas-pizarron', 2000, 1361, 'Dos personas organizan ideas con notas de colores en un pizarrón'),
  presentacion: stock('presentacion-equipo', 2000, 1125, 'Una persona explica una propuesta a su equipo frente a un pizarrón'),
  pagoTarjeta: stock('pago-tarjeta', 2000, 1333, 'Pago sin contacto con tarjeta en una terminal sobre la mesa de un negocio'),
  pagoTablet: stock('pago-tablet', 2000, 1333, 'Cliente paga su cuenta con tarjeta junto a una tableta en un restaurante'),
  puntoDeVenta: stock('punto-de-venta', 2000, 1333, 'Persona usando un sistema de punto de venta en la caja de una cafetería'),
  routerWifi: stock('router-wifi', 2000, 1333, 'Router WiFi sobre un escritorio de madera'),
  redAccessPoint: stock('red-access-point', 2000, 1333, 'Punto de acceso WiFi en pared y switch de red con cables conectados'),
  cableadoRed: stock('cableado-red', 2000, 1333, 'Panel de red con cables azules conectados y numerados'),
  panelReportes: stock('panel-reportes', 2000, 1425, 'Laptop mostrando un panel con gráficas y reportes'),
  desarrolloEscritorio: stock('desarrollo-escritorio', 2000, 1333, 'Laptop con código en un escritorio blanco con planta y taza amarilla'),
  disenoWeb: stock('diseno-web-pantallas', 2000, 2500, 'Diseño de un sitio web visto en monitor, tableta y teléfono', '50% 30%'),
  planeacionManos: stock('planeacion-manos', 2000, 1335, 'Dos personas revisan un plan con laptops y notas sobre la mesa'),
  equipoTrabajando: stock('equipo-trabajando', 2000, 1334, 'Equipo trabajando con laptops alrededor de una mesa de madera'),
  videollamada: stock('videollamada', 2000, 1500, 'Videollamada en laptop junto a una taza, atención remota'),
  escritorioLuz: stock('escritorio-luz', 2000, 1335, 'Escritorio iluminado con laptop, monitor y plantas junto a la ventana'),
  /* Impresión 3D (Krea Lab) — Unsplash, licencia libre (Jakub Żerdzicki) */
  impresora3dTaller: stock('impresora-3d-taller', 2000, 1334, 'Impresora 3D imprimiendo una pieza naranja en un taller con luz natural', '45% 45%'),
  impresora3dBoquilla: stock('impresora-3d-boquilla', 2000, 1334, 'Cabezal de una impresora 3D sobre la cama de impresión', '55% 40%'),
  /* Contabilidad y fiscal (Nexora) — Unsplash, licencia libre (ids HJckKnwCXxQ, JhevWHCbVyw, 3-Tc_5LROrM) */
  firmaDocumentos: stock('firma-documentos', 2000, 1333, 'Dos personas revisan y firman documentos sobre una mesa con luz natural', '55% 50%'),
  contabilidadCalculadora: stock('contabilidad-calculadora', 2000, 1333, 'Persona usando una calculadora en su escritorio junto a una taza', '60% 55%'),
  calculoDeclaraciones: stock('calculo-declaraciones', 2000, 1333, 'Mano con un teléfono en modo calculadora sobre una carpeta de documentos', '50% 45%'),
  /* Piezas impresas en 3D (Krea Lab) — Unsplash, licencia libre (ids ICfKwi-47tE, RNi-41epEh4) */
  piezasFuncionales3d: stock('piezas-funcionales-3d', 2000, 1123, 'Engranes y piezas funcionales impresas en 3D sobre fondo claro'),
  piezas3dColores: stock('piezas-3d-colores', 2000, 1123, 'Mesa con figuras y objetos de colores impresos en 3D', '50% 55%'),
  // Unsplash · Artem Korolev (UHXBNCK7Hu4) — recortada a 3:2
  ferreteriaEstantes: stock('ferreteria-estantes', 2000, 1333, 'Estantes de madera de una ferretería llenos de cajas de tornillos y artículos', '50% 45%'),
  // Unsplash · Swello (6iYtb6X1qfA)
  avisoTelefono: stock('aviso-telefono-laptop', 2000, 1333, 'Persona atiende una llamada junto a su laptop en un escritorio de madera', '45% 45%'),
  // Unsplash · seojin lim (elzG-eRItgQ)
  /* Mova Eventos (Pexels / Pixabay, licencia libre; ilustrativas). Sin mesas ni sillas: Mova renta atracciones y decoración. */
  palomera: stock('palomera', 2000, 1333, 'Carrito de palomitas estilo vintage, lleno de palomitas, sobre una mesa de madera en una fiesta', '75% 50%'),
  maquinaNieves: stock('maquina-nieves', 2000, 1333, 'Manos sirviendo jarabe rosa sobre vasitos de hielo raspado recién preparado', '50% 60%'),
  aguasFrescas: stock('aguas-frescas', 2000, 1333, 'Vitroleros con llave llenos de aguas de fruta con limón y fresa sobre una barra de evento', '35% 55%'),
  ruedaDulces: stock('rueda-dulces', 2000, 1333, 'Mesa de dulces con frascos de vidrio llenos de gomitas, malvaviscos y caramelos', '50% 55%'),
  miniGolf: stock('mini-golf', 2000, 1333, 'Palos de minigolf verdes y amarillos alrededor del hoyo con bandera, sobre pasto sintético al sol', '50% 40%'),
  arcoEvento: stock('arco-evento', 2000, 2996, 'Arco de flores rosas y follaje en el jardín de un evento al aire libre', '50% 55%'),
  letreroBienvenida: stock('letrero-bienvenida', 880, 1400, 'Letreros de pizarra con «Bienvenidos a nuestra boda» junto a una maceta, a la entrada de un jardín', '50% 40%'),
  nebulizador: { ...stock('nebulizador', 1280, 853, 'Boquillas de nebulización en el barandal de una terraza lanzando bruma fresca en un día soleado', '55% 40%'), srcset: '/img/fotos/nebulizador-800.webp 800w, /img/fotos/nebulizador-1600.webp 1280w' },
  grabadoLaser: stock('grabado-laser', 2400, 1600, 'Grabadora láser marcando un diseño sobre un bloque de madera', '50% 50%'),
} satisfies Record<string, Photo>

export type PhotoKey = keyof typeof photos
