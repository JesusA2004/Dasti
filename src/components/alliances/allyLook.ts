import type { PhotoKey } from '@/data/photos'
import type { Alliance, UpcomingAlliance } from '@/data/alliances'

/**
 * Presentación de cada aliado con SU identidad (no la de DASTI).
 * Colores y tipografía vienen de `alliance.theme`; aquí se eligen las fotos
 * (de ambiente, ilustrativas) y los pasos de «Cómo pedir».
 *
 * - Nexora: azul marino y dorado, serif clásica.
 * - Krea Lab: crema, verde agua y azul rey, grotesca con carácter de taller.
 * - Mova: crema, vino, mostaza, naranja y rosa, serif suave y festiva (como su logo).
 */
/** Dibujos de AllyGroupArt.vue (componente disponible, hoy sin uso en las páginas). */
export type GroupArt = 'stamp' | 'ledger' | 'calendar' | 'parts' | 'laser' | 'brand'

export interface GroupLook {
  photo: PhotoKey
  /** Color de la marca para este grupo (de theme.tones). */
  tone: string
}

interface AllyLook {
  hero: PhotoKey
  /** Segunda foto del hero, encima de la principal. */
  heroSmall?: PhotoKey
  closing: PhotoKey
  steps: { title: string; text: string }[]
  groups: Record<string, PhotoKey>
}

const looks: Record<string, AllyLook> = {
  nexora: {
    hero: 'planeacionManos',
    closing: 'oficinaLuz',
    steps: [
      { title: 'Nos cuentas cómo opera tu empresa', text: 'Giro, número de trabajadores y qué obligaciones tienes hoy.' },
      { title: 'Revisamos tu situación', text: 'Te decimos qué falta, qué urge y cuánto cuesta ponerte al día.' },
      { title: 'Llevamos tus obligaciones', text: 'Contabilidad, declaraciones y REPSE en orden, mes con mes.' },
    ],
    groups: { repse: 'firmaDocumentos', contabilidad: 'contabilidadCalculadora', fiscal: 'calculoDeclaraciones' },
  },
  'krea-lab': {
    hero: 'impresora3dTaller',
    heroSmall: 'grabadoLaser',
    closing: 'impresora3dBoquilla',
    steps: [
      { title: 'Mándanos tu idea', text: 'Un archivo 3D, un boceto o tu logotipo. Si no tienes modelo, lo diseñamos contigo.' },
      { title: 'Te cotizamos', text: 'Material, acabado, tiempo de entrega y precio, por WhatsApp.' },
      { title: 'Lo hacemos y te lo enviamos', text: 'Recoges en Cuernavaca o te llega a cualquier parte de la República.' },
    ],
    groups: { 'impresion-3d': 'piezasFuncionales3d', 'grabado-laser': 'grabadoLaser', personalizacion: 'piezas3dColores' },
  },
  mova: {
    hero: 'arcoEvento',
    heroSmall: 'palomera',
    closing: 'aguasFrescas',
    steps: [
      { title: 'Cuéntanos de tu evento', text: 'Fecha, lugar, número de invitados y el tema de tu fiesta.' },
      { title: 'Te armamos la propuesta', text: 'Antojos, juegos y decoración a la medida de tu fiesta, con precio claro.' },
      { title: 'Llevamos, montamos y recogemos', text: 'Tú te dedicas a disfrutar; nosotros nos encargamos del resto.' },
    ],
    groups: { antojos: 'maquinaNieves', diversion: 'miniGolf', decoracion: 'letreroBienvenida', confort: 'nebulizador' },
  },
}

const fallback: AllyLook = {
  hero: 'equipoTrabajando',
  closing: 'escritorioLuz',
  steps: [],
  groups: {},
}

export const allyLook = (a: Alliance): AllyLook => looks[a.slug] ?? fallback

/** Foto y color de un grupo de servicios. */
export const groupLook = (a: Alliance, groupId: string, index: number): GroupLook => {
  const l = allyLook(a)
  const tones = a.theme.tones
  return { photo: l.groups[groupId] ?? l.hero, tone: tones[index % tones.length] ?? a.theme.accent }
}

/**
 * Variables de la marca del aliado. Se aplican en el contenedor de su página
 * (o de su tarjeta) y sustituyen los tokens de DASTI dentro de él, así los
 * componentes compartidos (fotos, enlaces) toman los colores del aliado.
 */
export const brandStyle = (a: Alliance) => {
  const t = a.theme
  return {
    '--b-bg': t.bg,
    '--b-bg-2': t.bg2,
    '--b-surface': t.surface,
    '--b-accent': t.accent,
    '--b-accent-light': t.accentLight,
    '--b-accent-deep': t.accentDeep,
    '--b-on-accent': t.onAccent,
    '--b-text': t.text,
    '--b-muted': t.textMuted,
    '--b-line': t.line,
    '--b-display': `'${t.displayFont}', var(--font-display)`,
    '--c-paper': t.bg,
    '--c-paper-2': t.bg2,
    '--c-surface': t.surface,
    '--c-fg': t.text,
    '--c-fg-2': t.textMuted,
    '--c-fg-3': t.textMuted,
    '--c-line': t.line,
    '--c-line-2': t.line,
    '--c-accent': t.accent,
    '--ally': t.accent,
    '--ally-soft': t.bg2,
  } as Record<string, string>
}

/** Compatibilidad: variables --ally / --ally-soft. */
export const allyStyle = (a: Alliance | UpcomingAlliance) =>
  'slug' in a ? brandStyle(a) : { '--ally': 'var(--c-accent)', '--ally-soft': 'var(--c-sky-soft)' }

/** Relación con DASTI en palabras sencillas. */
export const relationLabel = (r: Alliance['relation']) => (r === 'independent' ? 'Despacho aliado' : 'Aliado de DASTI')

/** Carga (una sola vez) la tipografía de titulares del aliado desde Google Fonts. */
const loadedFonts = new Set<string>()
export function loadAllyFont(a: Alliance) {
  if (typeof document === 'undefined' || loadedFonts.has(a.theme.fontQuery)) return
  loadedFonts.add(a.theme.fontQuery)
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?${a.theme.fontQuery}&display=swap`
  document.head.appendChild(link)
}
