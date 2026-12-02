<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { LoaderCircle } from '@lucide/vue'
import { FULFILLMENT_LABEL, storeApi, StoreApiError, type AdminOrder, type FulfillmentStatus } from '@/services/storeApi'

/** Seguimiento de un pedido: estado, paquetería, guía, enlace, nota y aviso por correo. */
const props = defineProps<{ order: AdminOrder; token: string }>()
const emit = defineEmits<{ saved: [order: AdminOrder]; unauthorized: [message: string] }>()

const STATUSES = Object.keys(FULFILLMENT_LABEL) as FulfillmentStatus[]
const uid = computed(() => `ff-${props.order.id.replace(/\W+/g, '')}`)

const form = reactive({
  status: 'recibido' as FulfillmentStatus,
  carrier: '',
  trackingNumber: '',
  trackingUrl: '',
  note: '',
  notify: true,
})
function reset() {
  const f = props.order.fulfillment
  form.status = ((f?.status as FulfillmentStatus) || 'recibido')
  form.carrier = f?.carrier || ''
  form.trackingNumber = f?.trackingNumber || ''
  form.trackingUrl = f?.trackingUrl || ''
  form.note = f?.note || ''
  form.notify = true
}
watch(() => props.order, reset, { immediate: true })

const statusChanged = computed(() => form.status !== (props.order.fulfillment?.status || ''))
const urlError = computed(() => (form.trackingUrl.trim() && !/^https:\/\//.test(form.trackingUrl.trim()) ? 'El enlace debe empezar con https://' : ''))
const busy = ref(false)
const error = ref('')
const ok = ref('')

const history = computed(() => [...(props.order.fulfillment?.history ?? [])].reverse())
const fmt = (iso: string) => new Date(iso).toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

async function save() {
  error.value = ''
  ok.value = ''
  if (urlError.value) return void (error.value = urlError.value)
  busy.value = true
  try {
    const order = await storeApi.updateFulfillment(props.token, props.order.id, {
      status: form.status,
      carrier: form.carrier.trim(),
      trackingNumber: form.trackingNumber.trim(),
      trackingUrl: form.trackingUrl.trim(),
      note: form.note.trim(),
      notify: form.notify,
    })
    ok.value = statusChanged.value && form.notify ? 'Guardado. Si el correo está configurado, le avisamos al cliente.' : 'Guardado.'
    emit('saved', order)
  } catch (e) {
    const err = e as StoreApiError
    if (err.status === 401) emit('unauthorized', err.message)
    else error.value = err.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="rounded-[14px] border border-line-2 bg-surface p-4 sm:p-5" novalidate @submit.prevent="save">
    <p class="font-medium text-fg">Seguimiento para el cliente</p>
    <p class="mt-1 text-xs text-fg-3">Lo que elijas aquí lo ve el cliente en la página de su pedido y en «Mis pedidos».</p>

    <div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label :for="`${uid}-status`" class="field-label">Estado</label>
        <select :id="`${uid}-status`" v-model="form.status" class="field">
          <option v-for="s in STATUSES" :key="s" :value="s">{{ FULFILLMENT_LABEL[s] }}</option>
        </select>
      </div>
      <div>
        <label :for="`${uid}-carrier`" class="field-label">Paquetería</label>
        <input :id="`${uid}-carrier`" v-model="form.carrier" class="field" maxlength="60" placeholder="Estafeta, DHL, FedEx…" />
      </div>
      <div>
        <label :for="`${uid}-guide`" class="field-label">Número de guía</label>
        <input :id="`${uid}-guide`" v-model="form.trackingNumber" class="field mono" maxlength="80" autocomplete="off" spellcheck="false" />
      </div>
      <div>
        <label :for="`${uid}-url`" class="field-label">Enlace de rastreo</label>
        <input
          :id="`${uid}-url`"
          v-model="form.trackingUrl"
          type="url"
          inputmode="url"
          class="field"
          maxlength="300"
          placeholder="https://…"
          :aria-invalid="!!urlError || undefined"
          :aria-describedby="urlError ? `${uid}-url-err` : undefined"
        />
        <p v-if="urlError" :id="`${uid}-url-err`" class="mt-1.5 text-xs text-fg">{{ urlError }}</p>
      </div>
      <div class="sm:col-span-2 lg:col-span-4">
        <label :for="`${uid}-note`" class="field-label">Nota para el cliente <span class="font-normal text-fg-3">(opcional)</span></label>
        <input :id="`${uid}-note`" v-model="form.note" class="field" maxlength="300" placeholder="Ej. Te enviamos la propuesta de diseño por WhatsApp." />
      </div>
    </div>

    <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
      <label class="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-fg-2">
        <input v-model="form.notify" type="checkbox" class="h-[18px] w-[18px] accent-[var(--c-accent)]" />
        Avisar al cliente por correo
        <span v-if="!statusChanged" class="text-xs text-fg-3">(sólo si cambia el estado)</span>
      </label>
      <button type="submit" class="btn btn-ink btn-sm btn-plain" :disabled="busy">
        <LoaderCircle v-if="busy" :size="15" class="animate-spin" aria-hidden="true" />
        Guardar seguimiento
      </button>
    </div>
    <p class="mt-2 text-sm" :class="error ? 'text-fg' : 'text-fg-2'" aria-live="polite">{{ error || ok }}</p>

    <div v-if="history.length" class="mt-3 border-t border-line pt-3">
      <p class="text-xs font-medium text-fg-3">Historial</p>
      <ul class="mt-1.5 space-y-1 text-sm text-fg-2">
        <li v-for="(h, i) in history" :key="i" class="flex flex-wrap gap-x-3">
          <span class="tabular text-fg-3">{{ fmt(h.at) }}</span>
          <span>{{ FULFILLMENT_LABEL[h.status as FulfillmentStatus] ?? h.status }}</span>
          <span v-if="h.note" class="text-fg-3">· {{ h.note }}</span>
        </li>
      </ul>
    </div>
  </form>
</template>
