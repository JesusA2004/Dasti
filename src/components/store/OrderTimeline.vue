<script setup lang="ts">
import { computed } from 'vue'
import { ArrowUpRight, Check, CircleX } from '@lucide/vue'
import { FULFILLMENT_LABEL, type Fulfillment, type FulfillmentStatus, type ShippingMethod } from '@/services/storeApi'

/**
 * Seguimiento del pedido en lenguaje sencillo:
 * Pedido recibido → Preparando tu diseño → En producción → Listo para entrega / En camino → Entregado.
 * Sin fulfillment (pago recién confirmado) se muestra como «Pedido recibido».
 */
const props = defineProps<{
  fulfillment: Fulfillment | null | undefined
  method: ShippingMethod | undefined
  /** Fecha de respaldo para «Pedido recibido» (pago aprobado) */
  receivedAt?: string | null
  headingId?: string
}>()

type Step = { id: FulfillmentStatus; title: string; text: string }

const status = computed<string>(() => props.fulfillment?.status || 'recibido')
const cancelled = computed(() => status.value === 'cancelado')
const history = computed(() => props.fulfillment?.history ?? [])
const reached = (id: string) => status.value === id || history.value.some((h) => h.status === id)

const steps = computed<Step[]>(() => {
  const m = props.method
  const out: Step[] = [
    { id: 'recibido', title: FULFILLMENT_LABEL.recibido, text: 'Confirmamos tu pago y registramos tu pedido.' },
    { id: 'diseno', title: FULFILLMENT_LABEL.diseno, text: 'Armamos el diseño de tus tarjetas. Si es a la medida, te lo enviamos para que lo apruebes.' },
    { id: 'produccion', title: FULFILLMENT_LABEL.produccion, text: 'Imprimimos y programamos tus tarjetas, y revisamos que cada una funcione.' },
  ]
  const ready: Step = {
    id: 'listo',
    title: FULFILLMENT_LABEL.listo,
    text: m === 'pickup' ? 'Tu pedido está listo. Te escribimos para acordar cuándo pasas por él.' : 'Tu pedido está listo. Te escribimos para acordar la entrega.',
  }
  const shipped: Step = {
    id: 'enviado',
    title: FULFILLMENT_LABEL.enviado,
    text: m === 'national' ? 'Tu pedido va con la paquetería. Abajo tienes la guía para rastrearlo.' : 'Tu pedido va en camino a la dirección que nos diste.',
  }
  // Recoger: «Listo»; paquetería: «En camino»; domicilio: lo que realmente pasó (por defecto «En camino»)
  if (m === 'pickup') {
    out.push(ready)
    if (reached('enviado')) out.push(shipped)
  } else if (m === 'national') {
    if (reached('listo')) out.push(ready)
    out.push(shipped)
  } else {
    if (reached('listo')) out.push(ready)
    if (reached('enviado') || !reached('listo')) out.push(shipped)
  }
  out.push({ id: 'entregado', title: FULFILLMENT_LABEL.entregado, text: '¡Listo! Gracias por tu compra. Si algo no quedó como esperabas, escríbenos.' })
  return out
})

const currentIndex = computed(() => {
  const i = steps.value.findIndex((s) => s.id === status.value)
  return i < 0 ? 0 : i
})
const isDone = computed(() => status.value === 'entregado')

