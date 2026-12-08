import { computed, shallowRef } from 'vue'
import {
  servicesDef,
  DEFAULT_VOLUME_DISCOUNTS,
  discountForQty,
  discountRanges,
  type ServiceDef,
  type VolumeDiscount,
} from '@/data/quoter'
import { storeApi, type QuoterPrices, type QuoterPriceEntry } from '@/services/storeApi'

/*
 * Catálogo del cotizador con los precios en vivo.
 * Estructura, nombres, iconos y colores: src/data/quoter.ts.
 * Precios, mensualidades, notas y descuentos por volumen: /admin/tienda → Cotizador,
 * leídos una sola vez de GET /api/store/config (config.quoter) y guardados en memoria.
 * Mientras carga, o si el servidor no responde, se usan los precios sugeridos del sitio.
 */

const remote = shallowRef<QuoterPrices | null>(null)
let loaded = false
let pending: Promise<void> | null = null

function load(): Promise<void> {
  if (loaded) return Promise.resolve()
  if (pending) return pending
  pending = storeApi
    .getConfig()
    .then((cfg) => {
      if (cfg.quoter && Array.isArray(cfg.quoter.services)) remote.value = cfg.quoter
      loaded = true
    })
    .catch(() => {
      /* sin conexión con el servidor: se quedan los precios sugeridos */
    })
    .finally(() => {
      pending = null
    })
  return pending
}

const validPrice = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0

function priceFrom(list: QuoterPriceEntry[] | undefined, id: string, fallback: number): number {
  const hit = Array.isArray(list) ? list.find((e) => e?.id === id) : undefined
  return hit && validPrice(hit.price) ? hit.price : fallback
}

/** Combina el catálogo del sitio con los precios guardados (por id). */
export function applyQuoterPrices(defs: ServiceDef[], prices: QuoterPrices | null): ServiceDef[] {
  if (!prices || !Array.isArray(prices.services)) return defs
  return defs.map((def) => {
    const svc = prices.services.find((s) => s?.id === def.id)
    if (!svc) return def
    const note = typeof svc.note === 'string' ? svc.note.trim() || undefined : def.note
    return {
      ...def,
      note,
      tiers: def.tiers.map((t) => (t.custom ? t : { ...t, price: priceFrom(svc.tiers, t.id, t.price) })),
      mandatoryMonthly: def.mandatoryMonthly?.map((m) => ({ ...m, price: priceFrom(svc.monthly, m.id, m.price) })),
    }
  })
}

function sanitizeDiscounts(list: unknown): VolumeDiscount[] | null {
  if (!Array.isArray(list)) return null
  const out = list.filter(
    (d): d is VolumeDiscount =>
      !!d && validPrice((d as VolumeDiscount).minQty) && validPrice((d as VolumeDiscount).percent) && (d as VolumeDiscount).percent <= 50,
  )
  return out.length === list.length ? out : null
}

export function useQuoterCatalog() {
  if (typeof window !== 'undefined') void load()

  const services = computed(() => applyQuoterPrices(servicesDef, remote.value))
  const volumeDiscounts = computed<VolumeDiscount[]>(() => sanitizeDiscounts(remote.value?.volumeDiscounts) ?? DEFAULT_VOLUME_DISCOUNTS)
  /** Escala para mostrar («3-5» → 5 %) */
  const discountScale = computed(() => discountRanges(volumeDiscounts.value))
  /** Fracción de descuento para `qty` equipos (0.05 = 5 %) */
  const discountFor = (qty: number) => discountForQty(qty, volumeDiscounts.value)

  return { services, volumeDiscounts, discountScale, discountFor }
}
