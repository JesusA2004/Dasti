<script setup lang="ts">
import type { Project } from '@/data/projects'

/**
 * Imagen de un proyecto.
 * - Web: captura real del sitio en una ventana de navegador, con su versión
 *   de celular encima.
 * - Sistema privado: representación ilustrativa (HTML, datos de ejemplo),
 *   rotulada como tal. Nunca una captura real.
 */
withDefaults(defineProps<{ project: Project; compact?: boolean }>(), { compact: false })

const host = (url?: string) => (url ? url.replace(/^https?:\/\//, '').replace(/\/$/, '') : '')
const uniforms = [
  { who: 'Personal de turno A', item: 'Camisa · M', when: '02 dic', state: 'Entregado' },
  { who: 'Personal de turno B', item: 'Pantalón · 32', when: '02 dic', state: 'Entregado' },
  { who: 'Nuevo ingreso', item: 'Chamarra · G', when: '05 dic', state: 'Por entregar' },
  { who: 'Personal de almacén', item: 'Botas · 27', when: '—', state: 'Reponer' },
]
</script>

<template>
  <div class="pf" :class="{ 'pf--compact': compact }">
    <!-- Sitio web -->
    <template v-if="project.kind === 'web' && project.shots">
      <figure class="pf-browser">
        <div class="pf-bar" aria-hidden="true"><span class="pf-dots"><i /><i /><i /></span><span class="pf-url">{{ host(project.link) }}</span></div>
        <img
          :src="project.shots.desktopSm"
          :srcset="`${project.shots.desktopSm} 800w, ${project.shots.desktop} 1440w`"
          sizes="(min-width: 1024px) 50vw, 100vw"
          :alt="`Página de inicio del sitio de ${project.client}`"
          width="1440"
          height="900"
          loading="lazy"
          decoding="async"
        />
      </figure>
      <img
        v-if="!compact"
        class="pf-phone"
        :src="project.shots.mobile"
        :alt="`Sitio de ${project.client} en un celular`"
        width="390"
        height="844"
        loading="lazy"
        decoding="async"
      />
    </template>

    <!-- Sistema privado: representación ilustrativa -->
    <figure v-else class="pf-browser pf-system" :aria-label="`Representación ilustrativa del sistema de ${project.client}`">
      <div class="pf-bar" aria-hidden="true"><span class="pf-dots"><i /><i /><i /></span><span class="pf-url">Control de uniformes</span></div>
      <div class="sys">
        <aside class="sys-side" aria-hidden="true"><span>Personal</span><span class="is-on">Entregas</span><span>Existencias</span><span>Reportes</span></aside>
        <div class="sys-main">
          <p class="sys-h">Entregas de uniformes</p>
          <ul>
            <li v-for="u in uniforms" :key="u.who">
              <span class="truncate">{{ u.who }}</span>
              <span class="sys-item">{{ u.item }}</span>
              <span class="sys-state" :class="`is-${u.state === 'Entregado' ? 'ok' : u.state === 'Reponer' ? 'warn' : 'info'}`">{{ u.state }}</span>
            </li>
          </ul>
        </div>
      </div>
      <figcaption class="sys-cap">Representación ilustrativa. Es un sistema privado: no mostramos el real.</figcaption>
    </figure>
  </div>
</template>

<style scoped>
.pf { position: relative; padding-bottom: 6%; }
.pf--compact { padding-bottom: 0; }
.pf-browser {
  margin: 0;
  overflow: hidden;
  border-radius: 14px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  box-shadow: 0 2px 6px rgba(15, 27, 51, 0.06), 0 36px 70px -36px rgba(15, 27, 51, 0.45);
}
.pf-bar { display: flex; align-items: center; gap: 12px; height: 34px; padding-inline: 12px; background: var(--c-paper-2); border-bottom: 1px solid var(--c-line); }
.pf-dots { display: inline-flex; gap: 5px; }
.pf-dots i { width: 9px; height: 9px; border-radius: 999px; background: var(--c-line-2); }
.pf-url { font-size: 0.8rem; color: var(--c-fg-3); }
.pf-browser > img { display: block; width: 100%; height: auto; aspect-ratio: 16 / 10; object-fit: cover; object-position: top; }
.pf-phone {
  position: absolute;
  right: -2%;
  bottom: 0;
  width: 22%;
  min-width: 92px;
  aspect-ratio: 390 / 760;
  object-fit: cover;
  object-position: top;
  border-radius: 18px;
  border: 5px solid var(--c-ink);
  background: var(--c-surface);
  box-shadow: 0 30px 50px -24px rgba(15, 27, 51, 0.55);
}

/* Sistema (ilustrativo) */
.sys { display: grid; grid-template-columns: 130px minmax(0, 1fr); gap: 14px; padding: 16px; min-height: 260px; }
.sys-side { display: flex; flex-direction: column; gap: 4px; padding-right: 12px; border-right: 1px solid var(--c-line); }
.sys-side span { padding: 7px 10px; border-radius: 8px; font-size: 0.85rem; color: var(--c-fg-2); }
.sys-side .is-on { background: var(--c-sky-soft); color: var(--c-accent); font-weight: 600; }
.sys-h { font-weight: 600; color: var(--c-fg); }
.sys-main ul { margin-top: 10px; }
.sys-main li { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: 12px; align-items: center; padding: 10px 2px; border-bottom: 1px solid var(--c-line); font-size: 0.9rem; color: var(--c-fg); }
.sys-item { color: var(--c-fg-2); white-space: nowrap; }
.sys-state { padding: 2px 8px; border-radius: 6px; font-size: 0.78rem; font-weight: 600; white-space: nowrap; }
.sys-state.is-ok { color: var(--c-ink); background: var(--c-sky-soft); }
.sys-state.is-warn { color: #fff; background: var(--c-accent); }
.sys-state.is-info { color: var(--c-fg-2); background: var(--c-paper-2); }
[data-theme='dark'] .sys-state.is-ok { color: var(--c-fg); }
.sys-cap { padding: 0 16px 12px; font-size: 0.8rem; color: var(--c-fg-3); }
@media (max-width: 560px) {
  .sys { grid-template-columns: minmax(0, 1fr); }
  .sys-side { display: none; }
  .sys-item { display: none; }
}
</style>
