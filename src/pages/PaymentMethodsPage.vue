<script setup lang="ts">
import { ref } from 'vue'
import { ArrowLeftRight, ArrowUpRight, Banknote, CreditCard, MonitorSmartphone, ShoppingBag, Nfc } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import '@/components/home/visuals/visuals.css'
import { useAmbient } from '@/components/home/visuals/useAmbient'
import { useGsap } from '@/composables/useGsap'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import StoryMarquee from '@/components/home/story/StoryMarquee.vue'
import {
  INVOICE_NOTE,
  PAYMENT_NOTE,
  PAYMENT_SCOPE_NOTE,
  STORE_ROUTE,
  paymentMethods,
  paymentWhatsAppUrl,
  storePayment,
  type PaymentMethodId,
} from '@/data/payments'

/*
 * /metodos-de-pago — formas de pago de DASTI (mensaje del cliente):
 * compra en línea con tarjeta, terminal y efectivo en Morelos, transferencia
 * a todo México; factura (CFDI) o ticket de compra.
 * No se nombra públicamente al procesador de pagos de la tienda.
 * Fotos de ambiente ilustrativas (pagoTarjeta, pagoTablet). El diagrama dibuja
 * el recorrido de la compra en línea: el trazo se dibuja con el scroll y el
 * flujo de la línea se pausa fuera de pantalla.
 *
 * Momento principal: una tarjeta 3D (CSS) en su propia columna gira con el
 * scroll mientras pasan las cuatro formas de pago; la forma activa se
 * enciende y su nombre aparece bajo la tarjeta. En escritorio la tarjeta se
 * queda fija (sticky) junto a la lista; en celular va arriba y sólo gira.
 */
const methodIcon: Record<PaymentMethodId, typeof Banknote> = {
  'en-linea': MonitorSmartphone,
  terminal: CreditCard,
  transferencia: ArrowLeftRight,
  efectivo: Banknote,
}

const active = ref(0)
const methodsEl = ref<HTMLElement>()

useGsap(methodsEl, ({ gsap, ScrollTrigger, isDesktop }) => {
  const el = methodsEl.value!
  const q = gsap.utils.selector(el)
  const list = q('[data-methods]')[0]
  // La tarjeta da una vuelta y media mientras se recorre la lista
  gsap.fromTo(
    q('.pc3d'),
    { rotateY: -28, rotateX: 14 },
    {
      rotateY: 332,
      rotateX: -10,
      ease: 'none',
      scrollTrigger: isDesktop
        ? { trigger: list, start: 'top 60%', end: 'bottom 55%', scrub: 0.8 }
        : { trigger: q('.pc3d-stage')[0], start: 'top 40%', end: 'bottom top', scrub: 0.8 },
    },
  )
  if (!isDesktop) {
    // Celular / tableta: cada forma de pago sube al entrar y su ícono se
    // enciende cuando cruza el centro de la pantalla
    el.classList.add('is-touch')
    q<HTMLElement>('[data-method]').forEach((row, i) => {
      gsap.fromTo(
        row.children,
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, ease: 'none', stagger: 0.15, scrollTrigger: { trigger: row, start: 'top 95%', end: 'top 65%', scrub: 0.5 } },
      )
      ScrollTrigger.create({
        trigger: row,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (st) => {
          if (st.isActive) active.value = i
        },
      })
    })
    return
  }
  el.classList.add('is-scroll')
  q<HTMLElement>('[data-method]').forEach((row, i) => {
    ScrollTrigger.create({
      trigger: row,
      start: 'top 62%',
      end: 'bottom 62%',
      onToggle: (st) => {
        if (st.isActive) active.value = i
      },
    })
  })
})

const marqueeRows = [
  ['Tarjeta en línea', 'Terminal', 'Transferencia', 'Efectivo'],
  ['Factura CFDI', 'Ticket de compra', 'IVA incluido', 'Sin cargos extra'],
]

const { el: ambientEl, paused } = useAmbient()
const flow = ref<HTMLElement>()

