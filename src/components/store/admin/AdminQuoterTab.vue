<script setup lang="ts">
import { computed } from 'vue'
import { ExternalLink, Plus, RotateCcw, Trash2 } from '@lucide/vue'
import AdminNumber from '@/components/store/admin/AdminNumber.vue'
import { price, type AdminStoreConfig, type QuoterPriceEntry, type QuoterServicePrices } from '@/services/storeApi'
import { servicesDef, DEFAULT_VOLUME_DISCOUNTS, discountRanges, type ServiceDef } from '@/data/quoter'

/*
 * Precios del cotizador de servicios (/cotizador).
 * Nombres, opciones e iconos vienen de src/data/quoter.ts; aquí sólo se editan
 * los precios, mensualidades, la nota de cada servicio y los descuentos por volumen.
 * El panel edita la copia de trabajo (draft) que recibe; el padre guarda.
 */
const props = defineProps<{ config: AdminStoreConfig }>()

const NOTE_MAX = 400
const MAX_STEPS = 10

const quoter = computed(() => props.config.quoter)

const prices = (svcId: string): QuoterServicePrices | undefined => quoter.value?.services.find((s) => s.id === svcId)
const entry = (svcId: string, kind: 'tiers' | 'monthly', id: string): QuoterPriceEntry | undefined =>
  prices(svcId)?.[kind].find((e) => e.id === id)

const suggested = (n: number, current: number | undefined) =>
  current !== undefined && Number(current) !== n ? `Sugerido: ${price(n)}` : undefined

function isDefault(svc: ServiceDef): boolean {
  const p = prices(svc.id)
  if (!p) return true
  const tiersOk = svc.tiers.every((t) => t.custom || Number(entry(svc.id, 'tiers', t.id)?.price ?? t.price) === t.price)
  const monthlyOk = (svc.mandatoryMonthly ?? []).every((m) => Number(entry(svc.id, 'monthly', m.id)?.price ?? m.price) === m.price)
  return tiersOk && monthlyOk && p.note.trim() === (svc.note ?? '')
}

function resetService(svc: ServiceDef) {
  const p = prices(svc.id)
  if (!p) return
  for (const t of svc.tiers) {
    const e = entry(svc.id, 'tiers', t.id)
    if (e && !t.custom) e.price = t.price
  }
  for (const m of svc.mandatoryMonthly ?? []) {
    const e = entry(svc.id, 'monthly', m.id)
    if (e) e.price = m.price
  }
  p.note = svc.note ?? ''
}

/* ── Descuento por volumen ─────────────────────────────────────────── */
const steps = computed(() => quoter.value?.volumeDiscounts ?? [])
const preview = computed(() => discountRanges(steps.value.map((s) => ({ minQty: Number(s.minQty) || 0, percent: Number(s.percent) || 0 }))))
const duplicateQty = computed(() => {
  const qs = steps.value.map((s) => Number(s.minQty))
  return qs.some((q, i) => qs.indexOf(q) !== i)
})
const tooHigh = computed(() => steps.value.some((s) => Number(s.percent) > 50 || Number(s.percent) < 0))
const discountsAreDefault = computed(
  () =>
    steps.value.length === DEFAULT_VOLUME_DISCOUNTS.length &&
    steps.value.every((s, i) => Number(s.minQty) === DEFAULT_VOLUME_DISCOUNTS[i]!.minQty && Number(s.percent) === DEFAULT_VOLUME_DISCOUNTS[i]!.percent),
)

function addStep() {
  if (!quoter.value || steps.value.length >= MAX_STEPS) return
  const last = [...steps.value].sort((a, b) => a.minQty - b.minQty).at(-1)
  quoter.value.volumeDiscounts.push({ minQty: (last?.minQty ?? 0) + 10, percent: Math.min(50, (last?.percent ?? 0) + 5) })
}
function resetDiscounts() {
  if (quoter.value) quoter.value.volumeDiscounts = DEFAULT_VOLUME_DISCOUNTS.map((d) => ({ ...d }))
}

const rangeText = (r: { range: string; disc: number }) => {
  const n = r.range.endsWith('+') ? `${r.range.slice(0, -1)} o más equipos` : r.range.includes('-') ? `De ${r.range.replace('-', ' a ')} equipos` : `${r.range} ${r.range === '1' ? 'equipo' : 'equipos'}`
  return `${n}: ${r.disc > 0 ? `${r.disc} % de descuento` : 'sin descuento'}`
}
</script>

