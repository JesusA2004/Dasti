<script setup lang="ts">
import { ref } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'

/** Campo de contraseña con botón para mostrarla (objetivo táctil de 44px). */
defineProps<{
  id: string
  autocomplete: 'current-password' | 'new-password'
  invalid?: boolean
  describedby?: string
  minlength?: number
}>()
const model = defineModel<string>({ required: true })
const visible = ref(false)
</script>

<template>
  <div class="relative">
    <input
      :id="id"
      v-model="model"
      :type="visible ? 'text' : 'password'"
      class="field !pr-14"
      :autocomplete="autocomplete"
      :minlength="minlength"
      maxlength="128"
      autocapitalize="off"
      spellcheck="false"
      :aria-invalid="invalid || undefined"
      :aria-describedby="describedby"
    />
    <button
      type="button"
      class="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-[10px] text-fg-3 hover:text-fg"
      :aria-pressed="visible"
      :aria-controls="id"
      :aria-label="visible ? 'Ocultar contraseña' : 'Mostrar contraseña'"
      @click="visible = !visible"
    >
      <EyeOff v-if="visible" :size="18" aria-hidden="true" />
      <Eye v-else :size="18" aria-hidden="true" />
    </button>
  </div>
</template>
