<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, KeyRound, LoaderCircle, LockKeyhole, Mail, Phone, UserRound } from '@lucide/vue'
import AuthStage from '@/components/account/AuthStage.vue'
import FloatInput from '@/components/account/FloatInput.vue'
import PasswordStrength from '@/components/account/PasswordStrength.vue'
import SuccessCheck from '@/components/account/SuccessCheck.vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { buildWhatsAppUrl } from '@/config/contact'
import { storeApi, StoreApiError } from '@/services/storeApi'
import { useAccountStore } from '@/stores/account'

const account = useAccountStore()
const route = useRoute()
const router = useRouter()

type Mode = 'login' | 'register' | 'forgot' | 'reset'
const mode = ref<Mode>(route.query.modo === 'registro' ? 'register' : 'login')

/** Sólo rutas internas (evita redirecciones a otros sitios). */
const backTo = computed(() => {
  const v = typeof route.query.volver === 'string' ? route.query.volver : ''
  return v.startsWith('/') && !v.startsWith('//') ? v : '/cuenta/pedidos'
})

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const waHelp = buildWhatsAppUrl('Hola, necesito ayuda para entrar a mi cuenta de la tienda DASTI.')

/* ── Estado de formularios ── */
const login = reactive({ email: '', password: '' })
const reg = reactive({ name: '', email: '', phone: '', password: '' })
const forgot = reactive({ email: '', code: '', password: '' })
const busy = ref(false)
const serverError = ref('')
/** El servidor no puede enviar correos (503): se ofrece WhatsApp */
const mailUnavailable = ref(false)
const info = ref('')
const attempted = ref(false)

const errors = computed(() => {
  const e: Record<string, string> = {}
  if (mode.value === 'login') {
    if (!EMAIL_RE.test(login.email.trim())) e.lemail = 'Escribe tu correo, por ejemplo nombre@correo.com.'
    if (!login.password) e.lpass = 'Escribe tu contraseña.'
  } else if (mode.value === 'register') {
    if (reg.name.trim().length < 3) e.rname = 'Escribe tu nombre completo.'
    if (!EMAIL_RE.test(reg.email.trim())) e.remail = 'Escribe un correo válido, por ejemplo nombre@correo.com.'
    const d = reg.phone.replace(/\D/g, '')
    if (reg.phone.trim() && d.length < 10) e.rphone = 'Escribe un teléfono de 10 dígitos o déjalo vacío.'
    if (reg.password.length < 8) e.rpass = 'Usa al menos 8 caracteres.'
  } else if (mode.value === 'forgot') {
    if (!EMAIL_RE.test(forgot.email.trim())) e.femail = 'Escribe el correo de tu cuenta.'
  } else {
    if (!/^\d{6}$/.test(forgot.code.trim())) e.fcode = 'El código tiene 6 números.'
    if (forgot.password.length < 8) e.fpass = 'Usa al menos 8 caracteres.'
  }
  return e
})
/** Errores visibles: al salir del campo (si ya escribió algo) o al enviar */
const touched = reactive<Record<string, boolean>>({})
const show = (k: string) => (attempted.value || touched[k]) && !!errors.value[k]
const blur = (k: string, v: string) => {
  if (v.trim()) touched[k] = true
}

const TITLES: Record<Mode, { h: string; p: string }> = {
  login: { h: 'Bienvenido', p: 'Entra para seguir tus pedidos y usar tus descuentos.' },
  register: { h: 'Crea tu cuenta', p: 'Toma un minuto. También puedes comprar sin cuenta.' },
  forgot: { h: 'Recupera tu contraseña', p: 'Te enviamos un código a tu correo para crear una nueva.' },
  reset: { h: 'Crea tu contraseña nueva', p: '' },
}
const ORDER: Mode[] = ['login', 'register', 'forgot', 'reset']
/** Dirección del deslizamiento al cambiar de formulario */
const dir = ref<'fwd' | 'back'>('fwd')
watch(mode, (now, before) => (dir.value = ORDER.indexOf(now) >= ORDER.indexOf(before) ? 'fwd' : 'back'))

/* Altura que se adapta con suavidad al cambiar de formulario */
const inner = ref<HTMLElement>()
const boxH = ref(0)
let ro: ResizeObserver | null = null
onMounted(() => {
  if (!inner.value || typeof ResizeObserver === 'undefined') return
  ro = new ResizeObserver(([e]) => (boxH.value = Math.ceil(e!.contentRect.height)))
  ro.observe(inner.value)
})
onBeforeUnmount(() => ro?.disconnect())
/** Confirmación breve (palomita) antes de entrar */
const success = ref(false)
const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const pause = () => new Promise((r) => window.setTimeout(r, reduced ? 0 : 650))

