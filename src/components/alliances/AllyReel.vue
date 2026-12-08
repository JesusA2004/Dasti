<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AllyWordmark from '@/components/alliances/AllyWordmark.vue'
import type { Alliance } from '@/data/alliances'
import { allyLook, brandStyle, loadAllyFont, relationLabel } from '@/components/alliances/allyLook'
import { useGsap } from '@/composables/useGsap'

/**
 * Carrete de aliados (/alianzas). Un panel a pantalla completa por aliado,
 * cada uno con SU identidad (colores, tipografía, logotipo y su detalle
 * gráfico: toldo de Mova, capas de Krea Lab, filete dorado de Nexora).
 * - Escritorio: la sección se queda fija y los paneles corren de lado con
 *   el scroll; la foto y el texto de cada panel entran con su propio ritmo.
 * - Celular/tableta y movimiento reducido: paneles uno debajo del otro.
 */
const props = defineProps<{ items: Alliance[] }>()
const root = ref<HTMLElement>()

/* Krea Lab se presenta en el marino de su logotipo (está hecho para fondo oscuro) */
const panelStyle = (a: Alliance) => ({
  ...brandStyle(a),
  ...(a.logoOnDark
    ? {
        '--b-bg': '#111627',
        '--b-text': '#FDE8D5',
        '--b-muted': 'rgba(253, 232, 213, 0.74)',
        '--b-accent': '#00DACE',
        '--b-accent-deep': '#5CE5DB',
        '--b-on-accent': '#111627',
        '--b-line': 'rgba(92, 229, 219, 0.22)',
      }
    : {}),
})

onMounted(() => props.items.forEach(loadAllyFont))

useGsap(root, ({ gsap, isDesktop }) => {
  const el = root.value!
  const track = el.querySelector<HTMLElement>('.reel-track')
  const panels = gsap.utils.toArray<HTMLElement>('.reel-panel')
  if (!track || !panels.length) return

  if (!isDesktop) {
    // Sin fijar: cada panel abre su foto como ventana mientras entra (con
    // profundidad dentro del marco) y su texto sube después
    panels.forEach((p) => {
      const frame = p.querySelector('.rp-photo')
      const photo = p.querySelector('.rp-photo-in')
      if (frame && photo) {
        gsap.fromTo(frame, { clipPath: 'inset(8% 6% 8% 6% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 6px)', ease: 'none', scrollTrigger: { trigger: frame, start: 'top 95%', end: 'top 45%', scrub: 0.5 } })
        gsap.fromTo(photo, { yPercent: -5, scale: 1.16 }, { yPercent: 5, scale: 1.11, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: 0.5 } })
      }
      gsap.from(p.querySelectorAll('.rp-in'), { y: 40, opacity: 0, stagger: 0.08, duration: 0.8, scrollTrigger: { trigger: p.querySelector('.rp-text'), start: 'top 85%' } })
    })
    return
  }

  el.classList.add('is-reel')
  const distance = () => track.scrollWidth - window.innerWidth
  const slide = gsap.to(track, {
    x: () => -distance(),
    ease: 'none',
    scrollTrigger: {
      trigger: el,
      start: 'top top',
      end: () => '+=' + distance(),
      pin: true,
      scrub: 0.7,
      invalidateOnRefresh: true,
    },
  })

  // Barra de avance del carrete
  gsap.fromTo('.reel-progress i', { scaleX: 1 / panels.length }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: () => '+=' + distance(), scrub: true } })

  panels.forEach((p, i) => {
    const photo = p.querySelector('.rp-photo-in')
    const texts = p.querySelectorAll('.rp-in')
    // Foto: dentro de su marco se desliza en sentido contrario (profundidad)
    if (photo) {
      gsap.fromTo(photo, { xPercent: 14, scale: 1.12 }, { xPercent: -14, scale: 1, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } })
    }
    if (i === 0) return
    // Texto: llega un poco después que el panel
    gsap.from(texts, { x: 90, opacity: 0, duration: 0.5, stagger: 0.05, ease: 'power2.out', scrollTrigger: { trigger: p, containerAnimation: slide, start: 'left 90%', end: 'left 40%', scrub: true } })
  })
})
</script>

<template>
  <section ref="root" class="reel" aria-label="Aliados">
    <div class="reel-track">
      <article
        v-for="(a, i) in items"
        :key="a.slug"
        class="reel-panel"
        :class="`reel-panel--${a.slug}`"
        :style="panelStyle(a)"
        :aria-labelledby="`reel-${a.slug}`"
      >
        <span class="rp-deco" aria-hidden="true"><i /><i /><i /></span>
        <div class="rp-inner shell">
          <div class="rp-text">
            <p class="rp-in rp-meta">
              <span class="tabular">{{ String(i + 1).padStart(2, '0') }} / {{ String(items.length).padStart(2, '0') }}</span>
              <span>{{ relationLabel(a.relation) }}</span>
            </p>
            <h2 :id="`reel-${a.slug}`" class="rp-in rp-mark">
              <RouterLink :to="a.route" class="rp-mark-link" :aria-label="`${a.displayName}: ${a.specialty}`">
                <AllyWordmark :ally="a" size="lg" />
              </RouterLink>
            </h2>
            <p class="rp-in rp-specialty">{{ a.specialty }}</p>
            <p class="rp-in rp-motto">{{ a.headline }}</p>
            <p class="rp-in rp-summary">{{ a.summary }}</p>
            <RouterLink :to="a.route" class="rp-in rp-btn">
              Conocer a {{ a.displayName }} <ArrowUpRight :size="17" aria-hidden="true" />
            </RouterLink>
          </div>
          <div class="rp-photo" data-no-parallax>
            <div class="rp-photo-in">
              <SitePhoto :photo="allyLook(a).hero" ratio="4/5" :rounded="false" sizes="(min-width: 1024px) 38vw, 100vw" />
            </div>
          </div>
        </div>
      </article>
    </div>
    <div class="reel-progress" aria-hidden="true"><i /></div>
  </section>
