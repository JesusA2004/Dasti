<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, ArrowUpRight, KeyRound, LoaderCircle, LogOut, MailCheck, Package, RefreshCw, ShoppingBag, UserRound } from '@lucide/vue'
import PasswordInput from '@/components/account/PasswordInput.vue'
import PasswordStrength from '@/components/account/PasswordStrength.vue'
import SuccessCheck from '@/components/account/SuccessCheck.vue'
import OrderStepper from '@/components/account/OrderStepper.vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { money, ORDER_STATUS_LABEL, storeApi, type AccountOrder } from '@/services/storeApi'
import { useAccountStore } from '@/stores/account'
import { useCartStore } from '@/stores/cart'

const account = useAccountStore()
const cart = useCartStore()
const route = useRoute()
const router = useRouter()

const c = computed(() => account.customer)

/* ── Pedidos ── */
const orders = ref<AccountOrder[]>([])
const loadingOrders = ref(false)
const ordersError = ref('')

async function loadOrders() {
  if (!account.token) return
  loadingOrders.value = true
  ordersError.value = ''
  try {
    orders.value = await storeApi.myOrders(account.token)
  } catch (e) {
    if (!account.handleError(e)) ordersError.value = (e as Error).message
  } finally {
    loadingOrders.value = false
  }
}

const STEP_INDEX: Record<string, number> = { recibido: 0, diseno: 1, produccion: 2, listo: 3, enviado: 3, entregado: 4 }
const STEPS = 5

function orderState(o: AccountOrder): { label: string; step: number | null; muted: boolean } {
  if (o.status === 'approved') {
    const f = o.fulfillment
    if (f?.status === 'cancelado') return { label: 'Cancelado', step: null, muted: true }
    return { label: f?.label || 'Pedido recibido', step: STEP_INDEX[f?.status || 'recibido'] ?? 0, muted: false }
  }
  if (o.status === 'pending') return { label: o.payment ? 'Esperando confirmación del pago' : 'Pago pendiente', step: null, muted: true }
  if (o.status === 'rejected' || o.status === 'cancelled') return { label: 'El pago no se completó', step: null, muted: true }
  return { label: ORDER_STATUS_LABEL[o.status] ?? 'En revisión', step: null, muted: true }
}

const itemsText = (o: AccountOrder) => {
  const lines = o.breakdown?.lines ?? []
  const first = lines[0]
  if (!first) return ''
  const more = lines.length - 1
  return `${first.qty} × ${first.name}${more > 0 ? ` y ${more} más` : ''}`
}
/* Miniaturas: imagen del producto en el catálogo público */
const thumbs = (o: AccountOrder) =>
  (o.breakdown?.lines ?? [])
    .map((l) => cart.config?.products.find((p) => p.id === l.productId)?.image)
    .filter((x): x is string => !!x)
    .slice(0, 2)

/** Resumen en palabras (sin métricas): cuántos pedidos siguen en camino */
const activeCount = computed(
  () => orders.value.filter((o) => o.status === 'approved' && !['entregado', 'cancelado'].includes(o.fulfillment?.status || '')).length,
)
const welcomeText = computed(() => {
  if (loadingOrders.value && !orders.value.length) return 'Estamos buscando tus pedidos…'
  if (!orders.value.length) return 'Aquí verás tus pedidos de la tienda en cuanto hagas el primero.'
  const n = activeCount.value
  if (!n) return 'Todos tus pedidos ya se entregaron. ¡Gracias por comprar con DASTI!'
  return n === 1 ? 'Tienes un pedido en proceso. Abajo ves en qué paso va.' : `Tienes ${n} pedidos en proceso. Abajo ves en qué paso va cada uno.`
})

