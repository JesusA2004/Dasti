<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import {
  ArrowDown,
  Camera,
  MessageCircle,
  Star,
  UtensilsCrossed,
  Wifi,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Gift,
  Info,
  KeyRound,
  MapPin,
  QrCode,
  ReceiptText,
  ShoppingBag,
  Smartphone,
  Shuffle,
  Truck,
  Wallet,
} from '@lucide/vue'
import NfcCardVisual from '@/components/products/NfcCardVisual.vue'
import NfcComboMixer from '@/components/products/NfcComboMixer.vue'
import NfcDesignCatalog from '@/components/products/NfcDesignCatalog.vue'
import NfcLinkManager from '@/components/products/NfcLinkManager.vue'
import NfcPackageCard from '@/components/products/NfcPackageCard.vue'
import EnterpriseCard from '@/components/store/EnterpriseCard.vue'
import NfcPhoneMock from '@/components/products/NfcPhoneMock.vue'
import NfcCard3D from '@/components/three/NfcCard3D.vue'
import NfcShowcase3D from '@/components/three/NfcShowcase3D.vue'
import type { NfcCardMode } from '@/components/three/nfcCardTypes'
import NfcStandVisual from '@/components/products/NfcStandVisual.vue'
import FaqList from '@/components/ui/FaqList.vue'
import NfcClientPortal from '@/components/products/NfcClientPortal.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import { usePhotoParallax } from '@/composables/usePhotoParallax'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { useSectionProgress } from '@/composables/useSectionProgress'
import { useGsap } from '@/composables/useGsap'
import StoryProcessZoom from '@/components/home/story/StoryProcessZoom.vue'
import StoryMarquee from '@/components/home/story/StoryMarquee.vue'
import { formatMXN } from '@/utils/format'
import {
  NFC_COMBOS_INTRO,
  NFC_COMBOS_NOTE,
  NFC_DESIGN_CONDITIONS,
  NFC_PRICING,
  NFC_STAND,
  nfcCardTypes,
  nfcCombos,
  nfcEnterprise,
  nfcFaq,
  nfcIndividual,
  nfcMessageUrl,
  nfcOrderMessage,
  nfcShipping,
  nfcSteps,
  nfcWhatsAppUrl,
  type NfcDesignMode,
} from '@/data/nfc'
import { NFC_CATALOG_COPY, catalogModelsFor, categoryById, nfcCatalogCategories, type NfcCatalogModel } from '@/data/nfcCatalog'
import { PAYMENT_PAGE_ROUTE, paymentShortLabels } from '@/data/payments'

/* ── Tipos de tarjeta (pestañas accesibles) ── */
const activeType = ref(0)
const current = computed(() => nfcCardTypes[activeType.value])
const tabRefs = ref<HTMLButtonElement[]>([])
const finishes = ['midnight', 'electric', 'pearl', 'midnight'] as const

const onTabKeydown = async (e: KeyboardEvent) => {
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End']
  if (!keys.includes(e.key)) return
  e.preventDefault()
  const last = nfcCardTypes.length - 1
  if (e.key === 'Home') activeType.value = 0
  else if (e.key === 'End') activeType.value = last
  else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') activeType.value = activeType.value === last ? 0 : activeType.value + 1
  else activeType.value = activeType.value === 0 ? last : activeType.value - 1
  await nextTick()
  tabRefs.value.find((el) => el.dataset.index === String(activeType.value))?.focus()
}

/* ── Proceso con progreso ligado al scroll ── */
const stepsRef = ref<HTMLElement>()
const stepsProgress = useSectionProgress(stepsRef, 0.8, 0.5)

/* ── Precios (MXN, IVA incluido) ── */
const mxn = (n: number) => `${formatMXN(n)} ${NFC_PRICING.currency}`

const generalWhatsApp = nfcWhatsAppUrl()
/** Tienda en línea (pago con tarjeta). Las cotizaciones por WhatsApp se mantienen. */
const STORE_ROUTE = '/tienda'

/* Modalidad de diseño seleccionada por producto (por defecto: Lista para usar). */
const selectedMode = reactive<Record<string, NfcDesignMode>>(
  Object.fromEntries([nfcIndividual, ...nfcCombos].map((p) => [p.id, 'lista' as NfcDesignMode])),
)
const orderUrl = (product: Parameters<typeof nfcOrderMessage>[0] & { id: string }) =>
  nfcMessageUrl(nfcOrderMessage(product, selectedMode[product.id] ?? 'lista'))
const enterpriseWhatsApp = nfcMessageUrl(nfcEnterprise.message)
/** Imagen de catálogo para cada paquete (las mismas de la tienda en línea). */
const PACKAGE_IMAGES: Record<string, string> = {
  individual: '/img/products/nfc/3d/google-maps-modelo-01.webp',
  impulso: '/img/products/nfc/3d/instagram-modelo-01.webp',
  conecta: '/img/products/nfc/3d/whatsapp-modelo-01.webp',
  'presencia-total': '/img/products/nfc/3d/menu-digital-modelo-01.webp',
}

const paymentIcons = [Banknote, ArrowLeftRight, CreditCard, CreditCard] as const

const shippingIcons = { local: MapPin, nacional: Truck, costo: Wallet, factura: ReceiptText } as const
/** Color natural de cada aviso de envío (sólo presentación) */
const shippingTones = { local: 'leaf', nacional: 'sky', costo: 'sun', factura: 'coral' } as const

/* Parallax moderado de las fotos reales (escritorio) */
const pageRoot = ref<HTMLElement>()
usePhotoParallax(pageRoot)

