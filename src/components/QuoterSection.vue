<script setup lang="ts">
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { ArrowUpRight, Check, ChevronDown, Info, Minus, Plus, Tag } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { buildWhatsAppUrl } from '@/config/contact'
import { PAYMENT_PAGE_ROUTE, PAYMENT_SUMMARY } from '@/data/payments'
import type { ServiceDef } from '@/data/quoter'
import { useQuoterCatalog } from '@/composables/useQuoterCatalog'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { prefersReducedMotion, useGsap } from '@/composables/useGsap'

/*
 * Cotizador DASTI.
 * Catálogo: src/data/quoter.ts. Precios, notas y descuentos por volumen en vivo:
 * /admin/tienda → Cotizador (useQuoterCatalog; si el servidor no responde se usan
 * los precios sugeridos de src/data/quoter.ts).
 * La lógica de selección, cálculo y mensaje de WhatsApp se conserva
 * idéntica a la versión anterior; el rediseño sólo afecta la interfaz.
 */

interface Selection { tierIndex: number; quantity: number; monthlyOptionIndex: number }

const { services, discountFor: getEquipmentDiscount, discountScale } = useQuoterCatalog()
/** Escalón de la escala de descuentos que corresponde a `qty` equipos (-1 = ninguno). */
const activeDiscountStep = (qty: number) => discountScale.value.reduce((hit, step, i) => (qty >= step.minQty ? i : hit), -1)

const selections = ref<Record<string, Selection>>({})
const expandedId = ref<string | null>(null)

const isSelected = (id: string) => id in selections.value

const toggleService = (svc: ServiceDef) => {
  if (isSelected(svc.id)) {
    const { [svc.id]: _, ...rest } = selections.value
    selections.value = rest
    if (expandedId.value === svc.id) expandedId.value = null
  } else {
    selections.value = { ...selections.value, [svc.id]: { tierIndex: 0, quantity: 1, monthlyOptionIndex: 0 } }
    expandedId.value = svc.id
  }
}

const setTier = (id: string, idx: number) => {
  const s = selections.value[id]
  if (!s) return
  selections.value[id] = { ...s, tierIndex: idx }
}

const setMonthlyOption = (id: string, idx: number) => {
  const s = selections.value[id]
  if (!s) return
  selections.value[id] = { ...s, monthlyOptionIndex: idx }
}

const adjustQty = (id: string, delta: number) => {
  const s = selections.value[id]
  if (!s) return
  selections.value[id] = { ...s, quantity: Math.max(1, s.quantity + delta) }
}

const getDiscountLabel = (qty: number): string => {
  const d = getEquipmentDiscount(qty)
  return d > 0 ? `${(d * 100).toFixed(0)}% desc.` : ''
}

const getOneTimeTotal = (svc: ServiceDef): number => {
  const sel = selections.value[svc.id]
  if (!sel) return 0
  const tier = svc.tiers[sel.tierIndex]
  if (!tier || tier.custom) return 0
  let base = tier.price
  if (svc.hasQuantity) {
    const qty = sel.quantity
    base = base * qty * (1 - getEquipmentDiscount(qty))
  }
  return base
}

const getMonthlyAmount = (svc: ServiceDef): number => {
  const sel = selections.value[svc.id]
  if (!sel || !svc.mandatoryMonthly) return 0
  return svc.mandatoryMonthly[sel.monthlyOptionIndex ?? 0].price
}

const getLineTotal = (svc: ServiceDef): number => getOneTimeTotal(svc) + getMonthlyAmount(svc)

const oneTimeTotal = computed(() => services.value.reduce((sum, svc) => sum + getOneTimeTotal(svc), 0))
const monthlyTotal = computed(() => services.value.reduce((sum, svc) => sum + getMonthlyAmount(svc), 0))
const hasCustom = computed(() => services.value.some(svc => { const sel = selections.value[svc.id]; if (!sel) return false; return !!(svc.tiers[sel.tierIndex]?.custom) }))
const customServices = computed(() => services.value.filter(svc => { const sel = selections.value[svc.id]; if (!sel) return false; return !!(svc.tiers[sel.tierIndex]?.custom) }))
const oneTimeServices = computed(() => services.value.filter(svc => { const sel = selections.value[svc.id]; if (!sel) return false; return !(svc.tiers[sel.tierIndex]?.custom) && getOneTimeTotal(svc) > 0 }))
const monthlyServices = computed(() => services.value.filter(svc => { const sel = selections.value[svc.id]; if (!sel) return false; return !!svc.mandatoryMonthly }))
const selectedCount = computed(() => Object.keys(selections.value).length)

const formatMXN = (n: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0 }).format(n)

