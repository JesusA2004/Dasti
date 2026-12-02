/**
 * Color por área de servicio (DESIGN.md §3). Cada área conserva su color en
 * toda la home: pestañas, figuras, nodos del diagrama y bandas suaves.
 * Los valores son variables del tema, así que funcionan en claro y oscuro.
 */
export type Tone = 'sky' | 'coral' | 'leaf' | 'wood' | 'sun' | 'basil' | 'neutral'

export const toneVars: Record<Tone, { c: string; soft: string }> = {
  sky: { c: 'var(--c-accent)', soft: 'var(--c-sky-soft)' },
  coral: { c: 'var(--c-coral)', soft: 'var(--c-coral-soft)' },
  leaf: { c: 'var(--c-leaf)', soft: 'var(--c-leaf-soft)' },
  wood: { c: 'var(--c-wood)', soft: 'var(--c-wood-soft)' },
  sun: { c: 'var(--c-sun)', soft: 'var(--c-sun-soft)' },
  basil: { c: 'var(--c-basil)', soft: 'var(--c-basil-soft)' },
  neutral: { c: 'var(--c-fg-2)', soft: 'var(--c-paper-2)' },
}

/** Estilo inline con --tone / --tone-soft para un elemento */
export const toneStyle = (t: Tone) => ({ '--tone': toneVars[t].c, '--tone-soft': toneVars[t].soft })
