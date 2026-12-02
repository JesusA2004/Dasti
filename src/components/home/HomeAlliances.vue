<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import { alliances } from '@/data/alliances'

/**
 * Alianzas. Sección tranquila: cada aliado conserva su propia identidad
 * (colores y tipografía definidos en src/data/alliances.ts) para que se
 * distinga de DASTI, sin fotografías de stock.
 */
</script>

<template>
  <section class="section-sm" aria-labelledby="alliances-home-title">
    <div class="shell">
      <div class="grid gap-10 border-t border-line pt-12 lg:grid-cols-12 lg:gap-12 lg:pt-16">
        <div class="lg:col-span-5">
          <h2 id="alliances-home-title" v-reveal="'clip'" class="display-3 text-balance text-fg">
            Especialistas independientes <span class="serif">que complementan lo que hacemos.</span>
          </h2>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="mt-5 max-w-md text-[0.98rem] leading-relaxed text-fg-2">
            Colaboramos con especialistas independientes que complementan las necesidades de las empresas.
          </p>
          <p v-reveal="{ variant: 'up', delay: 140 }" class="mt-4 max-w-md text-sm leading-relaxed text-fg-3">
            Cada aliado es una empresa independiente de DASTI y presta sus servicios directamente, bajo sus propias
            condiciones y responsabilidad.
          </p>
          <RouterLink v-reveal="{ variant: 'up', delay: 180 }" to="/alianzas" class="btn btn-line mt-8">
            Ver alianzas
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>

        <ul class="grid gap-4 lg:col-span-7">
          <li v-for="(a, i) in alliances" :key="a.slug" v-reveal="{ variant: 'up', delay: i * 90 }">
            <RouterLink
              :to="a.route"
              class="ally group grid gap-6 rounded-[var(--r-xl)] p-6 sm:grid-cols-[1fr_auto] sm:items-end sm:p-9"
              :style="{
                '--ally-bg': a.theme.bg,
                '--ally-bg2': a.theme.bg2,
                '--ally-accent': a.theme.accent,
                '--ally-text': a.theme.text,
                '--ally-muted': a.theme.textMuted,
                '--ally-line': a.theme.line,
              }"
            >
              <span class="block">
                <span class="block text-sm" :style="{ color: a.theme.accent }">{{ a.specialty }}</span>
                <span class="serif-classic mt-3 block text-[clamp(2.6rem,6vw,4rem)] leading-none" :style="{ color: a.theme.text }">
                  {{ a.name }}
                </span>
                <span class="mt-5 block max-w-md text-[0.95rem] leading-relaxed" :style="{ color: a.theme.textMuted }">
                  {{ a.description }}
                </span>
              </span>
              <span class="inline-flex min-h-11 items-center gap-2 self-end text-sm font-semibold" :style="{ color: a.theme.accentLight }">
                Conocer a {{ a.displayName }}
                <ArrowUpRight :size="16" class="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </span>
            </RouterLink>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ally {
  background: linear-gradient(160deg, var(--ally-bg2), var(--ally-bg));
  box-shadow: inset 0 0 0 1px var(--ally-line);
  transition: box-shadow 0.3s ease;
}
.ally:hover { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ally-accent) 55%, transparent); }
.ally:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 3px; }
</style>
