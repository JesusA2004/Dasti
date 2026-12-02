/**
 * Color de cada área de servicio (DESIGN.md §3, paleta natural).
 * Clases Tailwind completas para que el compilador las detecte.
 */
export interface AreaTone {
  text: string
  soft: string
}

const byNumber: Record<string, AreaTone> = {
  '01': { text: 'text-accent', soft: 'bg-sky-soft' }, // Desarrollo digital
  '02': { text: 'text-coral', soft: 'bg-coral-soft' }, // Comunicación (correo)
  '03': { text: 'text-leaf', soft: 'bg-leaf-soft' }, // Infraestructura y conectividad
  '04': { text: 'text-wood', soft: 'bg-wood-soft' }, // Equipos y soporte
  '05': { text: 'text-sun', soft: 'bg-sun-soft' }, // Automatización e integración
  '06': { text: 'text-fg-2', soft: 'bg-paper-2' }, // Asesoramiento
  '07': { text: 'text-basil', soft: 'bg-basil-soft' }, // Punto de venta y lealtad
}

/** Categorías de /proyectos → área de servicio */
const byProjectCategory: Record<string, string> = {
  Desarrollo: '01',
  Web: '01',
  Correos: '02',
  Infraestructura: '03',
  Equipos: '04',
  'Automatización': '05',
}

export const areaTone = (number: string): AreaTone => byNumber[number] ?? byNumber['06']
export const projectTone = (category: string): AreaTone => areaTone(byProjectCategory[category] ?? '06')
