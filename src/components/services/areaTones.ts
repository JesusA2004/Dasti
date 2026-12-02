import type { PhotoKey } from '@/data/photos'

/**
 * Color y fotografía de cada área de servicio (DESIGN.md §3 y §8).
 * Una sola fuente para /servicios y el configurador:
 * Desarrollo digital = azul DASTI · Comunicación = coral · Infraestructura = hoja ·
 * Equipos = madera · Automatización = sol · Asesoría = neutro cálido ·
 * Punto de venta = albahaca.
 *
 * Las fotos son de ambiente (ilustrativas); nunca se presentan como clientes.
 */
export type AreaTone = 'sky' | 'coral' | 'leaf' | 'wood' | 'sun' | 'basil' | 'neutral'

const vars: Record<AreaTone, { c: string; soft: string }> = {
  sky: { c: 'var(--c-accent)', soft: 'var(--c-sky-soft)' },
  coral: { c: 'var(--c-coral)', soft: 'var(--c-coral-soft)' },
  leaf: { c: 'var(--c-leaf)', soft: 'var(--c-leaf-soft)' },
  wood: { c: 'var(--c-wood)', soft: 'var(--c-wood-soft)' },
  sun: { c: 'var(--c-sun)', soft: 'var(--c-sun-soft)' },
  basil: { c: 'var(--c-basil)', soft: 'var(--c-basil-soft)' },
  neutral: { c: 'var(--c-fg-2)', soft: 'var(--c-paper-2)' },
}

/** Variables CSS `--area` / `--area-soft` para aplicar con :style. */
export const toneStyle = (tone: AreaTone) => ({ '--area': vars[tone].c, '--area-soft': vars[tone].soft })

/** Área por número de categoría (src/data/services.ts). */
export const areaByCat: Record<string, { tone: AreaTone; photo: PhotoKey }> = {
  '01': { tone: 'sky', photo: 'desarrolloEscritorio' },
  '02': { tone: 'coral', photo: 'planeacionManos' },
  '03': { tone: 'leaf', photo: 'redAccessPoint' },
  '04': { tone: 'wood', photo: 'escritorioLuz' },
  '05': { tone: 'sun', photo: 'avisoTelefono' },
  '06': { tone: 'neutral', photo: 'presentacion' },
  '07': { tone: 'basil', photo: 'puntoDeVenta' },
}

/** Foto propia de algunos servicios (por slug). */
export const photoBySlug: Partial<Record<string, PhotoKey>> = {
  'software-a-medida': 'panelReportes',
  'desarrollo-web': 'disenoWeb',
  'correos-corporativos': 'videollamada',
  'redes-e-infraestructura': 'cableadoRed',
  'sistemas-mesh': 'routerWifi',
  'asesoria-ti': 'presentacion',
  'presencia-digital': 'ideasPizarron',
  'punto-de-venta': 'ferreteriaEstantes',
  'programa-lealtad': 'puntoDeVenta',
}
