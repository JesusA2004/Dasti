<script setup lang="ts">
import { ref, type Component } from 'vue'
import { Eye, EyeOff } from '@lucide/vue'

/**
 * Campo con etiqueta flotante e icono. La etiqueta es un <label for> real
 * (accesible); se encoge arriba al enfocar o cuando hay texto.
 * type="password" agrega el botón para mostrar/ocultar (44px).
 */
const props = defineProps<{
  id: string
  label: string
  icon: Component
  type?: 'text' | 'email' | 'tel' | 'password'
  autocomplete?: string
  inputmode?: 'text' | 'email' | 'tel' | 'numeric'
  maxlength?: number
  minlength?: number
  invalid?: boolean
  describedby?: string
  mono?: boolean
  uppercase?: boolean
}>()
const emit = defineEmits<{ blur: [] }>()
const model = defineModel<string>({ required: true })
const visible = ref(false)
const isPw = props.type === 'password'
</script>

<template>
  <div class="fi" :class="{ 'is-invalid': invalid, 'has-toggle': isPw }">
    <span class="fi__icon" aria-hidden="true"><component :is="icon" :size="18" :stroke-width="1.8" /></span>
    <input
      :id="id"
      v-model="model"
      :type="isPw ? (visible ? 'text' : 'password') : type || 'text'"
      class="fi__input"
      :class="{ mono, uppercase }"
      placeholder=" "
      :autocomplete="autocomplete"
      :inputmode="inputmode"
      :maxlength="maxlength"
      :minlength="minlength"
      :autocapitalize="isPw || type === 'email' ? 'off' : undefined"
      :spellcheck="isPw || type === 'email' || mono ? false : undefined"
      :aria-invalid="invalid || undefined"
      :aria-describedby="describedby"
      @blur="emit('blur')"
    />
    <label :for="id" class="fi__label">{{ label }}<slot name="label-extra" /></label>
    <button
      v-if="isPw"
      type="button"
      class="fi__toggle"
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

<style scoped>
.fi { position: relative; }
.fi__input {
  width: 100%;
  height: 58px;
  padding: 22px 14px 6px 46px;
  border-radius: 14px;
  border: 1px solid var(--c-line-2);
  background: color-mix(in srgb, var(--c-surface) 82%, transparent);
  color: var(--c-fg);
  font-size: 1rem;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
}
.has-toggle .fi__input { padding-right: 54px; }
.fi__input.uppercase { text-transform: uppercase; }
.fi__input:hover { border-color: var(--c-fg-3); }
.fi__input:focus-visible,
.fi__input:focus {
  border-color: var(--c-accent);
  background: var(--c-surface);
  box-shadow: 0 0 0 4px var(--c-accent-soft);
}
.is-invalid .fi__input { border-color: color-mix(in srgb, var(--c-coral) 70%, var(--c-line-2)); }
.fi__icon {
  position: absolute;
  left: 15px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--c-fg-3);
  pointer-events: none;
  transition: color 0.2s ease;
}
.fi:focus-within .fi__icon { color: var(--c-accent); }
.fi__label {
  position: absolute;
  left: 46px;
  right: 54px;
  top: 50%;
  transform: translateY(-50%);
  transform-origin: left top;
  color: var(--c-fg-3);
  font-size: 1rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  pointer-events: none;
  transition: transform 0.2s var(--ease-out), color 0.2s ease, top 0.2s var(--ease-out);
}
.fi__input:focus ~ .fi__label,
.fi__input:not(:placeholder-shown) ~ .fi__label {
  top: 9px;
  transform: scale(0.78);
  color: var(--c-fg-2);
}
.fi__input:focus ~ .fi__label { color: var(--c-accent); }
.fi__toggle {
  position: absolute;
  right: 6px;
  top: 50%;
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 10px;
  color: var(--c-fg-3);
}
.fi__toggle:hover { color: var(--c-fg); }
@media (prefers-reduced-motion: reduce) {
  .fi__label { transition: none; }
}
</style>
