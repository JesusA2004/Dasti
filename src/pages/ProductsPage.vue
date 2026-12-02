<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight, ShoppingBag } from '@lucide/vue'
import '@/components/home/visuals/visuals.css'
import { useAmbient } from '@/components/home/visuals/useAmbient'
import { useGsap } from '@/composables/useGsap'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import { NFC_PRICING, NFC_STAND, nfcCardTypes, nfcIndividual } from '@/data/nfc'
import { formatMXN } from '@/utils/format'

/**
 * /productos — líneas de producto de DASTI:
 *  1. Tarjetas inteligentes NFC: fotos reales del producto (nfcSoportes,
 *     nfcRedes) y diseños reales del catálogo (/img/products/nfc/3d).
 *  2. Tienda en línea (/tienda): compra con tarjeta de crédito o débito.
 *     (No nombrar públicamente al procesador de pagos.)
 * Movimiento: la segunda foto se desplaza con el scroll (parallax moderado,
 * sólo escritorio) y la línea del recorrido de compra fluye con calma
 * (pausada fuera de pantalla).
 */
const designs = [
  { src: '/img/products/nfc/3d/google-maps-modelo-01.webp', alt: 'Diseño para reseñas en Google Maps' },
  { src: '/img/products/nfc/3d/whatsapp-modelo-01.webp', alt: 'Diseño para abrir un chat de WhatsApp' },
  { src: '/img/products/nfc/3d/wifi-modelo-01.webp', alt: 'Diseño para conectarse a la red WiFi' },
  { src: '/img/products/nfc/3d/instagram-modelo-01.webp', alt: 'Diseño para seguir en Instagram' },
  { src: '/img/products/nfc/3d/menu-digital-modelo-01.webp', alt: 'Diseño para abrir un menú digital' },
]

const storeSteps = [
  { title: 'Elige tu paquete', desc: 'Precios finales en pesos, con IVA incluido.' },
  { title: 'Revisa tu total', desc: 'Precio final con IVA y envío, sin cargos extra.' },
  { title: 'Paga con tarjeta', desc: 'Crédito o débito, en una página de pago segura.' },
  { title: 'Recibe tu pedido', desc: 'Recógelo con nosotros o te lo llevamos.' },
]

const fromPrice = `${formatMXN(nfcIndividual.fromPrice)} ${NFC_PRICING.currency}`

const { el: ambientEl, paused } = useAmbient()
const photos = ref<HTMLElement>()

useGsap(photos, ({ gsap, isDesktop }) => {
  if (!isDesktop) return
  const q = gsap.utils.selector(photos.value!)
  gsap.fromTo(
    q('[data-par]'),
    { yPercent: 10 },
    { yPercent: -6, ease: 'none', scrollTrigger: { trigger: photos.value, start: 'top bottom', end: 'bottom top', scrub: 0.6 } },
  )
})
</script>

