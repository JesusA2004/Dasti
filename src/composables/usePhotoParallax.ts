import type { Ref } from 'vue'
import { useGsap } from './useGsap'

/**
 * Parallax moderado para fotografías (DESIGN.md §7–8).
 * Mueve sólo `transform` de los elementos `[data-par]` dentro de `root`
 * mientras cruzan la pantalla (en celular / tableta, la mitad); con
 * movimiento reducido no hace nada. `data-par="1.5"` ajusta la intensidad.
 */
export function usePhotoParallax(root: Ref<HTMLElement | undefined | null>, amount = 16) {
  useGsap(root, ({ gsap, isDesktop }) => {
    if (!root.value) return
    // Celular / tableta: la mitad del recorrido
    const amp = isDesktop ? amount : amount / 2
    root.value.querySelectorAll<HTMLElement>('[data-par]').forEach((el) => {
      const d = Number(el.dataset.par || 1) * amp
      gsap.fromTo(
        el,
        { y: d },
        { y: -d, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } },
      )
    })
  })
}
