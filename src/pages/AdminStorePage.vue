<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { ExternalLink, LoaderCircle, LockKeyhole, LogOut } from '@lucide/vue'
import AuthStage from '@/components/account/AuthStage.vue'
import FloatInput from '@/components/account/FloatInput.vue'
import AdminProductsTab from '@/components/store/admin/AdminProductsTab.vue'
import AdminPaymentsTab from '@/components/store/admin/AdminPaymentsTab.vue'
import AdminShippingTab from '@/components/store/admin/AdminShippingTab.vue'
import AdminOrdersTab from '@/components/store/admin/AdminOrdersTab.vue'
import AdminCouponsTab from '@/components/store/admin/AdminCouponsTab.vue'
import AdminCustomersTab from '@/components/store/admin/AdminCustomersTab.vue'
import AdminQuoterTab from '@/components/store/admin/AdminQuoterTab.vue'
import { storeApi, StoreApiError, type AdminStoreConfig } from '@/services/storeApi'

const TOKEN_KEY = 'dasti-admin-token'

const token = ref<string>(readToken())
function readToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}
function setToken(t: string) {
  token.value = t
  try {
    if (t) sessionStorage.setItem(TOKEN_KEY, t)
    else sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    /* sin almacenamiento */
  }
}

/* ── Acceso ────────────────────────────────────────────────────────── */
const password = ref('')
const loggingIn = ref(false)
const loginError = ref('')

async function login() {
  if (loggingIn.value || !password.value) return
  loggingIn.value = true
  loginError.value = ''
  try {
    setToken(await storeApi.login(password.value))
    password.value = ''
    await loadConfig()
  } catch (e) {
    loginError.value = (e as Error).message
    await nextTick()
    document.getElementById('adm-pass')?.focus()
  } finally {
    loggingIn.value = false
  }
}

function logout(message = '') {
  if (dirty.value && !message && !window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?')) return
  setToken('')
  original.value = null
  draft.value = null
  loginError.value = message
}

/* ── Configuración ─────────────────────────────────────────────────── */
const original = ref<AdminStoreConfig | null>(null)
const draft = ref<AdminStoreConfig | null>(null)
const mpConfigured = ref(false)
const webhookSigned = ref(false)
const loading = ref(false)
const loadError = ref('')

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v))
const dirty = computed(() => !!draft.value && !!original.value && JSON.stringify(draft.value) !== JSON.stringify(original.value))

async function loadConfig() {
  if (!token.value) return
  loading.value = true
  loadError.value = ''
  try {
    const res = await storeApi.getAdminConfig(token.value)
    // Configuraciones guardadas antes de los cupones no traen la lista
    if (!Array.isArray(res.config.coupons)) res.config.coupons = []
    original.value = clone(res.config)
    draft.value = clone(res.config)
    mpConfigured.value = res.mpConfigured
    webhookSigned.value = res.webhookSigned
    saveState.value = 'idle'
    saveMessage.value = ''
  } catch (e) {
    handleAuthError(e as StoreApiError) || (loadError.value = (e as Error).message)
  } finally {
    loading.value = false
  }
}

function handleAuthError(err: StoreApiError): boolean {
  if (err.status === 401) {
    setToken('')
    original.value = null
    draft.value = null
    loginError.value = err.message
    return true
  }
  return false
}

/* ── Guardar ───────────────────────────────────────────────────────── */
const saveState = ref<'idle' | 'saving' | 'saved' | 'error' | 'conflict'>('idle')
const saveMessage = ref('')
let savedTimer = 0

async function save() {
  if (!draft.value || !original.value || saveState.value === 'saving') return
  saveState.value = 'saving'
  saveMessage.value = ''
  try {
    const saved = await storeApi.saveAdminConfig(token.value, draft.value, original.value.updatedAt)
    original.value = clone(saved)
    draft.value = clone(saved)
    saveState.value = 'saved'
    saveMessage.value = 'Cambios guardados. Ya se ven en la tienda.'
    window.clearTimeout(savedTimer)
    savedTimer = window.setTimeout(() => {
      if (saveState.value === 'saved') saveState.value = 'idle'
    }, 4000)
  } catch (e) {
    const err = e as StoreApiError
    if (handleAuthError(err)) return
    saveState.value = err.status === 409 ? 'conflict' : 'error'
    saveMessage.value = err.message
  }
}

function discard() {
  if (!original.value) return
  if (!window.confirm('¿Descartar todos los cambios sin guardar?')) return
  draft.value = clone(original.value)
  saveState.value = 'idle'
  saveMessage.value = ''
}

async function reloadAfterConflict() {
  if (dirty.value && !window.confirm('Se cargará la versión guardada más reciente y perderás tus cambios. ¿Continuar?')) return
  await loadConfig()
}