const highlights = [
  { icon: Smartphone, title: 'Un toque', desc: 'Lectura por NFC en smartphones compatibles.' },
  { icon: QrCode, title: 'QR en el reverso', desc: 'Personalizado para tu negocio, para cualquier cámara.' },
  { icon: Gift, title: 'Lista para exhibir', desc: 'Cada tarjeta incluye su soporte de madera.' },
]

/* Dos caras, un mismo destino (sección «Cómo funciona») */
const faces = [
  { id: 'front', icon: Smartphone, title: 'Frente · NFC', desc: 'Tu diseño con la tecnología NFC integrada. Basta con acercar un smartphone compatible.' },
  { id: 'back', icon: QrCode, title: 'Reverso · QR', desc: 'Un código QR personalizado para tu negocio, para teléfonos sin NFC activo.' },
  { id: 'same', icon: Shuffle, title: 'Un mismo destino', desc: 'NFC y QR abren el destino digital configurado para esa tarjeta.' },
]

const catalogFunctions = nfcCatalogCategories.map((c) => c.name).join(', ')

/* ── Visor 3D de una tarjeta («Mírala de cerca»): recorre los diseños reales del catálogo ── */
const heroModels = catalogModelsFor('all')
const heroIndex = ref(Math.max(0, heroModels.findIndex((m) => m.id === 'google-maps-01')))
const heroModel = computed(() => heroModels[heroIndex.value]!)
const heroModelLabel = computed(() => `${categoryById(heroModel.value.categoryId)?.name ?? ''}, ${heroModel.value.name}`)
const heroMode = ref<NfcCardMode>('spin')
const stepHero = (dir: 1 | -1) => {
  const n = heroModels.length
  heroIndex.value = (heroIndex.value + dir + n) % n
  if (heroMode.value === 'back' || heroMode.value === 'layers') heroMode.value = 'front'
}
/** «Ver en 3D» desde el catálogo: lleva el diseño elegido al visor de una tarjeta. */
const previewIn3D = (model: NfcCatalogModel) => {
  const i = heroModels.findIndex((m) => m.id === model.id)
  if (i >= 0) heroIndex.value = i
  heroMode.value = 'front'
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  document.getElementById('visor-3d')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
}

/* ── Movimiento ── */
/* Hero: ondas NFC detrás de la vitrina y destinos que salen flotando */
const heroDests = [
  { label: 'WhatsApp', icon: MessageCircle, color: '#1FA855', cls: 'd1' },
  { label: 'WiFi', icon: Wifi, color: '#2563EB', cls: 'd2' },
  { label: 'Reseñas', icon: Star, color: '#E8A400', cls: 'd3' },
  { label: 'Instagram', icon: Camera, color: '#D62976', cls: 'd4' },
  { label: 'Menú', icon: UtensilsCrossed, color: '#C2410C', cls: 'd5' },
]
const heroRef = ref<HTMLElement>()
const heroPrice = ref<HTMLElement>()
useGsap(heroRef, ({ gsap }) => {
  gsap.from('.hero-dest', {
    scale: 0,
    x: (i: number) => [-70, 90, -50, 80, -60][i] ?? 0,
    y: (i: number) => [90, 60, -60, -50, 40][i] ?? 0,
    opacity: 0,
    stagger: 0.12,
    duration: 0.9,
    delay: 0.7,
    ease: 'back.out(1.8)',
  })
  if (heroPrice.value) {
    const obj = { v: 0 }
    gsap.to(obj, {
      v: nfcIndividual.fromPrice,
      duration: 1.4,
      delay: 0.5,
      ease: 'power2.out',
      onUpdate: () => heroPrice.value && (heroPrice.value.textContent = mxn(Math.round(obj.v))),
    })
  }
})

/* «Así la usan tus clientes»: escenas como video corto (fijo en escritorio) */
const useScenes = [
  { word: 'Acerca.', line: 'Tu cliente acerca su teléfono a la tarjeta, sin descargar nada.', photo: 'nfcSoportes' as const },
  { word: 'Se abre.', line: 'Llega directo a tu WhatsApp, tu WiFi, tus reseñas o tus redes.', photo: 'nfcRedes' as const },
  { word: 'Vuelve.', line: 'Te deja una reseña, te sigue o te escribe para su próximo pedido.', photo: 'puntoDeVenta' as const },
]

const marqueeRows = [
  ['WhatsApp', 'WiFi', 'Reseñas', 'Instagram', 'Menú digital'],
  ['Un toque', 'Código QR', 'Soporte de madera', 'Envíos a todo México'],
]

/* Soportes por producto: los números cuentan al aparecer */
const standsRef = ref<HTMLElement>()
useGsap(standsRef, ({ gsap }) => {
  standsRef.value!.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count)
    const obj = { v: 0 }
    gsap.to(obj, {
      v: target,
      duration: 1.1,
      ease: 'power2.out',
      scrollTrigger: { trigger: standsRef.value, start: 'top 85%' },
      onUpdate: () => (el.textContent = String(Math.round(obj.v))),
    })
  })
})

const scrollToHow = () => document.getElementById('como-funciona')?.scrollIntoView({ behavior: 'smooth' })
</script>

