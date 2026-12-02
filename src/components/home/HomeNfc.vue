<script setup lang="ts">
import { ArrowUpRight, ShoppingBag } from '@lucide/vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { ref } from 'vue'
import { usePhotoParallax } from '@/composables/usePhotoParallax'
import { NFC_PRICING, nfcIndividual } from '@/data/nfc'
import { formatMXN } from '@/utils/format'

/**
 * Producto DASTI en la home: banda compacta y clara. La historia completa por
 * pasos (con la tarjeta 3D) vive en /productos/tarjetas-nfc; aquí sólo se
 * presenta el producto con fotos reales, el precio de entrada y dos accesos.
 * La home se centra en los servicios de TI; esto es un complemento.
 */
const fromPrice = `${formatMXN(nfcIndividual.fromPrice)} ${NFC_PRICING.currency}`

/* Las dos fotos reales se desplazan a distinto ritmo con el scroll (sólo escritorio) */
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
        </div>

        <!-- Fotos reales, completas: columnas proporcionales a cada foto (3:4 y 9:16) -->
        <div ref="photosRef" class="real-photos lg:col-span-6 xl:col-span-6 xl:col-start-7">
          <SitePhoto
            v-reveal="'image'"
            data-par="0.6"
            photo="nfcSoportes"
            sizes="(min-width: 1024px) 26vw, 56vw"
            caption="Tarjetas NFC hechas por DASTI."
          />
          <SitePhoto
            v-reveal="{ variant: 'image', delay: 120 }"
            data-par="1.4"
            photo="nfcRedes"
            sizes="(min-width: 1024px) 20vw, 44vw"
            caption="Una para cada red."
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.nfc-band { background: var(--c-wood-soft); }

.real-photos {
  display: grid;
  grid-template-columns: minmax(0, 0.75fr) minmax(0, 0.5638fr);
  gap: clamp(10px, 1.4vw, 18px);
  align-items: start;
  /* Alto máximo ~ 60vh en escritorio: el ancho se limita en proporción */
  max-width: min(100%, calc(min(60vh, 35rem) * 1.3125));
  margin-inline: auto;
}
.real-photos :deep(.site-photo__caption) { line-height: 1.4; }
</style>
