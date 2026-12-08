<script setup lang="ts">
import { ref } from 'vue'
import { useGsap } from '@/composables/useGsap'

/**
 * Qué significa DASTI. Momento principal de /nosotros.
 *
 * Escritorio: la escena se queda fija. Las cinco iniciales empiezan juntas,
 * enormes, formando «DASTI»; con el scroll bajan a su renglón y cada una se
 * despliega en su palabra: Desarrollo de · Aplicación y · Soluciones en ·
 * Tecnologías de la · Información. A un lado, lo que significa cada parte se
 * enciende al llegar su renglón.
 * Celular: sin fijar; cada renglón se despliega al entrar en pantalla.
 * Sin JS o con movimiento reducido: el nombre completo, visible y quieto.
 */
const rows = [
  { initial: 'D', rest: 'esarrollo de', part: 0 },
  { initial: 'A', rest: 'plicación y', part: 1 },
  { initial: 'S', rest: 'oluciones en', part: 2 },
  { initial: 'T', rest: 'ecnologías de la', part: 3 },
  { initial: 'I', rest: 'nformación', part: 3 },
]
const parts = [
  { word: 'Desarrollo', note: 'Construimos software, sitios y automatizaciones.' },
  { word: 'Aplicación', note: 'Los instalamos y ponemos a trabajar en tu empresa.' },
  { word: 'Soluciones', note: 'Cada uno parte de un problema concreto de tu operación.' },
  { word: 'Tecnologías de la Información', note: 'Software, redes, correo, equipos y soporte.' },
]

const root = ref<HTMLElement>()
const stage = ref<HTMLElement>()

useGsap(root, ({ gsap, isDesktop }) => {
  const el = root.value
  const st = stage.value
  if (!el || !st) return
  const q = gsap.utils.selector(el)
  const initials = q<HTMLElement>('[data-initial]')
  const rests = q<HTMLElement>('[data-rest]')
  const notes = q<HTMLElement>('[data-note]')

  if (!isDesktop) {
    // Celular / tableta: cada renglón se despliega al entrar, sin fijar
    q<HTMLElement>('[data-row]').forEach((row, i) => {
      gsap.fromTo(
        rests[i]!,
        { clipPath: 'inset(0% 100% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          ease: 'none',
          scrollTrigger: { trigger: row, start: 'top 88%', end: 'top 60%', scrub: 0.5 },
        },
      )
    })
    return
  }

  /*
   * Posición inicial: las iniciales en una sola línea, centradas en la escena
   * y más grandes. offsetLeft/offsetTop no dependen de transform, así que se
   * pueden volver a medir al recalcular (resize) sin deshacer la animación.
   */
  const layout = () => {
    const widths = initials.map((n) => n.offsetWidth)
    const sum = widths.reduce((a, b) => a + b, 0)
    const s = Math.min(3.2, (st.clientWidth * 0.86) / sum, (st.clientHeight * 0.6) / initials[0]!.offsetHeight)
    const h = initials[0]!.offsetHeight * s
    const x0 = (st.clientWidth - sum * s) / 2
    const y0 = (st.clientHeight - h) / 2
    let acc = 0
    return {
      s,
      at: initials.map((n, i) => {
        const x = x0 + acc - n.offsetLeft
        acc += widths[i]! * s
        return { x, y: y0 - n.offsetTop }
      }),
    }
  }
  let pos = layout()

  gsap.set(initials, { transformOrigin: '0 0' })
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: el,
      start: 'top top',
      end: '+=260%',
      pin: true,
      scrub: 0.7,
      invalidateOnRefresh: true,
      onRefreshInit: () => {
        gsap.set(initials, { clearProps: 'x,y,scale' })
        pos = layout()
      },
    },
  })

  tl.fromTo(
    initials,
    { x: (i: number) => pos.at[i]!.x, y: (i: number) => pos.at[i]!.y, scale: () => pos.s },
    { x: 0, y: 0, scale: 1, duration: 1, stagger: 0.06, ease: 'power2.inOut' },
    0,
  )
  tl.fromTo(notes, { opacity: 0.22 }, { opacity: 0.22, duration: 0.01 }, 0)
  rows.forEach((r, i) => {
    const at = 1.25 + i * 0.55
    tl.fromTo(rests[i]!, { clipPath: 'inset(-10% 100% -10% 0%)' }, { clipPath: 'inset(-10% 0% -10% 0%)', duration: 0.5 }, at)
    if (i === 0 || rows[i - 1]!.part !== r.part) {
      tl.to(notes[r.part]!, { opacity: 1, duration: 0.3 }, at + 0.1)
    }
  })
  tl.to({}, { duration: 0.5 })
})
</script>

