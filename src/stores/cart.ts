import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { storeApi, type CartItem, type PublicStoreConfig, type StoreProduct, type StoreVariant } from '@/services/storeApi'

const STORAGE_KEY = 'dasti-cart'
const COUPON_KEY = 'dasti-coupon'
const MAX_LINES = 30

function readStored(): CartItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    if (!Array.isArray(raw)) return []
    return raw
      .filter((i) => i && typeof i.productId === 'string' && typeof i.variantId === 'string')
      .map((i) => ({ productId: i.productId, variantId: i.variantId, qty: Math.max(1, Math.trunc(Number(i.qty)) || 1) }))
      .slice(0, MAX_LINES)
  } catch {
    return []
  }
}

export interface CartLineView {
  item: CartItem
  product: StoreProduct
  variant: StoreVariant
  /** Importe de catálogo (precio × cantidad). El total final lo calcula el servidor. */
  lineTotal: number
}

/**
 * Carrito de la tienda. Persiste en localStorage ('dasti-cart') y se valida
 * contra la configuración pública: si un producto deja de venderse en línea o
 * cambia una opción, el renglón se descarta o se ajusta.
 */
export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>(readStored())
  const config = ref<PublicStoreConfig | null>(null)
  const configError = ref('')
  const loadingConfig = ref(false)
  const drawerOpen = ref(false)
  /** Avisos de ajustes hechos al validar (p. ej. producto retirado) */
  const notices = ref<string[]>([])
  /** Código de descuento aplicado (lo valida el servidor en cada cotización) */
  const couponCode = ref(readCoupon())

  function readCoupon() {
    try {
      return localStorage.getItem(COUPON_KEY) || ''
    } catch {
      return ''
    }
  }
  function setCoupon(code: string) {
    couponCode.value = code.trim().toUpperCase().replace(/\s+/g, '').slice(0, 40)
    try {
      if (couponCode.value) localStorage.setItem(COUPON_KEY, couponCode.value)
      else localStorage.removeItem(COUPON_KEY)
    } catch {
      /* almacenamiento no disponible */
    }
  }

  watch(
    items,
    (v) => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(v))
      } catch {
        /* almacenamiento no disponible */
      }
    },
    { deep: true },
  )

  // Sincroniza entre pestañas
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) {
        items.value = readStored()
        if (config.value) validate()
      }
    })
  }

  let pending: Promise<PublicStoreConfig | null> | null = null
  async function loadConfig(force = false): Promise<PublicStoreConfig | null> {
    if (config.value && !force) return config.value
    if (pending) return pending
    loadingConfig.value = true
    configError.value = ''
    pending = storeApi
      .getConfig()
      .then((c) => {
        config.value = c
        validate()
        return c
      })
      .catch((e: Error) => {
        configError.value = e.message
        return null
      })
      .finally(() => {
        loadingConfig.value = false
        pending = null
      })
    return pending
  }

  const findProduct = (id: string) => config.value?.products.find((p) => p.id === id)

  /** Descarta renglones que ya no se pueden comprar y ajusta cantidades. */
  function validate() {
    const cfg = config.value
    if (!cfg) return
    const msgs: string[] = []
    const next: CartItem[] = []
    for (const it of items.value) {
      const p = cfg.products.find((x) => x.id === it.productId)
      if (!p || !p.active) {
        msgs.push('Quitamos un producto que ya no está disponible.')
        continue
      }
      if (!p.sellOnline) {
        msgs.push(`${p.name} ahora se cotiza por WhatsApp y salió de tu carrito.`)
        continue
      }
      const v = p.variants.find((x) => x.id === it.variantId) || (p.variants.length === 1 ? p.variants[0] : undefined)
      if (!v) {
        msgs.push(`La opción elegida de ${p.name} cambió; vuelve a agregarla.`)
        continue
      }
      const max = p.maxQty || 20
      const qty = Math.min(Math.max(1, it.qty), max)
      const existing = next.find((x) => x.productId === p.id && x.variantId === v.id)
      if (existing) existing.qty = Math.min(existing.qty + qty, max)
      else next.push({ productId: p.id, variantId: v.id, qty })
    }
    if (JSON.stringify(next) !== JSON.stringify(items.value)) items.value = next
    notices.value = [...new Set(msgs)]
  }

  const lines = computed<CartLineView[]>(() => {
    const out: CartLineView[] = []
    for (const item of items.value) {
      const product = findProduct(item.productId)
      const variant = product?.variants.find((v) => v.id === item.variantId)
      if (product && variant) out.push({ item, product, variant, lineTotal: variant.price * item.qty })
    }
    return out
  })

  const count = computed(() => items.value.reduce((a, i) => a + i.qty, 0))
  /** Suma de precios de catálogo; referencia visual. El total cobrado viene de /quote. */
  const catalogSubtotal = computed(() => lines.value.reduce((a, l) => a + l.lineTotal, 0))

  function add(productId: string, variantId: string, qty = 1) {
    const p = findProduct(productId)
    const max = p?.maxQty || 20
    const existing = items.value.find((i) => i.productId === productId && i.variantId === variantId)
    if (existing) {
      existing.qty = Math.min(existing.qty + qty, max)
    } else if (items.value.length < MAX_LINES) {
      items.value.push({ productId, variantId, qty: Math.min(qty, max) })
    }
  }

  function setQty(productId: string, variantId: string, qty: number) {
    const it = items.value.find((i) => i.productId === productId && i.variantId === variantId)
    if (!it) return
    if (qty < 1) return remove(productId, variantId)
    const max = findProduct(productId)?.maxQty || 20
    it.qty = Math.min(Math.trunc(qty), max)
  }

  function remove(productId: string, variantId: string) {
    items.value = items.value.filter((i) => !(i.productId === productId && i.variantId === variantId))
  }

  function clear() {
    items.value = []
    setCoupon('')
  }

  const openDrawer = () => (drawerOpen.value = true)
  const closeDrawer = () => (drawerOpen.value = false)

  return {
    items,
    config,
    configError,
    loadingConfig,
    drawerOpen,
    notices,
    couponCode,
    setCoupon,
    lines,
    count,
    catalogSubtotal,
    loadConfig,
    validate,
    add,
    setQty,
    remove,
    clear,
    openDrawer,
    closeDrawer,
  }
})