<template>
  <div ref="pageRoot" class="palette-natural pt-[84px] sm:pt-[92px]">
    <!-- ─── Hero de producto: las tarjetas reales en 3D, con su soporte de madera ─── -->
    <section ref="heroRef" class="stage nfc-hero" aria-labelledby="nfc-title">
      <AmbientField tones="accent,wood,sun,leaf" :density="1.6" :links="false" />
      <div class="shell relative grid items-center gap-10 pb-10 pt-10 lg:min-h-[calc(100svh-110px)] lg:grid-cols-12 lg:gap-8 lg:py-16">
        <div class="lg:col-span-6">
          <div class="animate-fade flex flex-wrap items-center justify-between gap-x-4 gap-y-3" style="--d: 80ms">
            <p class="flex items-center gap-2 text-sm text-fg-2">
              <RouterLink to="/productos" class="link-u hover:text-fg">Productos</RouterLink>
              <span class="text-fg-3">/</span>
              <span class="text-fg">Tarjetas NFC</span>
            </p>
            <!-- Acceso para quien ya compró: su sistema de tarjetas (aparte de la tienda) -->
            <a
              href="https://redirecciones.dasti.cloud"
              target="_blank"
              rel="noopener noreferrer"
              class="client-pill"
            >
              <span class="client-pill__icon" aria-hidden="true"><KeyRound :size="14" /></span>
              <span>¿Ya eres cliente? <span class="font-semibold text-fg">Entra a tu sistema</span></span>
              <ArrowUpRight :size="14" class="client-pill__arrow" aria-hidden="true" />
              <span class="sr-only">(redirecciones.dasti.cloud, se abre en otra pestaña)</span>
            </a>
          </div>
          <h1 id="nfc-title" class="display-1 mt-8 text-fg">
            <span class="h1-kw">Tarjetas NFC para negocios</span>
            <span class="line-mask"><span style="--d: 140ms">Una tarjeta.</span></span>
            <span class="line-mask"><span style="--d: 240ms">Un toque.</span></span>
            <span class="line-mask"><span style="--d: 340ms">Tu enlace.</span></span>
          </h1>
          <p class="animate-rise mt-8 max-w-xl text-lg leading-relaxed text-fg-2" style="--d: 460ms">
            Comparte tu información digital con un solo toque mediante tecnología NFC, o a través de su código QR.
            Diseñadas, preparadas y programadas por DASTI.
          </p>
          <p class="animate-rise mt-5 text-sm text-fg-3" style="--d: 500ms">
            Desde <span ref="heroPrice" class="tabular font-semibold text-fg">{{ mxn(nfcIndividual.fromPrice) }}</span> · {{ NFC_PRICING.vatLabel }} ·
            {{ NFC_STAND.title }}
          </p>
          <div class="animate-rise mt-9 flex flex-wrap gap-3" style="--d: 560ms">
            <a :href="generalWhatsApp" target="_blank" rel="noopener noreferrer" class="btn btn-ink">
              Solicitar cotización
              <span class="btn-orb"><WhatsAppIcon :size="15" /></span>
            </a>
            <button type="button" class="btn btn-line" @click="scrollToHow">
              Cómo funciona
              <span class="btn-orb"><ArrowDown :size="15" /></span>
            </button>
          </div>
        </div>

        <!-- Vitrina 3D: varias tarjetas reales, cada una en su soporte de madera -->
        <div class="animate-fade lg:col-span-6" style="--d: 200ms">
          <div class="hero-stage relative h-[min(34rem,104vw)] lg:h-[min(74vh,44rem)]">
            <!-- Ondas de lectura NFC detrás de la vitrina -->
            <div class="hero-waves" aria-hidden="true"><i /><i /><i /></div>
            <NfcShowcase3D start="whatsapp-01" eager />
            <ul class="hero-dests" aria-label="A dónde llegan tus clientes">
              <li v-for="d in heroDests" :key="d.label" class="hero-dest" :class="d.cls" :style="{ '--dc': d.color }">
                <span class="hero-dest__ico"><component :is="d.icon" :size="15" aria-hidden="true" /></span>{{ d.label }}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Puntos clave -->
      <div class="relative border-t border-line">
        <ul class="shell grid gap-6 py-8 sm:grid-cols-3">
          <li v-for="h in highlights" :key="h.title" class="flex items-start gap-3">
            <component :is="h.icon" :size="18" class="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
            <span>
              <span class="block text-sm font-semibold text-fg">{{ h.title }}</span>
              <span class="mt-0.5 block text-[0.88rem] text-fg-3">{{ h.desc }}</span>
            </span>
          </li>
        </ul>
      </div>
    </section>

    <!-- ─── Fotos reales: así se ven en un negocio ─── -->
    <section class="real-band" aria-labelledby="real-title">
      <div class="shell section grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-10">
        <div class="lg:col-span-5">
          <h2 id="real-title" v-reveal="'clip'" class="display-2 text-balance text-fg">Así se ven en tu negocio.</h2>
          <p v-reveal="{ variant: 'up', delay: 80 }" class="lead mt-6 max-w-lg">
            Fotos reales de tarjetas que hicimos para negocios: WhatsApp, WiFi, redes sociales y promociones, cada una
            con el diseño de su marca.
          </p>
          <div v-reveal="{ variant: 'up', delay: 140 }" class="wood-note mt-9">
            <Gift :size="20" class="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <p class="font-semibold text-fg">Cada tarjeta incluye su soporte de madera.</p>
              <p class="mt-1 text-[0.99rem] leading-relaxed text-fg-2">
                Llega lista para ponerla en el mostrador, la recepción o la mesa. {{ NFC_STAND.costLabel }}.
              </p>
            </div>
          </div>
          <div v-reveal="{ variant: 'up', delay: 200 }" class="mt-8 flex flex-wrap gap-2.5">
            <a href="#paquetes" class="btn btn-ink">
              Ver precios
              <span class="btn-orb"><ArrowDown :size="15" /></span>
            </a>
            <RouterLink :to="STORE_ROUTE" class="btn btn-line">
              Comprar en línea
              <span class="btn-orb"><ShoppingBag :size="15" /></span>
            </RouterLink>
          </div>
        </div>
        <div class="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 sm:gap-5 lg:col-span-7">
          <div data-par="0.6">
            <SitePhoto
              photo="nfcSoportes"
              ratio="3/4"
              sizes="(min-width: 1024px) 28vw, (min-width: 520px) 46vw, 100vw"
              caption="Tarjetas DASTI en sus soportes de madera."
            />
          </div>
          <div class="min-[520px]:mt-16" data-par="1.3">
            <SitePhoto
              photo="nfcRedes"
              ratio="3/4"
              sizes="(min-width: 1024px) 28vw, (min-width: 520px) 46vw, 100vw"
              caption="WhatsApp, WiFi, TikTok y más, listas para escanear."
            />
          </div>
        </div>
      </div>
    </section>

    <!-- ─── Así la usan tus clientes: escenas como video corto ─── -->
    <StoryProcessZoom
      title="Así la usan tus clientes."
      :scenes="useScenes"
      :cta="{ label: 'Comprar en línea', to: STORE_ROUTE }"
    />

    <!-- ─── Una tarjeta de cerca: frente, reverso, capas y toque ─── -->
    <section class="section border-t border-line" aria-labelledby="inside-title">
      <div class="shell grid items-center gap-10 lg:grid-cols-12 lg:gap-10">
        <div class="lg:col-span-5">
          <h2 id="inside-title" v-reveal="'clip'" class="display-2 text-balance text-fg">Mírala de cerca.</h2>
          <p v-reveal="{ variant: 'up', delay: 80 }" class="lead mt-6 max-w-lg">
            Elige un diseño y gíralo. Ve el reverso con tu código QR, ábrela por capas para ver el chip y su antena, o
            mira cómo la lee un teléfono.
          </p>
        </div>
        <!-- Visor 3D: el diseño real del catálogo sobre la tarjeta física -->
        <div id="visor-3d" class="scroll-mt-28 lg:col-span-7">
          <div class="h-[min(35rem,120vw)] lg:h-[min(72vh,42.5rem)]">
            <NfcCard3D
              v-model:mode="heroMode"
              :design="heroModel.texture"
              :fallback-src="heroModel.front.src"
              :design-name="`diseño ${heroModelLabel}`"
              tone="paper"
              scroll-spin
            />
          </div>
          <div class="mt-4 flex items-center justify-center gap-3" role="group" aria-label="Diseño mostrado en la tarjeta">
            <button type="button" class="hero-arrow" aria-label="Diseño anterior" @click="stepHero(-1)">
              <ChevronLeft :size="18" />
            </button>
            <p class="min-w-[13rem] text-center text-sm text-fg-2" aria-live="polite">
              <span class="font-medium text-fg">{{ heroModelLabel }}</span>
              <span class="mono ml-2 text-fg-3">{{ heroIndex + 1 }}/{{ heroModels.length }}</span>
            </p>
            <button type="button" class="hero-arrow" aria-label="Diseño siguiente" @click="stepHero(1)">
              <ChevronRight :size="18" />
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- ─── Cómo funciona ─── -->
    <section id="como-funciona" ref="stepsRef" class="section" aria-labelledby="how-title">
      <div class="shell">
        <div class="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div class="lg:col-span-7">
            <h2 id="how-title" v-reveal="'clip'" class="display-2 text-fg">
              De la idea a tu tarjeta, en cinco pasos.
            </h2>
          </div>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="lead lg:col-span-5">
            Tú decides qué compartir; nosotros nos encargamos de prepararla y programarla.
          </p>
        </div>

        <div class="relative mt-16">
          <!-- Línea de progreso (escritorio) -->
          <div class="absolute left-0 right-0 top-6 hidden h-px bg-line-2 lg:block" aria-hidden="true">
            <div class="h-full origin-left bg-accent" :style="{ transform: `scaleX(${stepsProgress})` }" />
          </div>
          <ol class="grid gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
            <li v-for="(s, i) in nfcSteps" :key="s.n" v-reveal="{ variant: 'up', delay: i * 90 }" class="relative">
              <span
                class="relative z-10 grid h-12 w-12 place-items-center rounded-full border text-sm font-semibold transition-colors duration-500"
                :class="stepsProgress >= i / (nfcSteps.length - 1) - 0.02 ? 'border-accent bg-accent text-white' : 'border-line-2 bg-paper text-fg-3'"
              >
                {{ s.n }}
              </span>
              <h3 class="title-4 mt-6 text-fg">{{ s.title }}</h3>
              <p class="mt-2 text-[0.99rem] leading-relaxed text-fg-2">{{ s.desc }}</p>
            </li>
          </ol>
        </div>

        <!-- Dos caras, un mismo destino -->
        <div class="mt-16 grid items-center gap-10 rounded-[24px] border border-line p-6 sm:p-9 lg:grid-cols-12">
          <div class="mx-auto w-full max-w-[13.75rem] lg:col-span-3">
            <NfcCardVisual label="Tu diseño" finish="electric" flippable class="text-fg" />
          </div>
          <ul class="grid gap-6 sm:grid-cols-3 lg:col-span-9">
            <li v-for="(f, i) in faces" :key="f.id" v-reveal="{ variant: 'up', delay: i * 90 }">
              <component :is="f.icon" :size="20" class="text-accent" aria-hidden="true" />
              <h3 class="title-4 mt-4 text-fg">{{ f.title }}</h3>
              <p class="mt-2 text-[0.99rem] leading-relaxed text-fg-2">{{ f.desc }}</p>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- ─── Tipos de tarjetas ─── -->
    <section class="stage bg-sky" aria-labelledby="types-title">
      <div class="shell section">
        <h2 id="types-title" v-reveal="'clip'" class="display-2 max-w-3xl text-fg">
          Una tarjeta para cada forma de conectar.
        </h2>

        <div class="mt-14 grid gap-10 lg:grid-cols-12 lg:gap-14">
          <!-- Pestañas -->
          <div class="lg:col-span-4">
            <div
              class="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
              role="tablist"
              aria-label="Tipos de tarjeta NFC"
              aria-orientation="vertical"
              @keydown="onTabKeydown"
            >
              <button
                v-for="(t, i) in nfcCardTypes"
                :id="`tab-${t.id}`"
                :key="t.id"
                ref="tabRefs"
                :data-index="i"
                type="button"
                role="tab"
                :aria-selected="activeType === i"
                :aria-controls="`panel-${t.id}`"
                :tabindex="activeType === i ? 0 : -1"
                class="group flex shrink-0 items-center gap-4 rounded-[20px] border p-4 text-left transition-all duration-300 lg:p-5"
                :class="activeType === i ? 'border-transparent bg-surface shadow-[var(--shadow-float)]' : 'border-line-2 hover:bg-surface/60'"
                @click="activeType = i"
              >
                <span class="tabular text-sm" :class="activeType === i ? 'text-accent' : 'text-fg-3'">0{{ i + 1 }}</span>
                <span class="font-semibold text-fg">{{ t.short }}</span>
                <ArrowUpRight
                  :size="16"
                  class="ml-auto hidden transition-all duration-300 lg:block"
                  :class="activeType === i ? 'text-accent' : 'text-fg-3 opacity-0 group-hover:opacity-100'"
                />
              </button>
            </div>
          </div>

          <!-- Panel -->
          <div
            :id="`panel-${current.id}`"
            role="tabpanel"
            :aria-labelledby="`tab-${current.id}`"
            class="grid gap-10 lg:col-span-8 md:grid-cols-2 md:items-center"
          >
            <div class="relative flex min-h-[380px] items-center justify-center md:order-2">
              <div class="w-[48%] max-w-[13.75rem]">
                <NfcPhoneMock :type="current.id" />
              </div>
              <div class="absolute bottom-10 left-[4%] w-[34%] max-w-[10rem] -rotate-6">
                <NfcCardVisual :label="current.short" :finish="finishes[activeType]" :waves="false" />
              </div>
            </div>

            <Transition
              mode="out-in"
              enter-active-class="transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              enter-from-class="opacity-0 translate-y-3"
              leave-active-class="transition duration-150"
              leave-to-class="opacity-0"
            >
              <div :key="current.id">
                <h3 class="display-3 text-fg">{{ current.name }}</h3>
                <p class="mt-4 leading-relaxed text-fg-2">{{ current.description }}</p>
                <dl class="mt-7 space-y-5">
                  <div>
                    <dt class="text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-fg-3">Destino</dt>
                    <dd class="mt-1 font-medium text-fg">{{ current.destination }}</dd>
                  </div>
                  <div>
                    <dt class="text-[0.8rem] font-semibold uppercase tracking-[0.16em] text-fg-3">Usos frecuentes</dt>
                    <dd class="mt-2 flex flex-wrap gap-1.5">
                      <span v-for="u in current.uses" :key="u" class="chip bg-surface/70">{{ u }}</span>
                    </dd>
                  </div>
                </dl>
                <a :href="nfcWhatsAppUrl(current.name)" target="_blank" rel="noopener noreferrer" class="btn btn-ink mt-8">
                  Cotizar esta tarjeta
                  <span class="btn-orb"><WhatsAppIcon :size="15" /></span>
                </a>
              </div>
            </Transition>
          </div>
        </div>

        <!-- Aviso discreto: programa de lealtad en preparación (área 07 de /servicios) -->
        <p class="nfc-soon mt-12 max-w-3xl text-[0.96rem] leading-relaxed text-fg-2 lg:mt-16">
          <span class="nfc-soon-tag">Próximamente</span>
          Un programa de lealtad para que tus clientes junten puntos con cada compra en tu negocio.
          <RouterLink to="/servicios#cat-07" class="u-line font-medium text-fg">Ver punto de venta</RouterLink>
        </p>
      </div>
    </section>

    <!-- ─── Administración de enlaces (propuesta de valor) ─── -->
    <NfcLinkManager />

    <!-- ─── Catálogo de diseños ─── -->
    <section id="catalogo" class="section" aria-labelledby="designs-title">
      <div class="shell">
        <div class="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div class="lg:col-span-7">
            <h2 id="designs-title" v-reveal="'clip'" class="display-2 text-fg">
              Diseños listos para usar, para cada objetivo.
            </h2>
          </div>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="lead lg:col-span-5">
            {{ NFC_CATALOG_COPY.qrNote }} Son los diseños de la modalidad «Lista para usar».
          </p>
        </div>
        <div v-reveal="'up'" class="mt-12">
          <NfcDesignCatalog @preview="previewIn3D" />
        </div>
      </div>
    </section>

    <!-- ─── Texto gigante ─── -->
    <StoryMarquee :rows="marqueeRows" label="Usos de las tarjetas NFC" />

    <!-- ─── Precios: tarjeta individual, combos y Plan Empresarial ─── -->
    <section id="paquetes" class="section border-t border-line" aria-labelledby="packages-title">
      <div class="shell">
        <div class="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div class="lg:col-span-7">
            <h2 id="packages-title" v-reveal="'clip'" class="display-2 text-fg">
              Elige cómo empezar.
            </h2>
          </div>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="lead lg:col-span-5">
            Una tarjeta, un combo o el Plan Empresarial. Cada tarjeta incluye su propio soporte de madera.
            {{ NFC_PRICING.policyNote }} Precios en {{ NFC_PRICING.currency }}.
          </p>
        </div>

        <!-- Tarjeta individual + combos más vendidos: tarjetas comparables -->
        <div class="mt-14 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h3 v-reveal="'clip'" class="display-3 text-fg">{{ NFC_COMBOS_INTRO.title }}</h3>
            <p v-reveal="'fade'" class="mt-3 text-sm text-fg-2">
              {{ NFC_COMBOS_INTRO.subtitle }} Precios finales, {{ NFC_PRICING.vatLabel }}.
            </p>
          </div>
          <RouterLink v-reveal="'fade'" :to="STORE_ROUTE" class="btn btn-line btn-sm self-start md:self-auto">
            Comprar en línea
            <span class="btn-orb"><ShoppingBag :size="14" /></span>
          </RouterLink>
        </div>

        <div class="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <NfcPackageCard
            v-model="selectedMode[nfcIndividual.id]"
            v-reveal="'up'"
            :name="nfcIndividual.name"
            :cards="nfcIndividual.cards"
            :prices="nfcIndividual.prices"
            :includes="nfcIndividual.includes"
            :image="PACKAGE_IMAGES[nfcIndividual.id] ?? PACKAGE_IMAGES.individual!"
            :order-href="orderUrl(nfcIndividual)"
            :store-route="STORE_ROUTE"
            :conditions="NFC_DESIGN_CONDITIONS.individual"
            tone="sky"
          />
          <NfcPackageCard
            v-for="(combo, i) in nfcCombos"
            :key="combo.id"
            v-model="selectedMode[combo.id]"
            v-reveal="{ variant: 'up', delay: (i + 1) * 90 }"
            :name="combo.name"
            :cards="combo.cards"
            :prices="combo.prices"
            :includes="combo.includes"
            :image="PACKAGE_IMAGES[combo.id] ?? PACKAGE_IMAGES.individual!"
            :order-href="orderUrl(combo)"
            :store-route="STORE_ROUTE"
            :conditions="NFC_DESIGN_CONDITIONS.combos"
            :tone="(['leaf', 'sun', 'coral'] as const)[i % 3]"
          />
        </div>

        <!-- Plan Empresarial: cotización especial -->
        <div v-reveal="'up'" class="mt-5">
          <EnterpriseCard :wa-href="enterpriseWhatsApp" />
        </div>

        <!-- Condición general de los combos y condiciones de diseño -->
        <div v-reveal="'up'" class="mt-6 grid gap-5 rounded-[22px] border border-line bg-paper-2 p-5 sm:p-6 lg:grid-cols-12">
          <div class="flex items-start gap-3 lg:col-span-5">
            <Info :size="18" class="mt-0.5 shrink-0 text-accent" />
            <p class="text-sm leading-relaxed text-fg-2">
              <span class="font-semibold text-fg">{{ NFC_COMBOS_NOTE.included }}</span>
              {{ NFC_COMBOS_NOTE.excluded }}
            </p>
          </div>
          <dl class="grid gap-4 text-sm sm:grid-cols-2 lg:col-span-7">
            <div>
              <dt class="font-semibold text-fg">Imprimimos tu diseño</dt>
              <dd class="mt-1 leading-relaxed text-fg-2">{{ NFC_DESIGN_CONDITIONS.combos.imprimimos }}</dd>
            </div>
            <div>
              <dt class="font-semibold text-fg">Diseñamos para ti</dt>
              <dd class="mt-1 leading-relaxed text-fg-2">{{ NFC_DESIGN_CONDITIONS.combos.disenamos }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>

    <!-- ─── Combina funciones + soporte de madera ─── -->
    <section id="combina" class="stage warm-band" aria-labelledby="mix-title">
      <div class="shell section">
        <div class="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div class="lg:col-span-7">
            <h2 id="mix-title" v-reveal="'clip'" class="display-2 text-fg">
              Combina tus tarjetas como quieras.
            </h2>
          </div>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="lead lg:col-span-5">
            Tú eliges a dónde dirige cada tarjeta. Repite una función o mezcla varias ({{ catalogFunctions }}) según la
            cantidad de tarjetas de tu combo.
          </p>
        </div>

        <div v-reveal="'up'" class="mt-12">
          <NfcComboMixer />
        </div>

        <!-- Soporte de madera -->
        <div class="mt-20 grid items-center gap-12 rounded-[24px] bg-surface/80 p-7 sm:p-10 lg:grid-cols-12">
          <div v-reveal="'scale'" class="lg:col-span-4">
            <NfcStandVisual />
          </div>
          <div class="lg:col-span-8">
            <h3 id="stand-title" v-reveal="'clip'" class="display-3 text-fg">
              Lista para exhibir, desde el primer día.
            </h3>
            <p v-reveal="{ variant: 'up', delay: 80 }" class="mt-4 max-w-2xl leading-relaxed text-fg-2">
              {{ NFC_STAND.headline }} {{ NFC_STAND.description }}
            </p>
            <ul ref="standsRef" v-reveal="{ variant: 'up', delay: 140 }" class="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[22px] border border-line bg-line sm:grid-cols-4" aria-label="Soportes incluidos por producto">
              <li class="bg-surface p-4">
                <p class="text-xs text-fg-3">{{ nfcIndividual.name }}</p>
                <p class="mt-1 font-display text-lg font-semibold tracking-tight text-fg"><span class="tabular" :data-count="nfcIndividual.cards">{{ nfcIndividual.cards }}</span> soporte</p>
              </li>
              <li v-for="c in nfcCombos" :key="c.id" class="bg-surface p-4">
                <p class="text-xs text-fg-3">{{ c.name }}</p>
                <p class="mt-1 font-display text-lg font-semibold tracking-tight text-fg"><span class="tabular" :data-count="c.cards">{{ c.cards }}</span> soportes</p>
              </li>
            </ul>
            <p class="mt-4 text-sm text-fg-3">
              {{ nfcEnterprise.name }}: {{ NFC_STAND.enterpriseLabel.toLowerCase() }}. {{ NFC_STAND.costLabel }}.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ─── Envíos y cobertura ─── -->
    <section aria-labelledby="shipping-title">
      <div class="shell section-sm">
        <h2 id="shipping-title" v-reveal="'clip'" class="display-3 text-fg">
          Te las llevamos a donde estés.
        </h2>
        <ul class="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <li
            v-for="(item, i) in nfcShipping"
            :key="item.id"
            v-reveal="{ variant: 'up', delay: i * 80 }"
            class="ship-item flex items-start gap-4 rounded-[var(--r-lg)] p-5"
            :class="`tone-${shippingTones[item.id]}`"
          >
            <component :is="shippingIcons[item.id]" :size="19" class="ship-icon mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              <span class="block text-sm font-semibold text-fg">{{ item.title }}</span>
              <span class="mt-0.5 block text-[0.88rem] leading-snug text-fg-2">{{ item.desc }}</span>
            </span>
          </li>
        </ul>

        <!-- Métodos de pago (DASTI) -->
        <div
          v-reveal="'up'"
          class="mt-6 flex flex-col gap-6 rounded-[24px] border border-line p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between"
          aria-labelledby="nfc-pay-title"
          role="group"
        >
          <div class="flex items-start gap-4">
            <Wallet :size="19" class="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
            <div>
              <h3 id="nfc-pay-title" class="title-4 text-fg">Paga como prefieras</h3>
              <ul class="mt-3 flex flex-wrap gap-1.5" aria-label="Métodos de pago aceptados">
                <li v-for="(label, i) in paymentShortLabels" :key="label" class="chip inline-flex items-center gap-1.5">
                  <component :is="paymentIcons[i]" :size="13" class="text-accent" aria-hidden="true" />
                  {{ label }}
                </li>
              </ul>
            </div>
          </div>
          <RouterLink :to="PAYMENT_PAGE_ROUTE" class="btn btn-line btn-sm shrink-0 self-start lg:self-center">
            Ver métodos de pago
            <span class="btn-orb"><ArrowUpRight :size="14" /></span>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- ─── Preguntas frecuentes ─── -->
    <section class="section border-t border-line" aria-labelledby="nfc-faq-title">
      <div class="shell grid gap-12 lg:grid-cols-12">
        <div class="lg:col-span-4">
          <h2 id="nfc-faq-title" v-reveal="'clip'" class="display-2 text-fg">
            Todo sobre NFC.
          </h2>
        </div>
        <div v-reveal="'up'" class="lg:col-span-8">
          <FaqList :items="nfcFaq" />
          <NfcClientPortal class="mt-10" />
        </div>
      </div>
    </section>

    <!-- ─── Contacto comercial ─── -->
    <section class="pb-6" aria-labelledby="nfc-cta-title">
      <div class="stage nfc-cta">
        <div class="shell section relative grid items-center gap-12 lg:grid-cols-12">
          <div class="lg:col-span-7">
            <h2 id="nfc-cta-title" v-reveal="'clip'" class="display-2 text-fg">
              Diseñemos tus tarjetas inteligentes.
            </h2>
            <p v-reveal="{ variant: 'up', delay: 100 }" class="lead mt-6 max-w-xl !text-fg-2">
              Escríbenos por WhatsApp con la tarjeta, el combo o el diseño que te interesa y te compartimos la cotización.
              Cada tarjeta incluye su soporte de madera. Envíos a toda la República.
            </p>
            <div v-reveal="{ variant: 'up', delay: 160 }" class="mt-9 flex flex-wrap gap-3">
              <a :href="generalWhatsApp" target="_blank" rel="noopener noreferrer" class="btn btn-wa">
                Solicitar cotización por WhatsApp
                <span class="btn-orb"><WhatsAppIcon :size="15" /></span>
              </a>
              <RouterLink to="/contacto" class="btn btn-line">
                Otros medios de contacto
                <span class="btn-orb"><ArrowUpRight :size="16" /></span>
              </RouterLink>
            </div>
          </div>
          <div v-reveal="'scale'" class="mx-auto w-full max-w-[15rem] text-fg lg:col-span-5">
            <NfcCardVisual label="Tu diseño" finish="electric" flippable />
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* «¿Ya eres cliente?» → sistema de tarjetas (redirecciones.dasti.cloud) */
.client-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  min-height: 40px;
  padding: 0.35rem 0.85rem 0.35rem 0.4rem;
  border-radius: 999px;
  border: 1px solid var(--c-line-2);
  background: color-mix(in srgb, var(--c-surface) 80%, transparent);
  backdrop-filter: blur(8px);
  font-size: 0.88rem;
  color: var(--c-fg-2);
  transition: border-color 0.2s ease, box-shadow 0.25s ease, transform 0.25s ease;
}
.client-pill:hover { border-color: var(--c-wood); box-shadow: 0 8px 22px -12px var(--c-wood); transform: translateY(-1px); }
.client-pill:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 3px; }
.client-pill__icon {
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 999px;
  background: var(--c-wood-soft);
  color: var(--c-wood);
}
.client-pill__arrow { color: var(--c-fg-3); transition: transform 0.2s ease; }
.client-pill:hover .client-pill__arrow { transform: translate(2px, -2px); color: var(--c-fg); }
@media (prefers-reduced-motion: reduce) { .client-pill, .client-pill__arrow { transition: none; } .client-pill:hover { transform: none; } }

