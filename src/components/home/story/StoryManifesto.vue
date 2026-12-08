<script setup lang="ts">
import { ref } from 'vue'
import type { Component } from 'vue'
import { Code2, Monitor, Wifi, Workflow } from '@lucide/vue'
import { useGsap } from '@/composables/useGsap'

/**
 * Capítulo 1 · Manifiesto. Frase grande cuyas palabras se «encienden» una a
 * una con el scroll. A un lado, en su propia columna (nunca sobre el texto),
 * un cubo 3D en CSS gira y muestra en cada cara lo que dice la frase:
 * software, red, equipos y automatización.
 * Escritorio: la sección queda fija mientras se enciende la frase.
 * Celular: sin fijar; el cubo va debajo del texto, más chico.
 */
/**
 * text: la frase. faces: las cuatro caras del cubo (ícono + palabra).
 * pin: fijar la sección en escritorio mientras se enciende (por defecto sí).
 */
interface Face { label: string; icon: Component }
const props = withDefaults(defineProps<{ text?: string; faces?: Face[]; label?: string; pin?: boolean }>(), {
  text: 'Somos el equipo de tecnología que tu empresa no tiene que contratar. Hacemos el software, montamos la red, cuidamos los equipos y automatizamos lo repetitivo para que tú te dediques a tu negocio.',
  faces: () => [
    { label: 'Software', icon: Code2 },
    { label: 'Red', icon: Wifi },
    { label: 'Equipos', icon: Monitor },
    { label: 'Automatización', icon: Workflow },
  ],
  label: 'Quiénes somos',
  pin: true,
})
const root = ref<HTMLElement>()
const words = props.text.split(' ').map((w) => ({ w }))
const SIDES = ['front', 'right', 'back', 'left']
const faces = props.faces.slice(0, 4).map((f, i) => ({ ...f, side: SIDES[i]! }))

const navH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 64

useGsap(root, ({ gsap, isDesktop }) => {
  const el = root.value
  if (!el) return
  const ws = el.querySelectorAll('.mw')
  gsap.set(ws, { opacity: 0.14 })
  const tl = gsap.timeline({
    scrollTrigger: props.pin
      ? isDesktop
        ? { trigger: el, start: 'top top', end: '+=130%', pin: true, anticipatePin: 1, scrub: 0.6 }
        : // Celular: se fija justo bajo la barra de navegación
          { trigger: el, start: () => `top ${navH()}px`, end: '+=110%', pin: true, anticipatePin: 1, scrub: 0.6, invalidateOnRefresh: true }
      : { trigger: el.querySelector('.mtext'), start: 'top 85%', end: 'bottom 30%', scrub: 0.6 },
  })
  tl.to(ws, { opacity: 1, stagger: 0.08, duration: 0.3, ease: 'none' }, 0)
  // El cubo da tres cuartos de vuelta mientras se lee la frase
  tl.fromTo('.cube', { rotateY: 25, rotateX: -18 }, { rotateY: -270 + 25, rotateX: -8, ease: 'none', duration: tl.duration() }, 0)
})
</script>

<template>
  <section ref="root" class="manifesto" :aria-label="label">
    <div class="shell mgrid">
      <p class="mtext">
        <template v-for="(x, i) in words" :key="i">
          <span class="mw">{{ x.w }}</span>{{ ' ' }}
        </template>
      </p>

      <div class="cube-stage" aria-hidden="true">
        <div class="cube-float">
          <div class="cube">
            <div v-for="f in faces" :key="f.side" class="face" :class="`face--${f.side}`">
              <component :is="f.icon" :size="56" :stroke-width="1.4" />
              <span>{{ f.label }}</span>
            </div>
            <div class="face face--top"><span class="cube-logo">DASTI</span></div>
            <div class="face face--bottom" />
          </div>
        </div>
        <div class="cube-shadow" />
      </div>
    </div>
  </section>
</template>

<style scoped>
.manifesto {
  position: relative;
  min-height: 100svh;
  display: grid;
  align-items: center;
  padding-block: 14vh;
  overflow: hidden;
  background: #fff;
  color: #000;
}
:global([data-theme='dark'] .manifesto) { background: var(--c-paper); color: var(--c-fg); }

.mgrid { display: grid; gap: 56px; align-items: center; }
@media (min-width: 1024px) { .mgrid { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 64px; } }

.mtext {
  max-width: 21ch;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.1rem, 1rem + 3vw, 4.2rem);
  line-height: 1.02;
  letter-spacing: -0.045em;
}

/* ── Cubo 3D (CSS) ── */
.cube-stage {
  --s: clamp(150px, 20vw, 280px);
  position: relative;
  display: grid;
  place-items: center;
  height: calc(var(--s) * 1.9);
  perspective: 1100px;
}
.cube-float { animation: cube-bob 4.5s ease-in-out infinite; transform-style: preserve-3d; }
@keyframes cube-bob { 50% { transform: translateY(-14px); } }
.cube {
  position: relative;
  width: var(--s);
  height: var(--s);
  transform-style: preserve-3d;
  transform: rotateX(-18deg) rotateY(25deg);
}
.face {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 14px;
  background: #fff;
  color: #000;
  border: 2px solid #000;
  border-radius: 10px;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(0.9rem, 0.7rem + 0.5vw, 1.25rem);
  letter-spacing: -0.02em;
  backface-visibility: hidden;
}
.face--front { transform: translateZ(calc(var(--s) / 2)); }
.face--right { transform: rotateY(90deg) translateZ(calc(var(--s) / 2)); }
.face--back { transform: rotateY(180deg) translateZ(calc(var(--s) / 2)); }
.face--left { transform: rotateY(-90deg) translateZ(calc(var(--s) / 2)); }
.face--top { transform: rotateX(90deg) translateZ(calc(var(--s) / 2)); background: #000; color: #fff; }
.face--bottom { transform: rotateX(-90deg) translateZ(calc(var(--s) / 2)); background: #000; }
.face--right, .face--left { background: #F2F2F2; }
.face :deep(svg) { color: inherit; }
.face--front :deep(svg) { color: var(--c-accent); }
.cube-logo { font-weight: 700; font-size: clamp(1.2rem, 0.8rem + 1vw, 2rem); letter-spacing: -0.04em; }
.cube-shadow {
  position: absolute;
  bottom: 4%;
  left: 50%;
  width: calc(var(--s) * 1.1);
  height: 22px;
  translate: -50% 0;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(0, 0, 0, 0.22), transparent);
  animation: shadow-bob 4.5s ease-in-out infinite;
}
@keyframes shadow-bob { 50% { scale: 0.85; opacity: 0.7; } }
:global([data-theme='dark'] .face) { border-color: #fff; }

@media (max-width: 1023px) {
  /* Celular: todo cabe en una pantalla (texto + cubo), sin huecos arriba */
  .manifesto { min-height: 0; align-items: start; padding-block: 28px 24px; }
  .mgrid { gap: 12px; }
  .mtext { font-size: clamp(1.75rem, 1rem + 4.2vw, 2.6rem); }
  .cube-stage { --s: clamp(104px, 28vw, 170px); height: calc(var(--s) * 1.7); }
}
@media (prefers-reduced-motion: reduce) {
  .cube-float, .cube-shadow { animation: none; }
}
</style>
