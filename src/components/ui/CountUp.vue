<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { formatMXN } from '@/utils/format'

/**
 * Número que cuenta hasta su valor al entrar en pantalla (sólo datos reales:
 * áreas, servicios, formas de atención…). Con movimiento reducido o sin
 * IntersectionObserver muestra el valor final desde el inicio.
 * El valor real siempre está en el DOM para lectores de pantalla.
 */
const props = withDefaults(defineProps<{ to: number; duration?: number; money?: boolean }>(), { duration: 1400, money: false })
const fmt = (n: number) => (props.money ? formatMXN(n) : String(n))

const el = ref<HTMLElement>()
const shown = ref(props.to)
let io: IntersectionObserver | null = null
let raf = 0

onMounted(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
  shown.value = 0
  io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    io?.disconnect()
    const t0 = performance.now()
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / props.duration)
      shown.value = Math.round(props.to * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  }, { threshold: 0.6 })
  if (el.value) io.observe(el.value)
})
onBeforeUnmount(() => {
  io?.disconnect()
  cancelAnimationFrame(raf)
})
</script>

<template>
  <span ref="el" class="tabular"><span aria-hidden="true">{{ fmt(shown) }}</span><span class="sr-only">{{ fmt(to) }}</span></span>
</template>
