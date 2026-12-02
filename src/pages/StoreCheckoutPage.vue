<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { ArrowLeft, CreditCard, FileText, Info, LoaderCircle, LocateFixed, MapPin, ReceiptText, ShoppingBag, Store, Truck, UserRound } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import CouponField from '@/components/store/CouponField.vue'
import { buildWhatsAppUrl } from '@/config/contact'
import {
  money,
  price,
  RFC_PATTERN,
  SAT_REGIMENES,
  SAT_USOS_CFDI,
  storeApi,
  StoreApiError,
  type BillingRequest,
  type Breakdown,
  type ShippingMethod,
  type ShippingRequest,
} from '@/services/storeApi'
import { useCartStore } from '@/stores/cart'
import { useAccountStore } from '@/stores/account'

const cart = useCartStore()
const account = useAccountStore()
const cfg = computed(() => cart.config)
const mp = computed(() => cfg.value?.payments.mercadoPago)
const onlinePayment = computed(() => !!mp.value?.enabled)

/* ── Entrega ───────────────────────────────────────────────────────── */

interface MethodOption {
  id: ShippingMethod
  title: string
  detail: string
  icon: typeof Store
}

const methods = computed<MethodOption[]>(() => {
  const s = cfg.value?.shipping
  if (!s) return []
  const out: MethodOption[] = []
  if (s.pickup.enabled) out.push({ id: 'pickup', title: s.pickup.label, detail: 'Sin costo', icon: Store })
  if (s.delivery.enabled) out.push({ id: 'delivery', title: s.delivery.label, detail: 'Costo según distancia', icon: MapPin })
  if (s.national.enabled) out.push({ id: 'national', title: s.national.label, detail: `${price(s.national.cost)}${s.national.eta ? ` · ${s.national.eta}` : ''}`, icon: Truck })
  return out
})

const method = ref<ShippingMethod>('pickup')
const locateMode = ref<'zone' | 'geo'>('zone')
const zoneId = ref('')
const geo = ref<{ lat: number; lng: number } | null>(null)
const geoStatus = ref<'idle' | 'locating' | 'ok' | 'error'>('idle')
const geoError = ref('')

watch(
  methods,
  (list) => {
    if (list.length && !list.some((m) => m.id === method.value)) method.value = list[0]!.id
  },
  { immediate: true },
)

const shippingRequest = computed<ShippingRequest | null>(() => {
  if (method.value !== 'delivery') return { method: method.value }
  if (locateMode.value === 'zone') return zoneId.value ? { method: 'delivery', zoneId: zoneId.value } : null
  return geo.value ? { method: 'delivery', lat: geo.value.lat, lng: geo.value.lng } : null
})

function useMyLocation() {
  locateMode.value = 'geo'
  zoneId.value = ''
  if (!('geolocation' in navigator)) {
    geoStatus.value = 'error'
    geoError.value = 'Tu navegador no permite compartir ubicación. Elige tu zona de la lista.'
    return
  }
  geoStatus.value = 'locating'
  geoError.value = ''
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      geo.value = { lat: Number(pos.coords.latitude.toFixed(5)), lng: Number(pos.coords.longitude.toFixed(5)) }
      geoStatus.value = 'ok'
    },
    (err) => {
      geoStatus.value = 'error'
      geoError.value =
        err.code === err.PERMISSION_DENIED
          ? 'No diste permiso para usar tu ubicación. Puedes elegir tu zona de la lista.'
          : 'No pudimos obtener tu ubicación. Intenta de nuevo o elige tu zona de la lista.'
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 0 },
  )
}

function chooseZoneMode() {
  locateMode.value = 'zone'
}

/* ── Cotización en servidor (fuente de verdad) ─────────────────────── */

const quote = ref<Breakdown | null>(null)
const quoteError = ref('')
const quoting = ref(false)
let quoteTimer = 0
let controller: AbortController | null = null