<template>
  <div v-if="!quoter" class="panel p-6" role="alert">
    <p class="font-medium text-fg">Esta versión del servidor todavía no guarda los precios del cotizador.</p>
    <p class="mt-1 text-sm text-fg-2">Actualiza el servidor de la tienda y vuelve a entrar. Mientras tanto, el cotizador muestra los precios sugeridos.</p>
  </div>

  <div v-else class="space-y-6">
    <!-- Introducción -->
    <section class="panel p-5 sm:p-6" aria-labelledby="adm-q-intro">
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="adm-q-intro" class="font-semibold text-fg">Precios del cotizador</h2>
          <p class="mt-1 max-w-[64ch] text-sm text-fg-3">
            Son los precios de referencia que ve el cliente al armar su cotización. Escribe montos en pesos, sin centavos.
            Las opciones «por alcance» no tienen precio fijo: se cotizan aparte.
          </p>
        </div>
        <a href="/cotizador" target="_blank" rel="noopener" class="btn btn-line btn-sm btn-plain">
          <ExternalLink :size="15" aria-hidden="true" /> Ver cotizador
        </a>
      </div>
      <nav class="mt-4 flex flex-wrap gap-2" aria-label="Ir a un servicio">
        <a v-for="svc in servicesDef" :key="svc.id" :href="`#adm-q-${svc.id}`" class="chip !py-1 hover:text-fg">{{ svc.name }}</a>
        <a href="#adm-q-volume" class="chip !py-1 hover:text-fg">Descuento por volumen</a>
      </nav>
    </section>

    <!-- Servicios -->
    <section
      v-for="svc in servicesDef"
      :id="`adm-q-${svc.id}`"
      :key="svc.id"
      class="panel scroll-mt-28 p-5 sm:p-6"
      :aria-labelledby="`adm-q-${svc.id}-title`"
    >
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3">
          <span
            class="grid h-10 w-10 shrink-0 place-items-center rounded-[10px]"
            :style="{ background: `color-mix(in srgb, ${svc.color} 16%, transparent)`, color: svc.color }"
            aria-hidden="true"
          >
            <component :is="svc.icon" :size="18" />
          </span>
          <div class="min-w-0">
            <h2 :id="`adm-q-${svc.id}-title`" class="font-semibold text-fg">{{ svc.name }}</h2>
            <p class="text-xs text-fg-3">{{ svc.category }}</p>
          </div>
        </div>
        <button
          type="button"
          class="btn btn-line btn-sm btn-plain"
          :disabled="isDefault(svc)"
          :aria-label="`Restablecer precios sugeridos de ${svc.name}`"
          @click="resetService(svc)"
        >
          <RotateCcw :size="15" aria-hidden="true" /> Restablecer precios sugeridos
        </button>
      </div>

      <!-- Opciones -->
      <h3 class="mt-5 text-sm font-medium text-fg-2">Opciones de pago único</h3>
      <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <template v-for="t in svc.tiers" :key="t.id">
          <div v-if="t.custom" class="rounded-[12px] border border-dashed border-line-2 p-3">
            <p class="text-sm font-medium text-fg">{{ t.name }}</p>
            <p class="mt-1 text-xs leading-relaxed text-fg-3">Por alcance: no tiene precio fijo, el cliente lo ve como «A cotizar».</p>
          </div>
          <AdminNumber
            v-else-if="entry(svc.id, 'tiers', t.id)"
            :id="`adm-q-${svc.id}-${t.id}`"
            v-model="entry(svc.id, 'tiers', t.id)!.price"
            :label="t.name"
            prefix="$"
            step="1"
            :min="0"
            :max="5000000"
            :hint="suggested(t.price, entry(svc.id, 'tiers', t.id)!.price) ?? t.note"
          />
          <div v-else class="rounded-[12px] border border-line p-3">
            <p class="text-sm font-medium text-fg">{{ t.name }}</p>
            <p class="mt-1 text-xs text-fg-3">{{ price(t.price) }} · Precio sugerido (el servidor aún no guarda esta opción).</p>
          </div>
        </template>
      </div>

      <!-- Mensualidades -->
      <template v-if="svc.mandatoryMonthly?.length">
        <h3 class="mt-6 text-sm font-medium text-fg-2">Mensualidad obligatoria</h3>
        <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <template v-for="m in svc.mandatoryMonthly" :key="m.id">
            <AdminNumber
              v-if="entry(svc.id, 'monthly', m.id)"
              :id="`adm-q-${svc.id}-m-${m.id}`"
              v-model="entry(svc.id, 'monthly', m.id)!.price"
              :label="m.name"
              prefix="$"
              suffix="/mes"
              step="1"
              :min="0"
              :max="5000000"
              :hint="suggested(m.price, entry(svc.id, 'monthly', m.id)!.price)"
            />
            <div v-else class="rounded-[12px] border border-line p-3">
              <p class="text-sm font-medium text-fg">{{ m.name }}</p>
              <p class="mt-1 text-xs text-fg-3">{{ price(m.price) }}/mes · Precio sugerido.</p>
            </div>
          </template>
        </div>
      </template>

      <!-- Nota -->
      <div v-if="prices(svc.id)" class="mt-6">
        <label :for="`adm-q-${svc.id}-note`" class="field-label">Nota para el cliente</label>
        <textarea
          :id="`adm-q-${svc.id}-note`"
          v-model="prices(svc.id)!.note"
          class="field resize-y"
          rows="2"
          :maxlength="NOTE_MAX"
          placeholder="Opcional. Ej. condiciones, costos adicionales o tiempos de entrega."
          :aria-describedby="`adm-q-${svc.id}-note-hint`"
        />
        <p :id="`adm-q-${svc.id}-note-hint`" class="mt-1.5 text-xs text-fg-3">
          Aparece debajo del servicio en el cotizador. Déjala vacía para no mostrar nada.
          <span class="tabular">{{ prices(svc.id)!.note.length }}/{{ NOTE_MAX }}</span>
        </p>
      </div>
    </section>

    <!-- Descuento por volumen -->
    <section id="adm-q-volume" class="panel scroll-mt-28 p-5 sm:p-6" aria-labelledby="adm-q-volume-title">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="adm-q-volume-title" class="font-semibold text-fg">Descuento por volumen</h2>
          <p class="mt-1 max-w-[64ch] text-sm text-fg-3">
            Se aplica a «Equipos de cómputo» según cuántos equipos pida el cliente. Cada escalón empieza en la cantidad indicada
            y llega hasta antes del siguiente. Máximo 50 %.
          </p>
        </div>
        <button type="button" class="btn btn-line btn-sm btn-plain" :disabled="discountsAreDefault" @click="resetDiscounts">
          <RotateCcw :size="15" aria-hidden="true" /> Restablecer descuentos sugeridos
        </button>
      </div>

      <div class="mt-5 space-y-3">
        <div
          v-for="(d, i) in quoter.volumeDiscounts"
          :key="i"
          class="grid grid-cols-2 gap-3 rounded-[12px] border border-line p-3 sm:grid-cols-[160px_160px_auto] sm:items-end"
        >
          <AdminNumber :id="`adm-q-vol-${i}-qty`" v-model="d.minQty" label="Desde" suffix="equipos" step="1" :min="1" :max="9999" />
          <AdminNumber :id="`adm-q-vol-${i}-pct`" v-model="d.percent" label="Descuento" suffix="%" step="1" :min="0" :max="50" />
          <button
            type="button"
            class="col-span-2 inline-flex h-11 items-center justify-center gap-2 self-end rounded-[10px] border border-line-2 px-3 text-sm text-fg-3 hover:text-fg sm:col-span-1 sm:h-[50px] sm:w-11 sm:justify-self-start sm:px-0"
            :aria-label="`Quitar escalón desde ${d.minQty} equipos`"
            @click="quoter.volumeDiscounts.splice(i, 1)"
          >
            <Trash2 :size="15" aria-hidden="true" /><span class="sm:hidden">Quitar escalón</span>
          </button>
        </div>
      </div>
      <button
        v-if="quoter.volumeDiscounts.length < MAX_STEPS"
        type="button"
        class="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-fg-2 hover:text-fg"
        @click="addStep"
      >
        <Plus :size="15" aria-hidden="true" /> Agregar escalón
      </button>

      <p v-if="duplicateQty" class="mt-3 text-sm text-fg" role="alert">Dos escalones empiezan en la misma cantidad de equipos. Cambia uno antes de guardar.</p>
      <p v-if="tooHigh" class="mt-3 text-sm text-fg" role="alert">El descuento debe quedar entre 0 % y 50 %.</p>

      <div class="mt-5 rounded-[12px] bg-paper p-4">
        <p class="text-xs font-medium text-fg-2">Así lo verá el cliente</p>
        <ul v-if="preview.length" class="mt-2 space-y-1 text-sm text-fg-2">
          <li v-for="r in preview" :key="r.range" class="tabular">{{ rangeText(r) }}</li>
        </ul>
        <p v-else class="mt-2 text-sm text-fg-2">Sin descuento por volumen.</p>
        <p v-if="preview.length && preview[0]!.minQty > 1" class="mt-2 text-xs text-fg-3">Con menos de {{ preview[0]!.minQty }} equipos no hay descuento.</p>
      </div>
    </section>
  </div>
</template>
