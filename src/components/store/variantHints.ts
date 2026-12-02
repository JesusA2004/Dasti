import { NFC_DESIGN_CONDITIONS } from '@/data/nfc'

/**
 * Explicación breve de cada opción de precio, por id de opción.
 * La configuración del servidor sólo trae etiqueta y precio; estas notas
 * reutilizan las condiciones oficiales de src/data/nfc.ts.
 */
const HINTS: Record<string, string> = {
  lista: 'Eliges uno de nuestros diseños de catálogo. Lo configuramos y te lo entregamos listo.',
  imprimimos: NFC_DESIGN_CONDITIONS.combos.imprimimos,
  disenamos: NFC_DESIGN_CONDITIONS.combos.disenamos,
}

export const variantHint = (variantId: string): string => HINTS[variantId] ?? ''