/* Banda con las fotos reales: tono madera */
.real-band { background: var(--c-wood-soft); }
.wood-note {
  display: flex;
  gap: 0.9rem;
  max-width: 32rem;
  padding: 1.1rem 1.2rem;
  border-radius: var(--r-lg);
  background: var(--c-surface);
  border-left: 3px solid var(--c-wood);
  color: var(--c-wood);
}
/* «Combina» en tonos cálidos de sol */
.warm-band { background: linear-gradient(180deg, var(--c-sun-soft) 0%, var(--c-paper) 100%); }
/* Avisos de envío, cada uno con su color natural */
.ship-item { background: var(--tone-soft); }
.ship-icon { color: var(--tone); }
.tone-leaf { --tone: var(--c-leaf); --tone-soft: var(--c-leaf-soft); }
.tone-sky { --tone: var(--c-accent); --tone-soft: var(--c-sky-soft); }
.tone-sun { --tone: var(--c-sun); --tone-soft: var(--c-sun-soft); }
.tone-coral { --tone: var(--c-coral); --tone-soft: var(--c-coral-soft); }
.nfc-soon-tag {
  display: inline-block;
  margin-right: 0.5rem;
  padding: 1px 9px;
  border-radius: 999px;
  border: 1px dashed var(--c-basil);
  color: var(--c-fg);
  font-size: 0.8rem;
  font-weight: 600;
}

