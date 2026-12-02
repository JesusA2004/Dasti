<script setup lang="ts">
import { Scale, ShieldCheck } from '@lucide/vue'

/**
 * Aviso de la relación del aliado con DASTI. Discreto, pero siempre visible.
 * - independent: quién presta el servicio y bajo qué responsabilidad.
 * - group: empresa del grupo DASTI, con su respaldo.
 * Usa el color del aliado (--ally / --ally-soft) y los tokens del tema.
 */
withDefaults(defineProps<{ text: string; relation?: 'independent' | 'group'; compact?: boolean }>(), {
  relation: 'independent',
  compact: false,
})
</script>

<template>
  <aside
    class="notice flex items-start gap-4 rounded-[var(--r-lg)] border border-line bg-surface"
    :class="compact ? 'p-4' : 'p-5 sm:p-6'"
    :aria-label="relation === 'group' ? 'Relación con DASTI' : 'Aviso de independencia'"
  >
    <span class="notice-icon grid h-10 w-10 shrink-0 place-items-center rounded-[10px]" aria-hidden="true">
      <ShieldCheck v-if="relation === 'group'" :size="18" />
      <Scale v-else :size="18" />
    </span>
    <p class="text-[1rem] leading-relaxed text-fg-2">
      <strong class="font-semibold text-fg">{{ relation === 'group' ? 'Empresa del grupo DASTI.' : 'Aliado independiente.' }}</strong>
      {{ text }}
    </p>
  </aside>
</template>

<style scoped>
.notice-icon {
  background: var(--ally-soft, var(--c-paper-2));
  color: var(--ally, var(--c-fg-2));
}
</style>
