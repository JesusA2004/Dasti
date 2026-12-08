<script setup lang="ts">
import type { Alliance } from '@/data/alliances'

/**
 * Marca del aliado: su logotipo oficial cuando lo tenemos (Mova, Krea Lab) o su nombre
 * compuesto con la tipografía y colores de su marca (Nexora).
 * Logotipos: public/img/alliances/<slug>/ y `logo` en src/data/alliances.ts.
 */
withDefaults(defineProps<{ ally: Alliance; size?: 'sm' | 'lg' }>(), { size: 'lg' })
</script>

<template>
  <img
    v-if="ally.logo"
    :src="ally.logo"
    :alt="`Logotipo de ${ally.displayName}`"
    class="wm-img"
    :class="[`wm-img--${size}`, { 'wm-img--dark': ally.logoOnDark }]"
    :style="ally.logoRatio ? { aspectRatio: String(ally.logoRatio) } : undefined"
    decoding="async"
  />
  <span v-else class="wm wm-serif" :class="`wm--${size}`">{{ ally.name }}</span>
</template>

<style scoped>
.wm-img { display: block; width: auto; mix-blend-mode: multiply; }
.wm-img--lg { height: clamp(96px, 11vw, 150px); }
.wm-img--sm { height: 64px; }
/* Logotipo con transparencia pensado para fondo marino (Krea Lab) */
.wm-img--dark { mix-blend-mode: normal; }
.wm-img--dark.wm-img--lg { height: clamp(170px, 20vw, 260px); margin-left: -12px; }
.wm-img--dark.wm-img--sm { height: 92px; margin-left: -6px; }

.wm {
  display: inline-flex;
  align-items: center;
  font-family: var(--b-display);
  line-height: 1;
  color: var(--b-accent);
}
.wm--lg { font-size: clamp(2.6rem, 5vw, 3.8rem); }
.wm--sm { font-size: 2rem; }

/* Nexora: serif clásica espaciada, dorado sobre marino */
.wm-serif { font-weight: 400; letter-spacing: 0.16em; }
</style>
