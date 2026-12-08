<script setup lang="ts">
import { Check } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { nfcEnterprise, nfcMessageUrl, NFC_STAND } from '@/data/nfc'

/**
 * Plan Empresarial en /tienda: mismo contenido que EnterpriseCard, sin caja
 * ni fondo azul. Foto real a la izquierda, texto directo sobre la página y
 * reglas finas. Sólo cotización por WhatsApp.
 */
const waUrl = nfcMessageUrl(nfcEnterprise.message)
</script>

<template>
  <article class="ent grid gap-8 border-t border-line pt-8 lg:grid-cols-12 lg:gap-10" aria-labelledby="p-plan-empresarial">
    <div class="lg:col-span-4">
      <SitePhoto photo="nfcRedes" ratio="4/3" sizes="(min-width: 1024px) 30vw, 100vw" />
    </div>

    <div class="lg:col-span-5">
      <p class="text-sm font-medium text-fg-2">Recomendado · {{ nfcEnterprise.quantityLabel }}</p>
      <h3 id="p-plan-empresarial" class="ent-name mt-3">{{ nfcEnterprise.name }}</h3>
      <p class="mt-2 text-[0.95rem] leading-relaxed text-fg-2">{{ nfcEnterprise.tagline }}</p>
      <ul class="mt-5 grid gap-2 sm:grid-cols-2" :aria-label="`Incluye ${nfcEnterprise.name}`">
        <li v-for="inc in nfcEnterprise.includes" :key="inc" class="flex items-start gap-2.5 text-[0.9rem] text-fg-2">
          <Check :size="15" class="mt-[3px] shrink-0 text-fg" aria-hidden="true" />
          <span>{{ inc }}</span>
        </li>
        <li class="flex items-start gap-2.5 text-[0.9rem] text-fg-2">
          <Check :size="15" class="mt-[3px] shrink-0 text-fg" aria-hidden="true" />
          <span>{{ NFC_STAND.enterpriseLabel }}</span>
        </li>
      </ul>
    </div>

    <div class="flex flex-col justify-center gap-4 lg:col-span-3">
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
</style>