/* ── Pestañas ──────────────────────────────────────────────────────── */
const tabs = [
  { id: 'productos', label: 'Productos' },
  { id: 'pagos', label: 'Pagos' },
  { id: 'envios', label: 'Envíos' },
  { id: 'cupones', label: 'Cupones' },
  { id: 'cotizador', label: 'Cotizador' },
  { id: 'pedidos', label: 'Pedidos' },
  { id: 'clientes', label: 'Clientes' },
] as const
type TabId = (typeof tabs)[number]['id']
const tab = ref<TabId>('productos')
const tabRefs = ref<HTMLButtonElement[]>([])

function onTabKey(e: KeyboardEvent, i: number) {
  let j = -1
  if (e.key === 'ArrowRight') j = (i + 1) % tabs.length
  else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length
  else if (e.key === 'Home') j = 0
  else if (e.key === 'End') j = tabs.length - 1
  if (j < 0) return
  e.preventDefault()
  tab.value = tabs[j]!.id
  tabRefs.value[j]?.focus()
}

/* ── Protección de cambios sin guardar ─────────────────────────────── */
function onBeforeUnload(e: BeforeUnloadEvent) {
  if (!dirty.value) return
  e.preventDefault()
  e.returnValue = ''
}
onBeforeRouteLeave(() => {
  if (dirty.value) return window.confirm('Tienes cambios sin guardar. ¿Salir sin guardar?')
  return true
})

onMounted(() => {
  window.addEventListener('beforeunload', onBeforeUnload)
  if (token.value) void loadConfig()
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
  window.clearTimeout(savedTimer)
})
</script>

