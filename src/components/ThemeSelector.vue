<script setup lang="ts">
import { computed } from 'vue'
import { Moon, Sun } from '@lucide/vue'
import { useTheme } from '@/composables/useTheme'

/**
 * Alternador de tema claro / oscuro.
 * - `bare`  (por defecto): icono sin caja, para la barra de navegación.
 * - `field`: botón con borde y etiqueta del tema actual (menú móvil).
 * Los valores heredados `glass` / `plain` se tratan como `bare` / `field`.
 */
const props = withDefaults(defineProps<{ variant?: 'bare' | 'field' | 'glass' | 'plain' }>(), { variant: 'bare' })

const { currentThemeId, toggleTheme } = useTheme()
const dark = computed(() => currentThemeId.value === 'dark')
const field = computed(() => props.variant === 'field' || props.variant === 'plain')
</script>

<template>
  <button
    type="button"
    class="theme-btn"
    :class="field ? 'theme-field' : 'theme-bare'"
    :aria-label="dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'"
    :aria-pressed="dark"
    @click="toggleTheme"
  >
    <span class="relative grid h-[18px] w-[18px] place-items-center overflow-hidden">
      <Transition
        enter-active-class="transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        enter-from-class="opacity-0 translate-y-3"
        leave-active-class="absolute transition duration-150"
        leave-to-class="opacity-0 -translate-y-3"
      >
        <Moon v-if="!dark" key="moon" :size="17" :stroke-width="1.75" />
        <Sun v-else key="sun" :size="17" :stroke-width="1.75" />
      </Transition>
    </span>
    <span v-if="field" class="text-[0.88rem]">{{ dark ? 'Tema oscuro' : 'Tema claro' }}</span>
  </button>
</template>

<style scoped>
.theme-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  min-width: 44px;
  min-height: 44px;
  border-radius: 10px;
  color: var(--c-fg-2);
  cursor: pointer;
  transition: color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
  -webkit-tap-highlight-color: transparent;
}
.theme-btn:hover { color: var(--c-fg); background: color-mix(in srgb, var(--c-fg) 6%, transparent); }
.theme-field {
  padding: 0 0.9rem;
  border: 1px solid var(--c-line-2);
  color: var(--c-fg);
}
</style>
