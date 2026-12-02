<script setup lang="ts">
/**
 * Fotografía del sitio. Rectangular, radio suave, sin máscaras ni recortes con formas.
 * - Reserva el espacio (aspect-ratio) para evitar saltos de diseño (CLS).
 * - lazy por defecto; `eager` para la imagen principal visible al cargar (LCP).
 * - `ratio` opcional para encuadrar (p. ej. "4/3"); si no se indica, usa la proporción real.
 * - Entrada suave (fade + leve escala) al cargar; con movimiento reducido aparece sin animación.
 */
import { computed, ref } from 'vue'
import { photos, type PhotoKey } from '@/data/photos'

const props = withDefaults(
  defineProps<{
    photo: PhotoKey
    ratio?: string
    sizes?: string
    eager?: boolean
    rounded?: boolean
    caption?: string
  }>(),
  { sizes: '(min-width: 1024px) 50vw, 100vw', eager: false, rounded: true },
)

const p = computed(() => photos[props.photo])
const loaded = ref(false)
const aspect = computed(() => props.ratio ?? `${p.value.width} / ${p.value.height}`)
</script>

<template>
  <figure class="site-photo" :class="{ 'is-rounded': rounded }">
    <div class="site-photo__frame" :style="{ aspectRatio: aspect }">
      <img
        :src="p.src"
        :srcset="p.srcset"
        :sizes="sizes"
        :alt="p.alt"
        :width="p.width"
        :height="p.height"
        :loading="eager ? 'eager' : 'lazy'"
        :fetchpriority="eager ? 'high' : 'auto'"
        decoding="async"
        :class="{ 'is-loaded': loaded }"
        :style="{ objectPosition: p.focus ?? '50% 50%' }"
        @load="loaded = true"
      />
    </div>
    <figcaption v-if="caption" class="site-photo__caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
.site-photo { margin: 0; }
.site-photo__frame {
  position: relative;
  overflow: hidden;
  background: var(--c-paper-2);
}
.is-rounded .site-photo__frame { border-radius: var(--r-lg); }
.site-photo img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transform: scale(1.025);
  transition: opacity 0.7s var(--ease-out), transform 1.2s var(--ease-out);
}
.site-photo img.is-loaded { opacity: 1; transform: none; }
.site-photo__caption {
  margin-top: 0.6rem;
  font-size: 0.86rem;
  color: var(--c-fg-3);
}
@media (prefers-reduced-motion: reduce) {
  .site-photo img { opacity: 1; transform: none; transition: none; }
}
</style>
