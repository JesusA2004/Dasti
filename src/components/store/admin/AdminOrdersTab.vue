<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ChevronDown, LoaderCircle, RefreshCw } from '@lucide/vue'
import AdminFulfillmentEditor from '@/components/store/admin/AdminFulfillmentEditor.vue'
import {
  FULFILLMENT_LABEL,
  money,
  ORDER_STATUS_LABEL,
  SAT_REGIMENES,
  SAT_USOS_CFDI,
  SHIPPING_METHOD_LABEL,
  storeApi,
  StoreApiError,
  type AdminOrder,
  type FulfillmentStatus,
} from '@/services/storeApi'

const props = defineProps<{ token: string }>()
const emit = defineEmits<{ unauthorized: [message: string] }>()

const orders = ref<AdminOrder[]>([])
const loading = ref(false)
const error = ref('')
const openId = ref<string | null>(null)

async function load() {
  loading.value = true
  error.value = ''
  try {
    orders.value = await storeApi.getAdminOrders(props.token)
  } catch (e) {
    const err = e as StoreApiError
    if (err.status === 401) emit('unauthorized', err.message)
    else error.value = err.message
  } finally {
    loading.value = false
  }
}

const regimenLabel = (c?: string) => (c ? `${c} ${SAT_REGIMENES.find((r) => r.code === c)?.label ?? ''}`.trim() : '—')
const usoLabel = (c?: string) => (c ? `${c} ${SAT_USOS_CFDI.find((u) => u.code === c)?.label ?? ''}`.trim() : '—')
const billingShort = (o: AdminOrder) => (o.billing?.mode === 'invoice' ? 'Factura' : o.billing?.mode === 'ticket' ? 'Ticket' : o.customer.invoice ? 'Factura' : '')
const fmtDate = (iso: string) => new Date(iso).toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
const statusLabel = (s: string) => ORDER_STATUS_LABEL[s] ?? s
const canTrack = (o: AdminOrder) => o.status === 'approved' || o.status === 'review' || !!o.fulfillment
const fulfillmentLabel = (o: AdminOrder) => (o.fulfillment ? FULFILLMENT_LABEL[o.fulfillment.status as FulfillmentStatus] ?? o.fulfillment.status : '')
function onSaved(o: AdminOrder) {
  const i = orders.value.findIndex((x) => x.id === o.id)
  if (i >= 0) orders.value[i] = o
}
const statusClass = (s: string) => (s === 'approved' ? '!border-accent/40 !text-accent' : s === 'rejected' || s === 'cancelled' ? '!text-fg-3' : '')

onMounted(load)
</script>

