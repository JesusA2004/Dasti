<script setup lang="ts">
import { ref } from 'vue'
import { ArrowDownRight, ArrowUpRight, ShoppingBag } from '@lucide/vue'
import { useGsap } from '@/composables/useGsap'
import { useSectionProgress } from '@/composables/useSectionProgress'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import SoftwareShowcase from '@/components/products/SoftwareShowcase.vue'
import NfcTapScene from '@/components/products/NfcTapScene.vue'
import StoryMarquee from '@/components/home/story/StoryMarquee.vue'
import { NFC_PRICING, NFC_STAND, nfcCardTypes, nfcIndividual } from '@/data/nfc'
import { formatMXN } from '@/utils/format'

/**
 * /productos — líneas de producto de DASTI, en blanco y negro con el azul
 * sólo como acento:
 *  1. Encabezado tipográfico con un índice de las tres líneas y dos fotos
 *     reales que se abren como ventana con el scroll (escritorio).
 *  2. Tarjetas NFC: una tarjeta toca un teléfono y se abre el destino. En
 *     escritorio la sección se queda fija y el scroll pasa los destinos;
 *     en celular la escena corre sola. El precio cuenta hacia arriba.
 *  3. Carrete de diseños reales que se desliza de lado con el scroll.
 *  4. Texto gigante (marquee), sistemas listos y tienda en línea con una
 *     línea de recorrido que se dibuja con el scroll.
 * (No nombrar públicamente al procesador de pagos.)
 */
const lines = [
  { n: '01', label: 'Tarjetas NFC', href: '#tarjetas' },
  { n: '02', label: 'Sistemas listos', href: '#sistemas' },
  { n: '03', label: 'Tienda en línea', href: '#tienda-en-linea' },
]

const designs = [
  { src: '/img/products/nfc/3d/google-maps-modelo-01.webp', alt: 'Diseño para reseñas en Google Maps' },
  { src: '/img/products/nfc/3d/whatsapp-modelo-01.webp', alt: 'Diseño para abrir un chat de WhatsApp' },
  { src: '/img/products/nfc/3d/wifi-modelo-01.webp', alt: 'Diseño para conectarse a la red WiFi' },
  { src: '/img/products/nfc/3d/instagram-modelo-01.webp', alt: 'Diseño para seguir en Instagram' },
  { src: '/img/products/nfc/3d/menu-digital-modelo-01.webp', alt: 'Diseño para abrir un menú digital' },
  { src: '/img/products/nfc/3d/tiktok-modelo-01.webp', alt: 'Diseño para seguir en TikTok' },
  { src: '/img/products/nfc/3d/facebook-modelo-02.webp', alt: 'Diseño para seguir en Facebook' },
  { src: '/img/products/nfc/3d/sitio-web-modelo-01.webp', alt: 'Diseño para abrir un sitio web' },
  { src: '/img/products/nfc/3d/whatsapp-modelo-02.webp', alt: 'Otro diseño para WhatsApp' },
  { src: '/img/products/nfc/3d/google-maps-modelo-02.webp', alt: 'Otro diseño para reseñas en Google Maps' },
]

const storeSteps = [
  { title: 'Elige tu paquete', desc: 'Precios finales en pesos, con IVA incluido.' },
  { title: 'Revisa tu total', desc: 'Precio final con IVA y envío, sin cargos extra.' },
  { title: 'Paga con tarjeta', desc: 'Crédito o débito, en una página de pago segura.' },
  { title: 'Recibe tu pedido', desc: 'Recógelo con nosotros o te lo llevamos.' },
]

const marqueeRows = [
  ['Tarjetas NFC', 'Un toque', 'Código QR', 'Soporte de madera'],
  ['Sistemas listos', 'Tienda en línea', 'Pago con tarjeta', 'Envíos a todo México'],
]

const fromPrice = `${formatMXN(nfcIndividual.fromPrice)} ${NFC_PRICING.currency}`

/* ── Movimiento ── */
const hero = ref<HTMLElement>()
const nfc = ref<HTMLElement>()
const reel = ref<HTMLElement>()
const priceEl = ref<HTMLElement>()
const tapProgress = ref<number | null>(null)

/* Recorrido de compra: la línea se dibuja mientras la sección cruza la pantalla */
const stepsRef = ref<HTMLElement>()
const stepsProgress = useSectionProgress(stepsRef, 0.85, 0.45)
const stepOn = (i: number) => stepsProgress.value >= (i + 0.35) / storeSteps.length