/* Distintivo del soporte de madera incluido (beneficio permanente, no promoción) */
.stand-pill {
  display: inline-flex;
  align-items: flex-start;
  gap: 0.5rem;
  border-radius: 14px;
  padding: 0.55rem 0.8rem;
  font-size: 0.86rem;
  line-height: 1.35;
  color: #6B4423;
  background: linear-gradient(135deg, rgba(200, 154, 103, 0.18), rgba(168, 116, 63, 0.1));
  border: 1px solid rgba(168, 116, 63, 0.28);
}
.stand-pill :deep(svg) { margin-top: 0.1rem; flex-shrink: 0; }
.stand-pill strong { font-weight: 600; }
:global([data-theme='dark'] .stand-pill) { color: #E9C9A2; }
.stand-pill.is-ink {
  color: #E9C9A2;
  background: rgba(200, 154, 103, 0.12);
  border-color: rgba(233, 201, 162, 0.22);
}

.hero-arrow {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  color: var(--c-fg-2);
  transition: border-color 200ms var(--ease-out), color 200ms var(--ease-out);
}
.hero-arrow:hover { color: var(--c-fg); border-color: var(--c-accent); }
.hero-arrow:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.nfc-hero { background: linear-gradient(180deg, var(--c-sky-soft), var(--c-paper) 92%); }
.nfc-cta { background: var(--c-sky-soft); border-radius: var(--r-xl); margin-inline: auto; max-width: 92rem; }
/* Hero: ondas NFC y destinos flotando alrededor de la vitrina */
.hero-waves { position: absolute; left: 50%; top: 48%; width: 0; height: 0; pointer-events: none; z-index: 0; }
.hero-waves i {
  position: absolute; left: 50%; top: 50%;
  width: min(32rem, 92vw); aspect-ratio: 1; border-radius: 50%;
  border: 1.5px solid color-mix(in srgb, var(--c-wood) 45%, transparent);
  transform: translate(-50%, -50%) scale(0.2); opacity: 0;
  animation: hero-wave 3.6s cubic-bezier(0.2, 0.6, 0.3, 1) infinite;
}
.hero-waves i:nth-child(2) { animation-delay: 1.2s; }
.hero-waves i:nth-child(3) { animation-delay: 2.4s; }
@keyframes hero-wave { 0% { transform: translate(-50%, -50%) scale(0.2); opacity: 0.9; } 100% { transform: translate(-50%, -50%) scale(1.15); opacity: 0; } }
.hero-stage > :deep(*:not(.hero-waves):not(.hero-dests)) { position: relative; z-index: 1; }
.hero-dests { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
.hero-dest {
  position: absolute;
  display: inline-flex; align-items: center; gap: 8px;
  padding: 5px 13px 5px 5px; border-radius: 999px;
  background: #fff; color: #111; font-size: 0.86rem; font-weight: 600;
  box-shadow: 0 10px 24px -12px rgba(0, 0, 0, 0.35);
  animation: hero-float 5s ease-in-out infinite;
}
.hero-dest__ico { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--dc); color: #fff; }
.d1 { right: 0; top: 6%; animation-delay: -0.4s; }
.d2 { left: -5%; top: 26%; animation-delay: -1.6s; }
.d3 { right: -4%; top: 56%; animation-delay: -2.4s; }
.d4 { left: -4%; bottom: 26%; animation-delay: -3.1s; }
.d5 { right: -3%; top: 30%; animation-delay: -0.9s; }
@media (max-width: 1023.98px) { .d2, .d4 { left: 0; } .d3, .d5 { right: 0; } }
@keyframes hero-float { 0%, 100% { translate: 0 0; } 50% { translate: 0 -10px; } }
@media (max-width: 639px) {
  .hero-dest { font-size: 0.76rem; padding: 3px 9px 3px 3px; }
  .hero-dest__ico { width: 22px; height: 22px; }
  .d3, .d5 { display: none; }
}
@media (prefers-reduced-motion: reduce) { .hero-waves { display: none; } .hero-dest { animation: none; } }

.h1-kw {
  display: block;
  margin-bottom: 1.1rem;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0;
  color: var(--c-fg-2);
}
</style>