/* ── Secciones (pestañas) ── */
const SECTIONS = [
  { id: 'pedidos', label: 'Mis pedidos', icon: Package },
  { id: 'datos', label: 'Mis datos', icon: UserRound },
  { id: 'seguridad', label: 'Seguridad', icon: KeyRound },
] as const
type SectionId = (typeof SECTIONS)[number]['id']
const fromHash = (h: string): SectionId => (SECTIONS.find((x) => `#${x.id}` === h)?.id ?? 'pedidos')
const section = ref<SectionId>(fromHash(route.hash))
const tabEls = ref<HTMLButtonElement[]>([])
function choose(id: SectionId) {
  section.value = id
  // Sólo actualiza la dirección (sin desplazar la página)
  try {
    history.replaceState(history.state, '', `${location.pathname}${location.search}${id === 'pedidos' ? '' : `#${id}`}`)
  } catch {
    /* sin historial */
  }
}
function onTabKey(e: KeyboardEvent, i: number) {
  const n = SECTIONS.length
  let j = -1
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n
  else if (e.key === 'Home') j = 0
  else if (e.key === 'End') j = n - 1
  if (j < 0) return
  e.preventDefault()
  choose(SECTIONS[j]!.id)
  tabEls.value[j]?.focus()
}
watch(
  () => route.hash,
  (h) => (section.value = fromHash(h)),
)

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })

/* ── Verificación de correo ── */
const verify = reactive({ open: route.query.nuevo === '1', code: '', busy: false, error: '', sent: route.query.nuevo === '1', ok: false })
const showVerify = computed(() => !!c.value && !c.value.emailVerified && account.canVerify)

async function sendCode() {
  verify.busy = true
  verify.error = ''
  try {
    const r = await storeApi.sendVerifyCode(account.token)
    if (r.alreadyVerified) await account.refresh()
    verify.open = true
    verify.sent = true
  } catch (e) {
    if (!account.handleError(e)) verify.error = (e as Error).message
  } finally {
    verify.busy = false
  }
}
async function confirmCode() {
  if (!/^\d{6}$/.test(verify.code.trim())) {
    verify.error = 'El código tiene 6 números.'
    return
  }
  verify.busy = true
  verify.error = ''
  try {
    const r = await storeApi.verifyEmail(account.token, verify.code.trim())
    account.setSession(account.token, r.customer)
    verify.ok = true
    void loadOrders()
  } catch (e) {
    if (!account.handleError(e)) verify.error = (e as Error).message
  } finally {
    verify.busy = false
  }
}

/* ── Mis datos ── */
const profile = reactive({ name: '', phone: '' })
const profileState = reactive({ busy: false, error: '', ok: '' })
watch(
  c,
  (v) => {
    if (v) {
      profile.name = v.name
      profile.phone = v.phone
    }
  },
  { immediate: true },
)
const profileDirty = computed(() => !!c.value && (profile.name.trim() !== c.value.name || profile.phone.trim() !== c.value.phone))

async function saveProfile() {
  profileState.error = ''
  profileState.ok = ''
  if (profile.name.trim().length < 3) return void (profileState.error = 'Escribe tu nombre completo.')
  const d = profile.phone.replace(/\D/g, '')
  if (profile.phone.trim() && d.length < 10) return void (profileState.error = 'Escribe un teléfono de 10 dígitos o déjalo vacío.')
  profileState.busy = true
  try {
    const r = await storeApi.updateMe(account.token, { name: profile.name.trim(), phone: profile.phone.trim() })
    account.setSession(r.token, r.customer)
    profileState.ok = 'Guardamos tus datos.'
  } catch (e) {
    if (!account.handleError(e)) profileState.error = (e as Error).message
  } finally {
    profileState.busy = false
  }
}

/* ── Contraseña ── */
const pw = reactive({ current: '', next: '' })
const pwState = reactive({ busy: false, error: '', ok: '' })
async function savePassword() {
  pwState.error = ''
  pwState.ok = ''
  if (!pw.current) return void (pwState.error = 'Escribe tu contraseña actual.')
  if (pw.next.length < 8) return void (pwState.error = 'La nueva contraseña debe tener al menos 8 caracteres.')
  if (!c.value) return
  pwState.busy = true
  try {
    const r = await storeApi.updateMe(account.token, { name: c.value.name, phone: c.value.phone, currentPassword: pw.current, newPassword: pw.next })
    account.setSession(r.token, r.customer)
    pw.current = ''
    pw.next = ''
    pwState.ok = 'Listo, cambiamos tu contraseña. Cerramos la sesión en tus otros dispositivos.'
  } catch (e) {
    if (!account.handleError(e)) pwState.error = (e as Error).message
  } finally {
    pwState.busy = false
  }
}