/* Fotos del encabezado: ventana que se abre (en celular, más corta) */
useGsap(hero, ({ gsap, isDesktop }) => {
  const q = gsap.utils.selector(hero.value!)
  const tl = gsap.timeline({
    scrollTrigger: { trigger: q('.hero-pics')[0], start: 'top 92%', end: isDesktop ? 'bottom 30%' : 'bottom 45%', scrub: 0.6 },
  })
  tl.fromTo(
    q('.hero-pic'),
    { clipPath: isDesktop ? 'inset(14% 10% 14% 10% round 6px)' : 'inset(10% 7% 10% 7% round 6px)' },
    { clipPath: 'inset(0% 0% 0% 0% round 6px)', ease: 'power2.out', duration: 0.6 },
    0,
  )
    .fromTo(q('.hero-pic img'), { scale: isDesktop ? 1.28 : 1.16 }, { scale: 1, ease: 'none', duration: 1 }, 0)
    .fromTo(q('.hero-pic--b'), { yPercent: isDesktop ? 8 : 5 }, { yPercent: isDesktop ? -4 : -2, ease: 'none', duration: 1 }, 0)
})

/* Tarjetas NFC: fija en escritorio y el scroll pasa los destinos; el precio cuenta */
useGsap(nfc, ({ gsap, ScrollTrigger, isDesktop }) => {
  if (priceEl.value) {
    const obj = { v: 0 }
    gsap.to(obj, {
      v: nfcIndividual.fromPrice,
      duration: 1.4,
      ease: 'power2.out',
      scrollTrigger: { trigger: priceEl.value, start: 'top 88%' },
      onUpdate: () => priceEl.value && (priceEl.value.textContent = `${formatMXN(Math.round(obj.v))} ${NFC_PRICING.currency}`),
    })
  }
  if (!isDesktop || window.innerHeight < 720) return
  tapProgress.value = 0.06
  ScrollTrigger.create({
    trigger: nfc.value,
    start: 'top top',
    end: '+=220%',
    pin: true,
    scrub: 0.5,
    onUpdate: (st) => (tapProgress.value = 0.06 + st.progress * 0.93),
  })
  return () => (tapProgress.value = null)
})

/* Carrete de diseños: se desliza de lado con el scroll (escritorio).
   Celular / tableta: se desliza con el dedo (imán suave) y una barra marca
   cuánto falta del carrete. */
const reelPos = ref(0)
const onReelScroll = (e: Event) => {
  const t = e.currentTarget as HTMLElement
  const max = t.scrollWidth - t.clientWidth
  reelPos.value = max > 0 ? t.scrollLeft / max : 0
}
useGsap(reel, ({ gsap, isDesktop }) => {
  const track = reel.value!.querySelector<HTMLElement>('.reel-track')!
  // Celular / tableta: nada se anima dentro del carrete mientras se desliza
  // (en iPhone, mover las tarjetas hace que el imán regrese a la misma y el
  // dedo no avanza). Sólo entran una vez al llegar.
  if (!isDesktop) {
    gsap.from(track.querySelectorAll('.reel-item'), {
      x: 60, opacity: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: reel.value, start: 'top 80%' },
    })
    return
  }
  gsap.fromTo(
    track,
    { x: 0 },
    {
      x: () => -(track.scrollWidth - reel.value!.clientWidth),
      ease: 'none',
      scrollTrigger: { trigger: reel.value, start: 'top 85%', end: 'bottom 10%', scrub: 0.8, invalidateOnRefresh: true },
    },
  )
  gsap.fromTo(track.querySelectorAll('.reel-item'), { rotate: (i: number) => (i % 2 ? 4 : -4) }, {
    rotate: (i: number) => (i % 2 ? -3 : 3),
    ease: 'none',
    scrollTrigger: { trigger: reel.value, start: 'top bottom', end: 'bottom top', scrub: 1 },
  })
})
</script>

