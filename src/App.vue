<script setup lang="ts">
import AppNavbar from '@/components/AppNavbar.vue'
import FooterSection from '@/components/FooterSection.vue'
import FloatingCTA from '@/components/FloatingCTA.vue'
import { ref } from 'vue'
import { flushTopOnEnter, useSiteMotion } from '@/composables/useSiteMotion'

/* Scroll suave, parallax de fotos, botones magnéticos y barra de avance en todo el sitio */
const progress = ref<HTMLElement>()
useSiteMotion(progress)
</script>

<template>
  <!-- overflow-x:clip recorta el desbordamiento horizontal sin crear un contenedor
       de scroll, preservando position:sticky y window.scrollY en los hijos. -->
  <div class="relative min-h-screen bg-paper text-fg" style="overflow-x: clip;">
    <a
      href="#contenido"
      class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-ink focus:px-4 focus:py-2 focus:text-on-ink"
    >
      Saltar al contenido
    </a>
    <div ref="progress" class="scroll-progress" aria-hidden="true" />
    <AppNavbar />
    <main id="contenido">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in" @before-enter="flushTopOnEnter">
          <component :is="Component" :key="$route.path" />
        </Transition>
      </RouterView>
    </main>
    <FooterSection />
    <FloatingCTA />
  </div>
</template>

<style>
/* Transición de página: breve y sin bloquear (≈120ms salida + 240ms entrada). */
.page-enter-active {
  transition: opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1), transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
.page-leave-active {
  transition: opacity 0.12s ease-in;
}
.page-enter-from {
  opacity: 0;
  transform: translate3d(0, 6px, 0);
}
.page-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .page-enter-active,
  .page-leave-active {
    transition: none;
  }
  .page-enter-from {
    transform: none;
  }
}
</style>