const buildWhatsAppMessage = () => {
  const lines: string[] = ['Hola, me interesa una cotización formal de DASTI:']

  const otItems = services.value.filter(svc => { const sel = selections.value[svc.id]; if (!sel) return false; return !(svc.tiers[sel.tierIndex]?.custom) && getOneTimeTotal(svc) > 0 })
  const moItems = services.value.filter(svc => { const sel = selections.value[svc.id]; if (!sel) return false; return !!svc.mandatoryMonthly })
  const cuItems = services.value.filter(svc => { const sel = selections.value[svc.id]; if (!sel) return false; return !!(svc.tiers[sel.tierIndex]?.custom) })

  if (otItems.length > 0) {
    lines.push('\n— PAGO ÚNICO —')
    otItems.forEach(svc => {
      const sel = selections.value[svc.id]
      const tier = svc.tiers[sel.tierIndex]
      const qty = svc.hasQuantity ? ` (x${sel.quantity})` : ''
      const discount = svc.hasQuantity ? getEquipmentDiscount(sel.quantity) : 0
      const discountStr = discount > 0 ? ` [${(discount * 100).toFixed(0)}% desc. volumen]` : ''
      lines.push(`• ${svc.name}: ${tier.name}${qty}${discountStr} → ${formatMXN(getOneTimeTotal(svc))} MXN`)
    })
    lines.push(`Subtotal pago único: ${formatMXN(oneTimeTotal.value)} MXN`)
  }

  if (moItems.length > 0) {
    lines.push('\n— MENSUALIDAD —')
    moItems.forEach(svc => {
      const sel = selections.value[svc.id]
      const opt = svc.mandatoryMonthly![sel.monthlyOptionIndex ?? 0]
      lines.push(`• ${svc.name}: ${opt.name} → ${formatMXN(opt.price)} MXN/mes`)
    })
    lines.push(`Subtotal mensual: ${formatMXN(monthlyTotal.value)} MXN/mes`)
  }

  if (cuItems.length > 0) {
    lines.push('\n— A COTIZAR —')
    cuItems.forEach(svc => {
      const sel = selections.value[svc.id]
      const tier = svc.tiers[sel.tierIndex]
      lines.push(`• ${svc.name}: ${tier.name} → requiere cotización formal`)
    })
    lines.push('(El precio de estos servicios depende del alcance y requerimientos específicos)')
  }

  lines.push('\n¿Pueden enviarme una propuesta formal?')
  return lines.join('\n')
}

const openWhatsApp = () => {
  window.open(buildWhatsAppUrl(buildWhatsAppMessage()), '_blank', 'noopener,noreferrer')
}

const categories = computed(() => {
  const cats: Record<string, ServiceDef[]> = {}
  services.value.forEach(svc => {
    if (!cats[svc.category]) cats[svc.category] = []
    cats[svc.category].push(svc)
  })
  return cats
})

/* ── Sólo interfaz (no afecta cálculo, precios ni mensaje) ── */
const guideSteps = [
  { n: '1', label: 'Elige servicios' },
  { n: '2', label: 'Ajusta opciones' },
  { n: '3', label: 'Revisa la inversión' },
  { n: '4', label: 'Envía por WhatsApp' },
]
const guideStep = computed(() => (selectedCount.value === 0 ? 0 : 2))

const minPrice = (svc: ServiceDef) => Math.min(...svc.tiers.filter(t => !t.custom).map(t => t.price))
const toggleExpanded = (id: string) => {
  expandedId.value = expandedId.value === id ? null : id
}
const scrollToSummary = () => {
  document.getElementById('resumen')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
const catSlug = (name: string) =>
  name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

/** Flechas dentro de un radiogroup: mueve el foco y activa la opción (patrón ARIA). */
const onRadioKey = (e: KeyboardEvent) => {
  const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End']
  if (!keys.includes(e.key)) return
  const group = (e.currentTarget as HTMLElement)
  const radios = Array.from(group.querySelectorAll<HTMLElement>('[role="radio"]'))
  const current = radios.indexOf(document.activeElement as HTMLElement)
  if (current < 0) return
  e.preventDefault()
  const last = radios.length - 1
  let next = current
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = current === last ? 0 : current + 1
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = current === 0 ? last : current - 1
  else if (e.key === 'Home') next = 0
  else next = last
  radios[next].focus()
  radios[next].click()
}

/* ── Movimiento (sólo presentación) ──
 * Los totales «cuentan» hasta su valor al cambiar. Es un número mostrado:
 * el cálculo y el mensaje de WhatsApp siguen usando oneTimeTotal/monthlyTotal.
 * Con movimiento reducido el valor cambia de golpe. */
const shownOnce = ref(0)
const shownMonthly = ref(0)
const rafs: Record<string, number> = {}
const tweenTo = (target: typeof shownOnce, to: number, key: string) => {
  cancelAnimationFrame(rafs[key] ?? 0)
  const from = target.value
  if (prefersReducedMotion() || from === to) {
    target.value = to
    return
  }
  const t0 = performance.now()
  const dur = 700
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / dur)
    const e = 1 - Math.pow(1 - k, 3)
    target.value = k >= 1 ? to : Math.round(from + (to - from) * e)
    if (k < 1) rafs[key] = requestAnimationFrame(step)
  }
  rafs[key] = requestAnimationFrame(step)
}
watch(oneTimeTotal, (v) => tweenTo(shownOnce, v, 'once'), { immediate: true })
watch(monthlyTotal, (v) => tweenTo(shownMonthly, v, 'monthly'), { immediate: true })
onBeforeUnmount(() => Object.values(rafs).forEach((id) => cancelAnimationFrame(id)))