<template>
  <section class="section acro-sec" aria-labelledby="meaning-title">
    <div class="shell">
      <div class="grid gap-6 lg:grid-cols-12 lg:gap-10">
        <h2 id="meaning-title" v-reveal="'clip'" class="display-2 text-balance text-fg lg:col-span-7">
          Un nombre que dice lo que hacemos.
        </h2>
        <p v-reveal="{ variant: 'up', delay: 100 }" class="text-[1.03rem] leading-relaxed text-fg-2 lg:col-span-4 lg:col-start-9 lg:self-end">
          DASTI son las iniciales de Desarrollo de Aplicación y Soluciones en Tecnologías de la Información. Cada letra
          es una parte del trabajo.
        </p>
      </div>
    </div>

    <div ref="root" class="acro-pin" data-no-parallax>
      <div class="shell acro-grid">
        <div ref="stage" class="acro-stage">
          <p class="acro-name">
            <span v-for="(r, i) in rows" :key="r.initial" data-row class="acro-row">
              <span data-initial class="acro-initial">{{ r.initial }}</span><span data-rest class="acro-rest">{{ r.rest }}</span><template v-if="i < rows.length - 1">{{ ' ' }}</template>
            </span>
          </p>
        </div>

        <ol class="acro-notes">
          <li v-for="p in parts" :key="p.word" data-note class="acro-note">
            <span class="title-4 block text-fg">{{ p.word }}</span>
            <span class="mt-1.5 block text-[0.98rem] leading-relaxed text-fg-2">{{ p.note }}</span>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>

<style scoped>
.acro-sec { padding-bottom: 0; }
.acro-pin {
  position: relative;
  padding-block: clamp(40px, 6vw, 72px) clamp(64px, 9vw, 128px);
  background: var(--c-paper);
}
.acro-grid { display: grid; gap: 48px; }
.acro-stage { position: relative; min-width: 0; container-type: inline-size; }
.acro-name {
  margin: 0;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: min(12.4cqi, 4.2rem);
  line-height: 1;
  letter-spacing: -0.05em;
  color: var(--c-fg);
}
.acro-row { display: block; white-space: nowrap; padding-block: 0.05em; }
.acro-initial { display: inline-block; will-change: transform; }
.acro-rest { display: inline-block; color: var(--c-fg); }
.acro-notes { display: grid; gap: 0; border-top: 1px solid var(--c-line-2); }
.acro-note { padding-block: 18px; border-bottom: 1px solid var(--c-line); }

@media (min-width: 1024px) {
  /* La escena ocupa la pantalla mientras está fija */
  .acro-pin { min-height: 100svh; display: grid; align-items: center; padding-block: 0; }
  .acro-grid {
    grid-template-columns: minmax(0, 8fr) minmax(0, 3.4fr);
    align-items: center;
    gap: clamp(32px, 4vw, 72px);
  }
  .acro-stage { height: min(86svh, 780px); display: grid; align-content: center; }
  .acro-name { font-size: min(14svh, 12.4cqi); line-height: 0.98; }
  .acro-note { padding-block: 22px; }
}
</style>
