<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight, Check } from '@lucide/vue'
import type { Project } from '@/data/projects'
import { useGsap } from '@/composables/useGsap'

/**
 * Un sitio publicado contado como capítulo a todo lo ancho (/proyectos).
 * - La ventana del navegador se abre con el scroll (clip-path) y la captura
 *   «baja» dentro de ella, como si recorrieras el sitio real.
 * - La versión de celular entra deslizándose desde abajo.
 * - Sin animación (movimiento reducido): todo queda en su estado final.
 * La foto del celular sólo se monta sobre la captura, nunca sobre texto.
 */
const props = defineProps<{ project: Project; index: number; total: number }>()
const root = ref<HTMLElement>()
const n = String(props.index + 1).padStart(2, '0')
const of = String(props.total).padStart(2, '0')
const host = (url?: string) => (url ? url.replace(/^https?:\/\//, '').replace(/\/$/, '') : '')

useGsap(root, ({ gsap, isDesktop }) => {
  const stage = root.value!.querySelector<HTMLElement>('.pc-stage')
  if (!stage) return
  // 1. La ventana se abre
  gsap.fromTo(
    '.pc-browser',
    { clipPath: isDesktop ? 'inset(10% 16% 10% 16% round 18px)' : 'inset(6% 8% 6% 8% round 14px)' },
    { clipPath: 'inset(0% 0% 0% 0% round 8px)', ease: 'none', scrollTrigger: { trigger: stage, start: 'top 92%', end: 'top 30%', scrub: 0.6 } },
  )
  gsap.fromTo('.pc-shot', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: stage, start: 'top 92%', end: 'top 30%', scrub: 0.6 } })
  // 2. La captura se recorre dentro de la ventana
  gsap.fromTo(
    '.pc-shot',
    { yPercent: 0 },
    { yPercent: -10, ease: 'none', scrollTrigger: { trigger: stage, start: 'top 40%', end: 'bottom 20%', scrub: 0.6 } },
  )
  // 3. El celular entra y su pantalla también se recorre
  gsap.fromTo(
    '.pc-phone',
    { yPercent: 38, rotate: 7, opacity: 0 },
    { yPercent: 0, rotate: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: stage, start: 'top 60%', end: 'top 10%', scrub: 0.8 } },
  )
  gsap.fromTo(
    '.pc-phone img',
    { yPercent: 0 },
    { yPercent: -9, ease: 'none', scrollTrigger: { trigger: stage, start: 'top 20%', end: 'bottom top', scrub: 0.6 } },
  )
  // 4. Número grande que se desliza con el capítulo
  const big = isDesktop ? 12 : 8
  gsap.fromTo('.pc-big', { xPercent: big }, { xPercent: -big, ease: 'none', scrollTrigger: { trigger: root.value, start: 'top bottom', end: 'bottom top', scrub: isDesktop ? true : 0.4 } })
})
</script>

<template>
  <article :id="project.slug" ref="root" class="pc" :aria-labelledby="`${project.slug}-title`">
    <div class="shell">
      <div class="pc-head">
        <p class="pc-meta">
          <span class="tabular">{{ n }} / {{ of }}</span>
          <span class="font-semibold text-fg">{{ project.client }}</span>
          <span>{{ project.sector }}</span>
        </p>
        <span class="pc-big tabular" aria-hidden="true">{{ n }}</span>
      </div>
      <h2 :id="`${project.slug}-title`" v-reveal="'clip'" class="pc-title">{{ project.title }}</h2>
    </div>

    <div v-if="project.shots" class="shell">
      <div class="pc-stage" data-no-parallax>
        <figure class="pc-browser">
          <div class="pc-bar" aria-hidden="true">
            <span class="pc-dots"><i /><i /><i /></span>
            <span class="pc-url">{{ host(project.link) }}</span>
          </div>
          <div class="pc-view">
            <img
              class="pc-shot"
              :src="project.shots.desktop"
              :srcset="`${project.shots.desktopSm} 800w, ${project.shots.desktop} 1440w`"
              sizes="(min-width: 1280px) 1200px, 100vw"
              :alt="`Página de inicio del sitio de ${project.client}`"
              width="1440"
              height="900"
              loading="lazy"
              decoding="async"
            />
          </div>
        </figure>
        <div class="pc-phone">
          <img :src="project.shots.mobile" :alt="`Sitio de ${project.client} en un celular`" width="390" height="844" loading="lazy" decoding="async" />
        </div>
      </div>
    </div>

    <div class="shell">
      <div class="pc-body">
        <p v-reveal="'up'" class="pc-summary">{{ project.summary }}</p>
        <div>
          <ul class="pc-list">
            <li v-for="(d, i) in project.delivered" :key="d" v-reveal="{ variant: 'up', delay: i * 70 }">
              <Check :size="17" class="shrink-0 text-accent" aria-hidden="true" /> {{ d }}
            </li>
          </ul>
          <a v-if="project.link" v-reveal="{ variant: 'up', delay: 200 }" :href="project.link" target="_blank" rel="noopener noreferrer" class="btn btn-black mt-8">
            Visitar el sitio
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </a>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
.pc { position: relative; padding-block: clamp(64px, 9vw, 132px); overflow: hidden; }

