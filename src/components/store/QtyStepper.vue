<script setup lang="ts">
import { Minus, Plus } from '@lucide/vue'

const props = withDefaults(defineProps<{ min?: number; max?: number; label: string; size?: 'sm' | 'md' }>(), {
  min: 1,
  max: 20,
  size: 'md',
})
const model = defineModel<number>({ required: true })

const set = (n: number) => {
  model.value = Math.min(props.max, Math.max(props.min, Math.trunc(n) || props.min))
}
</script>

<template>
  <div
    class="inline-flex items-stretch rounded-[10px] border border-line-2 bg-surface"
    :class="size === 'sm' ? 'h-11' : 'h-12'"
    role="group"
    :aria-label="label"
  >
    <button
      type="button"
      class="grid place-items-center text-fg-2 transition-colors hover:text-fg disabled:opacity-35"
      :class="size === 'sm' ? 'w-10' : 'w-11'"
      :disabled="model <= min"
      :aria-label="`Quitar uno (${label})`"
      @click="set(model - 1)"
    >
      <Minus :size="15" aria-hidden="true" />
    </button>
    <output
      class="mono tabular grid place-items-center border-x border-line text-sm font-medium text-fg"
      :class="size === 'sm' ? 'w-8' : 'w-10'"
      aria-live="polite"
    >{{ model }}</output>
    <button
      type="button"
      class="grid place-items-center text-fg-2 transition-colors hover:text-fg disabled:opacity-35"
      :class="size === 'sm' ? 'w-10' : 'w-11'"
      :disabled="model >= max"
      :aria-label="`Agregar uno (${label})`"
      @click="set(model + 1)"
    >
      <Plus :size="15" aria-hidden="true" />
    </button>
  </div>
</template>
