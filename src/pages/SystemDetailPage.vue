<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowLeft, ArrowUpRight, Check } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import SystemMock from '@/components/projects/SystemMock.vue'
import { dastiSystems, statusLabel, systemById } from '@/data/dastiSystems'
import { buildWhatsAppUrl } from '@/config/contact'
import { useGsap } from '@/composables/useGsap'

/**
 * /sistemas/<id> — página propia de cada sistema de DASTI.
 * Portada con su pantalla 3D (se endereza con el scroll), qué hace, para
 * quién es y otros sistemas. Pantallas ilustrativas con datos de ejemplo.
 */
const props = defineProps<{ id: string }>()
const sys = computed(() => systemById(props.id)!)
const others = computed(() => {
  const i = dastiSystems.findIndex((s) => s.id === props.id)
  return [1, 2, 3].map((k) => dastiSystems[(i + k) % dastiSystems.length]!)
})
const waUrl = computed(() =>
  buildWhatsAppUrl(`Hola, vi el sistema «${sys.value.name}» en el sitio de DASTI y quiero más información.`),
)

const root = ref<HTMLElement>()
useGsap(root, ({ gsap }) => {
  gsap.fromTo(
    '.sd-render',
    { rotateX: 18, rotateY: -16, scale: 0.92, transformPerspective: 1400 },
    { rotateX: 0, rotateY: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.sd-render', start: 'top 80%', end: 'bottom 30%', scrub: 0.6 } },
  )
  gsap.from('.sd-feat li', { y: 24, opacity: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: '.sd-feat', start: 'top 85%' } })
})
</script>

<template>
  <article v-if="sys" :key="sys.id" ref="root" class="sd pt-[96px]" :aria-labelledby="`sd-${sys.id}`">
    <div class="shell">
      <nav class="sd-crumbs" aria-label="Ruta de navegación">
        <RouterLink to="/proyectos" class="link-u">Proyectos</RouterLink>
        <span aria-hidden="true">/</span>
        <RouterLink to="/sistemas" class="link-u">Sistemas</RouterLink>
        <span aria-hidden="true">/</span>
        <span class="text-fg">{{ sys.name }}</span>
      </nav>

      <div class="sd-hero">
        <div>
          <p class="sd-status animate-fade" style="--d: 60ms">{{ statusLabel[sys.status] }}</p>
          <h1 :id="`sd-${sys.id}`" class="sd-title">
            <span class="line-mask"><span style="--d: 120ms">{{ sys.name }}</span></span>
          </h1>
          <p class="sd-lead animate-rise" style="--d: 240ms">{{ sys.line }}</p>
          <p v-if="sys.next" class="sd-next animate-rise" style="--d: 300ms">{{ sys.next }}</p>
          <div class="sd-cta animate-rise" style="--d: 360ms">
            <a :href="waUrl" target="_blank" rel="noopener noreferrer" class="btn btn-black">
              <WhatsAppIcon :size="17" /> Pedir información
            </a>
            <RouterLink to="/cotizador" class="btn btn-line">
              Cotizar solución <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>
        <figure class="sd-figure" :aria-label="`Pantalla ilustrativa de ${sys.name}`">
          <div class="sd-render"><SystemMock :system="sys" on /></div>
          <figcaption class="sd-cap">Pantalla ilustrativa con datos de ejemplo.</figcaption>
        </figure>
      </div>

      <div class="sd-body">
        <section aria-labelledby="sd-feat-title">
          <h2 id="sd-feat-title" v-reveal="'clip'" class="sd-h2">Qué hace</h2>
          <ul class="sd-feat">
            <li v-for="f in sys.features" :key="f"><Check :size="18" class="shrink-0 text-accent" aria-hidden="true" /> {{ f }}</li>
          </ul>
        </section>
        <section aria-labelledby="sd-aud-title">
          <h2 id="sd-aud-title" v-reveal="'clip'" class="sd-h2">Para quién es</h2>
          <ul class="sd-aud">
            <li v-for="a in sys.audience" :key="a">{{ a }}</li>
          </ul>
          <p class="sd-note">Lo instalamos y lo adaptamos a cómo trabaja tu empresa. Si necesitas algo distinto, lo hacemos a la medida.</p>
        </section>
      </div>

      <section class="sd-more" aria-labelledby="sd-more-title">
        <div class="sd-more-head">
          <h2 id="sd-more-title" class="sd-h2">Otros sistemas de DASTI</h2>
          <RouterLink to="/sistemas" class="sd-all">Ver los {{ dastiSystems.length }} sistemas</RouterLink>
        </div>
        <ul class="sd-others">
          <li v-for="o in others" :key="o.id">
            <RouterLink :to="`/sistemas/${o.id}`" class="sd-other">
              <span class="sd-other-status">{{ statusLabel[o.status] }}</span>
              <span class="sd-other-name">{{ o.name }}</span>
              <span class="sd-other-line">{{ o.line }}</span>
              <ArrowUpRight :size="20" class="sd-other-arrow" aria-hidden="true" />
            </RouterLink>
          </li>
        </ul>
        <RouterLink to="/proyectos" class="sd-back"><ArrowLeft :size="16" aria-hidden="true" /> Volver a proyectos</RouterLink>
      </section>
    </div>
  </article>
