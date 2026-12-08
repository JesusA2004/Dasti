<script setup lang="ts">
defineProps<{ label: string; description?: string; id?: string }>()
const model = defineModel<boolean>({ required: true })
</script>

<template>
  <div class="flex max-w-[34rem] items-start justify-between gap-4 py-1">
    <div class="min-w-0">
      <span :id="id ? `${id}-label` : undefined" class="block text-sm font-medium text-fg">{{ label }}</span>
      <span v-if="description" :id="id ? `${id}-desc` : undefined" class="mt-0.5 block text-xs leading-relaxed text-fg-3">{{ description }}</span>
    </div>
    <button
      :id="id"
      type="button"
      role="switch"
      :aria-checked="model"
      :aria-label="id ? undefined : label"
      :aria-labelledby="id ? `${id}-label` : undefined"
      :aria-describedby="id && description ? `${id}-desc` : undefined"
      class="relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors after:absolute after:-inset-2 after:content-['']"
      :class="model ? 'border-accent bg-accent' : 'border-line-2 bg-paper-2'"
      @click="model = !model"
    >
      <span
        class="inline-block h-5 w-5 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.25)] transition-transform duration-200"
        :class="model ? 'translate-x-[22px]' : 'translate-x-[3px]'"
        aria-hidden="true"
      />
    </button>
  </div>
</template>