useGsap(flow, ({ gsap }) => {
  const q = gsap.utils.selector(flow.value!)
  gsap.fromTo(
    q('[data-draw]'),
    { strokeDashoffset: 1 },
    {
      strokeDashoffset: 0,
      ease: 'none',
      stagger: 0.3,
      scrollTrigger: { trigger: flow.value, start: 'top 85%', end: 'center 55%', scrub: 0.6 },
    },
  )
  gsap.from(q('[data-piece]'), {
    opacity: 0,
    y: 10,
    stagger: 0.18,
    duration: 0.8,
    scrollTrigger: { trigger: flow.value, start: 'top 80%', once: true },
  })
})
</script>

<template>
  <div class="pay-page pt-[96px]">
    <!-- ─── Encabezado ─── -->
    <section class="shell pb-12 pt-10 sm:pt-16" aria-labelledby="payments-title">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
        <h1 id="payments-title" class="display-1 text-fg lg:col-span-7">
          <span class="sr-only">Métodos de pago DASTI, tarjeta en línea, terminal, transferencia y efectivo: </span>
          <span class="line-mask"><span style="--d: 120ms">Formas</span></span>
          <span class="line-mask"><span style="--d: 220ms">de pago.</span></span>
        </h1>
        <p class="lead animate-rise lg:col-span-5" style="--d: 360ms">
          Compra en línea con tarjeta desde cualquier lugar. Si estás en Morelos, también puedes pagar en persona con
          terminal o en efectivo, y por transferencia desde todo México.
        </p>
      </div>
    </section>

    <!-- ─── Formas de pago: tarjeta 3D que gira con el scroll ─── -->
    <section ref="methodsEl" class="methods shell pb-20 sm:pb-28" aria-labelledby="methods-title" data-no-parallax>
      <h2 id="methods-title" class="sr-only">Formas de pago disponibles</h2>
      <div class="grid gap-12 lg:grid-cols-12 lg:gap-10">
        <div class="lg:col-span-5">
          <div class="pc3d-sticky">
            <div class="pc3d-stage" aria-hidden="true">
              <div class="pc3d-float">
                <div class="pc3d">
                  <div class="pc3d-face pc3d-front">
                    <span class="pc3d-top">
                      <span class="pc3d-chip" />
                      <Nfc :size="22" :stroke-width="1.6" />
                    </span>
                    <span class="pc3d-num">•••• •••• •••• 2026</span>
                    <span class="pc3d-bottom">
                      <span class="pc3d-brand">DASTI</span>
                      <span class="pc3d-dot" />
                    </span>
                  </div>
                  <div class="pc3d-face pc3d-back">
                    <span class="pc3d-stripe" />
                    <span class="pc3d-sign">Pago seguro</span>
                  </div>
                </div>
              </div>
              <div class="pc3d-shadow" />
            </div>
            <p class="pc3d-label" aria-hidden="true">
              <Transition name="pc3d-lbl" mode="out-in">
                <span :key="active">{{ paymentMethods[active]?.title }}</span>
              </Transition>
            </p>
          </div>
        </div>

        <ol data-methods class="border-t border-line-2 lg:col-span-7">
          <li
            v-for="(m, i) in paymentMethods"
            :key="m.id"
            data-method
            class="method grid gap-4 border-b border-line py-9 sm:grid-cols-[4.5rem_1fr] sm:gap-6 lg:py-14"
            :class="{ 'is-active': active === i }"
          >
            <span class="flex items-center gap-3 sm:block">
              <span class="mono tabular text-[0.86rem] text-fg-3">0{{ i + 1 }}</span>
              <component :is="methodIcon[m.id]" :size="22" :stroke-width="1.6" class="method-icon sm:mt-4" aria-hidden="true" />
            </span>
            <div>
              <h3 class="method-title">{{ m.title }}</h3>
              <p class="mt-2 text-sm font-medium text-fg-3">{{ m.where }}</p>
              <p class="mt-3 max-w-[46ch] text-[1.03rem] leading-relaxed text-fg-2">{{ m.description }}</p>
              <RouterLink v-if="m.to" :to="m.to" class="u-line mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-fg">
                Ir a la tienda
                <ArrowUpRight :size="15" aria-hidden="true" />
              </RouterLink>
            </div>
          </li>
        </ol>
      </div>
    </section>

    <!-- Respiro: las formas de pago corren con el scroll -->
    <StoryMarquee :rows="marqueeRows" label="Formas de pago y comprobantes" />

    <!-- ─── Tienda en línea ─── -->
    <section class="border-t border-line" aria-labelledby="store-pay-title">
      <div class="shell section relative">
        <div class="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div class="lg:col-span-6">
            <h2 id="store-pay-title" v-reveal="'clip'" class="display-2 text-balance text-fg">
              Compra en línea, paga con tarjeta.
            </h2>
            <p v-reveal="{ variant: 'up', delay: 100 }" class="lead mt-6">
              Compra los paquetes de la tienda directamente en el sitio con tarjeta de crédito o débito. Precios finales con
              IVA incluido y sin cargos extra: ves tu total completo antes de pagar.
            </p>
          </div>
          <SitePhoto v-reveal="'fade'" photo="pagoTarjeta" ratio="4/3" sizes="(min-width: 1024px) 44vw, 100vw" class="lg:col-span-6" />
        </div>

        <!-- Recorrido del pago (dibujado) -->
        <div ref="flow" class="mt-16 border-t border-line-2 pt-10 sm:pt-14">
          <div ref="ambientEl">
          <div class="hidden md:block">
          <svg
            class="vz pay-vz"
            :data-paused="paused"
            viewBox="0 0 960 300"
            role="img"
            aria-label="Recorrido del pago: revisas tu total con el precio con IVA incluido, el envío y tu factura o ticket; pagas con tu tarjeta de crédito o débito en una página segura; y recibes la confirmación de tu pedido"
          >
            <!-- 1. Resumen del total -->
            <g data-piece>
              <rect x="20.5" y="30.5" width="300" height="236" rx="12" class="pv-panel" />
              <text x="44" y="68" font-size="16" class="t-strong pv-text">Tu total</text>
              <text x="44" y="108" font-size="14" class="pv-muted">Paquete</text>
              <text x="296" y="108" font-size="14" text-anchor="end" class="pv-muted">IVA incluido</text>
              <path d="M44 124H296" class="pv-hair" />
              <text x="44" y="150" font-size="14" class="pv-muted">Envío</text>
              <text x="296" y="150" font-size="14" text-anchor="end" class="pv-muted">Según distancia</text>
              <path d="M44 166H296" class="pv-hair" />
              <text x="44" y="192" font-size="14" class="pv-muted">Comprobante</text>
              <text x="296" y="192" font-size="14" text-anchor="end" class="pv-signal">Factura o ticket</text>
              <path d="M44 210H296" class="pv-rule" />
              <text x="44" y="240" font-size="15" class="t-strong pv-text">Total</text>
              <text x="296" y="240" font-size="14" text-anchor="end" class="pv-muted">Antes de pagar</text>
            </g>

            <!-- Conexiones -->
            <path d="M330 148H392" pathLength="1" data-draw class="pv-line" stroke-dasharray="1" />
            <path d="M330 148H392" class="pv-flow flow flow-slow" />
            <path d="M638 148H700" pathLength="1" data-draw class="pv-line" stroke-dasharray="1" />
            <path d="M638 148H700" class="pv-flow flow flow-slow" />

            <!-- 2. Pago con tarjeta -->
            <g data-piece>
              <rect x="400.5" y="60.5" width="230" height="176" rx="12" class="pv-panel" />
              <text x="424" y="96" font-size="14" class="pv-muted">Pagas con tu tarjeta</text>
              <g class="float" style="--fd: -1s">
                <rect x="424" y="116" width="150" height="94" rx="10" class="pv-card" />
                <rect x="440" y="134" width="24" height="18" rx="4" class="pv-chip" />
                <rect x="440" y="176" width="88" height="6" rx="3" class="pv-skel" />
                <rect x="440" y="190" width="52" height="6" rx="3" class="pv-skel" />
              </g>
              <text x="590" y="168" font-size="13" class="pv-muted">Crédito</text>
              <text x="590" y="188" font-size="13" class="pv-muted">o débito</text>
            </g>

            <!-- 3. Confirmación -->
            <g data-piece>
              <rect x="708.5" y="60.5" width="230" height="176" rx="12" class="pv-panel" />
              <circle cx="823" cy="122" r="26" class="pv-ok-soft breathe" />
              <path d="M811 122l8 8 16-17" pathLength="1" data-draw class="pv-check" stroke-dasharray="1" />
              <text x="823" y="186" font-size="15" text-anchor="middle" class="t-strong pv-text">Pedido confirmado</text>
              <text x="823" y="208" font-size="13" text-anchor="middle" class="pv-muted">Te escribimos por WhatsApp</text>
            </g>
          </svg>
          </div>
          <!-- Móvil: sólo el desglose del total, legible a 360px -->
          <div class="md:hidden">
          <svg class="vz pay-vz" viewBox="0 0 320 250" role="img" aria-label="Tu total: paquete con IVA incluido, envío según distancia y factura o ticket, visibles antes de pagar">
            <rect x="0.5" y="0.5" width="319" height="249" rx="12" class="pv-panel" />
            <text x="20" y="36" font-size="16" class="t-strong pv-text">Tu total</text>
            <text x="20" y="76" font-size="14" class="pv-muted">Paquete</text>
            <text x="300" y="76" font-size="14" text-anchor="end" class="pv-muted">IVA incluido</text>
            <path d="M20 92H300" class="pv-hair" />
            <text x="20" y="118" font-size="14" class="pv-muted">Envío</text>
            <text x="300" y="118" font-size="14" text-anchor="end" class="pv-muted">Según distancia</text>
            <path d="M20 134H300" class="pv-hair" />
            <text x="20" y="160" font-size="14" class="pv-muted">Comprobante</text>
            <text x="300" y="160" font-size="14" text-anchor="end" class="pv-signal">Factura o ticket</text>
            <path d="M20 180H300" class="pv-rule" />
            <text x="20" y="212" font-size="15" class="t-strong pv-text">Total</text>
            <text x="300" y="212" font-size="14" text-anchor="end" class="pv-muted">Antes de pagar</text>
          </svg>
          </div>
          </div>
        </div>

        <ol class="mt-10 grid gap-8 md:grid-cols-3 md:gap-8">
          <li v-for="(s, i) in storePayment.steps" :key="s.title" v-reveal="{ variant: 'fade', delay: i * 90 }" class="border-t border-line-2 pt-5">
            <p class="mono tabular text-[0.86rem] text-fg-3">0{{ i + 1 }}</p>
            <h3 class="title-4 mt-2 text-fg">{{ s.title }}</h3>
            <p class="mt-2 text-[1rem] leading-relaxed text-fg-2">{{ s.desc }}</p>
          </li>
        </ol>

        <div class="mt-12 flex flex-col gap-6 border-t border-line-2 pt-8 lg:flex-row lg:items-center lg:justify-between">
          <p class="max-w-[64ch] text-sm leading-relaxed text-fg-2">{{ storePayment.feeNote }}</p>
          <RouterLink :to="STORE_ROUTE" class="btn btn-black shrink-0 self-start lg:self-auto">
            Ir a la tienda
            <span class="btn-orb"><ShoppingBag :size="16" /></span>
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- ─── Factura y servicios ─── -->
    <section class="section-sm" aria-labelledby="invoice-title">
      <div class="shell grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-10">
        <SitePhoto v-reveal="'fade'" photo="pagoTablet" ratio="4/3" sizes="(min-width: 1024px) 40vw, 100vw" class="lg:col-span-5" />
        <div class="lg:col-span-6 lg:col-start-7">
          <h2 id="invoice-title" v-reveal="'clip'" class="display-2 text-balance text-fg">
            ¿Necesitas factura? Con gusto.
          </h2>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="lead mt-6">{{ INVOICE_NOTE }}</p>
          <dl class="mt-10 border-t border-line-2">
            <div class="grid gap-1 border-b border-line py-5 sm:grid-cols-[12rem_1fr] sm:gap-6">
              <dt class="font-semibold text-fg">Servicios a la medida</dt>
              <dd class="text-[1.01rem] leading-relaxed text-fg-2">{{ PAYMENT_NOTE }}</dd>
            </div>
            <div class="grid gap-1 border-b border-line py-5 sm:grid-cols-[12rem_1fr] sm:gap-6">
              <dt class="font-semibold text-fg">Aliados</dt>
              <dd class="text-[1.01rem] leading-relaxed text-fg-2">{{ PAYMENT_SCOPE_NOTE }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>

    <!-- ─── Contacto ─── -->
    <section class="shell pb-24" aria-labelledby="payments-cta-title">
      <div class="grid gap-8 border-t border-line-2 pt-12 sm:pt-16 lg:grid-cols-12 lg:items-center">
        <div class="lg:col-span-7">
          <h2 id="payments-cta-title" v-reveal="'clip'" class="display-3 text-balance text-fg">
            ¿Dudas sobre cómo pagar? Te orientamos.
          </h2>
          <p class="mt-4 max-w-xl text-[1.03rem] leading-relaxed text-fg-2">
            Escríbenos por WhatsApp y te explicamos las opciones disponibles para tu pedido o contratación.
          </p>
        </div>
        <div class="flex flex-wrap gap-2.5 lg:col-span-5 lg:justify-end">
          <a :href="paymentWhatsAppUrl" target="_blank" rel="noopener noreferrer" class="btn btn-wa">
            Consultar por WhatsApp
            <span class="btn-orb"><WhatsAppIcon :size="15" /></span>
          </a>
          <RouterLink to="/contacto" class="btn btn-line">
            Otros medios de contacto
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Fotos con radio pequeño */
.pay-page :deep(.site-photo.is-rounded .site-photo__frame) { border-radius: 6px; }

/* ── Formas de pago ── */
.method-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(1.9rem, 1.2rem + 2.4vw, 3.4rem);
  line-height: 1;
  letter-spacing: -0.045em;
  color: var(--c-fg);
}
.method-icon { color: var(--c-fg-3); transition: color 0.4s var(--ease-out); }
.method { transition: opacity 0.5s var(--ease-out); }
.methods.is-scroll .method { opacity: 0.32; }
.methods.is-scroll .method.is-active { opacity: 1; }
.methods.is-scroll .method.is-active .method-icon,
.methods.is-touch .method.is-active .method-icon { color: var(--c-accent); }

