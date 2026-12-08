<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { Check, ShoppingBag } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import QtyStepper from '@/components/store/QtyStepper.vue'
import NfcCardLineup from '@/components/products/NfcCardLineup.vue'
import { variantHint } from '@/components/store/variantHints'
import { buildWhatsAppUrl } from '@/config/contact'
import { price, type StoreProduct } from '@/services/storeApi'
import { useCartStore } from '@/stores/cart'

/**
 * Versión ligera de PackageCard para /tienda (blanco y negro, sin caja):
 * la imagen manda; abajo nombre, precio, opción de diseño y compra.
 * La lógica del carrito es la misma que en PackageCard.
 * Paquete de tarjetas NFC presentado como tarjeta comparable:
 * nombre + número de tarjetas, precio final grande que cambia con la opción
 * de diseño (control segmentado accesible: radios nativos), lo que incluye,
 * imagen del catálogo y cantidad + «Agregar al carrito».
 */
const props = defineProps<{ product: StoreProduct; canBuyOnline: boolean }>()
const cart = useCartStore()

const variantId = ref(props.product.variants[0]?.id ?? '')
const qty = ref(1)
const added = ref(false)
let addedTimer = 0

const variant = computed(() => props.product.variants.find((v) => v.id === variantId.value) ?? props.product.variants[0])
const hint = computed(() => (variant.value ? variantHint(variant.value.id) : ''))
const sellsOnline = computed(() => props.product.sellOnline && props.canBuyOnline)
const groupName = computed(() => `variant-${props.product.id}`)

/** «4 tarjetas» a partir del resumen o de lo que incluye ("4 tarjetas NFC + QR"). */
const cards = computed(() => {
  const src = [props.product.summary, ...props.product.includes].join(' ')
  const m = src.match(/(\d+)\s+tarjetas?/i)
  const n = m ? Number(m[1]) : /individual/i.test(props.product.name) ? 1 : 0
  return n
})
const cardsLabel = computed(() => (cards.value ? `${cards.value} ${cards.value === 1 ? 'tarjeta' : 'tarjetas'}` : ''))