function setMode(m: Mode) {
  mode.value = m
  serverError.value = ''
  mailUnavailable.value = false
  attempted.value = false
  for (const k of Object.keys(touched)) delete touched[k]
  if (m !== 'reset') info.value = ''
  if (m === 'forgot' && !forgot.email) forgot.email = login.email
}

/* ── Pestañas (Iniciar sesión / Crear cuenta) ── */
const tabRefs = ref<HTMLButtonElement[]>([])
const TABS = [
  { id: 'login', label: 'Iniciar sesión' },
  { id: 'register', label: 'Crear cuenta' },
] as const
function onTabKey(e: KeyboardEvent, i: number) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
  e.preventDefault()
  const j = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : (i + 1) % 2
  setMode(TABS[j]!.id)
  tabRefs.value[j]?.focus()
}
const tabMode = computed(() => (mode.value === 'register' ? 'register' : 'login'))

async function focusFirstError() {
  await nextTick()
  const first = Object.keys(errors.value)[0]
  if (first) document.getElementById(`acc-${first}`)?.focus()
}

async function run(fn: () => Promise<void>) {
  attempted.value = true
  serverError.value = ''
  mailUnavailable.value = false
  if (Object.keys(errors.value).length) return focusFirstError()
  busy.value = true
  try {
    await fn()
  } catch (e) {
    const err = e as StoreApiError
    serverError.value = err.message
    mailUnavailable.value = err.status === 503
  } finally {
    busy.value = false
  }
}

const done = async (query: Record<string, string> = {}) => {
  success.value = true
  await pause()
  return go(query)
}
const go = (query: Record<string, string>) => router.replace({ path: backTo.value, query: backTo.value === '/cuenta/pedidos' ? query : {} })

const submitLogin = () =>
  run(async () => {
    const r = await storeApi.accountLogin(login.email.trim(), login.password)
    account.setSession(r.token, r.customer)
    await account.refresh()
    await done()
  })

const submitRegister = () =>
  run(async () => {
    const r = await storeApi.register({ name: reg.name.trim(), email: reg.email.trim(), phone: reg.phone.replace(/\D/g, '').slice(-10), password: reg.password })
    account.setSession(r.token, r.customer)
    await account.refresh()
    await done(r.codeSent ? { nuevo: '1' } : { bienvenida: '1' })
  })

const submitForgot = () =>
  run(async () => {
    await storeApi.forgotPassword(forgot.email.trim())
    mode.value = 'reset'
    attempted.value = false
    info.value = `Si hay una cuenta con ${forgot.email.trim()}, te enviamos un código de 6 números. Revisa también tu correo no deseado.`
    await nextTick()
    document.getElementById('acc-fcode')?.focus()
  })

const submitReset = () =>
  run(async () => {
    const r = await storeApi.resetPassword(forgot.email.trim(), forgot.code.trim(), forgot.password)
    account.setSession(r.token, r.customer)
    await account.refresh()
    await done()
  })

/* Con sesión iniciada no tiene sentido esta pantalla */
watch(
  () => account.loggedIn,
  (v) => {
    if (v && !busy.value && !success.value) void router.replace(backTo.value)
  },
)
onMounted(async () => {
  await account.init()
  if (account.loggedIn) void router.replace(backTo.value)
})
</script>