let leaving = false
function logout() {
  leaving = true
  account.logout()
  void router.push('/cuenta')
}

/* Sin sesión → a /cuenta (y de regreso aquí al entrar) */
watch(
  () => account.ready && !account.loggedIn,
  (out) => {
    if (out && !leaving) void router.replace({ path: '/cuenta', query: { volver: '/cuenta/pedidos' } })
  },
)

onMounted(async () => {
  await account.init()
  void cart.loadConfig()
  if (account.loggedIn) void loadOrders()
  else void router.replace({ path: '/cuenta', query: { volver: '/cuenta/pedidos' } })
})
</script>

<template>
  <div class="pt-[96px]">
    <!-- Cargando la sesión -->
    <div v-if="!c" class="shell py-16" role="status" aria-label="Cargando tu cuenta">
      <div class="h-28 animate-pulse rounded-[24px] bg-paper-2" />
      <div class="mt-8 grid gap-6 lg:grid-cols-12">
        <div class="h-52 animate-pulse rounded-[18px] bg-paper-2 lg:col-span-3" />
        <div class="h-72 animate-pulse rounded-[18px] bg-paper-2 lg:col-span-9" />
      </div>
    </div>

    <template v-else>
      <!-- ─── Bienvenida ─── -->
      <section class="welcome relative" aria-labelledby="acc-hello">
        <AmbientField tones="accent,sun,coral,leaf" :density="1.4" :links="false" :strength="0.8" />
        <div class="shell relative flex flex-wrap items-end justify-between gap-6 py-10 sm:py-14">
          <div class="min-w-0 max-w-[60ch]">
            <h1 id="acc-hello" class="display-2 text-fg">
              <span class="line-mask"><span style="--d: 60ms">Hola, {{ account.firstName }}</span></span>
            </h1>
            <p class="lead animate-rise mt-4" style="--d: 220ms" aria-live="polite">{{ welcomeText }}</p>
          </div>
          <div class="animate-rise flex flex-wrap items-center gap-2" style="--d: 300ms">
            <RouterLink to="/tienda" class="btn btn-line btn-sm btn-plain"><ShoppingBag :size="15" aria-hidden="true" /> Ir a la tienda</RouterLink>
            <button type="button" class="btn btn-line btn-sm btn-plain" @click="logout">
              <LogOut :size="15" aria-hidden="true" /> Cerrar sesión
            </button>
          </div>
        </div>
      </section>

      <div class="shell pb-24 pt-8 sm:pt-10">
        <p v-if="route.query.bienvenida === '1'" class="note mb-6" role="status">
          <SuccessCheck :size="18" class="shrink-0 text-accent" />
          Tu cuenta está lista. Aquí verás los pedidos que hagas con la sesión iniciada.
        </p>

        <!-- Verificación de correo -->
        <section v-if="showVerify || verify.ok" class="verify mb-8" aria-labelledby="verify-title" aria-live="polite">
          <template v-if="verify.ok">
            <p id="verify-title" class="flex items-center gap-2 font-semibold text-fg">
              <SuccessCheck :size="20" class="text-accent" /> Confirmamos tu correo.
            </p>
            <p class="mt-1 text-sm text-fg-2">Ahora también verás aquí los pedidos que hiciste sin cuenta con {{ c.email }}.</p>
          </template>
          <template v-else>
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div class="flex min-w-0 max-w-[60ch] gap-3">
                <MailCheck :size="22" class="mt-0.5 shrink-0 text-sun" aria-hidden="true" />
                <div>
                  <h2 id="verify-title" class="font-semibold text-fg">Confirma tu correo</h2>
                  <p class="mt-1 text-sm leading-relaxed text-fg-2">
                    <template v-if="verify.sent">Te enviamos un código de 6 números a <strong class="font-semibold break-all text-fg">{{ c.email }}</strong>. Escríbelo aquí.</template>
                    <template v-else>Así podremos mostrarte también los pedidos que hiciste sin cuenta con este correo.</template>
                  </p>
                </div>
              </div>
              <button v-if="!verify.open" type="button" class="btn btn-ink btn-sm btn-plain" :disabled="verify.busy" @click="sendCode">
                <LoaderCircle v-if="verify.busy" :size="15" class="animate-spin" aria-hidden="true" />
                Enviarme el código
              </button>
            </div>
            <form v-if="verify.open" class="mt-4 flex flex-wrap items-end gap-3 sm:pl-9" novalidate @submit.prevent="confirmCode">
              <div class="w-full max-w-[14rem]">
                <label for="acc-vcode" class="field-label">Código</label>
                <input id="acc-vcode" v-model="verify.code" class="field mono tabular tracking-[0.3em]" autocomplete="one-time-code" inputmode="numeric" maxlength="6" :aria-invalid="!!verify.error || undefined" :aria-describedby="verify.error ? 'acc-vcode-err' : undefined" />
              </div>
              <button type="submit" class="btn btn-accent btn-plain" :disabled="verify.busy">
                <LoaderCircle v-if="verify.busy" :size="15" class="animate-spin" aria-hidden="true" />
                Confirmar
              </button>
              <button type="button" class="inline-flex min-h-11 items-center text-sm text-fg-2 underline-offset-4 hover:text-fg hover:underline" :disabled="verify.busy" @click="sendCode">Enviar otro código</button>
            </form>
            <p v-if="verify.error" id="acc-vcode-err" class="mt-3 text-sm text-fg sm:pl-9" role="alert">{{ verify.error }}</p>
          </template>
        </section>

        <div class="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
          <!-- ─── Navegación de la cuenta ─── -->
          <nav class="lg:sticky lg:top-28 lg:col-span-3" aria-label="Secciones de tu cuenta">
            <div role="tablist" aria-label="Secciones de tu cuenta" class="side no-scrollbar">
              <button
                v-for="(sec, i) in SECTIONS"
                :id="`acc-sec-${sec.id}`"
                :key="sec.id"
                :ref="(el) => { if (el) tabEls[i] = el as HTMLButtonElement }"
                type="button"
                role="tab"
                :aria-selected="section === sec.id"
                :aria-controls="sec.id"
                :tabindex="section === sec.id ? 0 : -1"
                class="side__item"
                :class="{ 'is-on': section === sec.id }"
                @click="choose(sec.id)"
                @keydown="onTabKey($event, i)"
              >
                <component :is="sec.icon" :size="18" aria-hidden="true" />
                <span>{{ sec.label }}</span>
                <span v-if="sec.id === 'pedidos' && orders.length" class="side__count tabular" aria-hidden="true">{{ orders.length }}</span>
              </button>
            </div>
            <a
              href="https://redirecciones.dasti.cloud"
              target="_blank"
              rel="noopener noreferrer"
              class="portal-link"
            >
              Administra tus tarjetas NFC
              <ArrowUpRight :size="14" aria-hidden="true" />
              <span class="sr-only">(redirecciones.dasti.cloud, sistema aparte con su propio acceso; se abre en otra pestaña)</span>
            </a>
          </nav>

          <div class="min-w-0 lg:col-span-9">
            <!-- ─── Pedidos ─── -->
            <section v-show="section === 'pedidos'" id="pedidos" role="tabpanel" aria-labelledby="acc-sec-pedidos" tabindex="-1">
              <div class="flex flex-wrap items-end justify-between gap-3">
                <h2 class="title-4 text-fg">Mis pedidos</h2>
                <button type="button" class="inline-flex min-h-11 items-center gap-2 text-sm text-fg-2 hover:text-fg" :disabled="loadingOrders" @click="loadOrders">
                  <RefreshCw :size="15" :class="loadingOrders ? 'animate-spin' : ''" aria-hidden="true" /> Actualizar
                </button>
              </div>

              <p v-if="ordersError" class="mt-4 text-sm text-fg" role="alert">{{ ordersError }}</p>

              <div v-if="loadingOrders && !orders.length" class="mt-5 space-y-4" aria-busy="true" aria-label="Cargando pedidos">
                <div v-for="n in 2" :key="n" class="order-card">
                  <div class="flex gap-4">
                    <div class="h-[86px] w-[62px] shrink-0 animate-pulse rounded-[10px] bg-paper-2" />
                    <div class="flex-1 space-y-3">
                      <div class="h-4 w-40 animate-pulse rounded bg-paper-2" />
                      <div class="h-3 w-64 max-w-full animate-pulse rounded bg-paper-2" />
                      <div class="mt-6 h-2 w-full animate-pulse rounded bg-paper-2" />
                    </div>
                  </div>
                </div>
              </div>

              <div v-else-if="!orders.length && !ordersError" class="empty mt-5">
                <SitePhoto photo="escritorioLuz" ratio="4/3" sizes="(min-width: 768px) 30vw, 100vw" class="empty__photo" />
                <div class="empty__copy">
                  <p class="title-4 text-fg">Aún no tienes pedidos</p>
                  <p class="mt-3 max-w-[46ch] text-[0.97rem] leading-relaxed text-fg-2">
                    Cuando compres con tu sesión iniciada, aquí verás cada pedido y en qué paso va: diseño, producción y entrega.
                    <template v-if="!c.emailVerified"> Si compraste antes sin cuenta, confirma tu correo para verlos, o búscalos en <RouterLink to="/rastreo" class="link-u text-fg">Rastrear pedido</RouterLink>.</template>
                  </p>
                  <RouterLink to="/tienda" class="btn btn-accent btn-sm mt-6">
                    Ir a la tienda
                    <span class="btn-orb"><ArrowRight :size="14" /></span>
                  </RouterLink>
                </div>
              </div>

              <ul v-else class="mt-5 space-y-4">
                <li v-for="o in orders" :key="o.id" class="order-card">
                  <div class="flex gap-4 sm:gap-5">
                    <div class="thumbs" aria-hidden="true">
                      <img v-for="(src, i) in thumbs(o)" :key="i" :src="src" alt="" class="thumbs__img" :class="`is-${i}`" loading="lazy" />
                      <span v-if="!thumbs(o).length" class="thumbs__ph"><Package :size="20" /></span>
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
                        <div class="min-w-0">
                          <p class="text-[1.05rem] font-semibold text-fg" :class="orderState(o).muted ? '!text-fg-2' : ''">{{ orderState(o).label }}</p>
                          <p class="mt-0.5 text-sm text-fg-3">
                            Pedido <span class="mono tabular text-fg-2">{{ o.id }}</span> · {{ fmtDate(o.createdAt) }}
                          </p>
                        </div>
                        <p v-if="o.breakdown" class="tabular text-[1.05rem] font-semibold text-fg">{{ money(o.breakdown.total) }}</p>
                      </div>
                      <p v-if="itemsText(o)" class="mt-2 text-sm text-fg-2">{{ itemsText(o) }}</p>
                    </div>
                  </div>

                  <OrderStepper
                    v-if="orderState(o).step !== null"
                    class="mt-5"
                    :step="orderState(o).step!"
                    :label="orderState(o).label"
                    :method="o.breakdown?.shipping.method"
                    :done="o.fulfillment?.status === 'entregado'"
                  />

                  <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                    <p v-if="o.fulfillment?.trackingNumber" class="text-xs text-fg-3">
                      Guía <span class="mono text-fg-2">{{ o.fulfillment.trackingNumber }}</span><template v-if="o.fulfillment.carrier"> · {{ o.fulfillment.carrier }}</template>
                    </p>
                    <span v-else />
                    <RouterLink
                      :to="{ path: `/tienda/pedido/${o.id}`, query: { k: o.key } }"
                      class="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent"
                    >
                      Ver detalle y seguimiento
                      <ArrowRight :size="15" class="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      <span class="sr-only">del pedido {{ o.id }}</span>
                    </RouterLink>
                  </div>
                </li>
              </ul>
            </section>

            <!-- ─── Mis datos ─── -->
            <section v-show="section === 'datos'" id="datos" role="tabpanel" aria-labelledby="acc-sec-datos" tabindex="-1">
              <h2 class="title-4 text-fg">Mis datos</h2>
              <p class="mt-2 text-sm text-fg-3">Los usamos para llenar tu compra y coordinar tus entregas.</p>
              <form class="pane-card mt-5" novalidate @submit.prevent="saveProfile">
                <div class="grid gap-5 sm:grid-cols-2">
                  <div class="sm:col-span-2">
                    <label for="acc-pname" class="field-label">Nombre completo</label>
                    <input id="acc-pname" v-model="profile.name" class="field" autocomplete="name" maxlength="100" />
                  </div>
                  <div>
                    <label for="acc-pphone" class="field-label">Teléfono (10 dígitos)</label>
                    <input id="acc-pphone" v-model="profile.phone" type="tel" class="field tabular" autocomplete="tel-national" inputmode="tel" maxlength="16" />
                  </div>
                  <div>
                    <p class="field-label">Correo electrónico</p>
                    <p class="flex min-h-12 items-center break-all text-[0.95rem] text-fg-2">
                      {{ c.email }}
                      <span v-if="c.emailVerified" class="ml-2 inline-flex items-center gap-1 text-xs text-fg-3"><SuccessCheck :size="14" class="text-accent" /> confirmado</span>
                    </p>
                  </div>
                </div>
                <div class="mt-6 flex flex-wrap items-center gap-4">
                  <button type="submit" class="btn btn-accent btn-sm btn-plain" :disabled="profileState.busy || !profileDirty">
                    <LoaderCircle v-if="profileState.busy" :size="15" class="animate-spin" aria-hidden="true" />
                    Guardar cambios
                  </button>
                  <p class="flex items-center gap-2 text-sm" :class="profileState.error ? 'text-fg' : 'text-fg-2'" aria-live="polite">
                    <SuccessCheck v-if="profileState.ok && !profileState.error" :size="18" class="text-accent" />
                    {{ profileState.error || profileState.ok }}
                  </p>
                </div>
              </form>
            </section>

            <!-- ─── Seguridad ─── -->
            <section v-show="section === 'seguridad'" id="seguridad" role="tabpanel" aria-labelledby="acc-sec-seguridad" tabindex="-1">
              <h2 class="title-4 text-fg">Seguridad</h2>
              <p class="mt-2 text-sm text-fg-3">Al cambiar tu contraseña cerramos la sesión en tus otros dispositivos.</p>
              <form class="pane-card mt-5" novalidate @submit.prevent="savePassword">
                <input type="email" :value="c.email" autocomplete="username" class="sr-only" tabindex="-1" aria-hidden="true" readonly />
                <div class="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label for="acc-pcur" class="field-label">Contraseña actual</label>
                    <PasswordInput id="acc-pcur" v-model="pw.current" autocomplete="current-password" />
                  </div>
                  <div>
                    <label for="acc-pnew" class="field-label">Contraseña nueva</label>
                    <PasswordInput id="acc-pnew" v-model="pw.next" autocomplete="new-password" :minlength="8" describedby="acc-pnew-meter" />
                    <PasswordStrength id="acc-pnew-meter" :password="pw.next" />
                  </div>
                </div>
                <div class="mt-6 flex flex-wrap items-center gap-4">
                  <button type="submit" class="btn btn-accent btn-sm btn-plain" :disabled="pwState.busy">
                    <LoaderCircle v-if="pwState.busy" :size="15" class="animate-spin" aria-hidden="true" />
                    Cambiar contraseña
                  </button>
                  <p class="flex items-center gap-2 text-sm" :class="pwState.error ? 'text-fg' : 'text-fg-2'" aria-live="polite">
                    <SuccessCheck v-if="pwState.ok && !pwState.error" :size="18" class="text-accent" />
                    {{ pwState.error || pwState.ok }}
                  </p>
                </div>
              </form>
            </section>

          </div>
        </div>
        <p class="mt-14 border-t border-line pt-6 text-sm text-fg-3 lg:hidden">
          ¿Tienes tarjetas NFC de DASTI?
          <a href="https://redirecciones.dasti.cloud" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center gap-1 font-medium text-fg-2 underline-offset-4 hover:underline">
            Adminístralas en redirecciones.dasti.cloud <ArrowUpRight :size="13" aria-hidden="true" /><span class="sr-only">(se abre en otra pestaña)</span>
          </a>
        </p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.welcome { overflow: hidden; isolation: isolate; background: var(--c-sky-soft); }
