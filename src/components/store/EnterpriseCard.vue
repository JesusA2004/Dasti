<script setup lang="ts">
import { Check } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { nfcEnterprise, nfcMessageUrl, NFC_STAND } from '@/data/nfc'

/**
 * Plan Empresarial (7 o más tarjetas): tarjeta ancha y distinta, sólo cotización.
 * No se compra en línea; el botón abre WhatsApp con el mensaje oficial (src/data/nfc.ts).
 * `waHref` permite que otra página use su propio enlace de WhatsApp.
 */
const props = defineProps<{ waHref?: string }>()
const waUrl = props.waHref ?? nfcMessageUrl(nfcEnterprise.message)
</script>

<template>
  <article class="ent grid overflow-hidden lg:grid-cols-12" aria-labelledby="p-plan-empresarial">
    <div class="p-3 lg:col-span-4 lg:p-4">
      <SitePhoto photo="nfcRedes" ratio="4/3" sizes="(min-width: 1024px) 30vw, 100vw" />
    </div>

    <div class="px-5 pb-2 pt-4 sm:px-7 lg:col-span-5 lg:py-8 lg:pl-6 lg:pr-4">
      <p class="flex flex-wrap items-center gap-2">
        <span class="ent-tag">Recomendado</span>
        <span class="text-sm font-medium text-fg-2">{{ nfcEnterprise.quantityLabel }}</span>
      </p>
      <h3 id="p-plan-empresarial" class="ent-name mt-3">{{ nfcEnterprise.name }}</h3>
      <p class="mt-2 text-[0.95rem] leading-relaxed text-fg-2">{{ nfcEnterprise.tagline }}</p>
      <ul class="mt-5 grid gap-2 sm:grid-cols-2" :aria-label="`Incluye ${nfcEnterprise.name}`">
        <li v-for="inc in nfcEnterprise.includes" :key="inc" class="flex items-start gap-2.5 text-[0.9rem] text-fg-2">
          <Check :size="15" class="ent-check mt-[3px] shrink-0" aria-hidden="true" />
          <span>{{ inc }}</span>
        </li>
        <li class="flex items-start gap-2.5 text-[0.9rem] text-fg-2">
          <Check :size="15" class="ent-check mt-[3px] shrink-0" aria-hidden="true" />
          <span>{{ NFC_STAND.enterpriseLabel }}</span>
        </li>
      </ul>
    </div>

    <div class="flex flex-col justify-center gap-4 px-5 pb-6 pt-4 sm:px-7 lg:col-span-3 lg:py-8 lg:pl-2">
      <div>
        <p class="ent-price">{{ nfcEnterprise.priceLabel }}</p>
        <p class="mt-1.5 text-sm text-fg-2">Para {{ nfcEnterprise.quantityLabel }}.</p>
      </div>
      <a :href="waUrl" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain w-full">
        <WhatsAppIcon :size="17" />
        Cotizar por WhatsApp
      </a>
      <p class="text-xs leading-relaxed text-fg-3">Este plan no se compra en línea: lo cotizamos contigo.</p>
    </div>
  </article>
</template>

<style scoped>
.ent {
  border-radius: var(--r-xl);
  background: var(--c-sky-soft);
  border: 1px solid color-mix(in srgb, var(--c-accent) 18%, var(--c-line));
}
.ent-tag {
  border-radius: 8px;
  padding: 0.28rem 0.65rem;
  font-size: 0.78rem;
  font-weight: 600;
  color: #fff;
  background: var(--c-accent);
}
.ent-name {
  font-size: clamp(1.6rem, 2.4vw, 2rem);
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.025em;
  color: var(--c-fg);
}
.ent-price {
  font-size: clamp(1.6rem, 2.2vw, 1.9rem);
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.025em;
  color: var(--c-fg);
}
.ent-check { color: var(--c-accent); }
</style>
