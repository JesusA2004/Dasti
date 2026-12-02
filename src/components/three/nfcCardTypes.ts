/**
 * Tipos compartidos del visor 3D de la tarjeta NFC.
 * Este archivo NO importa three: el componente Vue lo usa sin cargar WebGL.
 */

/** Estados narrativos de la tarjeta. */
export type NfcCardMode =
  /** Giro lento continuo (turntable). */
  | 'spin'
  /** Frente: el diseño del catálogo. */
  | 'front'
  /** Reverso: QR personalizado. */
  | 'back'
  /** Vista explosionada: capas de la tarjeta. */
  | 'layers'
  /** Un teléfono se acerca y la tarjeta emite el destino. */
  | 'tap'

export interface NfcLayerLabel {
  id: 'front' | 'antenna' | 'chip' | 'back'
  title: string
  detail: string
}

/** Etiquetas de la vista por capas, en lenguaje sencillo (de frente hacia atrás). */
export const NFC_LAYER_LABELS: NfcLayerLabel[] = [
  { id: 'front', title: 'Tu diseño', detail: 'El frente impreso' },
  { id: 'antenna', title: 'Antena', detail: 'Le habla a tu teléfono' },
  { id: 'chip', title: 'Chip NFC', detail: 'Guarda tu enlace' },
  { id: 'back', title: 'Código QR', detail: 'Para teléfonos sin NFC' },
]

/** Ruta de la textura WebP comprimida de un diseño del catálogo. */
export const NFC_TEXTURE_BASE = '/img/products/nfc/3d'
export const DEFAULT_NFC_TEXTURE = `${NFC_TEXTURE_BASE}/google-maps-modelo-01.webp`

export interface NfcSceneOptions {
  canvas: HTMLCanvasElement
  design: string
  mode: NfcCardMode
  /** Pantallas pequeñas: menos píxeles y menos segmentos. */
  lite: boolean
  /** Elementos HTML de las etiquetas de capas, en el orden de NFC_LAYER_LABELS. */
  labelEls: HTMLElement[]
  /** Se llama tras el primer fotograma con la textura del diseño ya cargada. */
  onReady?: () => void
  onContextLost?: () => void
}

export interface NfcSceneController {
  setMode(mode: NfcCardMode): void
  setDesign(url: string): void
  /** Desplazamiento de página (px) para el modo ligado al scroll. */
  nudge(deltaPx: number): void
  setVisible(visible: boolean): void
  resize(width: number, height: number): void
  dispose(): void
}