<template>
  <section aria-labelledby="adm-orders">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 id="adm-orders" class="font-semibold text-fg">Pedidos</h2>
        <p class="mt-1 text-sm text-fg-3">Últimos 200. El estado viene de Mercado Pago; sólo «Pagado» significa que el dinero se cobró.</p>
      </div>
      <button type="button" class="btn btn-line btn-sm btn-plain" :disabled="loading" @click="load">
        <LoaderCircle v-if="loading" :size="15" class="animate-spin" aria-hidden="true" />
        <RefreshCw v-else :size="15" aria-hidden="true" />
        Actualizar
      </button>
    </div>

    <p v-if="error" class="mt-4 text-sm text-fg" role="alert">{{ error }}</p>

    <div v-if="loading && !orders.length" class="panel mt-5 flex items-center justify-center gap-3 p-8 text-sm text-fg-2" role="status">
      <LoaderCircle :size="16" class="animate-spin" aria-hidden="true" /> Cargando pedidos…
    </div>
    <div v-else-if="!orders.length && !error" class="panel mt-5 p-8 text-center text-sm text-fg-3">
      Todavía no hay pedidos en línea.
    </div>

    <div v-else-if="orders.length" class="panel mt-5 overflow-hidden">
      <div class="hidden grid-cols-[160px_140px_minmax(0,1fr)_100px_110px_minmax(220px,0.9fr)_36px] gap-4 border-b border-line px-5 py-3 text-xs text-fg-3 lg:grid">
        <span>Pedido</span><span>Fecha</span><span>Cliente</span><span>Entrega</span><span class="text-right">Total</span><span>Estado</span><span />
      </div>
      <ul class="divide-y divide-line">
        <li v-for="o in orders" :key="o.id">
          <button
            type="button"
            class="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 px-4 py-4 text-left text-sm hover:bg-paper-2/60 sm:px-5 lg:grid-cols-[160px_140px_minmax(0,1fr)_100px_110px_minmax(220px,0.9fr)_36px] lg:items-center"
            :aria-expanded="openId === o.id"
            @click="openId = openId === o.id ? null : o.id"
          >
            <span class="mono tabular truncate text-[0.8rem] text-fg">{{ o.id }}</span>
            <span class="tabular text-right font-semibold text-fg lg:hidden">{{ money(o.breakdown.total) }}</span>
            <span class="tabular text-fg-3 max-lg:col-span-2">{{ fmtDate(o.createdAt) }}</span>
            <span class="truncate text-fg max-lg:order-first max-lg:col-span-2 max-lg:font-medium">{{ o.customer.name }}</span>
            <span class="text-fg-2 max-lg:hidden">{{ SHIPPING_METHOD_LABEL[o.breakdown.shipping.method] }}</span>
            <span class="tabular hidden text-right font-semibold text-fg lg:block">{{ money(o.breakdown.total) }}</span>
            <span class="flex flex-wrap gap-1.5 max-lg:col-span-2">
              <span class="chip !py-0.5" :class="statusClass(o.status)">{{ statusLabel(o.status) }}</span>
              <span v-if="fulfillmentLabel(o)" class="chip !py-0.5">{{ fulfillmentLabel(o) }}</span>
              <span v-if="o.breakdown.discount" class="chip !py-0.5" :title="o.breakdown.discount.label">Descuento</span>
              <span v-if="billingShort(o)" class="chip !py-0.5">{{ billingShort(o) }}</span>
            </span>
            <ChevronDown :size="16" class="hidden text-fg-3 transition-transform lg:block" :class="openId === o.id ? 'rotate-180' : ''" aria-hidden="true" />
          </button>
          <div v-if="openId === o.id" class="grid gap-6 bg-paper-2/50 px-4 py-5 text-sm sm:px-5 md:grid-cols-2">
            <div>
              <p class="font-medium text-fg">Contacto</p>
              <p class="mt-2 text-fg-2">{{ o.customer.name }}</p>
              <p class="tabular text-fg-2"><a :href="`tel:${o.customer.phone}`" class="underline-offset-4 hover:underline">{{ o.customer.phone }}</a></p>
              <p class="text-fg-2"><a :href="`mailto:${o.customer.email}`" class="underline-offset-4 hover:underline">{{ o.customer.email }}</a></p>
              <p v-if="o.customer.address" class="mt-2 text-fg-2">{{ o.customer.address }}</p>
              <template v-if="o.billing?.mode === 'invoice'">
                <p class="mt-4 font-medium text-fg">Factura solicitada</p>
                <dl class="mt-1 grid grid-cols-[110px_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-fg-2">
                  <dt class="text-fg-3">RFC</dt><dd class="mono break-all">{{ o.billing.rfc }}</dd>
                  <dt class="text-fg-3">Razón social</dt><dd>{{ o.billing.name }}</dd>
                  <dt class="text-fg-3">Régimen</dt><dd>{{ regimenLabel(o.billing.regimen) }}</dd>
                  <dt class="text-fg-3">C.P. fiscal</dt><dd class="tabular">{{ o.billing.zip }}</dd>
                  <dt class="text-fg-3">Uso de CFDI</dt><dd>{{ usoLabel(o.billing.usoCfdi) }}</dd>
                  <dt class="text-fg-3">Enviar a</dt><dd class="break-all">{{ o.billing.email }}</dd>
                </dl>
              </template>
              <p v-else-if="o.billing?.mode === 'ticket'" class="mt-2 text-fg-2">Sin factura (ticket de compra)</p>
              <p v-else-if="o.customer.invoice" class="mt-2 font-medium text-fg">Requiere factura</p>
              <p v-if="o.customer.notes" class="mt-2 text-fg-2">Notas: {{ o.customer.notes }}</p>
            </div>
            <div>
              <p class="font-medium text-fg">Detalle</p>
              <ul class="mt-2 space-y-1 text-fg-2">
                <li v-for="l in o.breakdown.lines" :key="`${l.productId}:${l.variantId}`" class="flex justify-between gap-3">
                  <span>{{ l.qty }} × {{ l.name }} ({{ l.variant }})</span><span class="tabular">{{ money(l.total) }}</span>
                </li>
                <li v-if="o.breakdown.discount" class="flex justify-between gap-3">
                  <span>Descuento · {{ o.breakdown.discount.label }} <span class="mono text-fg-3">{{ o.breakdown.discount.code }}</span></span>
                  <span class="tabular">−{{ money(o.breakdown.discount.amount) }}</span>
                </li>
                <li class="flex justify-between gap-3">
                  <span>{{ o.breakdown.shipping.label || 'Entrega' }}<template v-if="o.breakdown.shipping.distanceKm"> · ~{{ Math.round(o.breakdown.shipping.distanceKm) }} km</template></span>
                  <span class="tabular">{{ money(o.breakdown.shipping.cost) }}</span>
                </li>
                <li class="flex justify-between gap-3 border-t border-line pt-1 font-medium text-fg"><span>Total</span><span class="tabular">{{ money(o.breakdown.total) }}</span></li>
                <li v-if="o.breakdown.estimatedNet != null" class="flex justify-between gap-3 text-fg-3">
                  <span>DASTI recibe (estimado)</span><span class="tabular">{{ money(o.breakdown.estimatedNet) }}</span>
                </li>
              </ul>
              <p v-if="o.accountId" class="mt-3 text-fg-3">Compró con su cuenta de cliente.</p>
              <p v-if="o.payment" class="mt-3 text-fg-3">
                Pago Mercado Pago <span class="mono tabular">{{ o.payment.id }}</span>
                <template v-if="o.payment.method"> · {{ o.payment.method }}</template>
                <template v-if="o.payment.installments && o.payment.installments > 1"> · {{ o.payment.installments }} meses</template>
              </p>
            </div>
            <div class="md:col-span-2">
              <AdminFulfillmentEditor v-if="canTrack(o)" :order="o" :token="token" @saved="onSaved" @unauthorized="(m: string) => emit('unauthorized', m)" />
              <p v-else class="text-fg-3">El seguimiento se activa cuando el pago está confirmado.</p>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>
