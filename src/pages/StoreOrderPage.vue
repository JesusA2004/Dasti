<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { AlertCircle, CircleCheck, CircleX, Clock, FileText, LoaderCircle, Printer, RefreshCw, SearchX } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { buildWhatsAppUrl, CONTACT_CONFIG } from '@/config/contact'
import { money, storeApi, StoreApiError, type PublicOrder } from '@/services/storeApi'
import { useCartStore } from '@/stores/cart'

const props = defineProps<{ id: string }>()
const route = useRoute()
const cart = useCartStore()

const key = computed(() => (typeof route.query.k === 'string' ? route.query.k : ''))
const order = ref<PublicOrder | null>(null)
const loading = ref(true)
const notFound = ref(false)
const loadError = ref('')
const checks = ref(0)
const MAX_CHECKS = 8
let timer = 0

type Kind = 'approved' | 'waiting' | 'failed' | 'review' | 'other'
const kind = computed<Kind>(() => {
  const s = order.value?.status
  if (s === 'approved') return 'approved'
  if (s === 'pending' || s === 'in_process' || s === 'authorized') return 'waiting'
  if (s === 'rejected' || s === 'cancelled') return 'failed'
  if (s === 'review') return 'review'
  return 'other'
})

const view = computed(() => {
  const o = order.value
  switch (kind.value) {
    case 'approved':
      return { icon: CircleCheck, title: 'Pago confirmado', tone: 'text-accent', text: `Gracias${o?.customerName ? `, ${o.customerName}` : ''}. Recibimos tu pago y ya estamos preparando tu pedido.` }
    case 'waiting':
      return o?.payment
        ? { icon: Clock, title: 'Estamos esperando la confirmación de tu banco', tone: 'text-fg-2', text: 'Tu pago está en proceso. Suele confirmarse en unos minutos; esta página se actualiza sola.' }
        : { icon: Clock, title: 'Aún no recibimos tu pago', tone: 'text-fg-2', text: 'Si ya pagaste, la confirmación puede tardar unos minutos. Si saliste antes de terminar, puedes volver a intentarlo.' }
    case 'failed':
      return { icon: CircleX, title: 'El pago no se completó', tone: 'text-fg', text: 'El banco no aprobó el cargo, así que no se cobró nada. Puedes intentar con otra tarjeta o escribirnos.' }
    case 'review':
      return { icon: AlertCircle, title: 'Estamos revisando tu pago', tone: 'text-fg-2', text: 'Recibimos una notificación de pago que necesitamos verificar. Te contactaremos en breve para confirmarlo.' }
    default:
      return { icon: AlertCircle, title: 'Tu pedido requiere atención', tone: 'text-fg-2', text: 'El estado de este pago cambió. Escríbenos por WhatsApp y lo revisamos contigo.' }
  }
})

const shippingText = computed(() => {
  const s = order.value?.breakdown?.shipping
  if (!s) return ''
  return `${s.label || ''}${s.distanceKm ? ` (~${Math.round(s.distanceKm)} km)` : ''}`
})

const nextSteps = computed(() => {
  const m = order.value?.breakdown?.shipping.method
  if (m === 'pickup') return ['Te escribimos por WhatsApp para acordar día, hora y punto de entrega.', 'Si elegiste un diseño a la medida, te enviamos la propuesta antes de producir.']
  if (m === 'national') return ['Preparamos tu pedido y te compartimos la guía de rastreo de la paquetería.', 'Si elegiste un diseño a la medida, te enviamos la propuesta antes de producir.']
  return ['Te escribimos por WhatsApp para confirmar dirección y horario de entrega.', 'Si elegiste un diseño a la medida, te enviamos la propuesta antes de producir.']
})

/* ── Ticket de compra (sólo con pago confirmado) ── */
const fmtDateTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' }) : ''
const PAY_TYPE: Record<string, string> = {
  credit_card: 'Tarjeta de crédito',
  debit_card: 'Tarjeta de débito',
  prepaid_card: 'Tarjeta prepagada',
}
const BRAND: Record<string, string> = { visa: 'Visa', master: 'Mastercard', amex: 'American Express', debvisa: 'Visa', debmaster: 'Mastercard' }
const paymentText = computed(() => {
  const p = order.value?.payment
  if (!p) return 'Tarjeta'
  const type = (p.type && PAY_TYPE[p.type]) || 'Tarjeta'
  const brand = p.method ? BRAND[p.method] ?? p.method.charAt(0).toUpperCase() + p.method.slice(1) : ''
  const months = p.installments && p.installments > 1 ? ` · ${p.installments} meses` : ''
  return `${type}${brand ? ` ${brand}` : ''}${months}`
})
const deliveryText = computed(() => order.value?.delivery || order.value?.breakdown?.shipping.label || '')
const invoiceRequested = computed(() => order.value?.billing?.mode === 'invoice')
const printTicket = () => window.print()

