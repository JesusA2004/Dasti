<script setup lang="ts">
import HeroShowcase from '@/components/hero/HeroShowcase.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'

/** «Lo que hacemos»: foto de ambiente con la vitrina de servicios encima (HeroShowcase). */
</script>

<template>
  <section id="que-hacemos" class="relative bg-paper pb-10 pt-16 sm:pt-24 xl:pb-16" aria-labelledby="que-hacemos-title">
    <div class="shell">
      <div class="grid gap-10 xl:grid-cols-12 xl:gap-x-10">
        <div class="xl:col-span-4 xl:pt-10">
          <h2 id="que-hacemos-title" v-reveal="'clip'" class="display-2 text-balance text-fg">
            Lo que hacemos <span class="serif">por tu empresa.</span>
          </h2>
          <p v-reveal="{ variant: 'up', delay: 80 }" class="mt-5 max-w-md text-[1.06rem] leading-relaxed text-fg-2">
            Elige un servicio y mira, en pequeño, cómo se ve funcionando en tu día a día.
          </p>
          <p v-reveal="{ variant: 'up', delay: 140 }" class="mt-6 max-w-md text-[0.95rem] leading-snug text-fg-3">
            Estamos en Cuernavaca, Morelos. Te atendemos en persona en la región y a distancia en todo México.
          </p>
        </div>
        <div class="xl:col-span-8">
          <div v-reveal="'image'">
            <SitePhoto photo="oficinaLuz" ratio="3/2" sizes="(min-width: 1280px) 60vw, 100vw" class="hero-photo" />
          </div>
          <div class="hero-plan-col relative z-[3]">
            <HeroShowcase />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* ── Lo que hacemos ──────────────────────────────────── */
.hero-photo :deep(.site-photo__frame) {
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-float);
}
.hero-plan-col { margin-top: -56px; padding-inline: 4%; }
@media (min-width: 768px) {
  .hero-plan-col { margin-top: -160px; padding-inline: 8% 0; }
}
</style>