/* ── Tarjeta 3D (CSS) ── */
.pc3d-sticky { position: relative; }
@media (min-width: 1024px) {
  .pc3d-sticky { position: sticky; top: calc(50svh - 190px); }
}
.pc3d-stage {
  --w: clamp(240px, 72vw, 400px);
  position: relative;
  display: grid;
  place-items: center;
  height: calc(var(--w) * 0.95);
  perspective: 1200px;
}
.pc3d-float { animation: pc3d-bob 5s ease-in-out infinite; transform-style: preserve-3d; }
@keyframes pc3d-bob { 50% { transform: translateY(-12px); } }
.pc3d {
  position: relative;
  width: var(--w);
  aspect-ratio: 1.586;
  transform-style: preserve-3d;
  transform: rotateX(14deg) rotateY(-28deg);
}
.pc3d-face {
  position: absolute;
  inset: 0;
  border-radius: 16px;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  overflow: hidden;
}
.pc3d-front {
  display: grid;
  grid-template-rows: auto 1fr auto;
  padding: calc(var(--w) * 0.07);
  background: #000;
  color: #fff;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
}
.pc3d-front::after {
  /* brillo que recorre la tarjeta al girar */
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, transparent 30%, rgba(255, 255, 255, 0.14) 48%, transparent 62%);
}
.pc3d-top { display: flex; align-items: center; justify-content: space-between; color: rgba(255, 255, 255, 0.75); }
.pc3d-chip {
  width: calc(var(--w) * 0.13);
  aspect-ratio: 1.3;
  border-radius: 6px;
  background: linear-gradient(135deg, #d9d9d9, #8f8f8f);
}
.pc3d-num {
  align-self: end;
  font-family: var(--font-mono, ui-monospace, monospace);
  font-size: calc(var(--w) * 0.05);
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.8);
}
.pc3d-bottom { display: flex; align-items: center; justify-content: space-between; margin-top: calc(var(--w) * 0.05); }
.pc3d-brand { font-family: var(--font-display); font-weight: 700; font-size: calc(var(--w) * 0.075); letter-spacing: -0.04em; }
.pc3d-dot { width: calc(var(--w) * 0.06); aspect-ratio: 1; border-radius: 50%; background: var(--c-accent); }
.pc3d-back {
  transform: rotateY(180deg);
  background: #F2F2F2;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
  display: grid;
  align-content: space-between;
  padding-block: calc(var(--w) * 0.1) calc(var(--w) * 0.08);
}
.pc3d-stripe { display: block; height: calc(var(--w) * 0.15); background: #111; }
.pc3d-sign { justify-self: end; margin-right: calc(var(--w) * 0.07); font-size: calc(var(--w) * 0.04); color: #555; }
.pc3d-shadow {
  position: absolute;
  bottom: 2%;
  left: 50%;
  width: calc(var(--w) * 0.9);
  height: 20px;
  translate: -50% 0;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(0, 0, 0, 0.2), transparent);
  animation: pc3d-shadow 5s ease-in-out infinite;
}
@keyframes pc3d-shadow { 50% { scale: 0.86; opacity: 0.7; } }
.pc3d-label {
  margin-top: 8px;
  min-height: 1.6em;
  text-align: center;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.15rem;
  letter-spacing: -0.02em;
  color: var(--c-fg);
}
.methods:not(.is-scroll) .pc3d-label { display: none; }
.pc3d-lbl-enter-active, .pc3d-lbl-leave-active { transition: opacity 0.25s, transform 0.25s var(--ease-out); }
.pc3d-lbl-enter-from { opacity: 0; transform: translateY(8px); }
.pc3d-lbl-leave-to { opacity: 0; transform: translateY(-8px); }
@media (prefers-reduced-motion: reduce) {
  .pc3d-float, .pc3d-shadow { animation: none; }
}

.pay-vz { max-width: 60rem; margin-inline: auto; }
.pay-vz .pv-panel { fill: var(--c-paper); stroke: var(--c-line-2); stroke-width: 1; }
.pay-vz .pv-text { fill: var(--c-fg); }
.pay-vz .pv-muted { fill: var(--c-fg-3); }
.pay-vz .pv-signal { fill: var(--c-accent); }
.pay-vz .pv-hair { stroke: var(--c-line); stroke-width: 1; }
.pay-vz .pv-rule { stroke: var(--c-fg-3); stroke-width: 1; }
.pay-vz .pv-line { fill: none; stroke: var(--c-line-2); stroke-width: 1.4; }
.pay-vz .pv-flow { fill: none; stroke: var(--c-accent); stroke-width: 1.6; stroke-linecap: round; }
.pay-vz .pv-card { fill: #000; }
.pay-vz .pv-chip { fill: rgba(255, 255, 255, 0.6); }
.pay-vz .pv-skel { fill: rgba(255, 255, 255, 0.45); }
.pay-vz .pv-ok-soft { fill: var(--c-accent-soft); }
.pay-vz .pv-check { fill: none; stroke: var(--c-accent); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
</style>