<template>
  <div class="prd pt-[96px]">
    <!-- ─── Encabezado ─── -->
    <section ref="hero" aria-labelledby="products-title">
      <div class="shell pb-12 pt-10 sm:pb-16 sm:pt-16">
        <h1 id="products-title" class="display-1 max-w-[12ch] text-fg">
          <span class="sr-only">Productos DASTI, tarjetas NFC y tienda en línea: </span>
          <span class="line-mask"><span style="--d: 120ms">Tecnología que</span></span>
          <span class="line-mask"><span style="--d: 220ms">se puede tocar.</span></span>
        </h1>
        <div class="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-12 lg:items-end">
          <p class="lead animate-rise lg:col-span-5" style="--d: 360ms">
            Además de nuestros servicios en TI, desarrollamos productos listos para usar. Empezamos con tarjetas
            inteligentes NFC, que ya puedes comprar en línea.
          </p>
          <nav class="animate-rise lg:col-span-6 lg:col-start-7" style="--d: 440ms" aria-label="Líneas de producto">
            <ul class="index">
              <li v-for="l in lines" :key="l.n">
                <a :href="l.href" class="index-row">
                  <span class="mono tabular text-[0.86rem] text-fg-3">{{ l.n }}</span>
                  <span class="index-label">{{ l.label }}</span>
                  <ArrowDownRight :size="20" class="index-arrow" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>

      <!-- Dos fotos reales, de orilla a orilla -->
      <div class="hero-pics" data-no-parallax>
        <div class="hero-pic hero-pic--a">
          <SitePhoto photo="nfcSoportes" :eager="true" sizes="50vw" :rounded="false" />
        </div>
        <div class="hero-pic hero-pic--b">
          <SitePhoto photo="nfcRedes" sizes="50vw" :rounded="false" />
        </div>
      </div>
      <p class="shell mt-3 text-sm text-fg-3">Fotos reales de tarjetas NFC hechas por DASTI.</p>
    </section>

    <!-- ─── Tarjetas NFC: un toque y se abre ─── -->
    <section id="tarjetas" ref="nfc" class="nfc-line" aria-labelledby="nfc-line-title">
      <div class="shell grid items-center gap-12 py-20 sm:py-24 lg:grid-cols-12 lg:gap-10 lg:py-0">
        <div class="lg:col-span-6 xl:col-span-5">
          <p class="text-sm font-medium text-fg-2">Tarjetas inteligentes</p>
          <h2 id="nfc-line-title" v-reveal="'clip'" class="display-2 mt-4 text-balance text-fg">
            Tarjetas NFC con soporte de madera.
          </h2>
          <p class="lead mt-6 max-w-[52ch]">
            Comparte tu información con un toque o con su código QR: tu WhatsApp, tus redes, tu menú, tu red WiFi o
            reseñas en Google Maps.
          </p>
          <ul class="uses mt-7" aria-label="Usos disponibles">
            <li v-for="t in nfcCardTypes" :key="t.id">{{ t.short }}</li>
          </ul>
          <p class="mt-8 text-fg">
            <span class="text-sm text-fg-3">Desde</span>
            <span ref="priceEl" class="tabular ml-1 text-[1.7rem] font-semibold tracking-[-0.02em]">{{ fromPrice }}</span>
            <span class="ml-2 text-sm text-fg-3">{{ NFC_PRICING.vatLabel }}</span>
          </p>
          <p class="mt-1 text-sm text-fg-2">{{ NFC_STAND.title }}. Envíos a toda la República.</p>
          <div class="mt-8 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
            <RouterLink to="/productos/tarjetas-nfc" class="btn btn-black">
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

        <div class="lg:col-span-6 xl:col-span-6 xl:col-start-7">
          <NfcTapScene :progress="tapProgress" />
        </div>
      </div>
    </section>

    <!-- ─── Carrete de diseños del catálogo ─── -->
    <section ref="reel" class="reel" aria-labelledby="reel-title">
      <div class="shell flex flex-col gap-3 border-t border-line pt-8 sm:flex-row sm:items-end sm:justify-between">
        <h2 id="reel-title" class="title-4 text-fg">Algunos diseños del catálogo.</h2>
        <p class="text-sm text-fg-2">Elige uno o pide el tuyo.</p>
      </div>
      <ul class="reel-track no-scrollbar" @scroll.passive="onReelScroll">
        <li v-for="d in designs" :key="d.src" class="reel-item">
          <img :src="d.src" :alt="d.alt" width="640" height="1024" loading="lazy" decoding="async" />
        </li>
      </ul>
      <div class="reel-bar shell" aria-hidden="true">
        <span><i :style="{ transform: `scaleX(${0.18 + reelPos * 0.82})` }" /></span>
      </div>
    </section>

    <!-- ─── Texto gigante ─── -->
    <StoryMarquee :rows="marqueeRows" label="Productos de DASTI" />

    <!-- ─── Sistemas listos ─── -->
    <section id="sistemas" class="section-sm border-t border-line" aria-labelledby="software-line-title">
      <div class="shell">
        <div class="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div class="lg:col-span-7">
            <p class="text-sm text-fg-3">Sistemas listos</p>
            <h2 id="software-line-title" v-reveal="'clip'" class="display-2 mt-4 text-balance text-fg">
              Software que ya funciona, ajustado a tu empresa.
            </h2>
          </div>
          <div class="lg:col-span-5">
            <p v-reveal="{ variant: 'up', delay: 100 }" class="text-[1rem] leading-relaxed text-fg-2">
              Sistemas que ya construimos y que instalamos en tu empresa con tus áreas, horarios y reglas. Arrancas más
              rápido y pagas menos que por un sistema hecho desde cero.
            </p>
          </div>
        </div>
        <div class="mt-12"><SoftwareShowcase /></div>
      </div>
    </section>

    <!-- ─── Tienda en línea ─── -->
    <section id="tienda-en-linea" class="section-sm border-t border-line" aria-labelledby="store-line-title">
      <div class="shell">
        <div class="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <div class="lg:col-span-7">
            <p class="text-sm text-fg-3">Tienda en línea</p>
            <h2 id="store-line-title" v-reveal="'clip'" class="display-2 mt-4 text-balance text-fg">
              Compra en línea, paga con tarjeta.
            </h2>
          </div>
          <div class="lg:col-span-5">
            <p v-reveal="{ variant: 'up', delay: 100 }" class="text-[1rem] leading-relaxed text-fg-2">
              Los paquetes de tarjetas NFC se pueden comprar directamente en el sitio, con tarjeta de crédito o
              débito. Ves el total completo antes de pagar.
            </p>
          </div>
        </div>

        <!-- Recorrido de compra: la línea se dibuja con el scroll -->
        <div ref="stepsRef" class="steps mt-14" :style="{ '--sp': stepsProgress }">
          <div class="steps-rail" aria-hidden="true"><i /></div>
          <ol class="grid gap-10 md:grid-cols-4 md:gap-6">
            <li v-for="(s, i) in storeSteps" :key="s.title" class="step" :class="{ 'is-on': stepOn(i) }">
              <span class="step-n mono tabular">0{{ i + 1 }}</span>
              <h3 class="title-4 mt-4 text-fg">{{ s.title }}</h3>
              <p class="mt-1.5 text-[1rem] leading-relaxed text-fg-2">{{ s.desc }}</p>
            </li>
          </ol>
        </div>

        <div class="mt-14 flex flex-col gap-5 border-t border-line pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p class="max-w-[60ch] text-sm leading-relaxed text-fg-3">
            Pago seguro: capturas tu tarjeta en una página de pago protegida y nosotros no vemos ni guardamos esos
            datos. ¿Prefieres pagar en persona o por transferencia?
            <RouterLink to="/metodos-de-pago" class="link-u font-medium text-fg">Ver métodos de pago</RouterLink>.
          </p>
          <RouterLink to="/tienda" class="btn btn-black shrink-0 self-start sm:self-auto">
            Ir a la tienda
            <span class="btn-orb"><ShoppingBag :size="16" /></span>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- ─── Catálogo en crecimiento ─── -->
    <section class="shell pb-24" aria-labelledby="products-next-title">
      <div class="grid gap-6 border-t border-line pt-10 lg:grid-cols-12 lg:items-center">
        <div class="lg:col-span-8">
          <h2 id="products-next-title" class="title-4 text-fg">¿Necesitas un sistema distinto?</h2>
          <p class="mt-2 text-[1.03rem] text-fg-2">También hacemos software a la medida. Cuéntanos cómo trabajas y te decimos qué conviene.</p>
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
/* Núcleo DASTI: blanco, negro verdadero y grises; el azul sólo como acento */
.prd { background: #fff; }
:global(:root:not([data-theme='dark']) .prd) {
  --c-fg: #000;
  --c-fg-2: #4A4A4A;
  --c-fg-3: #6B6B6B;
  --c-line: rgba(0, 0, 0, 0.1);
  --c-line-2: rgba(0, 0, 0, 0.2);
  --c-paper-2: #F4F4F4;
}
:global([data-theme='dark'] .prd) { background: var(--c-paper); }

/* Índice de las líneas de producto */
.index { border-top: 1px solid var(--c-line-2); }
.index-row {
  display: grid;
  grid-template-columns: 2.5rem minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.75rem;
  min-height: 64px;
  border-bottom: 1px solid var(--c-line-2);
  color: var(--c-fg);
}
.index-label {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(1.35rem, 1rem + 1.2vw, 2rem);
  letter-spacing: -0.03em;
  transition: transform 0.4s var(--ease-out);
}
.index-arrow { transition: transform 0.4s var(--ease-out), color 0.2s ease; }
.index-row:hover .index-label { transform: translateX(10px); }
.index-row:hover .index-arrow { transform: translate(3px, 3px); color: var(--c-accent); }
.index-row:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }

