<script setup lang="ts">
import { computed, useId } from 'vue'
import { Check, Gift, ShoppingBag } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { nfcDesignModes, nfcStandLabel, NFC_STAND, type NfcDesignMode, type NfcModePrices } from '@/data/nfc'
import { formatMXN } from '@/utils/format'

/**
 * Paquete NFC en la página de producto: misma presentación que en /tienda
 * (nombre + número de tarjetas, precio final grande que cambia con la
 * modalidad, lo que incluye e imagen del catálogo). Pide por WhatsApp con la
 * modalidad elegida (`orderHref`) o lleva a la tienda en línea.
 */
const props = withDefaults(
  defineProps<{
    name: string
    cards: number
    prices: NfcModePrices
    includes: string[]
    image: string
    orderHref: string
    storeRoute: string
    conditions?: Partial<Record<NfcDesignMode, string>>
    tone?: 'sky' | 'leaf' | 'sun' | 'coral'
  }>(),
  { tone: 'sky' },
)
const mode = defineModel<NfcDesignMode>({ required: true })
const uid = useId()
const hint = computed(() =>
  mode.value === 'lista' ? 'Eliges uno de nuestros diseños de catálogo. Lo configuramos y te lo entregamos listo.' : props.conditions?.[mode.value] ?? '',
)
const modeLabel = computed(() => nfcDesignModes.find((m) => m.id === mode.value)?.label ?? '')
</script>

<template>
  <article class="pkg" :class="`tone-${tone}`" :aria-labelledby="`${uid}-t`">
    <div class="pkg-media">
      <img :src="image" :alt="`Tarjeta NFC con diseño de catálogo, ejemplo del paquete ${name}`" class="pkg-img" width="320" height="512" loading="lazy" decoding="async" />
      <span class="pkg-count">{{ cards }} {{ cards === 1 ? 'tarjeta' : 'tarjetas' }}</span>
    </div>

    <div class="flex flex-1 flex-col p-5 sm:p-6">
      <h3 :id="`${uid}-t`" class="pkg-name">{{ name }}</h3>

      <p class="mt-4 flex items-baseline gap-2" aria-live="polite">
        <span class="pkg-price tabular">{{ formatMXN(prices[mode]) }}</span>
        <span class="text-xs text-fg-3">MXN, IVA incluido</span>
      </p>

      <fieldset class="mt-4">
        <legend class="mb-2 text-[0.86rem] font-medium text-fg-2">Elige una opción</legend>
        <div class="pkg-seg">
          <label v-for="m in nfcDesignModes" :key="m.id" class="pkg-opt" :class="mode === m.id ? 'is-on' : ''">
            <input v-model="mode" type="radio" :name="`${uid}-modo`" :value="m.id" class="sr-only" />
            <span class="min-w-0 flex-1 truncate">{{ m.label }}</span>
            <span class="tabular shrink-0 font-semibold">{{ formatMXN(prices[m.id]) }}</span>
          </label>
        </div>
        <p v-if="hint" class="mt-2.5 text-[0.86rem] leading-relaxed text-fg-3">{{ hint }}</p>
      </fieldset>

      <ul class="mt-5 space-y-2" :aria-label="`Incluye ${name}`">
        <li v-for="f in includes" :key="f" class="flex items-start gap-2.5 text-[0.94rem] text-fg-2">
          <Check :size="15" class="pkg-check mt-[3px] shrink-0" aria-hidden="true" />
          <span>{{ f }}</span>
        </li>
      </ul>
      <p class="pkg-stand mt-4">
        <Gift :size="14" class="mt-0.5 shrink-0" aria-hidden="true" />
        <span>{{ nfcStandLabel(cards) }} · {{ NFC_STAND.costLabel }}</span>
      </p>

      <div class="mt-auto grid gap-2 pt-6">
        <a
          :href="orderHref"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-ink btn-plain btn-sm min-h-[44px]"
          :aria-label="`Pedir ${name} (${modeLabel}) por WhatsApp`"
        >
          <WhatsAppIcon :size="15" />
          Hacer mi pedido
        </a>
        <RouterLink :to="storeRoute" class="btn btn-line btn-plain btn-sm min-h-[44px]" :aria-label="`Comprar ${name} en línea en la tienda DASTI`">
          <ShoppingBag :size="15" aria-hidden="true" />
          Comprar en línea
        </RouterLink>
      </div>
    </div>
  </article>
</template>

<style scoped>
.pkg {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: var(--r-xl);
  border: 1px solid var(--c-line);
  background: var(--c-surface);
  box-shadow: var(--shadow-soft);
}
.tone-sky { --tone: var(--c-accent); --tone-soft: var(--c-sky-soft); }
.tone-leaf { --tone: var(--c-leaf); --tone-soft: var(--c-leaf-soft); }
.tone-sun { --tone: var(--c-sun); --tone-soft: var(--c-sun-soft); }
.tone-coral { --tone: var(--c-coral); --tone-soft: var(--c-coral-soft); }
.pkg-media {
  position: relative;
  display: grid;
  place-items: center;
  height: 13.75rem;
  background: var(--tone-soft);
}
.pkg-img {
  height: 11.1rem;
  width: auto;
  aspect-ratio: 5 / 8;
  object-fit: cover;
  border-radius: 10px;
  box-shadow: var(--shadow-float);
  transform: rotate(-3deg);
  transition: transform 0.5s var(--ease-out);
}
.pkg:hover .pkg-img { transform: rotate(0deg) translateY(-3px); }
.pkg-count {
  position: absolute;
  left: 14px;
  top: 14px;
  border-radius: 8px;
  padding: 0.3rem 0.65rem;
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--c-fg);
  background: var(--c-surface);
}
.pkg-name { font-size: 1.32rem; font-weight: 600; line-height: 1.15; letter-spacing: -0.02em; color: var(--c-fg); }
.pkg-price { font-size: clamp(2rem, 2.6vw, 2.5rem); font-weight: 600; line-height: 1; letter-spacing: -0.03em; color: var(--c-fg); }
.pkg-seg { display: grid; gap: 4px; padding: 4px; border-radius: 12px; background: var(--c-paper-2); }
.pkg-opt {
  display: flex;
  min-height: 44px;
  cursor: pointer;
  align-items: center;
  gap: 0.75rem;
  padding: 0 0.8rem;
  border-radius: 9px;
  font-size: 0.92rem;
  color: var(--c-fg-2);
  transition: background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease;
}
.pkg-opt:hover { color: var(--c-fg); }
.pkg-opt.is-on { background: var(--c-surface); color: var(--c-fg); box-shadow: var(--shadow-soft), inset 3px 0 0 var(--tone); }
.pkg-opt:has(input:focus-visible) { outline: 2px solid var(--c-accent); outline-offset: 1px; }
.pkg-check { color: var(--tone); }
.pkg-stand {
  display: flex;
  gap: 0.5rem;
  border-radius: 10px;
  padding: 0.5rem 0.7rem;
  font-size: 0.86rem;
  line-height: 1.35;
  color: var(--c-fg-2);
  background: var(--c-wood-soft);
}
.pkg-stand :deep(svg) { color: var(--c-wood); }
@media (prefers-reduced-motion: reduce) {
  .pkg-img { transition: none; }
}
</style>