<template>
  <div class="pt-[96px]">
    <!-- ─── Encabezado ─── -->
    <section class="relative" aria-labelledby="products-title">
      <AmbientField tones="wood,accent,sun" :density="1.8" />
    <div class="shell relative pb-12 pt-10 sm:pt-16">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
        <h1 id="products-title" class="display-1 text-fg lg:col-span-7">
          <span class="sr-only">Productos DASTI, tarjetas NFC y tienda en línea: </span>
          <span class="line-mask"><span style="--d: 120ms">Tecnología que</span></span>
          <span class="line-mask"><span style="--d: 220ms" class="serif">se puede tocar.</span></span>
        </h1>
        <p class="lead animate-rise lg:col-span-5" style="--d: 360ms">
          Además de nuestros servicios en TI, desarrollamos productos listos para usar. Empezamos con tarjetas
          inteligentes NFC, que ya puedes comprar en línea.
        </p>
      </div>
    </div>
    </section>

    <!-- ─── Tarjetas NFC ─── -->
    <section class="stage bg-wood-soft" aria-labelledby="nfc-line-title">
      <div class="shell relative grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:py-24">
        <div class="lg:col-span-5">
          <p class="text-sm font-medium text-wood">Tarjetas inteligentes</p>
          <h2 id="nfc-line-title" v-reveal="'clip'" class="display-2 mt-4 text-balance text-fg">
            Tarjetas NFC <span class="serif">con soporte de madera.</span>
          </h2>
          <p class="lead mt-6 max-w-[52ch]">
            Comparte tu información con un toque o con su código QR: tu WhatsApp, tus redes, tu menú, tu red WiFi o
            reseñas en Google Maps.
          </p>
          <ul class="mt-7 flex flex-wrap gap-1.5" aria-label="Usos disponibles">
            <li v-for="t in nfcCardTypes" :key="t.id" class="chip bg-surface/60">{{ t.short }}</li>
          </ul>
          <p class="mt-8 text-sm leading-relaxed text-fg-2">
            Desde <span class="font-semibold text-fg">{{ fromPrice }}</span>, {{ NFC_PRICING.vatLabel }}.
            {{ NFC_STAND.title }}. Envíos a toda la República.
          </p>
          <div class="mt-8 flex flex-wrap gap-2.5">
            <RouterLink to="/productos/tarjetas-nfc" class="btn btn-ink">
              Ver tarjetas y precios
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
            <RouterLink to="/tienda" class="btn btn-line">
              Comprar en línea
              <span class="btn-orb"><ShoppingBag :size="16" /></span>
            </RouterLink>
          </div>
          <a href="https://redirecciones.dasti.cloud" target="_blank" rel="noopener noreferrer" class="client-link mt-5">
            ¿Ya eres cliente? <span class="font-medium text-fg">Entra a tu sistema de tarjetas</span>
            <ArrowUpRight :size="14" aria-hidden="true" />
            <span class="sr-only">(se abre en otra pestaña)</span>
          </a>
        </div>

        <div ref="photos" class="grid grid-cols-2 items-start gap-3 sm:gap-5 lg:col-span-7">
          <SitePhoto photo="nfcSoportes" ratio="3/4" sizes="(min-width: 1024px) 28vw, 50vw" />
          <div data-par class="mt-10 sm:mt-16">
            <SitePhoto photo="nfcRedes" ratio="3/4" sizes="(min-width: 1024px) 28vw, 50vw" />
          </div>
          <p class="col-span-2 text-sm text-fg-3">Fotos reales de tarjetas NFC hechas por DASTI.</p>
        </div>
      </div>

      <div class="shell pb-14 sm:pb-20">
        <div class="border-t border-wood/25 pt-8">
          <p class="text-sm text-fg-2">Algunos diseños del catálogo. Elige uno o pide el tuyo.</p>
          <ul class="no-scrollbar -mx-4 mt-5 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-5 sm:gap-4 sm:overflow-visible sm:px-0">
            <li v-for="d in designs" :key="d.src" class="w-[38%] shrink-0 sm:w-auto">
              <img :src="d.src" :alt="d.alt" width="640" height="1024" loading="lazy" decoding="async" class="design-img" />
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- ─── Tienda en línea ─── -->
    <section class="section-sm" aria-labelledby="store-line-title">
      <div class="shell">
        <div class="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div class="lg:col-span-7">
            <p class="text-sm text-fg-3">Tienda en línea</p>
            <h2 id="store-line-title" v-reveal="'clip'" class="display-2 mt-4 text-balance text-fg">
              Compra en línea, <span class="serif">paga con tarjeta.</span>
            </h2>
          </div>
          <div class="lg:col-span-5">
            <p v-reveal="{ variant: 'up', delay: 100 }" class="text-[1rem] leading-relaxed text-fg-2">
              Los paquetes de tarjetas NFC se pueden comprar directamente en el sitio, con tarjeta de crédito o
              débito. Ves el total completo antes de pagar.
            </p>
          </div>
        </div>

        <div class="crop-marks mt-12 border border-line bg-surface p-6 sm:p-10">
          <!-- Recorrido de compra: una línea que fluye de un paso al siguiente -->
          <div class="hidden md:block"><svg class="vz" :data-paused="paused" viewBox="0 0 1000 24" preserveAspectRatio="none" aria-hidden="true">
            <path d="M12 12H988" class="f-none s-line" stroke-width="1.2" vector-effect="non-scaling-stroke" />
            <path d="M12 12H988" class="f-none s-accent flow flow-slow" stroke-width="1.6" vector-effect="non-scaling-stroke" />
          </svg></div>
          <ol class="grid gap-8 md:mt-6 md:grid-cols-4 md:gap-6">
            <li v-for="(s, i) in storeSteps" :key="s.title" v-reveal="{ variant: 'fade', delay: i * 90 }" class="border-l border-line-2 pl-5 md:border-l-0 md:pl-0">
              <p class="mono tabular text-[0.86rem]" :class="i === 2 ? 'text-accent' : 'text-fg-3'">0{{ i + 1 }}</p>
              <h3 class="title-4 mt-2 text-fg">{{ s.title }}</h3>
              <p class="mt-1.5 text-[1rem] leading-relaxed text-fg-2">{{ s.desc }}</p>
            </li>
          </ol>
          <div class="mt-10 flex flex-col gap-5 border-t border-line pt-7 sm:flex-row sm:items-center sm:justify-between">
            <p class="max-w-[60ch] text-sm leading-relaxed text-fg-3">
              Pago seguro: capturas tu tarjeta en una página de pago protegida y nosotros no vemos ni guardamos esos
              datos. ¿Prefieres pagar en persona o por transferencia?
              <RouterLink to="/metodos-de-pago" class="link-u font-medium text-fg">Ver métodos de pago</RouterLink>.
            </p>
            <RouterLink to="/tienda" class="btn btn-ink shrink-0 self-start sm:self-auto">
              Ir a la tienda
              <span class="btn-orb"><ShoppingBag :size="16" /></span>
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <!-- ─── Catálogo en crecimiento ─── -->
    <section class="shell pb-24" aria-labelledby="products-next-title">
      <div class="grid gap-6 border-t border-line pt-10 lg:grid-cols-12 lg:items-center">
        <div class="lg:col-span-8">
          <h2 id="products-next-title" class="title-4 text-fg">Nuevas líneas de producto se publicarán aquí.</h2>
          <p class="mt-2 text-[1.03rem] text-fg-2">¿Buscas una solución tecnológica específica? Escríbenos y la revisamos contigo.</p>
        </div>
        <div class="lg:col-span-4 lg:text-right">
          <RouterLink to="/contacto" class="btn btn-line">
            Contactar a DASTI
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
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

.design-img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 5 / 8;
  object-fit: cover;
  border-radius: var(--r-md);
  box-shadow: var(--shadow-soft);
}
</style>
