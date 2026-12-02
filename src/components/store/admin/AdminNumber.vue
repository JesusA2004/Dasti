<script setup lang="ts">
/** Campo numérico con unidad opcional (prefijo "$" o sufijo "%", "km"). */
defineProps<{ id: string; label: string; prefix?: string; suffix?: string; step?: number | string; min?: number; max?: number; hint?: string }>()
const model = defineModel<number>({ required: true })
function onInput(e: Event) {
  const v = (e.target as HTMLInputElement).value
  const n = Number(v)
  if (v !== '' && Number.isFinite(n)) model.value = n
}
</script>

<template>
  <div>
    <label :for="id" class="field-label">{{ label }}</label>
    <div class="relative">
      <span v-if="prefix" class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-fg-3" aria-hidden="true">{{ prefix }}</span>
      <input
        :id="id"
        type="number"
        inputmode="decimal"
        class="field tabular"
        :class="[prefix ? '!pl-8' : '', suffix ? '!pr-12' : '']"
        :value="model"
        :step="step ?? 'any'"
        :min="min"
        :max="max"
        :aria-describedby="hint ? `${id}-hint` : undefined"
        @input="onInput"
      />
      <span v-if="suffix" class="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-fg-3" aria-hidden="true">{{ suffix }}</span>
    </div>
    <p v-if="hint" :id="`${id}-hint`" class="mt-1.5 text-xs leading-relaxed text-fg-3">{{ hint }}</p>
  </div>
</template>