function requestQuote() {
  window.clearTimeout(quoteTimer)
  controller?.abort()
  quoteError.value = ''
  const ship = shippingRequest.value
  if (!cart.items.length || !ship || !cfg.value) {
    quote.value = null
    quoting.value = false
    return
  }
  quoting.value = true
  quoteTimer = window.setTimeout(async () => {
    const ctrl = new AbortController()
    controller = ctrl
    try {
      const email = form.email.trim()
      const b = await storeApi.quote(cart.items, ship, ctrl.signal, {
        couponCode: cart.couponCode,
        email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? email : undefined,
        token: account.token,
      })
      quote.value = b
      quoteError.value = ''
      if (b.couponError && cart.couponCode) {
        couponError.value = b.couponError
        cart.setCoupon('')
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      quote.value = null
      quoteError.value = (e as Error).message
    } finally {
      if (controller === ctrl) quoting.value = false
    }
  }, 280)
}

/* ── Código de descuento ───────────────────────────────────────────── */
const couponError = ref('')
function applyCoupon(code: string) {
  couponError.value = ''
  if (code.toUpperCase() === cart.couponCode) return requestQuote()
  cart.setCoupon(code)
}
function removeCoupon() {
  couponError.value = ''
  cart.setCoupon('')
}
const discount = computed(() => quote.value?.discount ?? null)
onBeforeUnmount(() => {
  window.clearTimeout(quoteTimer)
  controller?.abort()
})

const shippingNeedsInput = computed(() => method.value === 'delivery' && !shippingRequest.value)

/* ── Datos del cliente ─────────────────────────────────────────────── */

const FORM_KEY = 'dasti-checkout-form'
const form = reactive({ name: '', email: '', phone: '', address: '', notes: '' })
/** Facturación: elección obligatoria (factura o ticket de compra). */
const billing = reactive({
  mode: '' as '' | 'invoice' | 'ticket',
  rfc: '',
  name: '',
  regimen: '',
  zip: '',
  usoCfdi: '',
  email: '',
})
try {
  const saved = JSON.parse(sessionStorage.getItem(FORM_KEY) || '{}') as { form?: Partial<typeof form>; billing?: Partial<typeof billing> }
  if (saved.form) for (const k of Object.keys(form) as (keyof typeof form)[]) if (typeof saved.form[k] === 'string') form[k] = saved.form[k]!
  if (saved.billing) Object.assign(billing, saved.billing)
} catch {
  /* sin datos previos */
}
watch([form, billing], () => {
  try {
    sessionStorage.setItem(FORM_KEY, JSON.stringify({ form, billing }))
  } catch {
    /* almacenamiento no disponible */
  }
})
/* Con la sesión iniciada, llenamos lo que falte con los datos de la cuenta */
function prefillFromAccount() {
  const c = account.customer
  if (!c) return
  if (!form.name.trim()) form.name = c.name
  if (!form.email.trim()) form.email = c.email
  if (!form.phone.trim() && c.phone) form.phone = c.phone
}
watch(() => account.customer, prefillFromAccount, { immediate: true })

/* Cotiza al cambiar carrito, entrega, código, sesión o correo (algunos códigos dependen del correo) */
watch(
  [
    () => JSON.stringify(cart.items),
    () => JSON.stringify(shippingRequest.value),
    cfg,
    () => cart.couponCode,
    () => account.token,
    () => (cfg.value?.couponsEnabled || cfg.value?.promotions?.length ? form.email.trim().toLowerCase() : ''),
  ],
  requestQuote,
  { immediate: true },
)

/* El correo para la factura se llena con el del cliente mientras no lo cambie */
watch(
  () => form.email,
  (now, before) => {
    if (!billing.email || billing.email === before) billing.email = now
  },
)
const rfcModel = computed({
  get: () => billing.rfc,
  set: (v: string) => (billing.rfc = v.toUpperCase().replace(/\s+/g, '')),
})
const zipModel = computed({
  get: () => billing.zip,
  set: (v: string) => (billing.zip = v.replace(/\D/g, '').slice(0, 5)),
})
const wantsInvoice = computed(() => billing.mode === 'invoice')
function chooseBilling(mode: 'invoice' | 'ticket') {
  billing.mode = mode
  if (mode === 'invoice' && !billing.email) billing.email = form.email.trim()
}

const needsAddress = computed(() => method.value !== 'pickup')
const touched = reactive<Record<string, boolean>>({})
const submitAttempted = ref(false)

const phoneDigits = computed(() => {
  let d = form.phone.replace(/\D/g, '')
  if (d.length === 12 && d.startsWith('52')) d = d.slice(2)
  return d
})

const errors = computed(() => {
  const e: Record<string, string> = {}
  if (form.name.trim().length < 3) e.name = 'Escribe tu nombre completo.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) e.email = 'Escribe un correo válido, por ejemplo nombre@correo.com.'
  if (phoneDigits.value.length !== 10) e.phone = 'Escribe un teléfono de 10 dígitos.'
  if (needsAddress.value && form.address.trim().length < 10) e.address = 'Escribe calle, número, colonia, municipio y código postal.'
  if (!billing.mode) e.billing = 'Elige si necesitas factura o sólo tu ticket de compra.'
  if (billing.mode === 'invoice') {
    if (!RFC_PATTERN.test(billing.rfc)) e.rfc = 'Escribe un RFC válido de 12 o 13 caracteres, por ejemplo XAXX010101000.'
    if (billing.name.trim().length < 3) e.fname = 'Escribe la razón social o nombre tal como aparece en tu Constancia de Situación Fiscal.'
    if (!billing.regimen) e.regimen = 'Elige tu régimen fiscal.'
    if (!/^\d{5}$/.test(billing.zip)) e.zip = 'Escribe el código postal fiscal de 5 dígitos.'
    if (!billing.usoCfdi) e.uso = 'Elige el uso de CFDI.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(billing.email.trim())) e.bemail = 'Escribe el correo donde quieres recibir la factura.'
  }
  return e
})
const FIELD_ORDER = ['name', 'email', 'phone', 'address', 'billing', 'rfc', 'fname', 'regimen', 'zip', 'uso', 'bemail'] as const
const billingRequest = (): BillingRequest =>
  billing.mode === 'invoice'
    ? {
        mode: 'invoice',
        rfc: billing.rfc,
        name: billing.name.trim(),
        regimen: billing.regimen,
        zip: billing.zip,
        usoCfdi: billing.usoCfdi,
        email: billing.email.trim(),
      }
    : { mode: 'ticket' }
const showError = (k: string) => (touched[k] || submitAttempted.value) && !!errors.value[k]

/* ── Pago ──────────────────────────────────────────────────────────── */

const submitting = ref(false)
const payError = ref('')
const fallbackToWhatsApp = ref(false)
const payRegion = ref<HTMLElement>()

const canPay = computed(() => !!quote.value && !quoting.value && !submitting.value)

const whatsappOrderUrl = computed(() => {
  const q = quote.value
  const lines = q
    ? q.lines.map((l) => `• ${l.qty} × ${l.name} (${l.variant}) — ${money(l.total)}`)
    : cart.lines.map((l) => `• ${l.item.qty} × ${l.product.name} (${l.variant.label}) — ${money(l.lineTotal)}`)
  const ship = q?.shipping
  const shipText = ship
    ? `${ship.label || methods.value.find((m) => m.id === method.value)?.title || ''}${ship.distanceKm ? ` (~${Math.round(ship.distanceKm)} km)` : ''}: ${ship.cost === 0 ? 'sin costo' : money(ship.cost)}`
    : methods.value.find((m) => m.id === method.value)?.title || ''
  const zone = method.value === 'delivery' && locateMode.value === 'zone' ? cfg.value?.shipping.zones.find((z) => z.id === zoneId.value)?.name : ''
  const msg = [
    'Hola, quiero hacer este pedido de la tienda en línea de DASTI:',
    '',
    ...lines,
    '',
    `Entrega: ${shipText}${zone ? ` — ${zone}` : ''}`,
    q?.discount ? `Descuento (${q.discount.label}${q.discount.auto ? '' : `, código ${q.discount.code}`}): −${money(q.discount.amount)}` : '',
    q ? `Total: ${money(q.total)}` : `Productos: ${money(cart.catalogSubtotal)}`,
    '',
    form.name.trim() ? `Nombre: ${form.name.trim()}` : '',
    phoneDigits.value.length === 10 ? `Teléfono: ${phoneDigits.value}` : '',
    form.email.trim() ? `Correo: ${form.email.trim()}` : '',
    needsAddress.value && form.address.trim() ? `Dirección: ${form.address.trim()}` : '',
    billing.mode === 'invoice'
      ? `Factura: RFC ${billing.rfc}, ${billing.name.trim()}, régimen ${billing.regimen}, C.P. ${billing.zip}, uso ${billing.usoCfdi}, enviar a ${billing.email.trim()}`
      : billing.mode === 'ticket'
        ? 'Sin factura (ticket de compra).'
        : '',
    form.notes.trim() ? `Notas: ${form.notes.trim()}` : '',
  ]
    .filter((x, i, arr) => x !== '' || (arr[i - 1] !== '' && i > 0))
    .join('\n')
  return buildWhatsAppUrl(msg.trim())
})

async function pay() {
  if (submitting.value) return
  submitAttempted.value = true
  payError.value = ''
  if (Object.keys(errors.value).length) {
    await nextTick()
    const first = FIELD_ORDER.find((k) => errors.value[k])
    document.getElementById(first === 'billing' ? 'co-billing-invoice' : `co-${first}`)?.focus()
    return
  }
  const ship = shippingRequest.value
  if (!ship || !quote.value) {
    payError.value = shippingNeedsInput.value ? 'Elige tu zona o comparte tu ubicación para calcular el envío.' : 'Revisa tu pedido antes de pagar.'
    return
  }
  submitting.value = true
  try {
    const res = await storeApi.checkout(cart.items, ship, {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: phoneDigits.value,
      address: needsAddress.value ? form.address.trim() : '',
      notes: form.notes.trim(),
    }, billingRequest(), { couponCode: cart.couponCode, token: account.token })
    window.location.assign(res.initPoint)
    // Se queda en estado "enviando" mientras el navegador sale de la página
  } catch (e) {
    submitting.value = false
    const err = e as StoreApiError
    payError.value = err.message
    if (err.status === 401) account.logout()
    if (err.status === 503 || err.status === 502 || (err.status === 400 && /no está disponible/i.test(err.message))) {
      fallbackToWhatsApp.value = true
    }
    await nextTick()
    payRegion.value?.focus()
  }
}

onMounted(() => {
  void cart.loadConfig(true)
  void account.init()
})
</script>

<template>
  <div class="pt-[96px]">
    <div class="shell pb-20 pt-8 sm:pt-12">
      <RouterLink to="/tienda" class="inline-flex min-h-11 items-center gap-2 text-sm text-fg-2 hover:text-fg">
        <ArrowLeft :size="16" aria-hidden="true" /> Volver a la tienda
      </RouterLink>
      <h1 class="display-3 mt-4 text-fg">Finalizar compra</h1>

      <!-- Cargando -->
      <div v-if="!cfg && cart.loadingConfig" class="mt-10 grid gap-8 lg:grid-cols-12" aria-busy="true">
        <div class="h-96 animate-pulse rounded-[18px] bg-paper-2 lg:col-span-7" />
        <div class="h-72 animate-pulse rounded-[18px] bg-paper-2 lg:col-span-5" />
      </div>

      <div v-else-if="!cfg" class="panel mt-10 p-7" role="alert">
        <p class="font-semibold text-fg">No pudimos cargar la tienda.</p>
        <p class="mt-1 text-sm text-fg-2">{{ cart.configError }}</p>
        <button type="button" class="btn btn-line btn-plain btn-sm mt-5" @click="cart.loadConfig(true)">Reintentar</button>
      </div>

      <!-- Carrito vacío -->
      <div v-else-if="!cart.items.length" class="panel mt-10 flex flex-col items-start gap-4 p-7 sm:p-10">
        <ShoppingBag :size="26" class="text-fg-3" aria-hidden="true" />
        <p class="title-4 text-fg">Tu carrito está vacío</p>
        <p class="text-fg-2">Agrega un paquete desde la tienda para continuar.</p>
        <RouterLink to="/tienda" class="btn btn-ink btn-plain mt-2">Ver paquetes</RouterLink>
      </div>

      <form v-else class="mt-10 grid items-start gap-10 lg:grid-cols-12 lg:gap-12" novalidate @submit.prevent="pay">
        <div class="space-y-12 lg:col-span-7">
          <!-- Paso 1: Entrega -->
          <section aria-labelledby="step-delivery">
            <h2 id="step-delivery" class="flex items-baseline gap-3 text-lg font-semibold text-fg">
              <span class="mono tabular text-sm font-medium text-fg-3" aria-hidden="true">1</span>
              ¿Cómo quieres recibir tu pedido?
            </h2>

            <fieldset class="mt-5">
              <legend class="sr-only">Forma de entrega</legend>
              <div class="overflow-hidden rounded-[14px] border border-line-2 bg-surface">
                <label
                  v-for="(m, i) in methods"
                  :key="m.id"
                  class="flex min-h-[64px] cursor-pointer items-center gap-4 px-4 py-4 transition-colors sm:px-5"
                  :class="[i > 0 ? 'border-t border-line' : '', method === m.id ? 'bg-accent-soft' : 'hover:bg-paper-2']"
                >
                  <input v-model="method" type="radio" name="ship-method" :value="m.id" class="peer sr-only" />
                  <span
                    class="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full border peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface"
                    :class="method === m.id ? 'border-accent' : 'border-line-2'"
                    aria-hidden="true"
                  >
                    <span class="h-2 w-2 rounded-full bg-accent transition-transform" :class="method === m.id ? 'scale-100' : 'scale-0'" />
                  </span>
                  <component :is="m.icon" :size="18" class="shrink-0 text-fg-3" aria-hidden="true" />
                  <span class="min-w-0 flex-1">
                    <span class="block font-medium text-fg">{{ m.title }}</span>
                    <span class="block text-sm text-fg-3">{{ m.detail }}</span>
                  </span>
                </label>
              </div>
            </fieldset>

            <!-- Detalle por método -->
            <div v-if="method === 'pickup'" class="mt-4 flex gap-3 rounded-[12px] bg-paper-2 p-4 text-sm leading-relaxed text-fg-2">
              <Info :size="16" class="mt-0.5 shrink-0 text-fg-3" aria-hidden="true" />
              <p>{{ cfg.shipping.pickup.instructions }}</p>
            </div>

            <div v-else-if="method === 'delivery'" class="mt-4 rounded-[14px] border border-line-2 bg-surface p-4 sm:p-5">
              <p class="text-sm font-medium text-fg">¿Dónde entregamos?</p>
              <div class="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                <div>
                  <label for="co-zone" class="field-label">Elige tu municipio</label>
                  <select
                    id="co-zone"
                    v-model="zoneId"
                    class="field"
                    :aria-describedby="'co-ship-status'"
                    @change="chooseZoneMode"
                  >
                    <option value="" disabled>Selecciona una opción</option>
                    <option v-for="z in cfg.shipping.zones" :key="z.id" :value="z.id">{{ z.name }}</option>
                  </select>
                </div>
                <button
                  type="button"
                  class="btn btn-line btn-plain"
                  :class="locateMode === 'geo' ? '!border-accent' : ''"
                  :disabled="geoStatus === 'locating'"
                  @click="useMyLocation"
                >
                  <LoaderCircle v-if="geoStatus === 'locating'" :size="16" class="animate-spin" aria-hidden="true" />
                  <LocateFixed v-else :size="16" aria-hidden="true" />
                  {{ geoStatus === 'locating' ? 'Buscando…' : 'Usar mi ubicación' }}
                </button>
              </div>

              <div id="co-ship-status" class="mt-4 text-sm" aria-live="polite">
                <p v-if="locateMode === 'geo' && geoStatus === 'error'" class="text-fg-2">{{ geoError }}</p>
                <p v-else-if="shippingNeedsInput" class="text-fg-3">
                  Calculamos el envío por distancia desde {{ cfg.shipping.originLabel }}.
                </p>
                <p v-else-if="quoting" class="text-fg-3">Calculando distancia…</p>
                <div v-else-if="quote && quote.shipping.method === 'delivery'" class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-line pt-3">
                  <p class="text-fg-2">
                    <span class="tabular">~{{ Math.round(quote.shipping.distanceKm ?? 0) }} km</span>
                    por carretera<template v-if="locateMode === 'geo'"> desde tu ubicación</template>
                    <template v-if="quote.shipping.label"> · {{ quote.shipping.label }}</template>
                  </p>
                  <p class="font-medium text-fg">{{ quote.shipping.cost === 0 ? 'Envío sin costo' : `Envío ${money(quote.shipping.cost)}` }}</p>
                </div>
                <p v-else-if="quoteError" class="text-fg">{{ quoteError }}</p>
              </div>
              <p class="mt-3 text-xs text-fg-3">
                La distancia es aproximada. Usamos tu ubicación sólo para calcular el envío.
              </p>
            </div>

            <div v-else-if="method === 'national'" class="mt-4 flex gap-3 rounded-[12px] bg-paper-2 p-4 text-sm leading-relaxed text-fg-2">
              <Info :size="16" class="mt-0.5 shrink-0 text-fg-3" aria-hidden="true" />
              <p>
                Enviamos por paquetería a toda la República.
                <template v-if="cfg.shipping.national.eta">Tiempo estimado: {{ cfg.shipping.national.eta }}.</template>
                Te compartimos la guía de rastreo por correo o WhatsApp.
              </p>
            </div>
          </section>

          <!-- Paso 2: Datos -->
          <section aria-labelledby="step-data">
            <h2 id="step-data" class="flex items-baseline gap-3 text-lg font-semibold text-fg">
              <span class="mono tabular text-sm font-medium text-fg-3" aria-hidden="true">2</span>
              Tus datos
            </h2>
            <p class="mt-2 text-sm text-fg-3">Los usamos para confirmar tu pedido y coordinar la entrega.</p>
            <p v-if="account.loggedIn" class="mt-3 flex items-center gap-2 text-sm text-fg-2">
              <UserRound :size="16" class="shrink-0 text-fg-3" aria-hidden="true" />
              Compras con tu cuenta ({{ account.customer?.email }}). Verás este pedido en
              <RouterLink to="/cuenta/pedidos" class="link-u text-fg">Mis pedidos</RouterLink>.
            </p>
            <p v-else-if="account.ready" class="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-fg-2">
              <UserRound :size="16" class="shrink-0 text-fg-3" aria-hidden="true" />
              <RouterLink :to="{ path: '/cuenta', query: { modo: 'registro', volver: '/tienda/checkout' } }" class="link-u font-medium text-fg">Crea tu cuenta para seguir tu pedido</RouterLink>
              <span class="text-fg-3">o</span>
              <RouterLink :to="{ path: '/cuenta', query: { volver: '/tienda/checkout' } }" class="link-u text-fg">inicia sesión</RouterLink>
              <span class="w-full text-fg-3">Es opcional: también puedes comprar sin cuenta.</span>
            </p>

            <div class="mt-5 grid gap-5 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label for="co-name" class="field-label">Nombre completo</label>
                <input
                  id="co-name"
                  v-model="form.name"
                  class="field"
                  autocomplete="name"
                  :aria-invalid="showError('name')"
                  :aria-describedby="showError('name') ? 'co-name-err' : undefined"
                  @blur="touched.name = true"
                />
                <p v-if="showError('name')" id="co-name-err" class="mt-1.5 text-sm text-fg">{{ errors.name }}</p>
              </div>
              <div>
                <label for="co-email" class="field-label">Correo electrónico</label>
                <input
                  id="co-email"
                  v-model="form.email"
                  type="email"
                  class="field"
                  autocomplete="email"
                  inputmode="email"
                  :aria-invalid="showError('email')"
                  :aria-describedby="showError('email') ? 'co-email-err' : undefined"
                  @blur="touched.email = true"
                />
                <p v-if="showError('email')" id="co-email-err" class="mt-1.5 text-sm text-fg">{{ errors.email }}</p>
              </div>
              <div>
                <label for="co-phone" class="field-label">Teléfono (10 dígitos)</label>
                <input
                  id="co-phone"
                  v-model="form.phone"
                  type="tel"
                  class="field tabular"
                  autocomplete="tel-national"
                  inputmode="tel"
                  maxlength="16"
                  :aria-invalid="showError('phone')"
                  :aria-describedby="showError('phone') ? 'co-phone-err' : undefined"
                  @blur="touched.phone = true"
                />
                <p v-if="showError('phone')" id="co-phone-err" class="mt-1.5 text-sm text-fg">{{ errors.phone }}</p>
              </div>
              <div v-if="needsAddress" class="sm:col-span-2">
                <label for="co-address" class="field-label">Dirección de entrega</label>
                <textarea
                  id="co-address"
                  v-model="form.address"
                  rows="3"
                  class="field resize-y"
                  autocomplete="street-address"
                  placeholder="Calle y número, colonia, municipio, código postal"
                  :aria-invalid="showError('address')"
                  :aria-describedby="showError('address') ? 'co-address-err' : undefined"
                  @blur="touched.address = true"
                />
                <p v-if="showError('address')" id="co-address-err" class="mt-1.5 text-sm text-fg">{{ errors.address }}</p>
              </div>
              <div class="sm:col-span-2">
                <label for="co-notes" class="field-label">Notas para tu pedido <span class="font-normal text-fg-3">(opcional)</span></label>
                <textarea
                  id="co-notes"
                  v-model="form.notes"
                  rows="2"
                  maxlength="600"
                  class="field resize-y"
                  placeholder="Para qué usarás cada tarjeta, horario para recibir, referencias…"
                />
              </div>
            </div>
          </section>

          <!-- Paso 3: Factura o ticket -->
          <section aria-labelledby="step-billing">
            <h2 id="step-billing" class="flex items-baseline gap-3 text-lg font-semibold text-fg">
              <span class="mono tabular text-sm font-medium text-fg-3" aria-hidden="true">3</span>
              ¿Necesitas factura?
            </h2>
            <fieldset class="mt-5" :aria-describedby="showError('billing') ? 'co-billing-err' : undefined">
              <legend class="sr-only">Elige factura o ticket de compra (obligatorio)</legend>
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="bill-card" :class="billing.mode === 'invoice' ? 'is-on' : ''">
                  <input
                    id="co-billing-invoice"
                    type="radio"
                    name="billing-mode"
                    value="invoice"
                    class="peer sr-only"
                    :checked="billing.mode === 'invoice'"
                    required
                    @change="chooseBilling('invoice')"
                  />
                  <span class="bill-radio" aria-hidden="true"><span /></span>
                  <FileText :size="18" class="shrink-0 text-fg-3" aria-hidden="true" />
                  <span class="min-w-0">
                    <span class="block font-medium text-fg">Solicitar factura</span>
                    <span class="block text-sm text-fg-3">Te pedimos tus datos fiscales.</span>
                  </span>
                </label>
                <label class="bill-card" :class="billing.mode === 'ticket' ? 'is-on' : ''">
                  <input
                    id="co-billing-ticket"
                    type="radio"
                    name="billing-mode"
                    value="ticket"
                    class="peer sr-only"
                    :checked="billing.mode === 'ticket'"
                    @change="chooseBilling('ticket')"
                  />
                  <span class="bill-radio" aria-hidden="true"><span /></span>
                  <ReceiptText :size="18" class="shrink-0 text-fg-3" aria-hidden="true" />
                  <span class="min-w-0">
                    <span class="block font-medium text-fg">Sin factura</span>
                    <span class="block text-sm text-fg-3">Te enviamos tu ticket de compra.</span>
                  </span>
                </label>
              </div>
              <p v-if="showError('billing')" id="co-billing-err" class="mt-2 text-sm text-fg" role="alert">{{ errors.billing }}</p>
            </fieldset>

            <div v-if="wantsInvoice" class="mt-5 rounded-[14px] border border-line-2 bg-surface p-4 sm:p-5">
              <p class="text-sm font-medium text-fg">Datos fiscales</p>
              <p class="mt-1 text-sm text-fg-3">Escríbelos como aparecen en tu Constancia de Situación Fiscal.</p>
              <div class="mt-4 grid gap-5 sm:grid-cols-2">
                <div>
                  <label for="co-rfc" class="field-label">RFC</label>
                  <input
                    id="co-rfc"
                    v-model="rfcModel"
                    class="field mono uppercase"
                    autocomplete="off"
                    autocapitalize="characters"
                    spellcheck="false"
                    maxlength="13"
                    :aria-invalid="showError('rfc')"
                    :aria-describedby="showError('rfc') ? 'co-rfc-err' : 'co-rfc-hint'"
                    @blur="touched.rfc = true"
                  />
                  <p v-if="showError('rfc')" id="co-rfc-err" class="mt-1.5 text-sm text-fg">{{ errors.rfc }}</p>
                  <p v-else id="co-rfc-hint" class="mt-1.5 text-xs text-fg-3">12 caracteres (empresa) o 13 (persona física).</p>
                </div>
                <div>
                  <label for="co-zip" class="field-label">Código postal fiscal</label>
                  <input
                    id="co-zip"
                    v-model="zipModel"
                    class="field tabular"
                    inputmode="numeric"
                    autocomplete="postal-code"
                    maxlength="5"
                    :aria-invalid="showError('zip')"
                    :aria-describedby="showError('zip') ? 'co-zip-err' : undefined"
                    @blur="touched.zip = true"
                  />
                  <p v-if="showError('zip')" id="co-zip-err" class="mt-1.5 text-sm text-fg">{{ errors.zip }}</p>
                </div>
                <div class="sm:col-span-2">
                  <label for="co-fname" class="field-label">Razón social o nombre</label>
                  <input
                    id="co-fname"
                    v-model="billing.name"
                    class="field"
                    autocomplete="organization"
                    maxlength="200"
                    :aria-invalid="showError('fname')"
                    :aria-describedby="showError('fname') ? 'co-fname-err' : undefined"
                    @blur="touched.fname = true"
                  />
                  <p v-if="showError('fname')" id="co-fname-err" class="mt-1.5 text-sm text-fg">{{ errors.fname }}</p>
                </div>
                <div class="sm:col-span-2">
                  <label for="co-regimen" class="field-label">Régimen fiscal</label>
                  <select
                    id="co-regimen"
                    v-model="billing.regimen"
                    class="field"
                    :aria-invalid="showError('regimen')"
                    :aria-describedby="showError('regimen') ? 'co-regimen-err' : undefined"
                    @blur="touched.regimen = true"
                  >
                    <option value="" disabled>Selecciona tu régimen</option>
                    <option v-for="r in SAT_REGIMENES" :key="r.code" :value="r.code">{{ r.code }} · {{ r.label }}</option>
                  </select>
                  <p v-if="showError('regimen')" id="co-regimen-err" class="mt-1.5 text-sm text-fg">{{ errors.regimen }}</p>
                </div>
                <div>
                  <label for="co-uso" class="field-label">Uso de CFDI</label>
                  <select
                    id="co-uso"
                    v-model="billing.usoCfdi"
                    class="field"
                    :aria-invalid="showError('uso')"
                    :aria-describedby="showError('uso') ? 'co-uso-err' : undefined"
                    @blur="touched.uso = true"
                  >
                    <option value="" disabled>Selecciona el uso</option>
                    <option v-for="u in SAT_USOS_CFDI" :key="u.code" :value="u.code">{{ u.code }} · {{ u.label }}</option>
                  </select>
                  <p v-if="showError('uso')" id="co-uso-err" class="mt-1.5 text-sm text-fg">{{ errors.uso }}</p>
                </div>
                <div>
                  <label for="co-bemail" class="field-label">Correo para recibir la factura</label>
                  <input
                    id="co-bemail"
                    v-model="billing.email"
                    type="email"
                    class="field"
                    inputmode="email"
                    autocomplete="email"
                    :aria-invalid="showError('bemail')"
                    :aria-describedby="showError('bemail') ? 'co-bemail-err' : undefined"
                    @blur="touched.bemail = true"
                  />
                  <p v-if="showError('bemail')" id="co-bemail-err" class="mt-1.5 text-sm text-fg">{{ errors.bemail }}</p>
                </div>
              </div>
            </div>
            <p v-else-if="billing.mode === 'ticket'" class="mt-4 flex gap-3 rounded-[12px] bg-paper-2 p-4 text-sm leading-relaxed text-fg-2">
              <Info :size="16" class="mt-0.5 shrink-0 text-fg-3" aria-hidden="true" />
              Al confirmarse tu pago verás tu ticket de compra, listo para descargar o imprimir.
            </p>
          </section>
        </div>

        <!-- Resumen -->
        <aside class="lg:sticky lg:top-28 lg:col-span-5" aria-labelledby="summary-title">
          <div class="panel p-5 sm:p-7">
            <h2 id="summary-title" class="flex items-baseline gap-3 text-lg font-semibold text-fg">
              <span class="mono tabular text-sm font-medium text-fg-3" aria-hidden="true">4</span>
              Revisa y paga
            </h2>

            <ul class="mt-5 divide-y divide-line border-y border-line">
              <li v-for="l in quote?.lines ?? []" :key="`${l.productId}:${l.variantId}`" class="flex justify-between gap-4 py-3 text-sm">
                <span class="min-w-0">
                  <span class="block font-medium text-fg">{{ l.qty }} × {{ l.name }}</span>
                  <span class="block text-fg-3">{{ l.variant }}</span>
                </span>
                <span class="tabular shrink-0 text-fg">{{ money(l.total) }}</span>
              </li>
              <template v-if="!quote">
                <li v-for="l in cart.lines" :key="`c-${l.item.productId}:${l.item.variantId}`" class="flex justify-between gap-4 py-3 text-sm">
                  <span class="min-w-0">
                    <span class="block font-medium text-fg">{{ l.item.qty }} × {{ l.product.name }}</span>
                    <span class="block text-fg-3">{{ l.variant.label }}</span>
                  </span>
                  <span class="tabular shrink-0 text-fg-3">{{ money(l.lineTotal) }}</span>
                </li>
              </template>
            </ul>
            <RouterLink to="/tienda?carrito=1" class="mt-3 inline-flex min-h-10 items-center text-sm text-fg-2 underline-offset-4 hover:text-fg hover:underline">
              Cambiar productos
            </RouterLink>
            <CouponField
              v-if="cfg.couponsEnabled"
              id="co-coupon"
              class="mt-1"
              :applied="cart.couponCode"
              :discount="discount"
              :error="couponError"
              :busy="quoting"
              @apply="applyCoupon"
              @remove="removeCoupon"
            />

            <dl class="mt-3 space-y-2.5 text-sm" aria-live="polite" :aria-busy="quoting">
              <div class="flex justify-between gap-4">
                <dt class="text-fg-2">Subtotal <span class="text-fg-3">(IVA incluido)</span></dt>
                <dd class="tabular text-fg">{{ quote ? money(quote.subtotal) : '—' }}</dd>
              </div>
              <div v-if="discount" class="flex justify-between gap-4">
                <dt class="text-fg-2">Descuento · {{ discount.label }}</dt>
                <dd class="tabular shrink-0 font-medium text-accent">−{{ money(discount.amount) }}</dd>
              </div>
              <div class="flex justify-between gap-4">
                <dt class="text-fg-2">Envío</dt>
                <dd class="tabular text-right text-fg">
                  <template v-if="quote">{{ quote.shipping.cost === 0 ? 'Sin costo' : money(quote.shipping.cost) }}</template>
                  <span v-else-if="shippingNeedsInput" class="text-fg-3">Elige tu zona</span>
                  <template v-else>—</template>
                </dd>
              </div>
              <div class="flex items-baseline justify-between gap-4 border-t border-line-2 pt-4">
                <dt class="font-semibold text-fg">Total a pagar <span class="block text-xs font-normal text-fg-3">IVA incluido</span></dt>
                <dd class="tabular text-2xl font-semibold tracking-tight text-fg">
                  <LoaderCircle v-if="quoting" :size="18" class="mr-2 inline animate-spin align-middle text-fg-3" aria-hidden="true" />
                  {{ quote ? money(quote.total) : '—' }}
                </dd>
              </div>
            </dl>

            <p v-if="quoteError && method !== 'delivery'" class="mt-4 text-sm text-fg" role="alert">{{ quoteError }}</p>

            <div ref="payRegion" tabindex="-1" class="mt-6 outline-none">
              <template v-if="onlinePayment && !fallbackToWhatsApp">
                <button type="submit" class="btn btn-accent btn-plain w-full" :disabled="!canPay" :aria-busy="submitting">
                  <LoaderCircle v-if="submitting" :size="17" class="animate-spin" aria-hidden="true" />
                  <CreditCard v-else :size="17" aria-hidden="true" />
                  {{ submitting ? 'Preparando tu pago…' : quote ? `Pagar ${money(quote.total)} con tarjeta` : 'Pagar con tarjeta' }}
                </button>
                <p v-if="payError" class="mt-3 text-sm text-fg" role="alert">{{ payError }}</p>
                <p class="mt-3 text-xs leading-relaxed text-fg-3">
                  Compra en línea con tarjeta de crédito o débito. Te llevamos a una página de pago segura para capturar tu
                  tarjeta; DASTI no ve ni guarda sus datos.
                </p>
              </template>

              <template v-else>
                <div class="rounded-[12px] border border-line-2 bg-paper-2 p-4 text-sm leading-relaxed text-fg-2" role="status">
                  <p class="font-medium text-fg">{{ payError || 'El pago con tarjeta en línea aún no está disponible.' }}</p>
                  <p v-if="!payError" class="mt-1">Envíanos tu pedido por WhatsApp con este resumen y lo confirmamos contigo.</p>
                  <p v-else class="mt-1">El botón abre WhatsApp con tu pedido ya escrito.</p>
                </div>
                <a :href="whatsappOrderUrl" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain mt-4 w-full">
                  <WhatsAppIcon :size="17" />
                  Enviar pedido por WhatsApp
                </a>
              </template>
            </div>
          </div>
        </aside>
      </form>
    </div>
  </div>
</template>

<style scoped>
.bill-card {
  position: relative;
  display: flex;
  min-height: 72px;
  cursor: pointer;
  align-items: center;
  gap: 0.85rem;
  border-radius: 14px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  padding: 1rem 1.1rem;
  transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
}
.bill-card:hover { border-color: var(--c-fg-3); }
.bill-card.is-on { border-color: var(--c-accent); background: var(--c-accent-soft); }
.bill-card:has(input:focus-visible) { box-shadow: 0 0 0 2px var(--c-surface), 0 0 0 4px var(--c-accent); }
.bill-radio {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  border-radius: 999px;
  border: 1px solid var(--c-line-2);
}
.bill-radio span { width: 8px; height: 8px; border-radius: 999px; background: var(--c-accent); transform: scale(0); transition: transform 0.2s var(--ease-out); }
.is-on .bill-radio { border-color: var(--c-accent); }
.is-on .bill-radio span { transform: scale(1); }
</style>
