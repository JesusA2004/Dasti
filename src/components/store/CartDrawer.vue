<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowRight, ShoppingBag, Trash2, X } from '@lucide/vue'
import QtyStepper from '@/components/store/QtyStepper.vue'
import CouponField from '@/components/store/CouponField.vue'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { money, price, storeApi, type Breakdown, type ShippingRequest } from '@/services/storeApi'
import { useCartStore } from '@/stores/cart'
import { useAccountStore } from '@/stores/account'

const cart = useCartStore()
const account = useAccountStore()
const router = useRouter()
const panel = ref<HTMLElement>()
const open = computed(() => cart.drawerOpen)

useFocusTrap(panel, open, () => cart.closeDrawer())

/* ── Descuentos: vista previa con el servidor (el envío se elige después) ── */
const cfg = computed(() => cart.config)
const couponsEnabled = computed(() => !!cfg.value?.couponsEnabled)
const wantsPreview = computed(() => couponsEnabled.value || !!cfg.value?.promotions?.length || !!cart.couponCode)
/** Para la vista previa basta una entrega sin datos extra; el descuento nunca toca el envío. */
const previewShipping = computed<ShippingRequest | null>(() => {
  const s = cfg.value?.shipping
  if (!s) return null
  if (s.pickup.enabled) return { method: 'pickup' }
  if (s.national.enabled) return { method: 'national' }
  return null
})
const preview = ref<Breakdown | null>(null)
const previewing = ref(false)
const couponError = ref('')
let ctrl: AbortController | null = null
let t = 0

