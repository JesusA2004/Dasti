<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { LoaderCircle, Tag, X } from '@lucide/vue'
import { money, type AppliedDiscount } from '@/services/storeApi'

/**
 * «¿Tienes un código de descuento?»: enlace que se abre en campo + Aplicar.
 * El padre valida el código con /quote y nos pasa el resultado.
 */
const props = defineProps<{
  id: string
  /** Código aplicado actualmente (cart.couponCode) */
  applied: string
  /** Descuento que devolvió el servidor para ese código (no automático) */
  discount: AppliedDiscount | null | undefined
  error: string
  busy: boolean
}>()
const emit = defineEmits<{ apply: [code: string]; remove: [] }>()

const open = ref(!!props.applied || !!props.error)
const text = ref(props.applied)
const input = ref<HTMLInputElement>()

watch(
  () => props.applied,
  (v) => {
    if (v) text.value = v
  },
)
watch(
  () => props.error,
  (e) => {
    if (e) open.value = true
  },
)

async function reveal() {
  open.value = true
  await nextTick()
  input.value?.focus()
}

function submit() {
  const code = text.value.trim()
  if (!code || props.busy) return
  emit('apply', code)
}

function remove() {
  text.value = ''
  emit('remove')
}

const isApplied = () => !!props.applied && !!props.discount && !props.discount.auto && props.discount.code === props.applied
</script>

<template>
  <div class="coupon">
    <button
      v-if="!open"
      type="button"
      class="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-fg-2 underline-offset-4 hover:text-fg hover:underline"
      :aria-controls="`${id}-box`"
      aria-expanded="false"
      @click="reveal"
    >
      <Tag :size="15" aria-hidden="true" /> ¿Tienes un código de descuento?
    </button>

    <div v-else :id="`${id}-box`">
      <div v-if="isApplied()" class="flex items-center justify-between gap-3 rounded-[12px] bg-accent-soft px-3.5 py-2.5 text-sm">
        <p class="min-w-0 text-fg">
          <Tag :size="14" class="mr-1 inline align-[-2px] text-accent" aria-hidden="true" />
          Código <span class="mono font-semibold">{{ applied }}</span> aplicado
          <span class="text-fg-2">· −{{ money(discount!.amount) }}</span>
        </p>
        <button
          type="button"
          class="inline-flex h-11 shrink-0 items-center gap-1 rounded-[10px] px-2 text-sm text-fg-2 hover:text-fg"
          :aria-label="`Quitar el código ${applied}`"
          @click="remove"
        >
          <X :size="15" aria-hidden="true" /> Quitar
        </button>
      </div>

      <div v-else-if="applied && discount?.auto" class="flex items-center justify-between gap-3 rounded-[12px] bg-paper-2 px-3.5 py-2.5 text-sm">
        <p class="min-w-0 text-fg-2">
          Tu código <span class="mono font-semibold text-fg">{{ applied }}</span> es válido, pero ya tienes un descuento mayor: {{ discount.label }}.
        </p>
        <button type="button" class="inline-flex h-11 shrink-0 items-center gap-1 rounded-[10px] px-2 text-sm text-fg-2 hover:text-fg" :aria-label="`Quitar el código ${applied}`" @click="remove">
          <X :size="15" aria-hidden="true" /> Quitar
        </button>
      </div>

      <div v-else role="group" :aria-labelledby="`${id}-lbl`">
        <label :id="`${id}-lbl`" :for="id" class="field-label">Código de descuento</label>
        <div class="flex gap-2">
          <input
            :id="id"
            ref="input"
            v-model="text"
            class="field mono min-w-0 flex-1 uppercase"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            maxlength="24"
            :aria-invalid="!!error"
            :aria-describedby="error ? `${id}-err` : undefined"
            enterkeyhint="done"
            @keydown.enter.prevent="submit"
          />
          <button type="button" class="btn btn-line btn-plain shrink-0" @click="submit" :disabled="busy || !text.trim()">
            <LoaderCircle v-if="busy" :size="15" class="animate-spin" aria-hidden="true" />
            Aplicar
          </button>
        </div>
      </div>
      <p :id="`${id}-err`" class="mt-1.5 text-sm text-fg" aria-live="polite">
        <template v-if="error">{{ error }}</template>
      </p>
    </div>
  </div>
</template>

<style scoped>
.coupon :deep(.field) { min-height: 48px; }
</style>
