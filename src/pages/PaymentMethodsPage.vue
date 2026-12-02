<script setup lang="ts">
import { ref } from 'vue'
import { ArrowLeftRight, ArrowUpRight, Banknote, CreditCard, MonitorSmartphone, ShoppingBag } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import '@/components/home/visuals/visuals.css'
import { useAmbient } from '@/components/home/visuals/useAmbient'
import { useGsap } from '@/composables/useGsap'
import SitePhoto from '@/components/ui/SitePhoto.vue'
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
 */
const methodStyle: Record<PaymentMethodId, { icon: typeof Banknote; tone: string }> = {
  'en-linea': { icon: MonitorSmartphone, tone: 'bg-sky-soft text-accent' },
  terminal: { icon: CreditCard, tone: 'bg-coral-soft text-coral' },
  transferencia: { icon: ArrowLeftRight, tone: 'bg-leaf-soft text-leaf' },
  efectivo: { icon: Banknote, tone: 'bg-wood-soft text-wood' },
}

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
  <div class="pt-[96px]">
    <!-- ─── Encabezado ─── -->
    <section class="shell pb-12 pt-10 sm:pt-16" aria-labelledby="payments-title">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
        <h1 id="payments-title" class="display-1 text-fg lg:col-span-7">
          <span class="sr-only">Métodos de pago DASTI, tarjeta en línea, terminal, transferencia y efectivo: </span>
          <span class="line-mask"><span style="--d: 120ms">Formas</span></span>
          <span class="line-mask"><span style="--d: 220ms" class="serif">de pago.</span></span>
        </h1>
        <p class="lead animate-rise lg:col-span-5" style="--d: 360ms">
          Compra en línea con tarjeta desde cualquier lugar. Si estás en Morelos, también puedes pagar en persona con
          terminal o en efectivo, y por transferencia desde todo México.
        </p>
      </div>
    </section>

    <!-- ─── Formas de pago ─── -->
    <section class="shell pb-16" aria-labelledby="methods-title">
      <h2 id="methods-title" class="sr-only">Formas de pago disponibles</h2>
      <ul class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <li
          v-for="(m, i) in paymentMethods"
          :key="m.id"
          v-reveal="{ variant: 'up', delay: i * 80 }"
          class="panel flex flex-col p-6 sm:p-7"
        >
          <span class="grid h-12 w-12 place-items-center rounded-[12px]" :class="methodStyle[m.id].tone">
            <component :is="methodStyle[m.id].icon" :size="22" aria-hidden="true" />
          </span>
          <h3 class="title-4 mt-6 text-fg">{{ m.title }}</h3>
          <p class="mt-1 text-sm font-medium text-fg-3">{{ m.where }}</p>
          <p class="mt-3 text-[0.95rem] leading-relaxed text-fg-2">{{ m.description }}</p>
          <RouterLink v-if="m.to" :to="m.to" class="u-line mt-auto inline-flex min-h-[44px] items-center gap-1.5 self-start pt-4 text-sm font-semibold text-accent">
            Ir a la tienda
            <ArrowUpRight :size="15" aria-hidden="true" />
          </RouterLink>
        </li>
      </ul>
    </section>

    <!-- ─── Tienda en línea ─── -->
    <section class="stage bg-sky-soft" aria-labelledby="store-pay-title">
      <div class="shell section-sm relative">
        <div class="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div class="lg:col-span-6">
            <p class="text-sm font-medium text-accent">{{ storePayment.title }}</p>
            <h2 id="store-pay-title" v-reveal="'clip'" class="display-2 mt-4 text-balance text-fg">
              Compra en línea, <span class="serif">paga con tarjeta.</span>
            </h2>
            <p v-reveal="{ variant: 'up', delay: 100 }" class="lead mt-6">
              Compra los paquetes de la tienda directamente en el sitio con tarjeta de crédito o débito. Precios finales con
              IVA incluido y sin cargos extra: ves tu total completo antes de pagar.
            </p>
          </div>
          <SitePhoto v-reveal="'fade'" photo="pagoTarjeta" ratio="4/3" sizes="(min-width: 1024px) 44vw, 100vw" class="lg:col-span-6" />
        </div>

        <!-- Recorrido del pago (dibujado) -->
        <div ref="flow" class="mt-12 rounded-[var(--r-lg)] border border-line bg-surface p-5 sm:p-8">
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
            <p class="mono tabular text-[0.8rem] text-fg-3">0{{ i + 1 }}</p>
            <h3 class="title-4 mt-2 text-fg">{{ s.title }}</h3>
            <p class="mt-2 text-[0.94rem] leading-relaxed text-fg-2">{{ s.desc }}</p>
          </li>
        </ol>

        <div class="mt-12 flex flex-col gap-6 border-t border-line-2 pt-8 lg:flex-row lg:items-center lg:justify-between">
          <p class="max-w-[64ch] text-sm leading-relaxed text-fg-2">{{ storePayment.feeNote }}</p>
          <RouterLink :to="STORE_ROUTE" class="btn btn-ink shrink-0 self-start lg:self-auto">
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
            ¿Necesitas factura? <span class="serif">Con gusto.</span>
          </h2>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="lead mt-6">{{ INVOICE_NOTE }}</p>
          <dl class="mt-10 border-t border-line-2">
            <div class="grid gap-1 border-b border-line py-5 sm:grid-cols-[12rem_1fr] sm:gap-6">
              <dt class="font-semibold text-fg">Servicios a la medida</dt>
              <dd class="text-[0.95rem] leading-relaxed text-fg-2">{{ PAYMENT_NOTE }}</dd>
            </div>
            <div class="grid gap-1 border-b border-line py-5 sm:grid-cols-[12rem_1fr] sm:gap-6">
              <dt class="font-semibold text-fg">Aliados</dt>
              <dd class="text-[0.95rem] leading-relaxed text-fg-2">{{ PAYMENT_SCOPE_NOTE }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>

    <!-- ─── Contacto ─── -->
    <section class="shell pb-24" aria-labelledby="payments-cta-title">
      <div class="crop-marks grid gap-8 border border-line bg-surface p-7 sm:p-12 lg:grid-cols-12 lg:items-center">
        <div class="lg:col-span-7">
          <h2 id="payments-cta-title" class="display-3 text-balance text-fg">
            ¿Dudas sobre cómo pagar? <span class="serif">Te orientamos.</span>
          </h2>
          <p class="mt-4 max-w-xl text-[0.97rem] leading-relaxed text-fg-2">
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
.pay-vz { max-width: 60rem; margin-inline: auto; }
.pay-vz .pv-panel { fill: var(--c-paper); stroke: var(--c-line-2); stroke-width: 1; }
.pay-vz .pv-text { fill: var(--c-fg); }
.pay-vz .pv-muted { fill: var(--c-fg-3); }
.pay-vz .pv-signal { fill: var(--c-accent); }
.pay-vz .pv-hair { stroke: var(--c-line); stroke-width: 1; }
.pay-vz .pv-rule { stroke: var(--c-fg-3); stroke-width: 1; }
.pay-vz .pv-line { fill: none; stroke: var(--c-line-2); stroke-width: 1.4; }
.pay-vz .pv-flow { fill: none; stroke: var(--c-accent); stroke-width: 1.6; stroke-linecap: round; }
.pay-vz .pv-card { fill: var(--c-accent); }
.pay-vz .pv-chip { fill: rgba(255, 255, 255, 0.6); }
.pay-vz .pv-skel { fill: rgba(255, 255, 255, 0.45); }
.pay-vz .pv-ok-soft { fill: var(--c-accent-soft); }
.pay-vz .pv-check { fill: none; stroke: var(--c-accent); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
</style>
