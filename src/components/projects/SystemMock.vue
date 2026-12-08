<script setup lang="ts">
import type { DastiSystem } from '@/data/dastiSystems'

/**
 * Pantalla ilustrativa de un sistema de DASTI como un «render»: ventana
 * inclinada en 3D con grosor y sombra; al activarse se endereza y sus cifras
 * y renglones entran escalonados. Datos de ejemplo.
 */
defineProps<{ system: DastiSystem; on: boolean }>()
</script>

<template>
  <div class="sm3" :class="{ 'is-on': on }">
    <div class="sm3-win">
      <div class="sm3-bar" aria-hidden="true"><i /><i /><i /><span>{{ system.mock.url }}</span></div>
      <div class="sm3-body">
        <p class="sm3-title">{{ system.mock.title }}</p>
        <div class="sm3-kpis">
          <div v-for="(k, i) in system.mock.kpis" :key="k.label" class="sm3-kpi" :style="{ '--i': i }">
            <b>{{ k.value }}</b><span>{{ k.label }}</span>
          </div>
        </div>
        <div class="sm3-table">
          <div class="sm3-tr sm3-th"><span v-for="c in system.mock.cols" :key="c">{{ c }}</span></div>
          <div v-for="(r, i) in system.mock.rows" :key="r.a" class="sm3-tr sm3-row" :style="{ '--i': i + 3 }">
            <span class="sm3-a">{{ r.a }}</span>
            <span class="sm3-b">{{ r.b }}</span>
            <span><em class="sm3-tag" :class="{ hot: r.hot }">{{ r.tag }}</em></span>
          </div>
        </div>
      </div>
    </div>
    <div class="sm3-shadow" aria-hidden="true" />
  </div>
</template>

<style scoped>
.sm3 { position: relative; perspective: 1600px; padding-bottom: 28px; }
.sm3-win {
  position: relative;
  border-radius: 12px;
  background: #fff;
  color: #111;
  border: 1px solid rgba(0, 0, 0, 0.14);
  overflow: hidden;
  transform: rotateX(16deg) rotateY(-18deg) rotateZ(2deg) scale(0.92);
  transform-origin: 50% 60%;
  transition: transform 1s var(--ease-out);
  /* grosor de la «pieza»: capas de borde hacia atrás */
  box-shadow:
    1px 1px 0 #d9d9d9, 2px 2px 0 #d2d2d2, 3px 3px 0 #cacaca, 4px 4px 0 #c2c2c2, 5px 5px 0 #bbbbbb,
    30px 50px 70px -30px rgba(0, 0, 0, 0.45);
}
.sm3.is-on .sm3-win { transform: rotateX(6deg) rotateY(-7deg) rotateZ(0.5deg) scale(1); }
.sm3-shadow {
  position: absolute; left: 10%; right: 10%; bottom: 0; height: 26px; border-radius: 50%;
  background: radial-gradient(closest-side, rgba(0, 0, 0, 0.22), transparent);
  transition: transform 1s var(--ease-out), opacity 1s;
  transform: scaleX(0.85); opacity: 0.6;
}
.sm3.is-on .sm3-shadow { transform: none; opacity: 1; }

.sm3-bar { display: flex; align-items: center; gap: 6px; height: 32px; padding-inline: 12px; background: #fafafa; border-bottom: 1px solid rgba(0, 0, 0, 0.08); }
.sm3-bar i { width: 9px; height: 9px; border-radius: 50%; background: #d4d4d4; }
.sm3-bar span { margin-left: 10px; font-size: 0.76rem; color: #6b7280; }
.sm3-body { padding: clamp(14px, 2vw, 26px); font-size: clamp(0.72rem, 0.62rem + 0.3vw, 0.92rem); }
.sm3-title { font-weight: 650; font-size: 1.15em; letter-spacing: -0.01em; }

.sm3-kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.8em; margin-top: 0.9em; }
.sm3-kpi { padding: 0.7em 0.8em; border-radius: 8px; background: #f4f4f4; }
.sm3-kpi b { display: block; font-size: 1.45em; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.sm3-kpi span { display: block; margin-top: 0.15em; color: #6b7280; font-size: 0.85em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sm3-kpi:first-child { background: #111; color: #fff; }
.sm3-kpi:first-child span { color: rgba(255, 255, 255, 0.7); }

.sm3-table { margin-top: 1em; }
.sm3-tr { display: grid; grid-template-columns: 1.5fr 1fr auto; gap: 10px; align-items: center; padding-block: 0.62em; border-bottom: 1px solid rgba(0, 0, 0, 0.08); }
.sm3-th { color: #9ca3af; font-size: 0.85em; padding-block: 0.4em; }
.sm3-a { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sm3-b { color: #4b5563; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sm3-tag { font-style: normal; font-size: 0.85em; padding: 2px 8px; border-radius: 999px; border: 1px solid #d4d4d4; white-space: nowrap; }
.sm3-tag.hot { background: var(--c-accent); border-color: var(--c-accent); color: #fff; }

.sm3-kpi, .sm3-row { opacity: 0; transform: translateY(10px); transition: opacity 0.45s ease, transform 0.6s var(--ease-out); transition-delay: calc(0.15s + var(--i) * 0.08s); }
.sm3.is-on .sm3-kpi, .sm3.is-on .sm3-row { opacity: 1; transform: none; }

@media (prefers-reduced-motion: reduce) {
  .sm3-win, .sm3.is-on .sm3-win { transform: none; transition: none; }
  .sm3-kpi, .sm3-row { opacity: 1; transform: none; transition: none; }
}
</style>