</template>

<style scoped>
.sd { padding-bottom: clamp(64px, 9vw, 128px); }
.sd-crumbs { display: flex; flex-wrap: wrap; gap: 8px; padding-top: 24px; font-size: 0.92rem; color: var(--c-fg-3); }

.sd-hero { display: grid; gap: 40px; padding-block: clamp(32px, 5vw, 72px); align-items: center; }
@media (min-width: 1024px) { .sd-hero { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: clamp(40px, 5vw, 96px); } }
.sd-status { font-size: 0.95rem; font-weight: 600; color: var(--c-fg-2); }
.sd-title { margin-top: 10px; font-family: var(--font-display); font-weight: 600; font-size: clamp(2.4rem, 1rem + 4.4vw, 5.2rem); line-height: 0.98; letter-spacing: -0.055em; color: var(--c-fg); text-wrap: balance; }
.sd-lead { margin-top: 20px; max-width: 42ch; font-size: 1.15rem; line-height: 1.55; color: var(--c-fg-2); }
.sd-next { margin-top: 12px; max-width: 42ch; line-height: 1.5; color: var(--c-accent); }
.sd-cta { margin-top: 28px; display: flex; flex-wrap: wrap; gap: 10px; }
.sd-figure { margin: 0; }
.sd-render { transform-origin: 50% 70%; will-change: transform; }
.sd-cap { margin-top: 8px; font-size: 0.86rem; color: var(--c-fg-3); }

.sd-body { display: grid; gap: 48px; padding-top: clamp(24px, 4vw, 56px); border-top: 1px solid var(--c-fg); }
@media (min-width: 1024px) { .sd-body { grid-template-columns: 1fr 1fr; gap: clamp(40px, 5vw, 96px); } }
.sd-h2 { font-family: var(--font-display); font-weight: 600; font-size: clamp(1.7rem, 1rem + 1.8vw, 2.6rem); letter-spacing: -0.04em; color: var(--c-fg); }
.sd-feat { margin-top: 20px; border-top: 1px solid var(--c-line-2); }
.sd-feat li { display: flex; align-items: center; gap: 12px; min-height: 54px; padding-block: 10px; border-bottom: 1px solid var(--c-line); font-size: 1.05rem; color: var(--c-fg); }
.sd-aud { margin-top: 20px; border-top: 1px solid var(--c-line-2); }
.sd-aud li { min-height: 54px; display: flex; align-items: center; padding-block: 10px; border-bottom: 1px solid var(--c-line); font-size: 1.05rem; color: var(--c-fg); }
.sd-note { margin-top: 20px; max-width: 46ch; line-height: 1.55; color: var(--c-fg-2); }

.sd-more { margin-top: clamp(64px, 9vw, 120px); }
.sd-more-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: 12px; padding-bottom: 16px; border-bottom: 1px solid var(--c-fg); }
.sd-all, .sd-back { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font-weight: 600; text-decoration: underline; text-underline-offset: 6px; }
.sd-all:hover, .sd-back:hover { color: var(--c-accent); }
.sd-other { position: relative; display: grid; gap: 4px; padding: 22px 40px 22px 0; border-bottom: 1px solid var(--c-line); color: var(--c-fg); }
.sd-other-status { font-size: 0.88rem; color: var(--c-fg-3); }
.sd-other-name { font-family: var(--font-display); font-weight: 600; font-size: clamp(1.3rem, 1rem + 1vw, 1.9rem); letter-spacing: -0.035em; transition: transform 0.45s var(--ease-out); }
.sd-other-line { color: var(--c-fg-2); line-height: 1.5; }
.sd-other-arrow { position: absolute; right: 4px; top: 50%; translate: 0 -50%; color: var(--c-fg-3); transition: transform 0.35s var(--ease-out), color 0.25s; }
.sd-other:hover .sd-other-name { transform: translateX(8px); }
.sd-other:hover .sd-other-arrow { color: var(--c-accent); transform: rotate(45deg); }
.sd-back { margin-top: 28px; }
@media (prefers-reduced-motion: reduce) { .sd-other-name, .sd-other-arrow { transition: none; } }
</style>
