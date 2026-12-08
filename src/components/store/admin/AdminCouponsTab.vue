<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, Plus, Trash2 } from '@lucide/vue'
import AdminSwitch from '@/components/store/admin/AdminSwitch.vue'
import AdminNumber from '@/components/store/admin/AdminNumber.vue'
import { price, type AdminStoreConfig, type StoreCoupon } from '@/services/storeApi'

/* Edita config.coupons en la copia de trabajo; el padre guarda (y el servidor valida). */
const props = defineProps<{ config: AdminStoreConfig }>()

// Configuraciones anteriores a los cupones
if (!Array.isArray(props.config.coupons)) props.config.coupons = []
const coupons = computed(() => props.config.coupons)
const open = ref<StoreCoupon | null>(null)

const CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,23}$/

function uniqueCode(base: string) {
  let code = base
  let i = 2
  while (coupons.value.some((c) => c.code === code)) code = `${base}${i++}`
  return code
}

function addCoupon(auto: boolean) {
  coupons.value.push({
    code: uniqueCode(auto ? 'PROMO' : 'DESCUENTO'),
    label: '10% de descuento',
    type: 'percent',
    value: 10,
    auto,
    minSubtotal: 0,
    productIds: [],
    startsAt: '',
    endsAt: '',
    maxUses: 0,
    perCustomer: auto ? 0 : 1,
    accountOnly: false,
    firstOrderOnly: false,
    active: false,
  })
  open.value = coupons.value.at(-1) ?? null
}

function removeCoupon(i: number) {
  const c = coupons.value[i]
  if (!c) return
  if (!window.confirm(`¿Eliminar «${c.code}»? Si sólo quieres pausarlo, apaga «Activo».`)) return
  coupons.value.splice(i, 1)
}

function setCode(c: StoreCoupon, v: string) {
  c.code = v.toUpperCase().replace(/\s+/g, '').slice(0, 24)
}

function toggleProduct(c: StoreCoupon, id: string, on: boolean) {
  c.productIds = on ? [...new Set([...c.productIds, id])] : c.productIds.filter((x) => x !== id)
}

const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())

function summary(c: StoreCoupon) {
  const v = c.type === 'percent' ? `${c.value}%` : price(c.value)
  const parts = [v]
  if (c.minSubtotal > 0) parts.push(`desde ${price(c.minSubtotal)}`)
  if (c.accountOnly) parts.push('sólo con cuenta')
  if (c.firstOrderOnly) parts.push('primera compra')
  return parts.join(' · ')
}

function state(c: StoreCoupon): { text: string; on: boolean } {
  if (!c.active) return { text: 'Apagado', on: false }
  if (c.startsAt && today < c.startsAt) return { text: 'Programado', on: false }
  if (c.endsAt && today > c.endsAt) return { text: 'Vencido', on: false }
  return { text: c.auto ? 'Se aplica solo' : 'Activo', on: true }
}

const codeError = (c: StoreCoupon) => {
  if (!CODE_RE.test(c.code)) return 'Usa de 3 a 24 letras, números o guiones (sin espacios ni acentos).'
  if (coupons.value.filter((x) => x.code === c.code).length > 1) return 'Ya hay otro cupón con este código.'
  return ''
}
const valueError = (c: StoreCoupon) =>
  c.type === 'percent' ? (c.value < 1 || c.value > 90 ? 'El porcentaje va de 1 a 90.' : '') : c.value < 1 ? 'El monto debe ser de al menos $1.' : ''
const dateError = (c: StoreCoupon) => (c.startsAt && c.endsAt && c.endsAt < c.startsAt ? 'La fecha de fin es anterior a la de inicio.' : '')
</script>

