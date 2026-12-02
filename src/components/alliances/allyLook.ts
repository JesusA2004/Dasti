import type { PhotoKey } from '@/data/photos'
import type { Alliance, UpcomingAlliance } from '@/data/alliances'

/**
 * Presentación de los aliados con el sistema visual de DASTI (DESIGN.md §3 y §8).
 * Cada aliado toma un color de área pastel y fotografías de ambiente
 * (ilustrativas, nunca presentadas como trabajos reales del aliado).
 *
 * - Nexora (contable y fiscal) → hoja (leaf): calma y orden.
 * - Krea Lab (impresión 3D y grabado láser) → madera (wood): taller, material, calidez.
 */
export type AllyToneName = 'leaf' | 'wood' | 'sun' | 'coral' | 'sky'

/** Dibujo animado de cada grupo de servicios (AllyGroupArt.vue). */
export type GroupArt = 'stamp' | 'ledger' | 'calendar' | 'parts' | 'laser' | 'brand'

export interface GroupLook {
  tone: AllyToneName
  photo: PhotoKey
  art: GroupArt
}

interface AllyLook {
  tone: AllyToneName
  hero: PhotoKey
  detail: PhotoKey
  /** Foto junto al diagrama «Cómo trabajas con…» (opcional). */
  how?: PhotoKey
  /** Presentación por grupo de servicios: color secundario, foto y dibujo. */
  groups?: Record<string, GroupLook>
}

const looks: Record<string, AllyLook> = {
  nexora: {
    tone: 'leaf',
    hero: 'planeacionManos',
    detail: 'oficinaLuz',
    how: 'escritorioLuz',
    groups: {
      repse: { tone: 'leaf', photo: 'firmaDocumentos', art: 'stamp' },
      contabilidad: { tone: 'sky', photo: 'contabilidadCalculadora', art: 'ledger' },
      fiscal: { tone: 'sun', photo: 'calculoDeclaraciones', art: 'calendar' },
    },
  },
  'krea-lab': {
    tone: 'wood',
    hero: 'impresora3dTaller',
    detail: 'impresora3dBoquilla',
    groups: {
      'impresion-3d': { tone: 'wood', photo: 'piezasFuncionales3d', art: 'parts' },
      'grabado-laser': { tone: 'sun', photo: 'grabadoLaser', art: 'laser' },
      personalizacion: { tone: 'coral', photo: 'piezas3dColores', art: 'brand' },
    },
  },
}

const fallback = (a: Pick<Alliance, 'relation'>): AllyLook =>
  a.relation === 'group'
    ? { tone: 'wood', hero: 'equipoTrabajando', detail: 'escritorioLuz' }
    : { tone: 'leaf', hero: 'planeacionManos', detail: 'escritorioLuz' }

export const allyLook = (a: Alliance): AllyLook => looks[a.slug] ?? fallback(a)

const toneVar = (t: AllyToneName) => (t === 'sky' ? 'var(--c-accent)' : `var(--c-${t})`)
const softVar = (t: AllyToneName) => `var(--c-${t}-soft)`

/** Look de un grupo de servicios; si no está definido, usa el color del aliado. */
export const groupLook = (a: Alliance, groupId: string, index: number): GroupLook => {
  const l = allyLook(a)
  const arts: GroupArt[] = ['stamp', 'ledger', 'calendar']
  return l.groups?.[groupId] ?? { tone: l.tone, photo: l.detail, art: arts[index % arts.length] }
}

/** Variables --g / --g-soft de un grupo */
export const groupStyle = (t: AllyToneName) => ({ '--g': toneVar(t), '--g-soft': softVar(t) })

/** Variables --ally / --ally-soft para aplicar con :style */
export const allyStyle = (a: Alliance | UpcomingAlliance) => {
  const t = 'slug' in a ? allyLook(a).tone : a.relation === 'group' ? 'sun' : 'leaf'
  return { '--ally': toneVar(t), '--ally-soft': softVar(t) }
}

/** Relación con DASTI en palabras sencillas (nunca llamar «independiente» a una empresa del grupo). */
export const relationLabel = (r: 'independent' | 'group') => (r === 'group' ? 'Empresa del grupo DASTI' : 'Aliado independiente')
