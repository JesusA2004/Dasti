import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * Pausa las animaciones ambientales (CSS, en bucle) de una figura cuando sale
 * de pantalla. Devuelve la ref para el elemento raíz y un booleano reactivo
 * que se refleja como `data-paused` en el SVG (ver visuals.css).
 */
export function useAmbient() {
  const el = ref<Element>()
  const paused = ref(false)
  let io: IntersectionObserver | null = null

  onMounted(() => {
    if (!el.value || typeof IntersectionObserver === 'undefined') return
    io = new IntersectionObserver(([entry]) => {
      paused.value = !entry.isIntersecting
    })
    io.observe(el.value)
  })
  onBeforeUnmount(() => io?.disconnect())

  return { el, paused }
}
