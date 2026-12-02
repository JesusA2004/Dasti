<script setup lang="ts">
import { ArrowUpRight, MapPin } from '@lucide/vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import type { Alliance } from '@/data/alliances'
import { allyLook, allyStyle, relationLabel } from '@/components/alliances/allyLook'

/**
 * Tarjeta de aliado con el sistema visual de DASTI: fotografía de ambiente
 * (ilustrativa), color de área del aliado, relación con DASTI siempre visible.
 */
const props = withDefaults(defineProps<{ alliance: Alliance; compact?: boolean }>(), { compact: false })
const look = allyLook(props.alliance)
</script>

<template>
  <article class="ally-card group relative flex h-full w-full flex-col" :style="allyStyle(alliance)">
    <div v-if="!compact" class="overflow-hidden rounded-t-[var(--r-xl)]">
      <SitePhoto :photo="look.hero" ratio="16/9" sizes="(min-width: 1024px) 44vw, 100vw" :rounded="false" class="ally-card-photo" />
    </div>
    <div class="flex flex-1 flex-col p-6 sm:p-8">
      <div class="flex flex-wrap items-center gap-2">
        <span class="rel">{{ relationLabel(alliance.relation) }}</span>
        <span class="text-[0.95rem] font-medium text-[var(--ally-ink)]">{{ alliance.specialty }}</span>
      </div>
      <h3 class="mt-4 font-display text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold leading-none tracking-[0.02em] text-fg">
        <RouterLink :to="alliance.route" class="ally-link">{{ alliance.name }}</RouterLink>
      </h3>
      <p class="mt-3 text-[1.08rem] font-medium leading-snug text-fg">{{ alliance.motto }}</p>
      <p class="mt-3 max-w-lg text-[1rem] leading-relaxed text-fg-2">{{ alliance.description }}</p>
      <p v-if="alliance.coverage" class="mt-4 flex items-center gap-2 text-[0.95rem] text-fg-2">
        <MapPin :size="16" class="text-[var(--ally)]" aria-hidden="true" /> {{ alliance.coverage }}
      </p>
      <span class="mt-auto inline-flex min-h-11 items-center gap-2 pt-6 text-[0.98rem] font-semibold text-fg" aria-hidden="true">
        Conocer a {{ alliance.displayName }}
        <ArrowUpRight :size="16" class="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
    </div>
  </article>
</template>

<style scoped>
.ally-card {
  --ally-ink: color-mix(in srgb, var(--ally) 78%, var(--c-fg));
  border-radius: var(--r-xl);
  border: 1px solid var(--c-line);
  background:
    linear-gradient(180deg, var(--ally-soft) 0%, var(--c-surface) 70%);
  transition: border-color 0.3s ease, box-shadow 0.35s ease, transform 0.45s var(--ease-out);
}
.ally-card:hover {
  border-color: color-mix(in srgb, var(--ally) 40%, var(--c-line));
  box-shadow: var(--shadow-float);
  transform: translateY(-3px);
}
.ally-card:focus-within { outline: 2px solid var(--c-accent); outline-offset: 3px; }
/* Toda la tarjeta es clicable a través del enlace del nombre */
.ally-link::after { content: ''; position: absolute; inset: 0; border-radius: inherit; }
.ally-link:focus-visible { outline: none; }
.ally-card-photo :deep(img) { transition: transform 1s var(--ease-out); }
.ally-card:hover .ally-card-photo :deep(img) { transform: scale(1.03); }
.rel {
  display: inline-flex;
  padding: 0.28rem 0.6rem;
  border-radius: 7px;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--c-fg);
  background: var(--c-surface);
  border: 1px solid color-mix(in srgb, var(--ally) 35%, transparent);
}
</style>
