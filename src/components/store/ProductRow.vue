<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { Check, ShoppingBag } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import QtyStepper from '@/components/store/QtyStepper.vue'
import { variantHint } from '@/components/store/variantHints'
import { buildWhatsAppUrl } from '@/config/contact'
import { price, type StoreProduct } from '@/services/storeApi'
import { useCartStore } from '@/stores/cart'

const props = defineProps<{ product: StoreProduct; canBuyOnline: boolean }>()
const cart = useCartStore()

const variantId = ref(props.product.variants[0]?.id ?? '')
const qty = ref(1)
const added = ref(false)
let addedTimer = 0

const variant = computed(() => props.product.variants.find((v) => v.id === variantId.value) ?? props.product.variants[0])
const hint = computed(() => (variant.value ? variantHint(variant.value.id) : ''))
const sellsOnline = computed(() => props.product.sellOnline && props.canBuyOnline)
const multi = computed(() => props.product.variants.length > 1)
const groupName = computed(() => `variant-${props.product.id}`)

const waUrl = computed(() => {
  const v = variant.value
  const parts = [`Hola, quiero cotizar: ${props.product.name}`]
  if (v && multi.value) parts.push(`opción «${v.label}» (${price(v.price)} IVA incluido)`)
  if (qty.value > 1) parts.push(`cantidad: ${qty.value}`)
  return buildWhatsAppUrl(`${parts.join(', ')}. Vi el precio en la tienda en línea de DASTI.`)
})

function add() {
  if (!variant.value) return
  cart.add(props.product.id, variant.value.id, qty.value)
  qty.value = 1
  added.value = true
  window.clearTimeout(addedTimer)
  addedTimer = window.setTimeout(() => (added.value = false), 2200)
}
onBeforeUnmount(() => window.clearTimeout(addedTimer))
</script>

<template>
  <article class="grid grid-cols-[84px_minmax(0,1fr)] gap-x-5 gap-y-6 py-8 sm:grid-cols-[148px_minmax(0,1fr)] sm:gap-8 lg:grid-cols-[168px_minmax(0,1fr)_minmax(0,430px)] lg:gap-10 lg:py-10" :aria-labelledby="`p-${product.id}`">
    <!-- Imagen -->
    <div class="flex items-start">
      <div class="relative grid w-full place-items-center sm:rounded-[14px] sm:bg-wood-soft sm:px-5 sm:py-5">
        <img
          v-if="product.image"
          :src="product.image"
          :alt="`Diseño de ejemplo de ${product.name}`"
          class="aspect-[5/8] w-full rounded-[8px] object-cover shadow-[var(--shadow-soft)]"
          width="320"
          height="512"
          loading="lazy"
          decoding="async"
        />
        <div v-else class="grid aspect-[5/8] w-full place-items-center rounded-[8px] border border-dashed border-line-2">
          <ShoppingBag :size="22" class="text-fg-3" aria-hidden="true" />
        </div>
      </div>
    </div>

    <!-- Descripción -->
    <div class="min-w-0">
      <h3 :id="`p-${product.id}`" class="title-4 text-fg">{{ product.name }}</h3>
      <p v-if="product.summary" class="mt-2 max-w-[52ch] text-[0.95rem] leading-relaxed text-fg-2">{{ product.summary }}</p>
      <ul v-if="product.includes.length" class="mt-5 space-y-2" :aria-label="`Incluye ${product.name}`">
        <li v-for="inc in product.includes" :key="inc" class="flex items-start gap-2.5 text-sm text-fg-2">
          <Check :size="15" class="mt-[3px] shrink-0 text-accent" aria-hidden="true" />
          <span>{{ inc }}</span>
        </li>
      </ul>
      <p v-if="!sellsOnline" class="mt-5 text-sm text-fg-3">
        Este paquete se cotiza directamente con DASTI; confirmamos disponibilidad y tiempos por WhatsApp.
      </p>
    </div>

    <!-- Precio y compra -->
    <div class="col-span-2 min-w-0 lg:col-span-1">
      <fieldset v-if="multi">
        <legend class="mb-3 text-sm font-medium text-fg">Elige una opción</legend>
        <div class="overflow-hidden rounded-[12px] border border-line-2">
          <label
            v-for="(v, i) in product.variants"
            :key="v.id"
            class="relative flex min-h-[52px] cursor-pointer items-center gap-3 px-4 py-3 transition-colors"
            :class="[
              i > 0 ? 'border-t border-line' : '',
              v.id === variantId ? 'bg-accent-soft' : 'hover:bg-paper-2',
            ]"
          >
            <input v-model="variantId" type="radio" :name="groupName" :value="v.id" class="peer sr-only" />
            <span
              class="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface"
              :class="v.id === variantId ? 'border-accent' : 'border-line-2'"
              aria-hidden="true"
            >
              <span class="h-2 w-2 rounded-full bg-accent transition-transform" :class="v.id === variantId ? 'scale-100' : 'scale-0'" />
            </span>
            <span class="min-w-0 flex-1 text-[0.93rem]" :class="v.id === variantId ? 'font-medium text-fg' : 'text-fg-2'">{{ v.label }}</span>
            <span class="tabular text-[0.98rem] font-semibold text-fg">{{ price(v.price) }}</span>
          </label>
        </div>
        <p v-if="hint" class="mt-3 text-[0.82rem] leading-relaxed text-fg-3" aria-live="polite">{{ hint }}</p>
      </fieldset>
      <div v-else-if="variant" class="flex items-baseline justify-between gap-3 rounded-[12px] border border-line-2 px-4 py-3">
        <span class="text-[0.93rem] text-fg-2">{{ variant.label }}</span>
        <span class="tabular text-lg font-semibold text-fg">{{ price(variant.price) }}</span>
      </div>

      <p class="mt-4 text-xs text-fg-3">Precio final en pesos mexicanos, IVA incluido.</p>

      <div class="mt-4 flex flex-wrap items-center gap-3">
        <template v-if="sellsOnline">
          <QtyStepper v-model="qty" :max="product.maxQty || 20" :label="`Cantidad de ${product.name}`" />
          <button type="button" class="btn btn-ink btn-plain min-w-0 flex-1" @click="add">
            <component :is="added ? Check : ShoppingBag" :size="17" aria-hidden="true" />
            {{ added ? 'Agregado al carrito' : 'Agregar al carrito' }}
          </button>
        </template>
        <a v-else :href="waUrl" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain flex-1">
          <WhatsAppIcon :size="17" />
          Cotizar por WhatsApp
        </a>
      </div>
      <p class="sr-only" aria-live="polite">{{ added ? `${product.name} agregado al carrito.` : '' }}</p>
    </div>
  </article>
</template>
