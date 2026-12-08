import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue'
import { useRoute } from 'vue-router'
import { isDesktopPointer, loadGsap, prefersReducedMotion } from '@/composables/useGsap'

/**
 * Movimiento común a todo el sitio (se monta una vez en App.vue).
 *
 * - Desplazamiento suave (Lenis) sincronizado con ScrollTrigger.
 * - Parallax de fotos: toda <SitePhoto> dentro de <main> se desplaza un poco
 *   dentro de su marco al hacer scroll. Usa las propiedades `translate` y
 *   `scale` (no `transform`), así no choca con la entrada de v-reveal.
 *   Excluir con data-no-parallax en la foto o en un contenedor.
 * - Botones magnéticos: .btn se acerca un poco al cursor.
 * - Barra de avance de lectura (progressEl).
 *
 * Lenis y botones magnéticos: sólo escritorio con puntero fino. El parallax
 * de fotos también corre en celular / tableta, más corto (scroll nativo).
 * Nada de esto corre con movimiento reducido (salvo la barra de avance)
 * ni en el panel de administración.
 */
/* Lenis activo (si hay). Los desplazamientos programados deben pasar por
   scrollToY: un window.scrollTo suave pelea con Lenis y se queda a medias. */
let activeLenis: { scrollTo(t: number | HTMLElement, o?: object): void } | null = null

/** Desplaza la página a una posición o elemento, con o sin Lenis. */
export function scrollToY(target: number | HTMLElement, offset = 0) {
  const reduced = prefersReducedMotion()
  const dest = () => (typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY - offset)
  // Si algo interrumpe el viaje (inercia, otra animación), termina de llegar sin pedir otro clic
  const ensure = () => {
    if (Math.abs(window.scrollY - Math.max(0, dest())) > 4) {
      if (activeLenis) activeLenis.scrollTo(target, { offset: -offset, immediate: true, force: true })
      else window.scrollTo({ top: dest(), behavior: 'auto' })
    }
  }
  if (activeLenis && !reduced) {
    activeLenis.scrollTo(target, { offset: -offset, duration: 1.2, lock: true, force: true, onComplete: ensure })
    window.setTimeout(ensure, 1700)
    return
  }
  window.scrollTo({ top: dest(), behavior: reduced ? 'auto' : 'smooth' })
  window.setTimeout(ensure, 1400)
}

/**
 * Al cambiar de página hay que empezar hasta arriba. Con Lenis no basta el
 * scrollTo nativo del router: Lenis conserva su propia posición (o su
 * animación en curso) y devuelve la página abajo. El router marca el salto y
 * la transición de App lo ejecuta justo cuando la página nueva entra.
 */
let topPending = false
export function requestTopOnEnter() {
  topPending = true
  jumpToTop()
}
export function flushTopOnEnter() {
  if (!topPending) return
  topPending = false
  jumpToTop()
}
function jumpToTop() {
  if (activeLenis) activeLenis.scrollTo(0, { immediate: true, force: true })
  window.scrollTo({ top: 0, behavior: 'auto' })
}

export function useSiteMotion(progressEl: Ref<HTMLElement | undefined>) {
  const route = useRoute()
  let lenis: { destroy(): void; scrollTo(t: number | HTMLElement, o?: object): void; resize(): void } | null = null
  let ctx: { revert(): void } | null = null
  let disposed = false
  let timer = 0
  const cleanups: (() => void)[] = []

  const enabled = () => !prefersReducedMotion() && isDesktopPointer()
  const isAdmin = () => route.path.startsWith('/admin')

  async function setupLenis() {
    if (lenis || !enabled() || isAdmin()) return
    const [{ default: Lenis }, { gsap, ScrollTrigger }] = await Promise.all([import('lenis'), loadGsap(), import('lenis/dist/lenis.css')])
    if (disposed || lenis) return
    const l = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 })
    l.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => l.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    lenis = l
    activeLenis = l
    cleanups.push(() => {
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33)
      l.destroy()
      lenis = null
      activeLenis = null
    })
  }

  async function setupPage() {
    ctx?.revert()
    ctx = null
    if (prefersReducedMotion() || isAdmin()) return
    const desktop = isDesktopPointer()
    const { gsap, ScrollTrigger } = await loadGsap()
    if (disposed) return
    const main = document.getElementById('contenido')
    if (!main) return
    // Celular / tableta: recorrido más corto y menos zoom (más ligero, sin Lenis)
    const amp = desktop ? 6 : 3.5
    ctx = gsap.context(() => {
      main.querySelectorAll<HTMLImageElement>('.site-photo__frame img').forEach((img) => {
        if (img.closest('[data-no-parallax]')) return
        const frame = img.parentElement!
        if (frame.offsetHeight < 140) return
        gsap.fromTo(
          img,
          { '--py': `${-amp}%` },
          {
            '--py': `${amp}%`,
            ease: 'none',
            scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: desktop ? true : 0.4 },
          },
        )
        img.classList.add('has-parallax')
        if (!desktop) img.classList.add('has-parallax--lite')
      })
    }, main)
    ScrollTrigger.refresh()
    lenis?.resize()
  }

  /* Botones magnéticos (delegado) */
  function onMove(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return
    const btn = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('.btn')
    if (!btn) return
    const r = btn.getBoundingClientRect()
    const x = (e.clientX - r.left - r.width / 2) * 0.18
    const y = (e.clientY - r.top - r.height / 2) * 0.3
    btn.style.translate = `${x}px ${y}px`
    btn.dataset.mag = '1'
  }
  function onOut(e: PointerEvent) {
    const btn = (e.target as HTMLElement | null)?.closest?.<HTMLElement>('.btn')
    if (!btn || btn.contains(e.relatedTarget as Node)) return
    btn.style.translate = ''
  }

  /* Barra de avance */
  let raf = 0
  function onScroll() {
    if (raf) return
    raf = requestAnimationFrame(() => {
      raf = 0
      const el = progressEl.value
      if (!el) return
      const max = document.documentElement.scrollHeight - window.innerHeight
      el.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`
    })
  }

  onMounted(() => {
    setupLenis()
    if (enabled()) {
      document.addEventListener('pointermove', onMove, { passive: true })
      document.addEventListener('pointerout', onOut, { passive: true })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    timer = window.setTimeout(setupPage, 700)
  })

  // Cada página nueva: espera la transición y vuelve a preparar el parallax
  watch(
    () => route.path,
    async () => {
      window.clearTimeout(timer)
      if (isAdmin()) {
        cleanups.splice(0).forEach((c) => c())
        ctx?.revert()
        ctx = null
        return
      }
      setupLenis()
      await nextTick()
      timer = window.setTimeout(() => {
        setupPage()
        onScroll()
      }, 650)
    },
  )

  onBeforeUnmount(() => {
    disposed = true
    window.clearTimeout(timer)
    ctx?.revert()
    cleanups.splice(0).forEach((c) => c())
    document.removeEventListener('pointermove', onMove)
    document.removeEventListener('pointerout', onOut)
    window.removeEventListener('scroll', onScroll)
  })
}