.note {
  display: flex;
  align-items: center;
  gap: 10px;
  border-radius: var(--r-md);
  background: var(--c-accent-soft);
  padding: 12px 16px;
  font-size: 0.92rem;
  color: var(--c-fg);
}
.verify { border-radius: var(--r-lg); background: var(--c-sun-soft); padding: clamp(16px, 3vw, 24px); }

/* Navegación lateral (escritorio) / fila deslizable (móvil) */
.side { display: flex; gap: 6px; overflow-x: auto; margin-inline: -16px; padding: 2px 16px; }
@media (min-width: 1024px) {
  .side { flex-direction: column; overflow: visible; margin: 0; padding: 0; }
}
.side__item {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;
  min-height: 46px;
  padding: 0 14px;
  border-radius: 12px;
  border: 1px solid var(--c-line);
  background: var(--c-surface);
  color: var(--c-fg-2);
  font-size: 0.92rem;
  font-weight: 500;
  transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
}
@media (min-width: 1024px) {
  .side__item { border-color: transparent; background: transparent; width: 100%; }
  .side__item:hover { background: var(--c-paper-2); color: var(--c-fg); }
}
.side__item.is-on { color: var(--c-fg); background: var(--c-accent-soft); border-color: color-mix(in srgb, var(--c-accent) 35%, transparent); }
.side__item.is-on :deep(svg) { color: var(--c-accent); }
@media (min-width: 1024px) {
  .side__item.is-on::before {
    content: '';
    position: absolute;
    left: 0;
    top: 10px;
    bottom: 10px;
    width: 3px;
    border-radius: 2px;
    background: var(--c-accent);
  }
}
.portal-link {
  display: none;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  margin-top: 14px;
  padding: 0 14px;
  font-size: 0.84rem;
  color: var(--c-fg-3);
}
.portal-link:hover { color: var(--c-fg); }
@media (min-width: 1024px) {
  .portal-link { display: inline-flex; border-top: 1px solid var(--c-line); padding-top: 12px; width: 100%; }
}
.side__count {
  margin-left: auto;
  min-width: 22px;
  padding: 1px 6px;
  border-radius: 7px;
  background: var(--c-paper-2);
  font-size: 0.75rem;
  color: var(--c-fg-2);
  text-align: center;
}

.order-card,
.pane-card {
  border-radius: var(--r-xl);
  border: 1px solid var(--c-line);
  background: var(--c-surface);
  box-shadow: var(--shadow-soft);
  padding: clamp(16px, 3vw, 26px);
}
.thumbs { position: relative; width: 62px; height: 86px; flex-shrink: 0; }
.thumbs__img {
  position: absolute;
  width: 56px;
  height: 80px;
  object-fit: cover;
  border-radius: 9px;
  border: 1px solid var(--c-line);
  background: var(--c-paper-2);
}
.thumbs__img.is-0 { left: 0; top: 0; z-index: 1; }
.thumbs__img.is-1 { left: 8px; top: 6px; transform: rotate(6deg); }
.thumbs__ph {
  display: grid;
  place-items: center;
  width: 56px;
  height: 80px;
  border-radius: 9px;
  background: var(--c-wood-soft);
  color: var(--c-wood);
}

.empty {
  display: grid;
  gap: 24px;
  align-items: center;
  border-radius: var(--r-xl);
  background: var(--c-wood-soft);
  padding: clamp(14px, 2.4vw, 22px);
}
@media (min-width: 768px) {
  .empty { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); }
}
.empty__copy { padding: 4px 8px 12px; }

</style>
