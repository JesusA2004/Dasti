import { onMounted, onBeforeUnmount, type Ref } from 'vue'
import type { gsap as GsapType } from 'gsap'
import type { ScrollTrigger as ScrollTriggerType } from 'gsap/ScrollTrigger'

/**
 * useGsap — punto único de entrada a GSAP + ScrollTrigger.
 *
 * - Carga GSAP de forma diferida (no entra en el bundle inicial).
 * - Ejecuta `setup` dentro de un gsap.context() acotado a `scope`, de modo que
 *   TODAS las animaciones y ScrollTriggers se revierten al desmontar
 *   (sin fugas ni animaciones duplicadas al navegar entre páginas).
 * - Con prefers-reduced-motion NO ejecuta `setup` (el contenido queda en su
 *   estado final por CSS). Opcionalmente ejecuta `reduced`.
 * - El contenido nunca depende de JS para ser visible: el estado inicial
 *   oculto debe aplicarse desde el propio `setup` (gsap.from / fromTo).
 *
 *   useGsap(root, ({ gsap, ScrollTrigger, isDesktop }) => { ... })
 */
export interface GsapKit {
  gsap: typeof GsapType
  ScrollTrigger: typeof ScrollTriggerType
  /** true en pantallas ≥ 1024px con puntero fino (efectos costosos permitidos) */
  isDesktop: boolean
}

let loader: Promise<Omit<GsapKit, 'isDesktop'>> | null = null

export function loadGsap() {
  if (!loader) {
    loader = Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([g, st]) => {
      const gsap = g.gsap
      const ScrollTrigger = st.ScrollTrigger
      gsap.registerPlugin(ScrollTrigger)
      // Celular: la barra de direcciones que aparece/desaparece no recalcula
      // (evita saltos en animaciones ligadas al scroll)
      ScrollTrigger.config({ ignoreMobileResize: true })
      // Celular: las fotos cargan conforme se baja y alargan la página; sin
      // recalcular, las animaciones se disparan donde ya no está el lector.
      // Recalcula cuando cambia el alto del contenido (y al terminar de cargar).
      if (typeof window !== 'undefined' && 'ResizeObserver' in window) {
        let lastH = document.body.scrollHeight
        let t = 0
        new ResizeObserver(() => {
          const h = document.body.scrollHeight
          if (Math.abs(h - lastH) < 40) return
          lastH = h
          window.clearTimeout(t)
          t = window.setTimeout(() => ScrollTrigger.refresh(), 200)
        }).observe(document.body)
        window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true })
      }
      gsap.defaults({ ease: 'power3.out', duration: 0.9 })
      return { gsap, ScrollTrigger }
    })
  }
  return loader
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export function isDesktopPointer() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(min-width: 1024px) and (pointer: fine)').matches
}

export function useGsap(
  scope: Ref<HTMLElement | undefined | null>,
  setup: (kit: GsapKit) => void | (() => void),
  opts: { reduced?: (kit: GsapKit) => void } = {},
) {
  let ctx: { revert: () => void } | null = null
  let extraCleanup: void | (() => void)
  let disposed = false

  onMounted(async () => {
    const reduced = prefersReducedMotion()
    if (reduced && !opts.reduced) return
    const kit = await loadGsap()
    if (disposed || !scope.value) return
    const full: GsapKit = { ...kit, isDesktop: isDesktopPointer() }
    ctx = kit.gsap.context(() => {
      extraCleanup = reduced ? opts.reduced?.(full) : setup(full)
    }, scope.value)
    // Recalcula posiciones tras cargar fuentes/imágenes
    requestAnimationFrame(() => kit.ScrollTrigger.refresh())
  })

  onBeforeUnmount(() => {
    disposed = true
    if (typeof extraCleanup === 'function') extraCleanup()
    ctx?.revert()
    ctx = null
  })
}