/* Fotos de orilla a orilla, radio pequeño */
.hero-pics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  padding-inline: 6px;
  height: clamp(280px, 62vw, 78svh);
  overflow: hidden;
}
.hero-pic { position: relative; overflow: hidden; border-radius: 6px; will-change: clip-path; }
.hero-pic :deep(.site-photo),
.hero-pic :deep(.site-photo__frame) { height: 100%; }
.hero-pic :deep(.site-photo__frame) { aspect-ratio: auto !important; background: #EEE; }
.hero-pic--a :deep(img) { object-position: 50% 70% !important; }

/* Sección NFC (fija en escritorio) */
@media (min-width: 1024px) {
  .nfc-line > .shell { min-height: 100svh; padding-top: calc(var(--nav-h, 80px) + 1rem); padding-bottom: 2rem; }
}
.uses { display: flex; flex-wrap: wrap; border-top: 1px solid var(--c-line); }
.uses li {
  padding: 0.7rem 1rem 0.7rem 0;
  margin-right: 1rem;
  font-size: 0.95rem;
  color: var(--c-fg);
  border-bottom: 1px solid var(--c-line);
}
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
.client-link:hover { text-decoration-color: var(--c-fg); }

/* Carrete de diseños */
.reel { padding-block: clamp(40px, 6vw, 72px) clamp(24px, 4vw, 48px); overflow: hidden; }
.reel-track {
  display: flex;
  gap: clamp(12px, 1.6vw, 24px);
  margin-top: 2rem;
  padding: 1rem clamp(16px, 4vw, 44px) 1.5rem;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x proximity;
  scroll-padding-inline: clamp(16px, 4vw, 44px);
  overscroll-behavior-x: contain;
  touch-action: pan-x pan-y;
  -webkit-overflow-scrolling: touch;
}
.reel-item img { -webkit-user-drag: none; user-select: none; }
.reel-item { flex: 0 0 auto; width: clamp(140px, 38vw, 15rem); scroll-snap-align: start; }
.reel-item img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 5 / 8;
  object-fit: cover;
  border-radius: 8px;
}
@media (min-width: 1024px) and (pointer: fine) {
  .reel-track { overflow: visible; scroll-snap-type: none; will-change: transform; }
  .reel-bar { display: none; }
}
/* Avance del carrete al deslizar (celular / tableta) */
.reel-bar > span { position: relative; display: block; height: 2px; overflow: hidden; background: var(--c-line); }
.reel-bar i { position: absolute; inset: 0; background: var(--c-fg); transform-origin: left; transition: transform 0.15s linear; }