function runPreview() {
  window.clearTimeout(t)
  ctrl?.abort()
  if (!open.value || !wantsPreview.value || !cart.items.length || !previewShipping.value) {
    preview.value = null
    previewing.value = false
    return
  }
  previewing.value = true
  t = window.setTimeout(async () => {
    const c = new AbortController()
    ctrl = c
    try {
      const b = await storeApi.quote(cart.items, previewShipping.value!, c.signal, { couponCode: cart.couponCode, token: account.token })
      preview.value = b
      if (b.couponError && cart.couponCode) {
        couponError.value = b.couponError
        cart.setCoupon('')
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      preview.value = null
    } finally {
      if (ctrl === c) previewing.value = false
    }
  }, 220)
}
watch([open, () => JSON.stringify(cart.items), () => cart.couponCode, () => account.token, wantsPreview], runPreview, { immediate: true })
onBeforeUnmount(() => {
  window.clearTimeout(t)
  ctrl?.abort()
})

function applyCoupon(code: string) {
  couponError.value = ''
  if (code.toUpperCase() === cart.couponCode) return runPreview()
  cart.setCoupon(code)
}
function removeCoupon() {
  couponError.value = ''
  cart.setCoupon('')
}
const discount = computed(() => preview.value?.discount ?? null)

function goCheckout() {
  cart.closeDrawer()
  void router.push('/tienda/checkout')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="cart-fade">
      <div v-if="open" class="fixed inset-0 z-[70] bg-[rgba(3,6,12,0.45)]" aria-hidden="true" @click="cart.closeDrawer()" />
    </Transition>
    <Transition name="cart-sheet">
      <div
        v-if="open"
        ref="panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        tabindex="-1"
        class="fixed inset-y-0 right-0 z-[71] flex w-full max-w-[28.75rem] flex-col border-l border-line bg-surface text-fg shadow-[var(--shadow-deep)] outline-none"
      >
        <header class="flex items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <h2 id="cart-title" class="text-lg font-semibold tracking-tight">
            Tu carrito
            <span v-if="cart.count" class="mono tabular ml-1 text-sm font-normal text-fg-3">({{ cart.count }})</span>
          </h2>
          <button type="button" class="icon-btn !h-11 !w-11 hover:!translate-y-0" aria-label="Cerrar carrito" data-autofocus @click="cart.closeDrawer()">
            <X :size="18" aria-hidden="true" />
          </button>
        </header>

        <div class="min-h-0 flex-1 overflow-y-auto px-5 sm:px-6" data-lenis-prevent>
          <ul v-if="cart.notices.length" class="mt-4 space-y-1 rounded-[10px] border border-line-2 bg-paper-2 p-3 text-sm text-fg-2" role="status">
            <li v-for="n in cart.notices" :key="n">{{ n }}</li>
          </ul>

          <div v-if="!cart.lines.length" class="grid place-items-center py-16 text-center">
            <ShoppingBag :size="28" class="text-fg-3" aria-hidden="true" />
            <p class="mt-4 font-medium text-fg">Tu carrito está vacío</p>
            <p class="mt-1 max-w-[30ch] text-sm text-fg-3">Elige un paquete y la opción que prefieras para agregarlo.</p>
            <button type="button" class="btn btn-line btn-sm btn-plain mt-6" @click="cart.closeDrawer()">Ver paquetes</button>
          </div>

          <ul v-else class="divide-y divide-line">
            <li v-for="l in cart.lines" :key="`${l.item.productId}:${l.item.variantId}`" class="flex gap-4 py-5">
              <div class="grid h-[84px] w-[60px] shrink-0 place-items-center overflow-hidden rounded-[8px] border border-line bg-paper-2">
                <img v-if="l.product.image" :src="l.product.image" alt="" class="h-full w-full object-cover" loading="lazy" />
                <ShoppingBag v-else :size="18" class="text-fg-3" aria-hidden="true" />
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <p class="font-medium leading-snug text-fg">{{ l.product.name }}</p>
                    <p class="mt-0.5 text-sm text-fg-3">{{ l.variant.label }} · {{ price(l.variant.price) }} c/u</p>
                  </div>
                  <p class="tabular shrink-0 font-semibold text-fg">{{ money(l.lineTotal) }}</p>
                </div>
                <div class="mt-3 flex items-center justify-between gap-3">
                  <QtyStepper
                    :model-value="l.item.qty"
                    size="sm"
                    :max="l.product.maxQty || 20"
                    :label="`Cantidad de ${l.product.name}, ${l.variant.label}`"
                    @update:model-value="(n: number) => cart.setQty(l.item.productId, l.item.variantId, n)"
                  />
                  <button
                    type="button"
                    class="inline-flex h-11 items-center gap-1.5 rounded-[10px] px-2 text-sm text-fg-3 transition-colors hover:text-fg"
                    :aria-label="`Quitar ${l.product.name} (${l.variant.label}) del carrito`"
                    @click="cart.remove(l.item.productId, l.item.variantId)"
                  >
                    <Trash2 :size="15" aria-hidden="true" /> Quitar
                  </button>
                </div>
              </div>
            </li>
          </ul>
        </div>

        <footer v-if="cart.lines.length" class="border-t border-line px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
          <div aria-live="polite">
            <div class="flex items-baseline justify-between">
              <span class="text-sm text-fg-2">Productos</span>
              <span class="tabular font-semibold text-fg" :class="discount ? 'text-base' : 'text-lg'">{{ money(cart.catalogSubtotal) }}</span>
            </div>
            <template v-if="discount">
              <div class="mt-1.5 flex items-baseline justify-between gap-3 text-sm">
                <span class="min-w-0 text-fg-2">Descuento · {{ discount.label }}</span>
                <span class="tabular shrink-0 font-medium text-accent">−{{ money(discount.amount) }}</span>
              </div>
              <div class="mt-1.5 flex items-baseline justify-between border-t border-line pt-1.5">
                <span class="text-sm text-fg-2">Con descuento</span>
                <span class="tabular text-lg font-semibold text-fg">{{ money(cart.catalogSubtotal - discount.amount) }}</span>
              </div>
            </template>
          </div>
          <CouponField
            v-if="couponsEnabled"
            id="cart-coupon"
            class="mt-2"
            :applied="cart.couponCode"
            :discount="discount"
            :error="couponError"
            :busy="previewing"
            @apply="applyCoupon"
            @remove="removeCoupon"
          />
          <p class="mt-1 text-xs leading-relaxed text-fg-3">
            IVA incluido. El envío se calcula en el siguiente paso, antes de pagar.
          </p>
          <button type="button" class="btn btn-accent btn-block mt-4" @click="goCheckout">
            Continuar con la compra
            <span class="btn-orb"><ArrowRight :size="16" /></span>
          </button>
          <button type="button" class="mt-2 w-full py-2 text-center text-sm text-fg-2 hover:text-fg" @click="cart.closeDrawer()">
            Seguir viendo paquetes
          </button>
        </footer>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.cart-fade-enter-active,
.cart-fade-leave-active { transition: opacity 0.25s ease; }
.cart-fade-enter-from,
.cart-fade-leave-to { opacity: 0; }
.cart-sheet-enter-active { transition: transform 0.38s var(--ease-out); }
.cart-sheet-leave-active { transition: transform 0.22s ease-in; }
.cart-sheet-enter-from,
.cart-sheet-leave-to { transform: translate3d(100%, 0, 0); }
</style>