/** Última fecha registrada para cada paso. */
function dateFor(id: string): string {
  const h = [...history.value].reverse().find((x) => x.status === id)
  const iso = h?.at || (id === 'recibido' ? props.receivedAt : null)
  return iso ? new Date(iso).toLocaleString('es-MX', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : ''
}
function noteFor(id: string): string {
  return [...history.value].reverse().find((x) => x.status === id)?.note || ''
}

const f = computed(() => props.fulfillment)
const hasShipping = computed(() => !!(f.value?.carrier || f.value?.trackingNumber || f.value?.trackingUrl))
const safeTrackingUrl = computed(() => (f.value?.trackingUrl && /^https:\/\//.test(f.value.trackingUrl) ? f.value.trackingUrl : ''))
</script>

<template>
  <div class="timeline">
    <div v-if="cancelled" class="flex gap-3 rounded-[14px] border border-line-2 bg-paper-2 p-5 text-sm leading-relaxed text-fg-2">
      <CircleX :size="20" class="mt-0.5 shrink-0 text-fg-3" aria-hidden="true" />
      <div>
        <p class="font-semibold text-fg">Este pedido se canceló</p>
        <p class="mt-1">{{ f?.note || 'Si tienes dudas sobre la cancelación o el reembolso, escríbenos y lo revisamos contigo.' }}</p>
        <p v-if="dateFor('cancelado')" class="mt-1 text-fg-3">{{ dateFor('cancelado') }}</p>
      </div>
    </div>

    <template v-else>
      <ol class="steps" :aria-labelledby="headingId">
        <li
          v-for="(s, i) in steps"
          :key="s.id"
          class="step"
          :class="{ 'is-done': i < currentIndex || (isDone && i === currentIndex), 'is-current': i === currentIndex && !isDone, 'is-next': i > currentIndex }"
          :aria-current="i === currentIndex ? 'step' : undefined"
          :style="{ '--i': i }"
        >
          <span class="step__mark" aria-hidden="true">
            <Check v-if="i < currentIndex || isDone" :size="14" :stroke-width="2.6" />
            <span v-else class="mono tabular">{{ i + 1 }}</span>
          </span>
          <div class="step__body">
            <p class="step__title">
              {{ s.title }}
              <span v-if="i === currentIndex && !isDone" class="sr-only">(paso actual)</span>
              <span v-else-if="i < currentIndex || isDone" class="sr-only">(completado)</span>
            </p>
            <p v-if="i <= currentIndex && dateFor(s.id)" class="mt-0.5 text-xs text-fg-3">{{ dateFor(s.id) }}</p>
            <p v-if="i === currentIndex" class="mt-1.5 text-sm leading-relaxed text-fg-2">{{ s.text }}</p>
            <p v-if="i <= currentIndex && noteFor(s.id)" class="mt-1.5 text-sm leading-relaxed text-fg">
              <span class="text-fg-3">Nota de DASTI:</span> {{ noteFor(s.id) }}
            </p>

            <!-- Datos de envío en el paso «En camino» -->
            <div
              v-if="s.id === 'enviado' && i <= currentIndex && hasShipping"
              class="mt-3 rounded-[12px] border border-line-2 bg-surface p-4 text-sm"
            >
              <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
                <template v-if="f?.carrier">
                  <dt class="text-fg-3">Paquetería</dt>
                  <dd class="text-fg">{{ f.carrier }}</dd>
                </template>
                <template v-if="f?.trackingNumber">
                  <dt class="text-fg-3">Número de guía</dt>
                  <dd class="mono break-all text-fg">{{ f.trackingNumber }}</dd>
                </template>
              </dl>
              <a
                v-if="safeTrackingUrl"
                :href="safeTrackingUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-line btn-sm btn-plain mt-3"
              >
                Rastrear en la paquetería <ArrowUpRight :size="14" aria-hidden="true" />
                <span class="sr-only">(se abre en otra pestaña)</span>
              </a>
            </div>
          </div>
        </li>
      </ol>
      <p v-if="f?.note && !noteFor(status)" class="mt-4 text-sm text-fg-2"><span class="text-fg-3">Nota de DASTI:</span> {{ f.note }}</p>
    </template>
  </div>
</template>

<style scoped>
.steps { position: relative; }
.step {
  position: relative;
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr);
  gap: 14px;
  padding-bottom: 22px;
}
.step:last-child { padding-bottom: 0; }
/* Línea que une los pasos */
.step::before {
  content: '';
  position: absolute;
  left: 13.5px;
  top: 30px;
  bottom: 2px;
  width: 1.5px;
  background: var(--c-line-2);
}
.step:last-child::before { display: none; }
.step.is-done::before {
  background: var(--c-accent);
  transform-origin: top;
  animation: line-draw 0.5s var(--ease-out) both;
  animation-delay: calc(0.2s + var(--i) * 0.16s);
}
@keyframes line-draw { from { transform: scaleY(0); } }
.is-done .step__mark { animation: mark-pop 0.35s var(--ease-out) both; animation-delay: calc(0.1s + var(--i) * 0.16s); }
@keyframes mark-pop { from { transform: scale(0.5); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .step.is-done::before, .is-done .step__mark { animation: none; }
}

.step__mark {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  border: 1.5px solid var(--c-line-2);
  background: var(--c-surface);
  color: var(--c-fg-3);
  font-size: 0.72rem;
}
.is-done .step__mark { border-color: var(--c-accent); background: var(--c-accent); color: #fff; }
.is-current .step__mark {
  border-color: var(--c-accent);
  color: var(--c-accent);
  box-shadow: 0 0 0 4px var(--c-accent-soft);
}
.step__body { padding-top: 3px; min-width: 0; }
.step__title { font-weight: 600; color: var(--c-fg); line-height: 1.35; }
.is-next .step__title { font-weight: 500; color: var(--c-fg-3); }
</style>