<template>
  <div>
    <!-- ─── Acceso ─── -->
    <div v-if="!token" class="pt-16">
      <AuthStage
        photo="escritorioLuz"
        aside-title="Tu tienda, en orden desde un solo lugar."
        :aside-points="['Cambia precios y productos sin tocar código.', 'Revisa pedidos y avisa al cliente cuando salen.', 'Crea cupones y ajusta envíos cuando lo necesites.']"
      >
        <form novalidate @submit.prevent="login">
          <h1 class="text-[1.85rem] font-semibold leading-tight tracking-[-0.03em] text-fg sm:text-[2.1rem]">Panel de la tienda</h1>
          <p class="mt-2 text-[0.97rem] leading-relaxed text-fg-2">Precios, pagos, envíos, cupones y pedidos de la tienda en línea.</p>
          <div class="mt-7">
            <FloatInput
              id="adm-pass"
              v-model="password"
              label="Contraseña del panel"
              :icon="LockKeyhole"
              type="password"
              autocomplete="current-password"
              :invalid="!!loginError"
              :describedby="loginError ? 'adm-pass-err' : undefined"
            />
            <p v-if="loginError" id="adm-pass-err" class="adm-alert mt-3" role="alert">{{ loginError }}</p>
          </div>
          <button type="submit" class="btn btn-accent btn-plain mt-6 min-h-[52px] w-full text-base" :disabled="loggingIn || !password" :aria-busy="loggingIn">
            <LoaderCircle v-if="loggingIn" :size="17" class="animate-spin" aria-hidden="true" />
            {{ loggingIn ? 'Entrando…' : 'Entrar al panel' }}
          </button>
        </form>
        <template #below>
          <p class="mt-6 text-sm text-fg-3">
            ¿Buscas tu cuenta de cliente? <RouterLink to="/cuenta" class="font-medium text-fg underline-offset-4 hover:underline">Entra aquí</RouterLink>.
          </p>
        </template>
      </AuthStage>
    </div>

    <!-- ─── Panel ─── -->
    <div v-else class="shell admin-shell pb-40 pt-[120px] sm:pt-[136px]">
      <header class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="display-3 text-fg">Panel de la tienda</h1>
          <p class="mt-2 text-sm text-fg-3">
            <template v-if="original?.updatedAt">Última actualización: {{ new Date(original.updatedAt).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) }}</template>
            <template v-else>Configuración inicial (todavía sin cambios guardados)</template>
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <a href="/tienda" target="_blank" rel="noopener" class="btn btn-line btn-sm btn-plain">
            <ExternalLink :size="15" aria-hidden="true" /> Ver tienda
          </a>
          <button type="button" class="btn btn-line btn-sm btn-plain" @click="logout()">
            <LogOut :size="15" aria-hidden="true" /> Salir
          </button>
        </div>
      </header>

      <div role="tablist" aria-label="Secciones del panel" class="admin-tabs no-scrollbar mt-8 flex gap-1 overflow-x-auto border-b border-line-2">
        <button
          v-for="(t, i) in tabs"
          :id="`tab-${t.id}`"
          :key="t.id"
          :ref="(el) => { if (el) tabRefs[i] = el as HTMLButtonElement }"
          type="button"
          role="tab"
          :aria-selected="tab === t.id"
          :aria-controls="`panel-${t.id}`"
          :tabindex="tab === t.id ? 0 : -1"
          class="relative -mb-px min-h-12 shrink-0 px-4 text-sm font-medium transition-colors"
          :class="tab === t.id ? 'text-fg' : 'text-fg-3 hover:text-fg'"
          @click="tab = t.id"
          @keydown="onTabKey($event, i)"
        >
          {{ t.label }}
          <span class="absolute inset-x-3 bottom-0 h-[2px] rounded-full transition-colors" :class="tab === t.id ? 'bg-fg' : 'bg-transparent'" aria-hidden="true" />
        </button>
      </div>

      <div v-if="loading && !draft" class="flex items-center gap-3 py-16 text-fg-2" role="status">
        <LoaderCircle :size="18" class="animate-spin" aria-hidden="true" /> Cargando configuración…
      </div>
      <div v-else-if="loadError && !draft" class="panel mt-8 p-6" role="alert">
        <p class="font-medium text-fg">No pudimos cargar la configuración.</p>
        <p class="mt-1 text-sm text-fg-2">{{ loadError }}</p>
        <button type="button" class="btn btn-line btn-sm btn-plain mt-4" @click="loadConfig">Reintentar</button>
      </div>

      <template v-else-if="draft">
        <div :id="`panel-${tab}`" role="tabpanel" :aria-labelledby="`tab-${tab}`" class="mt-8" tabindex="-1">
          <AdminProductsTab v-if="tab === 'productos'" :config="draft" />
          <AdminPaymentsTab v-else-if="tab === 'pagos'" :config="draft" :mp-configured="mpConfigured" :webhook-signed="webhookSigned" />
          <AdminShippingTab v-else-if="tab === 'envios'" :config="draft" />
          <AdminCouponsTab v-else-if="tab === 'cupones'" :config="draft" />
          <AdminQuoterTab v-else-if="tab === 'cotizador'" :config="draft" />
          <AdminOrdersTab v-else-if="tab === 'pedidos'" :token="token" @unauthorized="(m: string) => handleAuthError(new StoreApiError(m, 401))" />
          <AdminCustomersTab v-else :token="token" @unauthorized="(m: string) => handleAuthError(new StoreApiError(m, 401))" />
        </div>
      </template>
    </div>

    <!-- ─── Barra de guardado ─── -->
    <Transition name="savebar">
      <div
        v-if="token && draft && (dirty || saveState !== 'idle')"
        class="fixed inset-x-0 bottom-0 z-[45] border-t border-line-2 bg-surface shadow-[0_-12px_40px_-24px_rgba(7,20,38,0.35)]"
        role="region"
        aria-label="Guardar cambios"
      >
        <div class="shell admin-shell flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:py-4">
          <p class="text-sm" aria-live="polite" :class="saveState === 'error' || saveState === 'conflict' ? 'text-fg' : 'text-fg-2'">
            <template v-if="saveState === 'saving'">Guardando…</template>
            <template v-else-if="saveMessage">{{ saveMessage }}</template>
            <template v-else>Tienes cambios sin guardar.</template>
          </p>
          <div class="flex flex-wrap gap-2 sm:mr-[clamp(0px,10vw,150px)]">
            <button v-if="saveState === 'conflict'" type="button" class="btn btn-line btn-sm btn-plain" @click="reloadAfterConflict">Cargar versión más reciente</button>
            <button v-if="dirty" type="button" class="btn btn-line btn-sm btn-plain" :disabled="saveState === 'saving'" @click="discard">Descartar cambios</button>
            <button v-if="dirty" type="button" class="btn btn-accent btn-sm btn-plain" :disabled="saveState === 'saving'" @click="save">
              <LoaderCircle v-if="saveState === 'saving'" :size="15" class="animate-spin" aria-hidden="true" />
              Guardar cambios
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
/* El panel aprovecha monitores anchos (tablas y formularios a varias columnas) */
.admin-shell { max-width: min(100%, 120rem); }
/* En pantallas angostas las pestañas se deslizan: el borde se desvanece para indicarlo */
@media (max-width: 767px) {
  .admin-tabs {
    margin-inline: calc(-1 * clamp(16px, 4vw, 44px));
    padding-inline: clamp(16px, 4vw, 44px);
    -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 16px, #000 calc(100% - 40px), transparent);
    mask-image: linear-gradient(90deg, transparent 0, #000 16px, #000 calc(100% - 40px), transparent);
  }
}
.adm-alert { border-radius: 12px; background: var(--c-coral-soft); color: var(--c-fg); padding: 12px 14px; font-size: 0.9rem; }
.savebar-enter-active { transition: transform 0.3s var(--ease-out); }
.savebar-leave-active { transition: transform 0.2s ease; }
.savebar-enter-from,
.savebar-leave-to { transform: translate3d(0, 100%, 0); }
</style>
