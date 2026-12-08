<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Hash, LoaderCircle, Mail, PackageSearch } from '@lucide/vue'
import AuthStage from '@/components/account/AuthStage.vue'
import FloatInput from '@/components/account/FloatInput.vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { buildWhatsAppUrl } from '@/config/contact'
import { storeApi } from '@/services/storeApi'
import { useAccountStore } from '@/stores/account'

/**
 * Rastreo sin cuenta: número de pedido + correo con el que se compró.
 * Si coinciden, abre la página del pedido (seguimiento y ticket).
 */
const router = useRouter()
const account = useAccountStore()

const form = reactive({ orderId: '', email: '' })
const attempted = ref(false)
const busy = ref(false)
const serverError = ref('')

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const errors = computed(() => {
  const e: Record<string, string> = {}
  if (form.orderId.trim().length < 6) e.id = 'Escribe tu número de pedido, por ejemplo DST-M1ABC2-9F3A.'
  if (!EMAIL_RE.test(form.email.trim())) e.email = 'Escribe el correo con el que hiciste la compra.'
  return e
})
const touched = reactive<Record<string, boolean>>({})
const show = (k: string) => (attempted.value || touched[k]) && !!errors.value[k]

const waHelp = computed(() =>
  buildWhatsAppUrl(`Hola, quiero saber cómo va mi pedido${form.orderId.trim() ? ` ${form.orderId.trim().toUpperCase()}` : ''} de la tienda DASTI.`),
)

async function submit() {
  attempted.value = true
  serverError.value = ''
  if (Object.keys(errors.value).length) {
    await nextTick()
    document.getElementById(errors.value.id ? 'trk-id' : 'trk-email')?.focus()
    return
  }
  busy.value = true
  try {
    const r = await storeApi.track(form.orderId.trim().toUpperCase(), form.email.trim())
    await router.push({ path: `/tienda/pedido/${r.order.id}`, query: { k: r.key } })
  } catch (e) {
    serverError.value = (e as Error).message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="pt-16">
    <AuthStage
      photo="nfcRedes"
      aside-title="Tu pedido, paso a paso."
      :aside-points="['Ve en qué etapa va: diseño, producción, envío o entrega.', 'Si sale por paquetería, aquí aparece la guía para rastrearla.', 'Consulta tu ticket cuando lo necesites.']"
    >
      <div class="text-center">
        <span class="badge" aria-hidden="true"><PackageSearch :size="24" :stroke-width="1.7" /></span>
        <h1 class="mt-5 text-[1.85rem] font-semibold leading-tight tracking-[-0.03em] text-fg sm:text-[2.1rem]">Rastrea tu pedido</h1>
        <p class="mx-auto mt-2 max-w-[34ch] text-[0.97rem] leading-relaxed text-fg-2">Tu número de pedido y el correo con el que compraste. No necesitas cuenta.</p>
      </div>

      <form class="stagger mt-7 space-y-4" novalidate @submit.prevent="submit">
        <div>
          <FloatInput
            id="trk-id"
            v-model="form.orderId"
            label="Número de pedido"
            :icon="Hash"
            autocomplete="off"
            :maxlength="40"
            mono
            uppercase
            :invalid="show('id')"
            :describedby="show('id') ? 'trk-id-err' : 'trk-id-hint'"
            @blur="form.orderId.trim() && (touched.id = true)"
          />
          <p v-if="show('id')" id="trk-id-err" class="field-err">{{ errors.id }}</p>
          <p v-else id="trk-id-hint" class="mt-1.5 pl-1 text-xs text-fg-3">Viene en tu ticket y en el correo de confirmación.</p>
        </div>
        <div>
          <FloatInput
            id="trk-email"
            v-model="form.email"
            label="Correo de la compra"
            :icon="Mail"
            type="email"
            autocomplete="email"
            inputmode="email"
            :invalid="show('email')"
            :describedby="show('email') ? 'trk-email-err' : undefined"
            @blur="form.email.trim() && (touched.email = true)"
          />
          <p v-if="show('email')" id="trk-email-err" class="field-err">{{ errors.email }}</p>
        </div>
        <div aria-live="polite">
          <div v-if="serverError" class="form-alert" role="alert">
            <p class="font-medium">{{ serverError }}</p>
            <p class="mt-1 text-fg-2">Revisa que el número esté completo y que sea el mismo correo que usaste al pagar. Si no lo encuentras, escríbenos y lo buscamos.</p>
            <a :href="waHelp" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-plain btn-sm mt-3"><WhatsAppIcon :size="15" /> Preguntar por WhatsApp</a>
          </div>
        </div>
        <button type="submit" class="btn btn-accent btn-plain cta w-full" :disabled="busy" :aria-busy="busy">
          <LoaderCircle v-if="busy" :size="17" class="animate-spin" aria-hidden="true" />
          {{ busy ? 'Buscando…' : 'Ver mi pedido' }}
        </button>
      </form>

      <template #below>
        <p class="below">
          <template v-if="account.loggedIn">
            También puedes ver todos tus pedidos en <RouterLink to="/cuenta/pedidos" class="font-medium text-fg underline-offset-4 hover:underline">Mis pedidos</RouterLink>.
          </template>
          <template v-else>
            ¿Tienes cuenta? <RouterLink :to="{ path: '/cuenta', query: { volver: '/cuenta/pedidos' } }" class="font-medium text-fg underline-offset-4 hover:underline">Inicia sesión</RouterLink> para ver todos tus pedidos.
          </template>
        </p>
      </template>
    </AuthStage>
  </div>
</template>

<style scoped>
.badge {
  display: inline-grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 18px;
  background: var(--c-accent-soft);
  color: var(--c-accent);
  animation: pop 0.6s var(--ease-out) 0.15s both;
}
@keyframes pop { from { transform: scale(0.6) rotate(-12deg); opacity: 0; } }
.cta { min-height: 52px; font-size: 1rem; margin-top: 8px; }
.field-err { margin-top: 6px; padding-left: 4px; font-size: 0.875rem; color: color-mix(in srgb, var(--c-coral) 62%, var(--c-fg)); }
.form-alert { border-radius: 12px; background: var(--c-coral-soft); color: var(--c-fg); padding: 12px 14px; font-size: 0.9rem; }
.below { margin-top: 20px; text-align: center; font-size: 0.9rem; color: var(--c-fg-2); }
.stagger > * { animation: rise 0.55s var(--ease-out) both; }
.stagger > *:nth-child(1) { animation-delay: 0.2s; }
.stagger > *:nth-child(2) { animation-delay: 0.27s; }
.stagger > *:nth-child(3) { animation-delay: 0.34s; }
.stagger > *:nth-child(n + 4) { animation-delay: 0.41s; }
@keyframes rise { from { opacity: 0; transform: translate3d(0, 10px, 0); } }
@media (prefers-reduced-motion: reduce) {
  .badge, .stagger > * { animation: none; }
}
</style>
