<script setup lang="ts">
import { ChevronRight } from '@lucide/vue'
import { heroSystems } from './heroSystems'
import { toneStyle } from '@/components/home/tones'

/**
 * Versión móvil (< 768px) del diagrama: "Tu empresa" arriba y una línea
 * vertical que se ramifica hacia cada parte. Una luz suave baja por la línea
 * (sólo CSS transform, sin rAF); con movimiento reducido queda estática.
 */
</script>

<template>
  <div class="relative">
    <div class="core">
      <span class="block font-display text-[1.1rem] font-semibold tracking-[-0.02em]">Tu empresa</span>
      <span class="core-sub mt-0.5 block text-[0.85rem]">Tu equipo, tus clientes y tu día a día</span>
    </div>

    <div class="relative pl-6">
      <!-- Tronco con luz que fluye -->
      <span class="trunk" aria-hidden="true"><span class="trunk-light" /></span>

      <ul aria-label="Lo que DASTI conecta en tu empresa">
        <li v-for="s in heroSystems" :key="s.id" class="branch">
          <RouterLink :to="s.to" class="node" :style="toneStyle(s.tone)">
            <span class="node-icon" aria-hidden="true"><component :is="s.icon" :size="16" :stroke-width="1.8" /></span>
            <span class="min-w-0 flex-1">
              <span class="block text-[0.96rem] font-medium leading-tight">{{ s.label }}</span>
              <span class="mt-1 block text-[0.85rem] leading-snug text-fg-3">{{ s.desc }}</span>
            </span>
            <ChevronRight :size="16" class="shrink-0 text-fg-3" aria-hidden="true" />
          </RouterLink>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.core {
  padding: 14px 16px;
  border-radius: 14px;
  background: var(--c-fg);
  color: var(--c-paper);
}
.core-sub { color: color-mix(in srgb, var(--c-paper) 68%, transparent); }

.trunk {
  position: absolute;
  left: 12px;
  top: 0;
  bottom: 38px;
  width: 1.5px;
  overflow: hidden;
  background: var(--c-line-2);
}
.trunk-light {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 0%, var(--c-wood) 6%, var(--c-sun) 10%, transparent 16%, transparent 100%);
  transform: translate3d(0, -20%, 0);
  animation: trunk-flow 4.8s cubic-bezier(0.45, 0, 0.55, 1) 1.2s infinite;
}
@keyframes trunk-flow {
  0% { transform: translate3d(0, -20%, 0); }
  75%, 100% { transform: translate3d(0, 100%, 0); }
}

.branch { position: relative; padding-top: 10px; }
/* Rama horizontal hacia cada parte */
.branch::before {
  content: '';
  position: absolute;
  left: -12px;
  top: 38px;
  width: 12px;
  height: 1.5px;
  background: var(--c-line-2);
}

.node {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 10px 14px 10px 10px;
  border-radius: 12px;
  border: 1px solid var(--c-line);
  background: var(--c-surface);
  color: var(--c-fg);
}
.node:active { background: var(--tone-soft); }
.node-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--tone);
  color: var(--c-paper);
}

@media (prefers-reduced-motion: reduce) {
  .trunk-light { display: none; }
}
</style>