const root = ref<HTMLElement>()
useGsap(root, ({ gsap, isDesktop }) => {
  const el = root.value!
  /* Foto del encabezado: se abre como cortina */
  const photo = el.querySelector('.q-hero-photo')
  if (photo) {
    gsap.fromTo(
      photo,
      { clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.out', delay: 0.25, clearProps: 'clipPath' },
    )
  }
  /* Cada categoría: su línea se dibuja y los renglones suben en cascada */
  el.querySelectorAll<HTMLElement>('.q-cat').forEach((cat) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: cat, start: 'top 88%' } })
    tl.fromTo(cat.querySelector('.q-cat-head'), { '--rule': 0 }, { '--rule': 1, duration: 1.1, ease: 'power3.inOut' })
    tl.from(cat.querySelectorAll('.q-card'), { y: 26, opacity: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.15)
  })
  if (!photo) return
  gsap.to(photo, {
    yPercent: isDesktop ? -10 : -5,
    ease: 'none',
    scrollTrigger: { trigger: el.querySelector('.q-hero'), start: 'top top', end: 'bottom top', scrub: true },
  })
})
</script>

<template>
  <section
    id="cotizador"
    ref="root"
    class="q-page pt-[96px]"
    :class="selectedCount > 0 ? 'pb-32 lg:pb-24' : 'pb-24'"
    aria-labelledby="quoter-title"
  >
    <!-- ─── Encabezado: tipografía grande y foto en su propia columna ─── -->
    <div class="q-hero shell pb-14 pt-6 sm:pt-10 lg:pb-24">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
        <div class="lg:col-span-7">
          <h1 id="quoter-title" class="q-title text-fg">
            <span class="line-mask"><span style="--d: 120ms">Cotizador aproximado</span></span>
            <span class="line-mask"><span style="--d: 220ms">de servicios TI.</span></span>
          </h1>
          <p class="lead animate-rise mt-7 max-w-2xl" style="--d: 360ms">
            Calcula una referencia aproximada. Para una propuesta formal, revisamos el alcance, condiciones técnicas,
            licencias, equipos, ubicación y tiempos de entrega.
          </p>

          <!-- Pasos -->
          <ol class="q-steps animate-rise mt-9 max-w-2xl" style="--d: 440ms" aria-label="Cómo usar el cotizador">
            <li
              v-for="(step, i) in guideSteps"
              :key="step.n"
              class="q-step"
              :class="i < guideStep ? 'is-done' : i === guideStep ? 'is-current' : ''"
              :aria-current="i === guideStep ? 'step' : undefined"
            >
              <span class="q-step-dot" aria-hidden="true">
                <Check v-if="i < guideStep" :size="13" :stroke-width="2.5" />
                <template v-else>{{ step.n }}</template>
              </span>
              <span class="q-step-label">{{ step.label }}</span>
            </li>
          </ol>
        </div>
        <div class="lg:col-span-5">
          <div class="q-hero-photo">
            <SitePhoto photo="oficinaLuz" ratio="4/3" :eager="true" sizes="(min-width: 1024px) 38vw, 100vw" />
          </div>
        </div>
      </div>
    </div>

    <div class="shell grid gap-10 lg:grid-cols-12 lg:gap-12">
      <!-- ─── Servicios por categoría ─── -->
      <div class="space-y-16 lg:col-span-8 lg:space-y-20">
        <section
          v-for="(svcs, catName) in categories"
          :key="catName"
          class="q-cat"
          :aria-labelledby="`qcat-${catSlug(String(catName))}`"
        >
          <div class="q-cat-head flex items-end justify-between gap-4 pb-4">
            <h2 :id="`qcat-${catSlug(String(catName))}`" class="q-cat-title text-fg">{{ catName }}</h2>
            <span class="shrink-0 pb-1 text-sm text-fg-3">{{ svcs.length }} {{ svcs.length === 1 ? 'servicio' : 'servicios' }}</span>
          </div>

          <div>
            <article
              v-for="svc in svcs"
              :id="`q-${svc.id}`"
              :key="svc.id"
              class="q-card"
              :class="isSelected(svc.id) ? 'is-on' : ''"
            >
              <!-- Fila principal -->
              <div class="flex items-stretch">
                <button
                  type="button"
                  class="q-row flex min-h-[72px] flex-1 items-center gap-4 py-4 pl-4 pr-3 text-left sm:py-5 sm:pr-5"
                  :aria-pressed="isSelected(svc.id)"
                  :aria-label="`${isSelected(svc.id) ? 'Quitar' : 'Agregar'} ${svc.name}`"
                  @click="toggleService(svc)"
                >
                  <span
                    class="grid h-6 w-6 shrink-0 place-items-center rounded-[6px] border-2 transition-all duration-300"
                    :class="isSelected(svc.id) ? 'border-fg bg-fg text-paper' : 'border-line-2 text-transparent'"
                    aria-hidden="true"
                  >
                    <Check :size="14" :stroke-width="3" />
                  </span>
                  <span
                    class="hidden h-10 w-8 shrink-0 place-items-center transition-colors duration-300 sm:grid"
                    :class="isSelected(svc.id) ? 'text-fg' : 'text-fg-3'"
                    aria-hidden="true"
                  >
                    <component :is="svc.icon" :size="18" />
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="q-name block text-fg">{{ svc.name }}</span>
                    <span v-if="isSelected(svc.id)" class="mt-0.5 block truncate text-xs text-fg-3">
                      {{ svc.tiers[selections[svc.id].tierIndex]?.name }}
                      <template v-if="svc.hasQuantity"> × {{ selections[svc.id].quantity }}</template>
                    </span>
                  </span>
                  <span class="shrink-0 text-right">
                    <template v-if="isSelected(svc.id) && !svc.tiers[selections[svc.id].tierIndex]?.custom">
                      <span class="tabular block text-sm font-semibold text-fg">{{ formatMXN(getOneTimeTotal(svc)) }}</span>
                      <span v-if="svc.mandatoryMonthly" class="tabular block text-xs text-accent">
                        + {{ formatMXN(getMonthlyAmount(svc)) }}/mes
                      </span>
                      <span
                        v-if="svc.hasQuantity && getEquipmentDiscount(selections[svc.id].quantity) > 0"
                        class="block text-xs font-medium text-accent"
                      >
                        {{ getDiscountLabel(selections[svc.id].quantity) }}
                      </span>
                    </template>
                    <span v-else-if="isSelected(svc.id)" class="q-pill">
                      A cotizar
                    </span>
                    <span v-else class="tabular text-sm text-fg-3">desde {{ formatMXN(minPrice(svc)) }}</span>
                  </span>
                </button>
                <button
                  v-if="isSelected(svc.id)"
                  type="button"
                  class="grid w-12 shrink-0 place-items-center border-l border-line text-fg-3 transition-colors hover:bg-paper hover:text-fg sm:w-14"
                  :aria-expanded="expandedId === svc.id"
                  :aria-controls="`opts-${svc.id}`"
                  :aria-label="`${expandedId === svc.id ? 'Ocultar' : 'Mostrar'} opciones de ${svc.name}`"
                  @click="toggleExpanded(svc.id)"
                >
                  <ChevronDown :size="18" class="transition-transform duration-300" :class="expandedId === svc.id ? 'rotate-180' : ''" />
                </button>
              </div>

              <!-- Nota (no seleccionado) -->
              <p v-if="svc.note && !isSelected(svc.id)" class="-mt-2 max-w-[60ch] px-4 pb-5 text-[0.82rem] leading-relaxed text-fg-3 sm:pl-[6rem] sm:pr-5">
                {{ svc.note }}
              </p>

              <!-- Opciones -->
              <div
                v-if="isSelected(svc.id)"
                :id="`opts-${svc.id}`"
                class="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                :style="{ gridTemplateRows: expandedId === svc.id ? '1fr' : '0fr' }"
                :inert="expandedId !== svc.id || undefined"
              >
                <div class="min-h-0 overflow-hidden">
                  <div class="q-opts px-4 pb-7 pt-2 sm:pl-[6rem] sm:pr-5">
                    <div v-if="svc.note" class="q-note mb-6">
                      <Info :size="15" class="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                      <p class="text-xs leading-relaxed text-fg-2">{{ svc.note }}</p>
                    </div>

                    <p :id="`tier-label-${svc.id}`" class="q-label">Tipo de servicio</p>
                    <div
                      class="grid gap-2 sm:grid-cols-2"
                      role="radiogroup"
                      :aria-labelledby="`tier-label-${svc.id}`"
                      @keydown="onRadioKey"
                    >
                      <button
                        v-for="(tier, idx) in svc.tiers"
                        :key="tier.name"
                        type="button"
                        role="radio"
                        :aria-checked="selections[svc.id]?.tierIndex === idx"
                        :tabindex="expandedId === svc.id && selections[svc.id]?.tierIndex === idx ? 0 : -1"
                        class="flex min-h-[52px] items-start justify-between gap-3 rounded-[6px] border p-3.5 text-left transition-colors duration-200"
                        :class="selections[svc.id]?.tierIndex === idx ? 'border-fg bg-surface' : 'border-line bg-surface hover:border-line-2'"
                        @click="setTier(svc.id, idx)"
                      >
                        <span class="flex items-start gap-2.5">
                          <span
                            class="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 transition-colors"
                            :class="selections[svc.id]?.tierIndex === idx ? 'border-fg' : 'border-line-2'"
                            aria-hidden="true"
                          >
                            <span v-if="selections[svc.id]?.tierIndex === idx" class="h-1.5 w-1.5 rounded-full bg-fg" />
                          </span>
                          <span>
                            <span class="block text-sm text-fg">{{ tier.name }}</span>
                            <span v-if="tier.note" class="mt-0.5 block text-xs leading-snug text-fg-3">{{ tier.note }}</span>
                          </span>
                        </span>
                        <span class="tabular shrink-0 text-sm font-semibold" :class="tier.custom ? 'text-fg-3' : 'text-fg'">
                          {{ tier.custom ? 'A cotizar' : formatMXN(tier.price) }}
                        </span>
                      </button>
                    </div>

                    <!-- Cantidad (equipos) -->
                    <div v-if="svc.hasQuantity" class="mt-6">
                      <div class="mb-3 flex items-center justify-between gap-3">
                        <span :id="`qty-label-${svc.id}`" class="q-label !mb-0">Cantidad de equipos</span>
                        <span
                          v-if="getEquipmentDiscount(selections[svc.id]?.quantity ?? 1) > 0"
                          class="flex items-center gap-1 text-xs font-medium text-accent"
                        >
                          <Tag :size="12" aria-hidden="true" />
                          {{ getDiscountLabel(selections[svc.id]?.quantity ?? 1) }} por volumen
                        </span>
                      </div>
                      <div class="flex items-center gap-3">
                        <div class="flex items-center rounded-[6px] border border-line-2 bg-surface p-1" role="group" :aria-labelledby="`qty-label-${svc.id}`">
                          <button
                            type="button"
                            class="grid h-11 w-11 place-items-center rounded-[4px] text-fg-2 transition-colors hover:bg-paper-2 disabled:opacity-40"
                            aria-label="Reducir cantidad"
                            :disabled="(selections[svc.id]?.quantity ?? 1) <= 1"
                            @click="adjustQty(svc.id, -1)"
                          >
                            <Minus :size="15" />
                          </button>
                          <span class="tabular w-12 text-center text-lg font-semibold text-fg" aria-live="polite">
                            {{ selections[svc.id]?.quantity ?? 1 }}
                          </span>
                          <button
                            type="button"
                            class="grid h-11 w-11 place-items-center rounded-[4px] text-fg-2 transition-colors hover:bg-paper-2"
                            aria-label="Aumentar cantidad"
                            @click="adjustQty(svc.id, 1)"
                          >
                            <Plus :size="15" />
                          </button>
                        </div>
                        <span class="text-xs text-fg-3">equipo(s)</span>
                      </div>

                      <!-- Escala de descuentos -->
                      <p v-if="discountScale.length > 0" class="mt-5 text-xs text-fg-3">Descuento por volumen</p>
                      <div
                        v-if="discountScale.length > 0"
                        class="mt-2 grid gap-1.5"
                        :style="{ gridTemplateColumns: `repeat(${discountScale.length}, minmax(0, 1fr))` }"
                      >
                        <div
                          v-for="(vol, vi) in discountScale"
                          :key="vol.range"
                          class="rounded-[4px] border p-2 text-center text-xs transition-colors duration-300"
                          :class="activeDiscountStep(selections[svc.id]?.quantity ?? 1) === vi
                            ? 'border-fg bg-fg text-paper'
                            : 'border-line bg-surface text-fg-3'"
                        >
                          <div class="font-semibold">{{ vol.disc > 0 ? vol.disc + '%' : '—' }}</div>
                          <div class="mt-0.5 opacity-75">{{ vol.range }}</div>
                        </div>
                      </div>
                    </div>

                    <!-- Mensualidad obligatoria -->
                    <div v-if="svc.mandatoryMonthly" class="mt-6">
                      <div class="q-note mb-5">
                        <Info :size="15" class="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                        <p class="text-xs leading-relaxed text-fg-2">
                          La administración mensual es <strong>obligatoria</strong> con correos corporativos. Selecciona el plan que mejor se adapte.
                        </p>
                      </div>
                      <p :id="`monthly-label-${svc.id}`" class="q-label">Administración mensual (obligatoria)</p>
                      <div class="grid gap-2 sm:grid-cols-2" role="radiogroup" :aria-labelledby="`monthly-label-${svc.id}`" @keydown="onRadioKey">
                        <button
                          v-for="(opt, idx) in svc.mandatoryMonthly"
                          :key="opt.name"
                          type="button"
                          role="radio"
                          :aria-checked="(selections[svc.id]?.monthlyOptionIndex ?? 0) === idx"
                          :tabindex="expandedId === svc.id && (selections[svc.id]?.monthlyOptionIndex ?? 0) === idx ? 0 : -1"
                          class="flex min-h-[52px] items-center justify-between gap-3 rounded-[6px] border p-3.5 text-left transition-colors duration-200"
                          :class="(selections[svc.id]?.monthlyOptionIndex ?? 0) === idx ? 'border-fg bg-surface' : 'border-line bg-surface hover:border-line-2'"
                          @click="setMonthlyOption(svc.id, idx)"
                        >
                          <span class="flex items-center gap-2.5">
                            <span
                              class="grid h-4 w-4 shrink-0 place-items-center rounded-full border-2"
                              :class="(selections[svc.id]?.monthlyOptionIndex ?? 0) === idx ? 'border-fg' : 'border-line-2'"
                              aria-hidden="true"
                            >
                              <span v-if="(selections[svc.id]?.monthlyOptionIndex ?? 0) === idx" class="h-1.5 w-1.5 rounded-full bg-fg" />
                            </span>
                            <span class="text-sm text-fg">{{ opt.name }}</span>
                          </span>
                          <span class="tabular shrink-0 text-sm font-semibold text-fg">{{ formatMXN(opt.price) }}/mes</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </section>
      </div>

      <!-- ─── Resumen ─── -->
      <aside id="resumen" class="scroll-mt-28 lg:col-span-4" aria-labelledby="summary-title">
        <div class="q-summary lg:sticky lg:top-28">
          <div class="flex items-center justify-between gap-3">
            <h2 id="summary-title" class="q-sum-title">Resumen estimado</h2>
            <span class="tabular text-sm text-fg-3" aria-live="polite">
              {{ selectedCount }} {{ selectedCount === 1 ? 'servicio' : 'servicios' }}
            </span>
          </div>

          <!-- Vacío -->
          <div v-if="selectedCount === 0" class="mt-6 border-t border-line pt-6">
            <p class="q-empty-total tabular" aria-hidden="true">$0</p>
            <p class="mt-3 max-w-[18rem] text-sm leading-relaxed text-fg-2">
              Selecciona los servicios que necesitas para ver la referencia.
            </p>
          </div>

          <!-- Detalle -->
          <div v-else class="q-scroll mt-6 max-h-[min(20rem,40vh)] space-y-5 overflow-y-auto pr-1">
            <div v-if="oneTimeServices.length > 0">
              <p class="q-label-ink">Pago único</p>
              <ul class="space-y-2.5">
                <li v-for="svc in oneTimeServices" :key="svc.id" class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <div class="truncate text-sm text-fg">{{ svc.name }}</div>
                    <div class="truncate text-xs text-fg-3">
                      {{ svc.tiers[selections[svc.id]?.tierIndex ?? 0]?.name }}
                      <span v-if="svc.hasQuantity"> × {{ selections[svc.id]?.quantity }}</span>
                    </div>
                    <div v-if="svc.hasQuantity && getEquipmentDiscount(selections[svc.id]?.quantity ?? 1) > 0" class="text-xs text-accent">
                      {{ getDiscountLabel(selections[svc.id]?.quantity ?? 1) }}
                    </div>
                  </div>
                  <span class="tabular shrink-0 text-sm font-medium text-fg">{{ formatMXN(getOneTimeTotal(svc)) }}</span>
                </li>
              </ul>
            </div>

            <div v-if="monthlyServices.length > 0">
              <p class="q-label-ink">Mensualidad</p>
              <ul class="space-y-2.5">
                <li v-for="svc in monthlyServices" :key="svc.id" class="flex items-start justify-between gap-3">
                  <div class="min-w-0">
                    <div class="truncate text-sm text-fg">{{ svc.name }}</div>
                    <div class="truncate text-xs text-fg-3">
                      {{ svc.mandatoryMonthly![selections[svc.id]?.monthlyOptionIndex ?? 0]?.name }}
                    </div>
                  </div>
                  <span class="tabular shrink-0 text-sm font-medium text-fg">{{ formatMXN(getMonthlyAmount(svc)) }}/mes</span>
                </li>
              </ul>
            </div>

            <div v-if="customServices.length > 0">
              <p class="q-label-ink">A cotizar</p>
              <ul class="space-y-2">
                <li
                  v-for="svc in customServices"
                  :key="svc.id"
                  class="flex items-center justify-between gap-2"
                >
                  <span class="truncate text-sm text-fg">{{ svc.name }}</span>
                  <span class="q-pill">A cotizar</span>
                </li>
              </ul>
            </div>
          </div>

          <!-- Totales -->
          <div v-if="selectedCount > 0" class="mt-6 space-y-4 border-t border-line pt-6" aria-live="polite">
            <div v-if="oneTimeTotal > 0">
              <p class="text-xs text-fg-3">Pago único estimado</p>
              <p class="q-total tabular mt-1 text-fg" data-testid="q-total-once">{{ formatMXN(shownOnce) }}</p>
              <p class="mt-1 text-xs text-fg-3">MXN (referencia aproximada)</p>
            </div>
            <div v-if="monthlyTotal > 0" :class="oneTimeTotal > 0 ? 'border-t border-line pt-4' : ''">
              <p class="text-xs text-fg-3">Mensualidad estimada</p>
              <p class="tabular mt-1 font-display text-2xl font-semibold text-accent" data-testid="q-total-monthly">
                {{ formatMXN(shownMonthly) }} <span class="text-sm font-normal text-fg-3">/ mes</span>
              </p>
            </div>
            <div v-if="oneTimeTotal === 0 && monthlyTotal === 0">
              <p class="text-base font-semibold text-fg">Requiere cotización formal</p>
              <p class="mt-0.5 text-xs text-fg-3">Los servicios seleccionados se cotizan según alcance.</p>
            </div>
          </div>

          <!-- Aviso -->
          <div class="mt-6 flex gap-2.5 border-t border-line pt-5">
            <Info :size="14" class="mt-0.5 shrink-0 text-fg-3" aria-hidden="true" />
            <p class="text-xs leading-relaxed text-fg-3">
              <template v-if="selectedCount > 0 && hasCustom && oneTimeTotal > 0">
                El total estimado no incluye los servicios marcados como
                <strong class="text-fg">A cotizar</strong>. Estos se definen según alcance.
              </template>
              <template v-else-if="selectedCount > 0 && hasCustom && oneTimeTotal === 0">
                Los servicios seleccionados requieren cotización formal según alcance y requerimientos.
              </template>
              <template v-else>
                Referencia aproximada. El precio final depende del alcance, licencias, equipos, ubicación y tiempos.
              </template>
            </p>
          </div>

          <!-- Acciones -->
          <div class="mt-6 space-y-2.5">
            <button
              type="button"
              class="btn btn-black btn-block"
              :disabled="selectedCount === 0"
              :aria-describedby="selectedCount === 0 ? 'wa-hint' : undefined"
              @click="openWhatsApp"
            >
              Solicitar cotización formal
              <span class="btn-orb"><WhatsAppIcon :size="16" /></span>
            </button>
            <p v-if="selectedCount === 0" id="wa-hint" class="text-center text-xs text-fg-3">
              Agrega al menos un servicio para enviar tu solicitud.
            </p>
            <RouterLink to="/contacto" class="btn btn-line btn-block">
              Formulario de contacto
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
          <p class="mt-5 text-center text-xs leading-relaxed text-fg-3">
            Métodos de pago: {{ PAYMENT_SUMMARY }}
            <RouterLink :to="PAYMENT_PAGE_ROUTE" class="link-u font-medium text-fg-2 hover:text-fg">Ver métodos de pago</RouterLink>
          </p>
        </div>
      </aside>
    </div>

    <!-- ─── Barra móvil ─── -->
    <Transition
      enter-active-class="transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
      enter-from-class="translate-y-full opacity-0"
      leave-active-class="transition duration-300"
      leave-to-class="translate-y-full opacity-0"
    >
      <div v-if="selectedCount > 0" class="fixed inset-x-3 bottom-3 z-40 lg:hidden">
        <div class="q-bar flex items-center justify-between gap-3 rounded-[6px] border py-2 pl-4 pr-2 shadow-[var(--shadow-deep)]">
          <div class="min-w-0">
            <p class="text-[0.8rem] text-fg-3">{{ selectedCount }} {{ selectedCount === 1 ? 'servicio' : 'servicios' }}</p>
            <p class="tabular truncate text-sm font-semibold">
              <template v-if="oneTimeTotal > 0">{{ formatMXN(oneTimeTotal) }}</template>
              <template v-if="monthlyTotal > 0">{{ oneTimeTotal > 0 ? ' + ' : '' }}{{ formatMXN(monthlyTotal) }}/mes</template>
              <template v-if="oneTimeTotal === 0 && monthlyTotal === 0">A cotizar</template>
            </p>
          </div>
          <button type="button" class="btn btn-black btn-sm min-h-[44px]" @click="scrollToSummary">
            Ver resumen
            <span class="btn-orb"><ChevronDown :size="14" /></span>
          </button>
        </div>
      </div>
    </Transition>
  </section>
