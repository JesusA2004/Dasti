<script setup lang="ts">
import { onMounted } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AllyWordmark from '@/components/alliances/AllyWordmark.vue'
import type { Alliance } from '@/data/alliances'
import { allyLook, brandStyle, loadAllyFont, relationLabel } from '@/components/alliances/allyLook'

/**
 * Tarjeta de aliado con SU identidad: fondo, tipografía y color de su marca.
 * Así, en /alianzas y en la home, cada aliado se reconoce a simple vista.
 */
const props = withDefaults(defineProps<{ alliance: Alliance; compact?: boolean }>(), { compact: false })
const look = allyLook(props.alliance)
onMounted(() => loadAllyFont(props.alliance))
</script>

<template>
  <article
    class="ally-card group relative flex h-full w-full flex-col"
    :class="[`ally-card--${alliance.slug}`, { 'is-dark': alliance.theme.dark }]"
    :style="brandStyle(alliance)"
  >
    <div v-if="!compact" class="overflow-hidden">
      <SitePhoto :photo="look.hero" ratio="16/10" sizes="(min-width: 1024px) 30vw, 100vw" :rounded="false" class="ally-card-photo" />
    </div>
    <div class="flex flex-1 flex-col p-6 sm:p-7">
      <p class="text-[0.86rem] font-medium text-[var(--b-muted)]">{{ relationLabel(alliance.relation) }}</p>
      <h3 class="mt-3">
        <RouterLink :to="alliance.route" class="ally-link" :aria-label="alliance.displayName">
          <AllyWordmark :ally="alliance" size="sm" />
        </RouterLink>
      </h3>
      <p class="mt-3 text-[1rem] font-semibold text-[var(--b-accent)]">{{ alliance.specialty }}</p>
      <p class="mt-2 max-w-lg text-[1rem] leading-relaxed text-[var(--b-muted)]">{{ alliance.motto }}</p>
      <span class="mt-auto inline-flex min-h-11 items-center gap-2 pt-6 text-[0.98rem] font-semibold text-[var(--b-text)]" aria-hidden="true">
        Conocer a {{ alliance.displayName }}
        <ArrowUpRight :size="16" class="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
    </div>
  </article>
</template>

<style scoped>
.ally-card {
  overflow: hidden;
  border-radius: 20px;
  color: var(--b-text);
  background: var(--b-bg);
  border: 1px solid var(--b-line);
  transition: box-shadow 0.35s ease, transform 0.45s var(--ease-out);
}
.ally-card:hover {
  box-shadow: 0 28px 60px -34px color-mix(in srgb, var(--b-accent) 70%, transparent);
  transform: translateY(-4px);
}
.ally-card:focus-within { outline: 2px solid var(--b-accent); outline-offset: 3px; }
/* Toda la tarjeta es clicable a través del enlace del nombre */
.ally-link::after { content: ''; position: absolute; inset: 0; border-radius: inherit; }
.ally-link:focus-visible { outline: none; }
.ally-card-photo :deep(img) { transition: transform 1s var(--ease-out); }
.ally-card:hover .ally-card-photo :deep(img) { transform: scale(1.04); }
/* Krea Lab: tarjeta en el marino de su logotipo.
   !important: brandStyle() pone estas variables en línea y ganarían sin él. */
.ally-card--krea-lab {
  --b-bg: #111627 !important;
  --b-text: #FDE8D5 !important;
  --b-muted: rgba(253, 232, 213, 0.74) !important;
  --b-accent: #00DACE !important;
  --b-line: rgba(92, 229, 219, 0.22) !important;
}
/* Mova: franja de toldo en la parte superior */
.ally-card--mova { border-top: 0; }
.ally-card--mova::before {
  content: '';
  display: block;
  height: 10px;
  background: repeating-linear-gradient(90deg, var(--b-accent) 0 26px, #F9DCC4 26px 52px);
}
</style>
