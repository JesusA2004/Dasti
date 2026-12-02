<script setup lang="ts">
import { Sparkles } from '@lucide/vue'
import type { UpcomingAlliance } from '@/data/alliances'
import { allyStyle, relationLabel } from '@/components/alliances/allyLook'

/** Alianza anunciada, aún sin nombre ni página: sin enlace y sin datos inventados. */
defineProps<{ item: UpcomingAlliance }>()
</script>

<template>
  <article class="soon flex h-full w-full flex-col p-6 sm:p-8" :style="allyStyle(item)">
    <div class="flex flex-wrap items-center gap-2">
      <span class="tag"><Sparkles :size="13" aria-hidden="true" /> Próximamente</span>
      <span class="text-[0.92rem] text-fg-3">{{ relationLabel(item.relation) }}</span>
    </div>
    <h3 class="mt-4 text-[1.5rem] font-semibold leading-tight tracking-[-0.02em] text-fg">
      {{ item.name ?? item.specialty }}
    </h3>
    <p v-if="item.name" class="mt-1 text-[1rem] font-medium text-fg-2">{{ item.specialty }}</p>
    <p class="mt-3 max-w-md text-[1rem] leading-relaxed text-fg-2">{{ item.summary }}</p>
  </article>
</template>

<style scoped>
.soon {
  border-radius: var(--r-xl);
  border: 1.5px dashed color-mix(in srgb, var(--ally) 45%, var(--c-line-2));
  background: color-mix(in srgb, var(--ally-soft) 45%, transparent);
}
.tag {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.28rem 0.6rem;
  border-radius: 7px;
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--c-fg);
  background: var(--ally-soft);
}
</style>
