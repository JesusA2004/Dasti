<script setup lang="ts">
import { ref } from 'vue'
import { useGsap } from '@/composables/useGsap'

/**
 * Franja de texto gigante en dos renglones que corren en sentidos opuestos.
 * Con el scroll aceleran y cambian de dirección según hacia dónde bajes.
 * Con movimiento reducido quedan quietos.
 */
/** rows: dos renglones de palabras (el segundo va en contorno y en sentido contrario) */
const props = withDefaults(defineProps<{ rows?: string[][]; label?: string }>(), {
  rows: () => [
    ['Software a la medida', 'Sitios web', 'Correo con tu dominio', 'WiFi mesh'],
    ['Equipos y soporte', 'Automatización', 'Punto de venta', 'Asesoría en TI'],
  ],
  label: 'Servicios de DASTI',
})
const root = ref<HTMLElement>()
const rows = props.rows

useGsap(root, ({ gsap, ScrollTrigger }) => {
  const tweens = [...root.value!.querySelectorAll<HTMLElement>('.mq-row')].map((row, i) =>
    gsap.fromTo(row, { xPercent: i ? -50 : 0 }, { xPercent: i ? 0 : -50, duration: 38, ease: 'none', repeat: -1 }),
  )
  let dir = 1
  ScrollTrigger.create({
    trigger: root.value,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (st) => {
      const v = st.getVelocity()
      if (v) dir = v > 0 ? 1 : -1
      const boost = Math.min(7, 1 + Math.abs(v) / 260)
      tweens.forEach((t) => {
        t.timeScale(dir * boost)
        gsap.to(t, { timeScale: dir, duration: 1.2, ease: 'power2.out', overwrite: true })
      })
    },
  })
})
</script>

<template>
  <section ref="root" class="mq" :aria-label="label">
    <div v-for="(r, i) in rows" :key="i" class="mq-line" :class="{ 'mq-line--alt': i }">
      <div class="mq-row" aria-hidden="true">
        <template v-for="n in 2" :key="n">
          <span v-for="w in r" :key="w + n" class="mq-item">{{ w }}<i class="mq-dot" /></span>
        </template>
      </div>
    </div>
    <p class="sr-only">{{ rows.flat().join(', ') }}</p>
  </section>
</template>

<style scoped>
.mq { padding-block: clamp(48px, 8vw, 110px); overflow: hidden; background: #fff; color: #000; --mq-ink: #000; }
:global([data-theme='dark'] .mq) { background: var(--c-paper); color: var(--c-fg); --mq-ink: var(--c-fg); }
.mq-line { overflow: hidden; }
.mq-row { display: flex; width: max-content; will-change: transform; }
.mq-item {
  display: inline-flex;
  align-items: center;
  gap: 0.45em;
  padding-right: 0.45em;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.6rem, 1rem + 6vw, 7.5rem);
  line-height: 1.12;
  letter-spacing: -0.05em;
  white-space: nowrap;
}
.mq-line--alt .mq-item { color: transparent; -webkit-text-stroke: 1.5px var(--mq-ink); }
.mq-dot { display: inline-block; width: 0.22em; height: 0.22em; border-radius: 50%; background: var(--c-accent); }
.mq-line--alt .mq-dot { background: transparent; border: 1.5px solid var(--mq-ink); }
</style>