const waUrl = computed(() => {
  const v = variant.value
  const parts = [`Hola, quiero cotizar: ${props.product.name}`]
  if (v && props.product.variants.length > 1) parts.push(`opción «${v.label}» (${price(v.price)} IVA incluido)`)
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
  <article class="pkg" :aria-labelledby="`p-${product.id}`">
    <!-- Imagen del catálogo -->
    <div
      class="pkg-media"
      :role="cards ? 'img' : undefined"
      :aria-label="cards ? `${cardsLabel} NFC con diseños del catálogo, cada una en su soporte de madera` : undefined"
    >
      <NfcCardLineup v-if="cards" :count="cards" :lead="product.image ?? undefined" />
      <img
        v-else-if="product.image"
        :src="product.image"
        :alt="`Producto ${product.name}`"
        class="pkg-img"
        width="320"
        height="512"
        loading="lazy"
        decoding="async"
      />
      <ShoppingBag v-else :size="26" class="text-fg-3" aria-hidden="true" />
      <span v-if="cardsLabel" class="pkg-count">{{ cardsLabel }}</span>
    </div>

    <div class="flex flex-1 flex-col pt-5">
      <h3 :id="`p-${product.id}`" class="pkg-name">{{ product.name }}</h3>
      <p v-if="product.summary" class="mt-1.5 text-[0.88rem] leading-snug text-fg-2">{{ product.summary }}</p>

      <!-- Precio final: cambia con la opción elegida -->
      <p class="mt-5 flex items-baseline gap-2" aria-live="polite">
        <span class="pkg-price tabular">{{ variant ? price(variant.price) : '—' }}</span>
        <span class="text-xs text-fg-3">MXN, IVA incluido</span>
      </p>

      <!-- Opción de diseño -->
      <fieldset v-if="product.variants.length > 1" class="mt-4">
        <legend class="mb-2 text-[0.8rem] font-medium text-fg-2">Elige una opción</legend>
        <div class="pkg-seg">
          <label v-for="v in product.variants" :key="v.id" class="pkg-opt" :class="v.id === variantId ? 'is-on' : ''">
            <input v-model="variantId" type="radio" :name="groupName" :value="v.id" class="sr-only" />
            <span class="min-w-0 flex-1 truncate">{{ v.label }}</span>
            <span class="tabular shrink-0 font-semibold">{{ price(v.price) }}</span>
          </label>
        </div>
        <p v-if="hint" class="mt-2.5 text-[0.8rem] leading-relaxed text-fg-3">{{ hint }}</p>
      </fieldset>

      <ul v-if="product.includes.length" class="mt-5 space-y-2" :aria-label="`Incluye ${product.name}`">
        <li v-for="inc in product.includes" :key="inc" class="flex items-start gap-2.5 text-[0.88rem] text-fg-2">
          <Check :size="15" class="pkg-check mt-[3px] shrink-0" aria-hidden="true" />
          <span>{{ inc }}</span>
        </li>
      </ul>

      <!-- Compra -->
      <div class="mt-auto pt-6">
        <div v-if="sellsOnline" class="flex flex-wrap items-center gap-2.5">
          <QtyStepper v-model="qty" :max="product.maxQty || 20" :label="`Cantidad de ${product.name}`" size="sm" />
          <button type="button" class="btn btn-black btn-plain btn-sm min-h-[44px] min-w-0 flex-1 whitespace-normal text-center leading-tight" @click="add">
            <component :is="added ? Check : ShoppingBag" :size="16" aria-hidden="true" />
            {{ added ? 'Agregado' : 'Agregar' }}<span class="max-[400px]:hidden">&nbsp;al carrito</span>
          </button>
        </div>
        <a v-else :href="waUrl" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain w-full">
          <WhatsAppIcon :size="17" />
          Cotizar por WhatsApp
        </a>
        <p class="sr-only" aria-live="polite">{{ added ? `${product.name} agregado al carrito.` : '' }}</p>
      </div>
    </div>
  </article>
</template>

<style scoped>
.pkg { display: flex; flex-direction: column; }

.pkg-media {
  position: relative;
  display: grid;
  place-items: center;
  height: 14.4rem;
  padding-inline: 1rem;
  overflow: hidden;
  border-radius: 8px;
  background: #F4F4F4;
  transition: background-color 0.4s ease;
}
:global([data-theme='dark'] .pkg-media) { background: var(--c-paper-2); }
.pkg:hover .pkg-media { background: #EDEDED; }
:global([data-theme='dark'] .pkg:hover .pkg-media) { background: var(--c-surface); }
.pkg-img {
  height: 11.6rem;
  width: auto;
  aspect-ratio: 5 / 8;
  object-fit: cover;
  border-radius: 8px;
  transform: rotate(-3deg);
  transition: transform 0.5s var(--ease-out);
}
.pkg:hover .pkg-img { transform: rotate(0deg) translateY(-3px); }
.pkg-count {
  position: absolute;
  left: 12px;
  top: 12px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--c-fg);
}
.pkg-name {
  font-size: 1.32rem;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.02em;
  color: var(--c-fg);
}
.pkg-price {
  font-size: clamp(2rem, 2.6vw, 2.5rem);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.03em;
  color: var(--c-fg);
}
.pkg-seg { display: grid; border-top: 1px solid var(--c-line); }
.pkg-opt {
  position: relative;
  display: flex;
  min-height: 44px;
  cursor: pointer;
  align-items: center;
  gap: 0.75rem;
  padding: 0 0.2rem 0 0.9rem;
  border-bottom: 1px solid var(--c-line);
  font-size: 0.86rem;
  color: var(--c-fg-2);
  transition: color 0.2s ease;
}
.pkg-opt::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  width: 7px;
  height: 7px;
  margin-top: -3.5px;
  border-radius: 50%;
  border: 1.5px solid var(--c-line-2);
  transition: background-color 0.2s ease, border-color 0.2s ease;
}
.pkg-opt:hover { color: var(--c-fg); }
.pkg-opt.is-on { color: var(--c-fg); font-weight: 500; }
.pkg-opt.is-on::before { background: var(--c-accent); border-color: var(--c-accent); }
.pkg-opt:has(input:focus-visible) { outline: 2px solid var(--c-accent); outline-offset: 1px; }
.pkg-check { color: var(--c-fg); }
@media (prefers-reduced-motion: reduce) {
  .pkg-img, .pkg-media { transition: none; }
}
</style>