<template>
  <div>
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="max-w-[70ch]">
        <h2 class="font-semibold text-fg">Cupones y promociones <span class="tabular font-normal text-fg-3">({{ coupons.length }})</span></h2>
        <p class="mt-1 text-sm leading-relaxed text-fg-3">
          Un <strong class="font-medium text-fg-2">cupón</strong> se aplica cuando el cliente escribe el código. Una
          <strong class="font-medium text-fg-2">promoción automática</strong> se aplica sola y se anuncia en la tienda. Sólo se usa un
          descuento por pedido (el mayor) y nunca toca el envío.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-line btn-sm btn-plain" @click="addCoupon(false)"><Plus :size="16" aria-hidden="true" /> Nuevo cupón</button>
        <button type="button" class="btn btn-line btn-sm btn-plain" @click="addCoupon(true)"><Plus :size="16" aria-hidden="true" /> Nueva promoción</button>
      </div>
    </div>

    <div v-if="!coupons.length" class="panel mt-5 p-8 text-center text-sm text-fg-3">Todavía no hay cupones.</div>

    <ul class="mt-4 grid items-start gap-3 xl:grid-cols-2">
      <li v-for="(c, i) in coupons" :key="i" class="panel overflow-hidden" :class="open === c ? 'xl:col-span-2' : ''">
        <div class="flex items-center gap-2 p-3 sm:gap-3 sm:p-4">
          <button
            type="button"
            class="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-[10px] text-left"
            :aria-expanded="open === c"
            :aria-controls="`adm-c-${i}`"
            @click="open = open === c ? null : c"
          >
            <span class="min-w-0 flex-1">
              <span class="flex flex-wrap items-baseline gap-x-2">
                <span class="mono font-semibold text-fg">{{ c.code || 'SIN-CODIGO' }}</span>
                <span class="truncate text-sm text-fg-2">{{ c.label }}</span>
              </span>
              <span class="block truncate text-sm text-fg-3">{{ c.auto ? 'Promoción automática' : 'Cupón con código' }} · {{ summary(c) }}</span>
            </span>
            <span class="chip shrink-0 !py-0.5" :class="state(c).on ? '!border-accent/40 !text-accent' : ''">{{ state(c).text }}</span>
            <ChevronDown :size="18" class="shrink-0 text-fg-3 transition-transform" :class="open === c ? 'rotate-180' : ''" aria-hidden="true" />
          </button>
          <button type="button" class="grid h-11 w-10 shrink-0 place-items-center rounded-[8px] text-fg-3 hover:text-fg" :aria-label="`Eliminar ${c.code}`" @click="removeCoupon(i)">
            <Trash2 :size="16" aria-hidden="true" />
          </button>
        </div>

        <div v-if="open === c" :id="`adm-c-${i}`" class="space-y-6 border-t border-line bg-paper-2/40 p-4 sm:p-6">
          <div class="grid gap-x-8 gap-y-3 md:grid-cols-2">
            <AdminSwitch :id="`adm-c-${i}-active`" v-model="c.active" label="Activo" description="Apágalo para pausarlo sin borrarlo." />
            <AdminSwitch
              :id="`adm-c-${i}-auto`"
              v-model="c.auto"
              label="Promoción automática"
              description="Se aplica sola, sin escribir el código, y se anuncia en la tienda."
            />
          </div>

          <div class="grid gap-5 md:grid-cols-2">
            <div>
              <label :for="`adm-c-${i}-code`" class="field-label">Código</label>
              <input
                :id="`adm-c-${i}-code`"
                :value="c.code"
                class="field mono uppercase"
                maxlength="24"
                autocomplete="off"
                spellcheck="false"
                :aria-invalid="!!codeError(c) || undefined"
                :aria-describedby="`adm-c-${i}-code-hint`"
                @input="setCode(c, ($event.target as HTMLInputElement).value)"
              />
              <p :id="`adm-c-${i}-code-hint`" class="mt-1.5 text-xs leading-relaxed" :class="codeError(c) ? 'text-fg' : 'text-fg-3'">
                {{ codeError(c) || (c.auto ? 'Identifica la promoción (el cliente no lo escribe).' : 'Lo que escribe el cliente, p. ej. BIENVENIDA10.') }}
              </p>
            </div>
            <div>
              <label :for="`adm-c-${i}-label`" class="field-label">Texto que ve el cliente</label>
              <input :id="`adm-c-${i}-label`" v-model="c.label" class="field" maxlength="80" placeholder="10% en tu primera compra" />
            </div>
          </div>

          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span :id="`adm-c-${i}-type`" class="field-label">Tipo de descuento</span>
              <div role="radiogroup" :aria-labelledby="`adm-c-${i}-type`" class="grid grid-cols-2 gap-1 rounded-[12px] border border-line-2 bg-surface p-1">
                <button
                  v-for="t in [{ id: 'percent', label: 'Porcentaje' }, { id: 'fixed', label: 'Monto fijo' }] as const"
                  :key="t.id"
                  type="button"
                  role="radio"
                  :aria-checked="c.type === t.id"
                  class="min-h-10 rounded-[9px] text-sm font-medium"
                  :class="c.type === t.id ? 'bg-accent-soft text-fg' : 'text-fg-3 hover:text-fg'"
                  @click="c.type = t.id"
                >
                  {{ t.label }}
                </button>
              </div>
            </div>
            <div>
              <AdminNumber
                :id="`adm-c-${i}-value`"
                v-model="c.value"
                :label="c.type === 'percent' ? 'Porcentaje' : 'Monto'"
                :prefix="c.type === 'fixed' ? '$' : undefined"
                :suffix="c.type === 'percent' ? '%' : undefined"
                :min="1"
                :max="c.type === 'percent' ? 90 : 100000"
                step="1"
              />
              <p v-if="valueError(c)" class="mt-1.5 text-xs text-fg">{{ valueError(c) }}</p>
            </div>
            <AdminNumber :id="`adm-c-${i}-min`" v-model="c.minSubtotal" label="Compra mínima" prefix="$" :min="0" step="1" hint="En productos, sin envío. 0 = sin mínimo." />
          </div>

          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label :for="`adm-c-${i}-start`" class="field-label">Empieza <span class="font-normal text-fg-3">(opcional)</span></label>
              <input :id="`adm-c-${i}-start`" v-model="c.startsAt" type="date" class="field tabular" />
            </div>
            <div>
              <label :for="`adm-c-${i}-end`" class="field-label">Termina <span class="font-normal text-fg-3">(opcional)</span></label>
              <input :id="`adm-c-${i}-end`" v-model="c.endsAt" type="date" class="field tabular" :aria-invalid="!!dateError(c) || undefined" />
              <p v-if="dateError(c)" class="mt-1.5 text-xs text-fg">{{ dateError(c) }}</p>
            </div>
            <AdminNumber :id="`adm-c-${i}-max`" v-model="c.maxUses" label="Usos en total" :min="0" step="1" hint="Pedidos pagados. 0 = sin límite." />
            <AdminNumber :id="`adm-c-${i}-per`" v-model="c.perCustomer" label="Usos por cliente" :min="0" step="1" hint="Por correo. 0 = sin límite." />
          </div>
          <p class="-mt-3 text-xs text-fg-3">Las fechas se cuentan en hora de Ciudad de México, incluyendo el día de inicio y el de fin.</p>

          <div class="grid gap-x-8 gap-y-3 md:grid-cols-2">
            <AdminSwitch :id="`adm-c-${i}-acc`" v-model="c.accountOnly" label="Sólo clientes con cuenta" description="Pide iniciar sesión. En la tienda invitamos a crear cuenta." />
            <AdminSwitch :id="`adm-c-${i}-first`" v-model="c.firstOrderOnly" label="Sólo primera compra" description="No aplica si ese correo ya tiene un pedido pagado." />
          </div>

          <fieldset>
            <legend class="field-label">¿A qué productos aplica?</legend>
            <p class="text-xs text-fg-3">Si no marcas ninguno, aplica a todo el carrito.</p>
            <div class="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
              <label v-for="p in config.products" :key="p.id" class="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-fg-2">
                <input
                  type="checkbox"
                  class="h-[18px] w-[18px] shrink-0 accent-[var(--c-accent)]"
                  :checked="c.productIds.includes(p.id)"
                  @change="toggleProduct(c, p.id, ($event.target as HTMLInputElement).checked)"
                />
                <span class="min-w-0 truncate">{{ p.name }}</span>
              </label>
            </div>
          </fieldset>
        </div>
      </li>
    </ul>
  </div>
</template>