<template>
  <div class="pt-16">
    <AuthStage>
      <div class="flex items-center justify-center gap-2">
        <span class="logo-plate">
          <img src="/img/favicon.png" alt="" class="h-[26px] w-auto" width="24" height="26" />
          <img src="/img/logo.png" alt="DASTI" class="h-[19px] w-auto" width="50" height="19" />
        </span>
      </div>

      <div class="morph" :style="boxH ? { height: `${boxH}px` } : undefined">
        <div ref="inner">
          <div class="stagger">
            <Transition name="fade" mode="out-in">
              <header :key="mode" class="mt-6 text-center">
                <h1 class="text-[1.85rem] font-semibold leading-tight tracking-[-0.03em] text-fg sm:text-[2.1rem]">{{ TITLES[mode].h }}</h1>
                <p v-if="mode !== 'reset'" class="mx-auto mt-2 max-w-[34ch] text-[0.97rem] leading-relaxed text-fg-2">{{ TITLES[mode].p }}</p>
                <p v-else class="mx-auto mt-2 max-w-[38ch] text-[0.95rem] leading-relaxed text-fg-2" aria-live="polite">{{ info }}</p>
              </header>
            </Transition>

              <!-- Pestañas con indicador que se desliza -->
              <div
                v-if="mode === 'login' || mode === 'register'"
                role="tablist"
                aria-label="Entrar o crear cuenta"
                class="seg mt-6"
                :data-active="tabMode"
              >
                <span class="seg__pill" aria-hidden="true" />
                <button
                  v-for="(t, i) in TABS"
                  :id="`acc-tab-${t.id}`"
                  :key="t.id"
                  :ref="(el) => { if (el) tabRefs[i] = el as HTMLButtonElement }"
                  type="button"
                  role="tab"
                  :aria-selected="tabMode === t.id"
                  aria-controls="acc-panel"
                  :tabindex="tabMode === t.id ? 0 : -1"
                  class="seg__tab"
                  :class="tabMode === t.id ? 'text-fg' : 'text-fg-2 hover:text-fg'"
                  @click="setMode(t.id)"
                  @keydown="onTabKey($event, i)"
                >
                  {{ t.label }}
                </button>
              </div>

              <div
                id="acc-panel"
                class="mt-6"
                :role="mode === 'login' || mode === 'register' ? 'tabpanel' : undefined"
                :aria-labelledby="mode === 'login' || mode === 'register' ? `acc-tab-${tabMode}` : undefined"
              >
                <Transition :name="`slide-${dir}`" mode="out-in">
                <!-- Iniciar sesión -->
                <form v-if="mode === 'login'" class="space-y-4" novalidate @submit.prevent="submitLogin">
                  <div>
                    <FloatInput id="acc-lemail" v-model="login.email" label="Correo electrónico" :icon="Mail" type="email" autocomplete="email" inputmode="email" :invalid="show('lemail')" :describedby="show('lemail') ? 'acc-lemail-err' : undefined" @blur="blur('lemail', login.email)" />
                    <p v-if="show('lemail')" id="acc-lemail-err" class="field-err">{{ errors.lemail }}</p>
                  </div>
                  <div>
                    <FloatInput id="acc-lpass" v-model="login.password" label="Contraseña" :icon="LockKeyhole" type="password" autocomplete="current-password" :invalid="show('lpass')" :describedby="show('lpass') ? 'acc-lpass-err' : undefined" />
                    <p v-if="show('lpass')" id="acc-lpass-err" class="field-err">{{ errors.lpass }}</p>
                    <div class="mt-1 flex justify-end">
                      <button type="button" class="inline-flex min-h-11 items-center text-sm font-medium text-accent underline-offset-4 hover:underline" @click="setMode('forgot')">¿Olvidaste tu contraseña?</button>
                    </div>
                  </div>
                  <p v-if="serverError" class="form-alert" role="alert">{{ serverError }}</p>
                  <button type="submit" class="btn btn-accent btn-plain cta w-full" :disabled="busy || success" :aria-busy="busy">
                    <SuccessCheck v-if="success" :size="20" />
                    <LoaderCircle v-else-if="busy" :size="17" class="animate-spin" aria-hidden="true" />
                    {{ success ? '¡Listo!' : busy ? 'Entrando…' : 'Entrar' }}
                  </button>
                </form>

                <!-- Crear cuenta -->
                <form v-else-if="mode === 'register'" class="space-y-4" novalidate @submit.prevent="submitRegister">
                  <div>
                    <FloatInput id="acc-rname" v-model="reg.name" label="Nombre completo" :icon="UserRound" autocomplete="name" :maxlength="100" :invalid="show('rname')" :describedby="show('rname') ? 'acc-rname-err' : undefined" @blur="blur('rname', reg.name)" />
                    <p v-if="show('rname')" id="acc-rname-err" class="field-err">{{ errors.rname }}</p>
                  </div>
                  <div>
                    <FloatInput id="acc-remail" v-model="reg.email" label="Correo electrónico" :icon="Mail" type="email" autocomplete="email" inputmode="email" :maxlength="120" :invalid="show('remail')" :describedby="show('remail') ? 'acc-remail-err' : undefined" @blur="blur('remail', reg.email)" />
                    <p v-if="show('remail')" id="acc-remail-err" class="field-err">{{ errors.remail }}</p>
                  </div>
                  <div>
                    <FloatInput id="acc-rphone" v-model="reg.phone" label="Teléfono (opcional)" :icon="Phone" type="tel" autocomplete="tel-national" inputmode="tel" :maxlength="16" :invalid="show('rphone')" :describedby="show('rphone') ? 'acc-rphone-err' : 'acc-rphone-hint'" @blur="blur('rphone', reg.phone)" />
                    <p v-if="show('rphone')" id="acc-rphone-err" class="field-err">{{ errors.rphone }}</p>
                    <p v-else id="acc-rphone-hint" class="mt-1.5 pl-1 text-xs text-fg-3">10 dígitos, para coordinar tus entregas.</p>
                  </div>
                  <div>
                    <FloatInput id="acc-rpass" v-model="reg.password" label="Crea una contraseña" :icon="LockKeyhole" type="password" autocomplete="new-password" :minlength="8" :invalid="show('rpass')" :describedby="show('rpass') ? 'acc-rpass-err acc-rpass-meter' : 'acc-rpass-meter'" />
                    <p v-if="show('rpass')" id="acc-rpass-err" class="field-err">{{ errors.rpass }}</p>
                    <PasswordStrength id="acc-rpass-meter" :password="reg.password" />
                  </div>
                  <p v-if="serverError" class="form-alert" role="alert">{{ serverError }}</p>
                  <button type="submit" class="btn btn-accent btn-plain cta w-full" :disabled="busy || success" :aria-busy="busy">
                    <SuccessCheck v-if="success" :size="20" />
                    <LoaderCircle v-else-if="busy" :size="17" class="animate-spin" aria-hidden="true" />
                    {{ success ? '¡Cuenta creada!' : busy ? 'Creando tu cuenta…' : 'Crear mi cuenta' }}
                  </button>
                  <p class="text-center text-xs leading-relaxed text-fg-3">Usamos tus datos sólo para tus pedidos con DASTI.</p>
                </form>

                <!-- Recuperar contraseña: paso 1 -->
                <form v-else-if="mode === 'forgot'" class="space-y-4" novalidate @submit.prevent="submitForgot">
                  <div>
                    <FloatInput id="acc-femail" v-model="forgot.email" label="Correo de tu cuenta" :icon="Mail" type="email" autocomplete="email" inputmode="email" :invalid="show('femail')" :describedby="show('femail') ? 'acc-femail-err' : undefined" @blur="blur('femail', forgot.email)" />
                    <p v-if="show('femail')" id="acc-femail-err" class="field-err">{{ errors.femail }}</p>
                  </div>
                  <div v-if="serverError" class="form-alert" role="alert">
                    <p>{{ serverError }}</p>
                    <a v-if="mailUnavailable" :href="waHelp" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain btn-sm mt-3"><WhatsAppIcon :size="15" /> Pedir ayuda por WhatsApp</a>
                  </div>
                  <button type="submit" class="btn btn-accent btn-plain cta w-full" :disabled="busy">
                    <LoaderCircle v-if="busy" :size="17" class="animate-spin" aria-hidden="true" />
                    Enviarme el código
                  </button>
                  <button type="button" class="back-link" @click="setMode('login')"><ArrowLeft :size="15" aria-hidden="true" /> Volver a entrar</button>
                </form>

                <!-- Recuperar contraseña: paso 2 -->
                <form v-else class="space-y-4" novalidate @submit.prevent="submitReset">
                  <div>
                    <FloatInput id="acc-fcode" v-model="forgot.code" label="Código de 6 números" :icon="KeyRound" autocomplete="one-time-code" inputmode="numeric" :maxlength="6" mono :invalid="show('fcode')" :describedby="show('fcode') ? 'acc-fcode-err' : undefined" @blur="blur('fcode', forgot.code)" />
                    <p v-if="show('fcode')" id="acc-fcode-err" class="field-err">{{ errors.fcode }}</p>
                  </div>
                  <div>
                    <FloatInput id="acc-fpass" v-model="forgot.password" label="Contraseña nueva" :icon="LockKeyhole" type="password" autocomplete="new-password" :minlength="8" :invalid="show('fpass')" :describedby="show('fpass') ? 'acc-fpass-err acc-fpass-meter' : 'acc-fpass-meter'" />
                    <p v-if="show('fpass')" id="acc-fpass-err" class="field-err">{{ errors.fpass }}</p>
                    <PasswordStrength id="acc-fpass-meter" :password="forgot.password" />
                  </div>
                  <p v-if="serverError" class="form-alert" role="alert">{{ serverError }}</p>
                  <button type="submit" class="btn btn-accent btn-plain cta w-full" :disabled="busy || success">
                    <SuccessCheck v-if="success" :size="20" />
                    <LoaderCircle v-else-if="busy" :size="17" class="animate-spin" aria-hidden="true" />
                    {{ success ? '¡Listo!' : 'Guardar y entrar' }}
                  </button>
                  <button type="button" class="back-link" @click="setMode('forgot')"><ArrowLeft :size="15" aria-hidden="true" /> Pedir otro código</button>
                </form>
                </Transition>
              </div>
          </div>
        </div>
      </div>

      <template #below>
        <div class="below">
          <RouterLink v-if="backTo === '/tienda/checkout'" to="/tienda/checkout" class="below__link">
            <ArrowLeft :size="15" aria-hidden="true" /> Volver a tu compra
          </RouterLink>
          <p>
            ¿Compraste sin cuenta?
            <RouterLink to="/rastreo" class="font-medium text-fg underline-offset-4 hover:underline">Rastrea tu pedido</RouterLink>
          </p>
        </div>
      </template>
    </AuthStage>
  </div>