/* Recorrido de compra */
.steps { position: relative; }
.steps-rail { position: absolute; left: 0; right: 0; top: 0.75rem; height: 1px; background: var(--c-line-2); }
.steps-rail i { position: absolute; inset: 0; background: var(--c-fg); transform-origin: left; transform: scaleX(var(--sp)); }
.step { position: relative; padding-top: 0; }
.step-n {
  position: relative;
  z-index: 1;
  display: inline-grid;
  place-items: center;
  min-width: 1.6rem;
  padding-right: 0.6rem;
  background: #fff;
  font-size: 0.9rem;
  color: var(--c-fg-3);
  transition: color 0.4s ease;
}
:global([data-theme='dark'] .prd .step-n) { background: var(--c-paper); }
.step.is-on .step-n { color: var(--c-fg); }
.step h3, .step p { transition: opacity 0.5s ease, transform 0.6s var(--ease-out); }
.step:not(.is-on) h3, .step:not(.is-on) p { opacity: 0.35; transform: translateY(6px); }
@media (max-width: 767px) {
  .steps { padding-left: 1.4rem; }
  .steps-rail { left: 0.3rem; right: auto; top: 0.5rem; bottom: 0.5rem; width: 1px; height: auto; }
  .steps-rail i { transform-origin: top; transform: scaleY(var(--sp)); }
  .step-n { padding-right: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .step:not(.is-on) h3, .step:not(.is-on) p { opacity: 1; transform: none; }
  .index-label, .index-arrow { transition: none; }
}
</style>
