<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import AllyLedger from '@/components/alliances/AllyLedger.vue'
import type { Alliance } from '@/data/alliances'

/**
 * Tarjeta de aliado. Usa la identidad visual del propio aliado
 * (definida en src/data/alliances.ts) para distinguirlo de DASTI.
 * Sin fotografías: el motivo de renglones dibujado usa su color de acento.
 */
defineProps<{ alliance: Alliance }>()
</script>

<template>
  <article
    class="ally-card relative isolate flex h-full w-full flex-col overflow-hidden rounded-[var(--r-xl)] p-6 sm:p-9"
    :style="{
      '--ally-bg': alliance.theme.bg,
      '--ally-bg2': alliance.theme.bg2,
      '--ally-accent': alliance.theme.accent,
      '--ally-accent-light': alliance.theme.accentLight,
      '--ally-text': alliance.theme.text,
      '--ally-muted': alliance.theme.textMuted,
      '--ally-line': alliance.theme.line,
    }"
  >
    <div class="ally-ledger pointer-events-none absolute inset-y-0 right-0 -z-10 w-[78%]" aria-hidden="true">
      <AllyLedger :accent="alliance.theme.accent" />
    </div>

    <div class="flex flex-wrap items-start justify-between gap-4">
      <img v-if="alliance.logo" :src="alliance.logo" :alt="`Logotipo de ${alliance.name}`" class="h-12 w-auto rounded-[10px] bg-white/95 object-contain p-2" />
      <span class="text-sm" :style="{ color: alliance.theme.accent }">{{ alliance.specialty }}</span>
      <span class="rounded-[8px] border px-3 py-1.5 text-[0.78rem] font-medium" :style="{ borderColor: alliance.theme.line, color: alliance.theme.textMuted }">
        {{ alliance.badge }}
      </span>
    </div>

    <div class="mt-auto pt-24">
      <h3 class="serif-classic text-[clamp(3rem,8vw,5.2rem)] not-italic leading-none tracking-[0.04em]" :style="{ color: alliance.theme.text }">
        {{ alliance.name }}
      </h3>
      <p class="serif-classic mt-3 text-xl" :style="{ color: alliance.theme.accentLight }">{{ alliance.motto }}</p>
      <p class="mt-5 max-w-md text-[0.97rem] leading-relaxed" :style="{ color: alliance.theme.textMuted }">
        {{ alliance.description }}
      </p>
      <RouterLink :to="alliance.route" class="ally-btn mt-8 inline-flex min-h-12 items-center gap-3 rounded-full py-2 pl-5 pr-2 text-sm font-semibold">
        Conocer a {{ alliance.displayName }}
        <span class="ally-btn-orb grid h-9 w-9 place-items-center rounded-full bg-black/10">
          <ArrowUpRight :size="16" aria-hidden="true" />
        </span>
      </RouterLink>
    </div>
  </article>
</template>

<style scoped>
.ally-card {
  background: linear-gradient(160deg, var(--ally-bg2) 0%, var(--ally-bg) 70%);
  color: var(--ally-text);
  box-shadow: 0 0 0 1px var(--ally-line) inset;
}
.ally-ledger {
  mask-image: linear-gradient(90deg, transparent 0%, #000 45%), linear-gradient(0deg, transparent 0%, #000 40%);
  mask-composite: intersect;
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 45%);
  opacity: 0.9;
}
.ally-btn {
  background: linear-gradient(135deg, var(--ally-accent-light), var(--ally-accent));
  color: var(--ally-bg);
  transition: box-shadow 0.4s ease, transform 0.35s var(--ease-out);
}
.ally-btn:hover { box-shadow: 0 16px 40px -16px var(--ally-accent); }
.ally-btn:active { transform: scale(0.98); }
.ally-btn-orb { transition: transform 0.45s var(--ease-out); }
.ally-btn:hover .ally-btn-orb { transform: rotate(-45deg); }
</style>