</template>

<style scoped>
.logo-plate {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px 8px 12px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--c-paper) 70%, transparent);
  border: 1px solid var(--c-line);
}
:root[data-theme='dark'] .logo-plate { background: var(--c-fg); }

.morph { transition: height 0.38s var(--ease-out); }

/* Selector segmentado con indicador que se desliza */
.seg {
  position: relative;
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 4px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--c-paper-2) 80%, transparent);
  border: 1px solid var(--c-line);
}
.seg__pill {
  position: absolute;
  top: 4px;
  bottom: 4px;
  left: 4px;
  width: calc(50% - 4px);
  border-radius: 10px;
  background: var(--c-surface);
  box-shadow: var(--shadow-soft);
  transition: transform 0.38s var(--ease-spring, var(--ease-out));
}
.seg[data-active='register'] .seg__pill { transform: translateX(100%); }
.seg__tab { position: relative; min-height: 44px; border-radius: 10px; font-size: 0.92rem; font-weight: 600; transition: color 0.2s ease; }

.cta { min-height: 52px; font-size: 1rem; margin-top: 8px; }
.field-err { margin-top: 6px; padding-left: 4px; font-size: 0.875rem; color: color-mix(in srgb, var(--c-coral) 62%, var(--c-fg)); }
.form-alert { border-radius: 12px; background: var(--c-coral-soft); color: var(--c-fg); padding: 12px 14px; font-size: 0.9rem; }
.back-link {
  display: flex;
  width: 100%;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 0.9rem;
  color: var(--c-fg-2);
}
.back-link:hover { color: var(--c-fg); }

