<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { ArrowUpRight, ShoppingBag, MessageCircle, Wifi, Star, Camera, UtensilsCrossed } from '@lucide/vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { usePhotoParallax } from '@/composables/usePhotoParallax'
import { NFC_PRICING, nfcIndividual } from '@/data/nfc'
import { formatMXN } from '@/utils/format'
import { useGsap } from '@/composables/useGsap'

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

/* A dónde llega el cliente al acercar su teléfono: flotan alrededor de la vitrina */
const destinations = [
  { label: 'WhatsApp', icon: MessageCircle, color: '#1FA855', cls: 'd1' },
  { label: 'WiFi', icon: Wifi, color: '#2563EB', cls: 'd2' },
  { label: 'Reseñas', icon: Star, color: '#E8A400', cls: 'd3' },
  { label: 'Instagram', icon: Camera, color: '#D62976', cls: 'd4' },
  { label: 'Menú', icon: UtensilsCrossed, color: '#C2410C', cls: 'd5' },
]

/* Entrada: los destinos salen de la vitrina y el precio cuenta hacia arriba */
const bandRef = ref<HTMLElement>()
const priceEl = ref<HTMLElement>()
useGsap(bandRef, ({ gsap }) => {
  gsap.from('.nfc-dest', {
    scale: 0,
    x: (i: number) => [-60, 80, -40, 90, -70][i] ?? 0,
    y: (i: number) => [80, 60, -60, -50, 40][i] ?? 0,
    opacity: 0,
    stagger: 0.12,
    duration: 0.9,
    ease: 'back.out(1.8)',
    scrollTrigger: { trigger: '.nfc-stage', start: 'top 70%' },
  })
  if (priceEl.value) {
    const target = nfcIndividual.fromPrice
    const obj = { v: 0 }
    gsap.to(obj, {
      v: target,
      duration: 1.4,
      ease: 'power2.out',
      scrollTrigger: { trigger: priceEl.value, start: 'top 85%' },
      onUpdate: () => priceEl.value && (priceEl.value.textContent = `${formatMXN(Math.round(obj.v))} ${NFC_PRICING.currency}`),
    })
  }
})
</script>

<template>
  <section ref="bandRef" class="stage nfc-band" aria-labelledby="nfc-home-title">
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
            <span ref="priceEl" class="ml-1 text-[1.6rem] font-semibold tabular-nums tracking-[-0.02em]">{{ fromPrice }}</span>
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
          <!-- Ondas de lectura NFC detrás de la vitrina -->
          <div class="nfc-waves" aria-hidden="true"><i /><i /><i /></div>
          <ul class="nfc-dests" aria-label="A dónde llegan tus clientes">
            <li v-for="d in destinations" :key="d.label" class="nfc-dest" :class="d.cls" :style="{ '--dc': d.color }">
              <span class="nfc-dest__ico"><component :is="d.icon" :size="16" aria-hidden="true" /></span>{{ d.label }}
            </li>
          </ul>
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
.nfc-stage__card { position: relative; z-index: 1; height: min(33rem, 104vw); }

/* Ondas NFC: anillos que salen del centro de la vitrina */
.nfc-waves { position: absolute; left: 50%; top: 46%; width: 0; height: 0; pointer-events: none; }
.nfc-waves i {
  position: absolute; left: 50%; top: 50%;
  width: min(30rem, 90vw); aspect-ratio: 1; border-radius: 50%;
  border: 1.5px solid color-mix(in srgb, var(--c-wood) 45%, transparent);
  transform: translate(-50%, -50%) scale(0.2); opacity: 0;
  animation: nfc-wave 3.6s cubic-bezier(0.2, 0.6, 0.3, 1) infinite;
}
.nfc-waves i:nth-child(2) { animation-delay: 1.2s; }
.nfc-waves i:nth-child(3) { animation-delay: 2.4s; }
@keyframes nfc-wave { 0% { transform: translate(-50%, -50%) scale(0.2); opacity: 0.9; } 100% { transform: translate(-50%, -50%) scale(1.15); opacity: 0; } }

/* Destinos flotando alrededor */
.nfc-dests { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
.nfc-dest {
  position: absolute;
  display: inline-flex; align-items: center; gap: 8px;
  padding: 6px 14px 6px 6px; border-radius: 999px;
  background: #fff; color: #111; font-size: 0.88rem; font-weight: 600;
  box-shadow: 0 10px 24px -12px rgba(0, 0, 0, 0.35);
  animation: nfc-float 5s ease-in-out infinite;
}
.nfc-dest__ico { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--dc); color: #fff; }
.d1 { right: -2%; top: 8%; animation-delay: -0.4s; }
.d2 { left: -4%; top: 40%; animation-delay: -1.6s; }
.d3 { right: -6%; top: 46%; animation-delay: -2.4s; }
.d4 { left: 6%; bottom: 8%; animation-delay: -3.1s; }
.d5 { right: 8%; bottom: 2%; animation-delay: -0.9s; }
@keyframes nfc-float { 0%, 100% { translate: 0 0; } 50% { translate: 0 -10px; } }
@media (max-width: 639px) {
  .nfc-dest { font-size: 0.78rem; padding: 4px 10px 4px 4px; }
  .nfc-dest__ico { width: 22px; height: 22px; }
  .d2 { left: 0; } .d3 { right: 0; } .d1 { right: 2%; }
}
@media (prefers-reduced-motion: reduce) { .nfc-waves i, .nfc-dest { animation: none; } .nfc-waves { display: none; } }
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