</template>

<style scoped>
.q-page :deep(.site-photo__frame) { border-radius: 4px; }
.q-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.5rem, 0.9rem + 5.4vw, 6.2rem);
  line-height: 0.95;
  letter-spacing: -0.052em;
}
.q-hero-photo { will-change: clip-path; }

/* Pasos: una línea fina por paso; se pinta de negro al avanzar */
.q-steps {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}
.q-step { position: relative; display: flex; flex-direction: column; gap: 0.5rem; padding-top: 0.9rem; }
.q-step::before, .q-step::after {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 1px;
  background: var(--c-line-2);
}
.q-step::after {
  height: 2px;
  top: -0.5px;
  background: var(--c-fg);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.7s var(--ease-out);
}
.q-step.is-done::after, .q-step.is-current::after { transform: scaleX(1); }
.q-step-dot {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 4px;
  border: 1px solid var(--c-line-2);
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--c-fg-3);
  transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease;
}
.q-step.is-done .q-step-dot, .q-step.is-current .q-step-dot { background: var(--c-fg); border-color: var(--c-fg); color: var(--c-paper); }
.q-step-label { font-size: 0.88rem; font-weight: 500; line-height: 1.25; color: var(--c-fg-3); }
.q-step.is-done .q-step-label, .q-step.is-current .q-step-label { color: var(--c-fg); }