.below {
  margin-top: 20px;
  display: grid;
  justify-items: center;
  gap: 6px;
  text-align: center;
  font-size: 0.9rem;
  color: var(--c-fg-2);
}
.below__link { display: inline-flex; min-height: 44px; align-items: center; gap: 6px; color: var(--c-fg); font-weight: 500; }

/* Entrada escalonada de los campos */
.stagger :deep(form > *),
.stagger > header,
.stagger > .seg {
  animation: rise 0.55s var(--ease-out) both;
}
.stagger :deep(#acc-panel form > *) { animation-name: rise; }
.stagger > header { animation-delay: 0.08s; }
.stagger > .seg { animation-delay: 0.14s; }
.stagger :deep(form > *:nth-child(1)) { animation-delay: 0.2s; }
.stagger :deep(form > *:nth-child(2)) { animation-delay: 0.26s; }
.stagger :deep(form > *:nth-child(3)) { animation-delay: 0.32s; }
.stagger :deep(form > *:nth-child(4)) { animation-delay: 0.38s; }
.stagger :deep(form > *:nth-child(n + 5)) { animation-delay: 0.44s; }
@keyframes rise { from { opacity: 0; transform: translate3d(0, 10px, 0); } }

.fade-enter-active { transition: opacity 0.25s ease; }
.fade-leave-active { transition: opacity 0.12s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.slide-fwd-enter-active,
.slide-back-enter-active { transition: opacity 0.25s ease, transform 0.32s var(--ease-out); }
.slide-fwd-leave-active,
.slide-back-leave-active { transition: opacity 0.14s ease, transform 0.14s ease; }
.slide-fwd-enter-from { opacity: 0; transform: translate3d(24px, 0, 0); }
.slide-fwd-leave-to { opacity: 0; transform: translate3d(-16px, 0, 0); }
.slide-back-enter-from { opacity: 0; transform: translate3d(-24px, 0, 0); }
.slide-back-leave-to { opacity: 0; transform: translate3d(16px, 0, 0); }

@media (prefers-reduced-motion: reduce) {
  .morph, .seg__pill { transition: none; }
  .stagger :deep(form > *), .stagger > header, .stagger > .seg { animation: none; }
  .fade-enter-active { transition: opacity 0.25s ease; }
.fade-leave-active { transition: opacity 0.12s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
.slide-fwd-enter-active, .slide-back-enter-active, .slide-fwd-leave-active, .slide-back-leave-active { transition: none; }
}
</style>