</template>

<style scoped>
.reel { position: relative; overflow: hidden; }
.reel-track { display: flex; flex-direction: column; }
.reel-panel {
  position: relative;
  flex-shrink: 0;
  background: var(--b-bg);
  color: var(--b-text);
  padding-block: clamp(56px, 10vw, 96px);
}
.rp-inner { display: grid; gap: 36px; }
.rp-photo { order: -1; overflow: hidden; border-radius: 6px; }
.rp-photo-in { will-change: transform; }

.rp-meta { display: flex; flex-wrap: wrap; gap: 0.3rem 1.2rem; font-size: 0.95rem; color: var(--b-muted); }
.rp-mark { margin-top: 18px; }
.rp-mark-link { display: inline-block; border-radius: 6px; }
.rp-mark-link:focus-visible { outline: 2px solid var(--b-accent); outline-offset: 4px; }
.rp-specialty { margin-top: 14px; font-size: 1.05rem; font-weight: 600; color: var(--b-accent); }
.rp-motto {
  margin-top: 18px;
  max-width: 18ch;
  font-family: var(--b-display);
  font-weight: 700;
  font-size: clamp(2rem, 1rem + 2.6vw, 3.6rem);
  line-height: 1;
  letter-spacing: -0.03em;
  text-wrap: balance;
}
.reel-panel--nexora .rp-motto { font-weight: 400; letter-spacing: -0.01em; }
.reel-panel--mova .rp-motto { font-variation-settings: 'SOFT' 100, 'WONK' 1; font-weight: 750; }
.rp-summary { margin-top: 16px; max-width: 46ch; font-size: 1.04rem; line-height: 1.55; color: var(--b-muted); }
.rp-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 52px;
  margin-top: 28px;
  padding: 0.6rem 1.4rem;
  border-radius: 999px;
  font-weight: 600;
  color: var(--b-on-accent);
  background: var(--b-accent);
  transition: background-color 0.25s ease, transform 0.3s var(--ease-out);
}
.rp-btn:hover { background: var(--b-accent-deep); transform: translateY(-2px); }
.rp-btn:focus-visible { outline: 2px solid var(--b-text); outline-offset: 3px; }

/* Detalle gráfico de cada marca */
.rp-deco { position: absolute; left: 0; right: 0; top: 0; display: block; pointer-events: none; }
.rp-deco i { display: none; }
.reel-panel--mova .rp-deco {
  height: 40px;
  background:
    radial-gradient(circle at 16px 0, var(--b-accent) 15.5px, transparent 16.5px) 0 26px / 64px 16px repeat-x,
    radial-gradient(circle at 48px 0, #F9DCC4 15.5px, transparent 16.5px) 0 26px / 64px 16px repeat-x,
    repeating-linear-gradient(90deg, var(--b-accent) 0 32px, #F9DCC4 32px 64px) 0 0 / 100% 26px no-repeat;
}
.reel-panel--krea-lab .rp-deco { top: auto; bottom: 0; }
.reel-panel--krea-lab .rp-deco i { display: block; height: 8px; }
.reel-panel--krea-lab .rp-deco i:nth-child(1) { background: #5CE5DB; }
.reel-panel--krea-lab .rp-deco i:nth-child(2) { background: #00DACE; }
.reel-panel--krea-lab .rp-deco i:nth-child(3) { background: #0A8F86; }
.reel-panel--nexora .rp-deco { top: auto; bottom: 0; height: 1px; background: linear-gradient(90deg, transparent, var(--b-accent), transparent); }

.reel-progress { display: none; }

@media (min-width: 1024px) {
  .rp-inner { grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr); align-items: center; gap: clamp(40px, 5vw, 96px); }
  .rp-photo { order: 0; }
}

/* Escritorio con animación: carrete horizontal fijo */
.reel.is-reel { height: 100svh; }
.reel.is-reel .reel-track { flex-direction: row; height: 100%; width: max-content; will-change: transform; }
.reel.is-reel .reel-panel { width: 100vw; height: 100%; display: flex; align-items: center; padding-block: calc(var(--nav-h) + 12px) 48px; }
.reel.is-reel .rp-inner { width: 100%; }
.reel.is-reel .rp-photo { max-height: calc(100svh - var(--nav-h) - 110px); aspect-ratio: 4 / 5; justify-self: end; width: min(100%, 520px); }
.reel.is-reel .rp-photo-in, .reel.is-reel .rp-photo :deep(.site-photo), .reel.is-reel .rp-photo :deep(.site-photo__frame) { height: 100%; }
.reel.is-reel .rp-photo :deep(.site-photo__frame) { aspect-ratio: auto !important; }
.reel.is-reel .rp-photo :deep(img) { height: 100%; object-fit: cover; }
.reel.is-reel .reel-progress {
  display: block;
  position: absolute;
  left: max(24px, 5vw);
  right: max(24px, 5vw);
  bottom: 44px;
  height: 2px;
  background: rgba(127, 127, 127, 0.3);
  mix-blend-mode: difference;
}
.reel.is-reel .reel-progress i { display: block; height: 100%; background: #fff; transform-origin: left; }
.reel.is-reel .rp-mark :deep(.wm-img--lg) { height: clamp(90px, 9vw, 130px); }
.reel.is-reel .rp-mark :deep(.wm-img--dark.wm-img--lg) { height: clamp(140px, 14vw, 200px); }
</style>