/* Categorías: título grande y línea negra que se dibuja */
.q-cat-head { position: relative; --rule: 1; }
.q-cat-head::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: var(--c-fg);
  transform: scaleX(var(--rule));
  transform-origin: left;
}
.q-cat-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(1.7rem, 1rem + 2.2vw, 2.9rem);
  line-height: 1;
  letter-spacing: -0.04em;
}

/* Servicios: renglones con línea fina, sin tarjetas */
.q-card {
  position: relative;
  scroll-margin-top: 150px;
  border-bottom: 1px solid var(--c-line);
  transition: background-color 0.3s ease;
}
.q-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--c-accent);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 0.45s var(--ease-out);
}
.q-card.is-on::before { transform: scaleY(1); }
.q-row .q-name { font-size: 1.05rem; font-weight: 600; letter-spacing: -0.01em; transition: transform 0.4s var(--ease-out); }
@media (hover: hover) {
  .q-row:hover .q-name { transform: translateX(4px); }
}
.q-pill {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 0.55rem;
  border: 1px solid var(--c-line-2);
  border-radius: 4px;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--c-fg);
  white-space: nowrap;
}
.q-note {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding-left: 0.85rem;
  border-left: 2px solid var(--c-accent);
}
.q-note :deep(svg) { display: none; }
.q-label { margin-bottom: 0.75rem; font-size: 0.88rem; font-weight: 500; color: var(--c-fg-2); }

/* Resumen: directo en la columna, con línea negra arriba */
.q-summary { border-top: 2px solid var(--c-fg); padding-top: 1.25rem; }
.q-sum-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: 1.5rem;
  letter-spacing: -0.03em;
}
.q-total {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.6rem, 1.6rem + 2.4vw, 3.6rem);
  line-height: 1;
  letter-spacing: -0.045em;
}
.q-empty-total {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.6rem, 1.6rem + 2.4vw, 3.6rem);
  line-height: 1;
  letter-spacing: -0.045em;
  color: var(--c-line-2);
}
.q-bar { background: var(--c-surface); border-color: var(--c-line); }
.q-label-ink { margin-bottom: 0.6rem; font-size: 0.82rem; color: var(--c-fg-3); }
.q-scroll { scrollbar-width: thin; }

@media (prefers-reduced-motion: reduce) {
  .q-step::after, .q-card::before, .q-row .q-name { transition: none; }
}
</style>