.pc-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  padding-top: 18px;
  border-top: 1px solid var(--c-fg);
}
.pc-meta { display: flex; flex-wrap: wrap; gap: 0.35rem 1.4rem; font-size: 0.98rem; color: var(--c-fg-2); }
.pc-big {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(3rem, 1rem + 8vw, 9.5rem);
  line-height: 0.8;
  letter-spacing: -0.06em;
  color: transparent;
  -webkit-text-stroke: 1.2px var(--c-fg);
  opacity: 0.85;
  margin-top: -0.1em;
}
@media (max-width: 639px) { .pc-big { display: none; } }
.pc-title {
  margin-top: clamp(18px, 2.4vw, 32px);
  max-width: 20ch;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.1rem, 1rem + 3.6vw, 4.6rem);
  line-height: 1;
  letter-spacing: -0.045em;
  color: var(--c-fg);
  text-wrap: balance;
}

/* Escenario: ventana de navegador a todo lo ancho + celular sobre la captura */
.pc-stage { position: relative; margin-top: clamp(32px, 5vw, 64px); padding-bottom: 7%; }
.pc-browser {
  margin: 0;
  overflow: hidden;
  border-radius: 8px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  will-change: clip-path;
}
.pc-bar { display: flex; align-items: center; gap: 14px; height: 38px; padding-inline: 14px; border-bottom: 1px solid var(--c-line); }
.pc-dots { display: inline-flex; gap: 6px; }
.pc-dots i { width: 10px; height: 10px; border-radius: 999px; background: var(--c-line-2); }
.pc-url { font-size: 0.84rem; color: var(--c-fg-3); }
.pc-view { position: relative; aspect-ratio: 16 / 9; overflow: hidden; background: var(--c-paper-2); }
.pc-shot { display: block; width: 100%; height: auto; transform-origin: 50% 0; will-change: transform; }

.pc-phone {
  position: absolute;
  right: clamp(-4px, 2vw, 40px);
  bottom: 0;
  width: clamp(104px, 19%, 250px);
  aspect-ratio: 390 / 770;
  overflow: hidden;
  border-radius: clamp(16px, 2.2vw, 30px);
  border: clamp(4px, 0.5vw, 7px) solid #000;
  background: #fff;
  box-shadow: 0 40px 60px -34px rgba(0, 0, 0, 0.5);
  will-change: transform;
}
.pc-phone img { display: block; width: 100%; height: auto; }

.pc-body { display: grid; gap: 28px; margin-top: clamp(28px, 4vw, 56px); }
@media (min-width: 1024px) { .pc-body { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(40px, 6vw, 110px); } }
.pc-summary { max-width: 46ch; font-size: clamp(1.08rem, 1rem + 0.35vw, 1.3rem); line-height: 1.55; color: var(--c-fg); }
.pc-list { border-top: 1px solid var(--c-line-2); }
.pc-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 52px;
  padding-block: 10px;
  border-bottom: 1px solid var(--c-line);
  font-size: 1.02rem;
  color: var(--c-fg);
}
</style>
