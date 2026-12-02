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
} satisfies Record<string, Photo>

export type PhotoKey = keyof typeof photos
