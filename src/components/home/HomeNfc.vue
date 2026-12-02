<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { ArrowUpRight, ShoppingBag } from '@lucide/vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { usePhotoParallax } from '@/composables/usePhotoParallax'
import { NFC_PRICING, nfcIndividual } from '@/data/nfc'
import { formatMXN } from '@/utils/format'

/**
 * Producto DASTI en la home: banda compacta y clara. La historia completa por
 * pasos vive en /productos/tarjetas-nfc; aquí se presenta el producto con una
 * vitrina en 3D (diseños reales del catálogo, cada uno en su soporte de madera;
 * se gira con el dedo o el ratón), una foto real, el precio de entrada y dos accesos.
 * three se carga sólo cuando la banda se acerca a la pantalla (NfcShowcase3D).
 * La home se centra en los servicios de TI; esto es un complemento.
 */
const NfcShowcase3D = defineAsyncComponent(() => import('@/components/three/NfcShowcase3D.vue'))
const fromPrice = `${formatMXN(nfcIndividual.fromPrice)} ${NFC_PRICING.currency}`

/* Diseños reales en la vitrina */
const showcaseIds = ['whatsapp-01', 'wifi-01', 'google-maps-01', 'instagram-01', 'menu-digital-01']

/* La foto real se desplaza a otro ritmo con el scroll (sólo escritorio) */
const photosRef = ref<HTMLElement>()
usePhotoParallax(photosRef, 14)
</script>

<template>
  <section class="stage nfc-band" aria-labelledby="nfc-home-title">
    <div class="shell section-sm">
      <div class="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <div class="lg:col-span-6 xl:col-span-5">
          <h2 id="nfc-home-title" v-reveal="'clip'" class="display-3 text-balance text-fg">
            Tarjetas NFC para tu negocio, hechas por DASTI.
          </h2>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="mt-4 max-w-md text-[1rem] leading-relaxed text-fg-2">
            Tus clientes acercan su teléfono y llegan directo a tu WhatsApp, tu WiFi, tus reseñas o tus redes. Cada
            tarjeta incluye su soporte de madera.
          </p>
          <p class="mt-6 text-fg">
            <span class="text-sm text-fg-3">Desde</span>
            <span class="ml-1 text-[1.6rem] font-semibold tracking-[-0.02em]">{{ fromPrice }}</span>
            <span class="ml-2 text-sm text-fg-3">{{ NFC_PRICING.vatLabel }}</span>
          </p>
          <div class="mt-6 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
            <RouterLink to="/productos/tarjetas-nfc" class="btn btn-ink">
              Ver tarjetas NFC
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
            <RouterLink to="/tienda" class="btn btn-line">
              Tienda en línea
              <span class="btn-orb"><ShoppingBag :size="16" /></span>
            </RouterLink>
          </div>
          <a href="https://redirecciones.dasti.cloud" target="_blank" rel="noopener noreferrer" class="client-link mt-5">
            ¿Ya eres cliente? <span class="font-medium text-fg">Entra a tu sistema de tarjetas</span>
            <ArrowUpRight :size="14" aria-hidden="true" />
            <span class="sr-only">(se abre en otra pestaña)</span>
          </a>
        </div>

        <!-- Vitrina 3D con diseños reales del catálogo + foto real del soporte -->
        <div ref="photosRef" class="nfc-stage lg:col-span-6 xl:col-span-6 xl:col-start-7">
          <div class="nfc-stage__card" v-reveal="'image'">
            <NfcShowcase3D :ids="showcaseIds" />
          </div>
          <div class="nfc-stage__photo" data-par="1.4">
            <SitePhoto
              v-reveal="{ variant: 'image', delay: 160 }"
              photo="nfcSoportes"
              sizes="(min-width: 1024px) 16vw, 38vw"
              caption="Con su soporte de madera."
            />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.client-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 44px;
  font-size: 0.92rem;
  color: var(--c-fg-2);
  text-decoration: underline;
  text-decoration-color: var(--c-line-2);
  text-underline-offset: 4px;
  transition: text-decoration-color 0.2s ease;
}
.client-link:hover { text-decoration-color: var(--c-wood); }

.nfc-band { background: var(--c-wood-soft); }

.nfc-stage {
  position: relative;
  max-width: 38rem;
  margin-inline: auto;
  width: 100%;
}
.nfc-stage__card { height: min(33rem, 104vw); }
/* Foto real arriba a la izquierda: sobre el «cielo» vacío de la vitrina, sin tapar las tarjetas */
.nfc-stage__photo {
  position: absolute;
  left: -0.75rem;
  top: -0.5rem;
  width: clamp(6rem, 20%, 8rem);
  transform: rotate(-4deg);
  filter: drop-shadow(0 18px 30px rgba(18, 60, 143, 0.18));
  pointer-events: none;
}
.nfc-stage__photo :deep(.site-photo__caption) { line-height: 1.35; font-size: 0.78rem; }
@media (max-width: 639px) {
  /* En el teléfono la foto va debajo de la vitrina, sin encimarse */
  .nfc-stage__photo { position: static; width: 10rem; margin: 1.25rem auto 0; }
}
</style>