const waHelp = computed(() =>
  buildWhatsAppUrl(`Hola, tengo una pregunta sobre mi pedido ${props.id} de la tienda en línea de DASTI.`),
)

async function load(silent = false) {
  if (!silent) loading.value = true
  loadError.value = ''
  try {
    order.value = await storeApi.getOrder(props.id, key.value)
    notFound.value = false
    if (order.value.status === 'approved') cart.clear()
  } catch (e) {
    const err = e as StoreApiError
    if (err.status === 404) notFound.value = true
    else loadError.value = err.message
  } finally {
    loading.value = false
  }
  schedule()
}

function schedule() {
  window.clearTimeout(timer)
  if (kind.value === 'waiting' && checks.value < MAX_CHECKS && !notFound.value) {
    timer = window.setTimeout(() => {
      checks.value++
      void load(true)
    }, 5000)
  }
}

function refresh() {
  checks.value = 0
  void load()
}

onMounted(() => {
  if (!key.value) {
    notFound.value = true
    loading.value = false
    return
  }
  void load()
})
onBeforeUnmount(() => window.clearTimeout(timer))
</script>

<template>
  <div class="pt-[96px]">
    <div class="shell-narrow pb-24 pt-10 sm:pt-16">
      <!-- Cargando -->
      <div v-if="loading" class="flex items-center gap-3 py-24 text-fg-2" role="status">
        <LoaderCircle :size="20" class="animate-spin" aria-hidden="true" /> Consultando el estado de tu pedido…
      </div>

      <!-- No encontrado -->
      <div v-else-if="notFound" class="py-10">
        <SearchX :size="32" class="text-fg-3" aria-hidden="true" />
        <h1 class="display-3 mt-6 text-fg">No encontramos ese pedido</h1>
        <p class="lead mt-4 max-w-[52ch]">Revisa que el enlace esté completo. Si acabas de pagar, escríbenos con tu número de pedido y lo buscamos.</p>
        <div class="mt-8 flex flex-wrap gap-3">
          <a :href="waHelp" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain"><WhatsAppIcon :size="17" /> Escribir por WhatsApp</a>
          <RouterLink to="/tienda" class="btn btn-line btn-plain">Ir a la tienda</RouterLink>
        </div>
      </div>

      <!-- Error de red -->
      <div v-else-if="!order" class="py-10" role="alert">
        <AlertCircle :size="32" class="text-fg-3" aria-hidden="true" />
        <h1 class="display-3 mt-6 text-fg">No pudimos consultar tu pedido</h1>
        <p class="lead mt-4">{{ loadError }}</p>
        <button type="button" class="btn btn-ink btn-plain mt-8" @click="refresh"><RefreshCw :size="16" aria-hidden="true" /> Intentar de nuevo</button>
      </div>

      <template v-else>
        <section class="no-print" aria-labelledby="order-title" aria-live="polite">
          <component :is="view.icon" :size="34" :class="view.tone" aria-hidden="true" :stroke-width="1.6" />
          <h1 id="order-title" class="display-3 mt-6 max-w-[22ch] text-fg">{{ view.title }}</h1>
          <p class="lead mt-4 max-w-[56ch]">{{ view.text }}</p>
          <p class="mt-5 text-sm text-fg-3">
            Pedido <span class="mono tabular text-fg-2">{{ order.id }}</span>
            · {{ new Date(order.createdAt).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' }) }}
          </p>

          <div class="mt-8 flex flex-wrap gap-3">
            <template v-if="kind === 'failed'">
              <RouterLink to="/tienda/checkout" class="btn btn-ink btn-plain">Intentar el pago de nuevo</RouterLink>
            </template>
            <template v-else-if="kind === 'waiting'">
              <button type="button" class="btn btn-line btn-plain" :disabled="loading" @click="refresh">
                <RefreshCw :size="16" aria-hidden="true" /> Actualizar estado
              </button>
              <RouterLink v-if="!order.payment" to="/tienda/checkout" class="btn btn-ink btn-plain">Volver a intentar el pago</RouterLink>
            </template>
            <a :href="waHelp" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain"><WhatsAppIcon :size="17" /> Ayuda por WhatsApp</a>
          </div>
          <p v-if="kind === 'waiting' && checks >= MAX_CHECKS" class="mt-4 text-sm text-fg-3">
            Seguimos sin confirmación. Puedes actualizar más tarde con este mismo enlace; también te avisaremos por correo o WhatsApp.
          </p>
        </section>

        <div class="mt-14 grid gap-8 md:grid-cols-12">
          <!-- Próximos pasos (sólo si el pago está confirmado) -->
          <section v-if="kind === 'approved'" class="no-print md:col-span-5" aria-labelledby="next-title">
            <h2 id="next-title" class="text-lg font-semibold text-fg">Lo que sigue</h2>
            <ol class="mt-5 space-y-4">
              <li v-for="(s, i) in nextSteps" :key="i" class="flex gap-4 text-sm leading-relaxed text-fg-2">
                <span class="mono tabular mt-px text-fg-3" aria-hidden="true">{{ i + 1 }}</span>
                <span>{{ s }}</span>
              </li>
            </ol>
          </section>

          <!-- Pago confirmado: ticket de compra imprimible -->
          <section v-if="kind === 'approved' && order.breakdown" class="md:col-span-7" aria-labelledby="ticket-title">
            <div
              v-if="invoiceRequested"
              class="mb-5 flex gap-3 rounded-[14px] bg-sky-soft p-4 text-sm leading-relaxed text-fg"
              role="note"
            >
              <FileText :size="18" class="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
              <p>
                Tu factura se emitirá con los datos fiscales que nos diste<template v-if="order.billing?.rfc">
                  (RFC <span class="mono">{{ order.billing.rfc }}</span>)</template> y llegará a
                <strong class="font-semibold break-all">{{ order.billing?.email || 'tu correo' }}</strong>.
              </p>
            </div>

            <article class="ticket" aria-labelledby="ticket-title">
              <header class="flex items-start justify-between gap-4 border-b border-dashed border-line-2 pb-5">
                <div class="flex items-center gap-2">
                  <img src="/img/favicon.png" alt="" class="h-7 w-auto" width="24" height="26" />
                  <img src="/img/logo.png" alt="DASTI" class="h-5 w-auto" width="50" height="19" />
                </div>
                <div class="text-right">
                  <h2 id="ticket-title" class="text-base font-semibold text-fg">Ticket de compra</h2>
                  <p class="mono tabular mt-0.5 text-xs text-fg-3">{{ order.id }}</p>
                </div>
              </header>

              <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 border-b border-dashed border-line-2 py-4 text-sm">
                <dt class="text-fg-3">Fecha</dt>
                <dd class="text-right text-fg">{{ fmtDateTime(order.payment?.approvedAt || order.createdAt) }}</dd>
                <dt class="text-fg-3">Pago</dt>
                <dd class="text-right text-fg">{{ paymentText }}</dd>
                <template v-if="deliveryText">
                  <dt class="text-fg-3">Entrega</dt>
                  <dd class="text-right text-fg">{{ deliveryText }}</dd>
                </template>
                <dt class="text-fg-3">Comprobante</dt>
                <dd class="text-right text-fg">{{ invoiceRequested ? 'Factura solicitada' : 'Ticket de compra' }}</dd>
              </dl>

              <table class="w-full border-b border-dashed border-line-2 text-sm">
                <caption class="sr-only">Productos del pedido</caption>
                <thead>
                  <tr class="text-left text-xs text-fg-3">
                    <th scope="col" class="pb-2 pt-4 font-medium">Producto</th>
                    <th scope="col" class="pb-2 pt-4 text-center font-medium">Cant.</th>
                    <th scope="col" class="pb-2 pt-4 text-right font-medium">Importe</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="l in order.breakdown.lines" :key="`${l.productId}:${l.variantId}`" class="align-top">
                    <td class="py-2 pr-3">
                      <span class="block text-fg">{{ l.name }}</span>
                      <span class="block text-xs text-fg-3">{{ l.variant }} · {{ money(l.unitPrice) }} c/u</span>
                    </td>
                    <td class="tabular py-2 text-center text-fg">{{ l.qty }}</td>
                    <td class="tabular py-2 text-right text-fg">{{ money(l.total) }}</td>
                  </tr>
                  <tr>
                    <td class="pb-4 pt-2 pr-3 text-fg-2" colspan="2">Envío<template v-if="shippingText"> · {{ shippingText }}</template></td>
                    <td class="tabular pb-4 pt-2 text-right text-fg">{{ order.breakdown.shipping.cost === 0 ? 'Sin costo' : money(order.breakdown.shipping.cost) }}</td>
                  </tr>
                </tbody>
              </table>

              <div class="flex items-baseline justify-between gap-4 pt-4">
                <p class="font-semibold text-fg">Total pagado <span class="block text-xs font-normal text-fg-3">IVA incluido</span></p>
                <p class="tabular text-2xl font-semibold tracking-tight text-fg">{{ money(order.breakdown.total) }}</p>
              </div>

              <footer class="mt-6 border-t border-line pt-4 text-xs leading-relaxed text-fg-3">
                DASTI · Desarrollo y Aplicación de Soluciones en TI · {{ CONTACT_CONFIG.location }}<br />
                {{ CONTACT_CONFIG.displayEmail }} · {{ CONTACT_CONFIG.phoneDisplay }}
              </footer>
            </article>

            <button type="button" class="btn btn-ink btn-plain no-print mt-5" @click="printTicket">
              <Printer :size="16" aria-hidden="true" /> Descargar / imprimir ticket
            </button>
            <p class="no-print mt-2 text-xs text-fg-3">Para guardarlo como PDF, elige «Guardar como PDF» en la ventana de impresión.</p>
          </section>

          <!-- Otros estados: resumen -->
          <section
            v-else-if="order.breakdown"
            class="panel p-6 sm:p-7 md:col-span-12"
            aria-labelledby="sum-title"
          >
            <h2 id="sum-title" class="text-lg font-semibold text-fg">Resumen del pedido</h2>
            <ul class="mt-4 divide-y divide-line border-y border-line">
              <li v-for="l in order.breakdown.lines" :key="`${l.productId}:${l.variantId}`" class="flex justify-between gap-4 py-3 text-sm">
                <span class="min-w-0">
                  <span class="block font-medium text-fg">{{ l.qty }} × {{ l.name }}</span>
                  <span class="block text-fg-3">{{ l.variant }}</span>
                </span>
                <span class="tabular shrink-0 text-fg">{{ money(l.total) }}</span>
              </li>
            </ul>
            <dl class="mt-4 space-y-2 text-sm">
              <div class="flex justify-between gap-4"><dt class="text-fg-2">Subtotal</dt><dd class="tabular text-fg">{{ money(order.breakdown.subtotal) }}</dd></div>
              <div class="flex justify-between gap-4">
                <dt class="text-fg-2">Entrega <span class="text-fg-3">{{ shippingText }}</span></dt>
                <dd class="tabular text-fg">{{ order.breakdown.shipping.cost === 0 ? 'Sin costo' : money(order.breakdown.shipping.cost) }}</dd>
              </div>
              <div class="flex items-baseline justify-between gap-4 border-t border-line-2 pt-3">
                <dt class="font-semibold text-fg">Total <span class="text-xs font-normal text-fg-3">IVA incluido</span></dt>
                <dd class="tabular text-xl font-semibold text-fg">{{ money(order.breakdown.total) }}</dd>
              </div>
            </dl>
          </section>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.ticket {
  border-radius: var(--r-lg);
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  padding: clamp(20px, 3.5vw, 32px);
  box-shadow: var(--shadow-soft);
}
</style>

<style>
/* Impresión: sólo el ticket */
@media print {
  body * { visibility: hidden !important; }
  .ticket, .ticket * { visibility: visible !important; }
  .ticket {
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    max-width: 640px;
    border: 0 !important;
    box-shadow: none !important;
    color: #000 !important;
    background: #fff !important;
  }
  .ticket * { color: #000 !important; }
  .no-print { display: none !important; }
  /* Sin encabezado ni pie del sitio: el ticket cabe en una sola hoja */
  body:has(.ticket) header,
  body:has(.ticket) footer { display: none !important; }
  body:has(.ticket) .ticket ~ *, body:has(.ticket) [class*='pt-[96px]'] { padding-top: 0 !important; }
}
</style>
