import type { Directive } from 'vue'

/**
 * v-reveal — revelado progresivo al entrar en el viewport.
 *
 *   v-reveal                      → desplazamiento vertical suave
 *   v-reveal="'clip'"             → variante por nombre
 *   v-reveal="{ variant: 'image', delay: 120 }"
 *
 * Usa un único IntersectionObserver compartido, se desconecta tras revelar
 * y respeta prefers-reduced-motion (los estilos viven en style.css).
 */
export type RevealVariant = 'up' | 'fade' | 'left' | 'right' | 'scale' | 'clip' | 'image'
export interface RevealOptions {
  variant?: RevealVariant
  delay?: number
}
type RevealValue = RevealVariant | RevealOptions | undefined

let observer: IntersectionObserver | null = null

function getObserver(): IntersectionObserver {
  if (observer) return observer
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed')
          observer?.unobserve(entry.target)
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  )
  return observer
}

/**
 * Variante 'clip' (títulos): parte el texto en palabras, cada una dentro de
 * una máscara, para que suban una tras otra al entrar. Conserva los
 * elementos internos (spans, <br>) y sólo envuelve sus textos.
 * Se omite con data-no-split o si el título ya fue partido.
 */
function splitWords(el: HTMLElement) {
  if (el.dataset.noSplit !== undefined || el.dataset.split) return
  el.dataset.split = '1'
  let i = 0
  const walk = (node: Node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent ?? ''
        if (!text.trim()) continue
        const frag = document.createDocumentFragment()
        for (const part of text.split(/(\s+)/)) {
          if (!part) continue
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part))
            continue
          }
          const mask = document.createElement('span')
          mask.className = 'rw'
          const inner = document.createElement('span')
          inner.textContent = part
          inner.style.setProperty('--wi', String(i++))
          mask.appendChild(inner)
          frag.appendChild(mask)
        }
        child.replaceWith(frag)
      } else if (child.nodeType === Node.ELEMENT_NODE && !(child as HTMLElement).matches('svg, img, .sr-only')) {
        walk(child)
      }
    }
  }
  walk(el)
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export const vReveal: Directive<HTMLElement, RevealValue> = {
  mounted(el, binding) {
    const opts: RevealOptions = typeof binding.value === 'string' ? { variant: binding.value } : binding.value ?? {}
    el.dataset.reveal = opts.variant ?? 'up'
    if (opts.delay) el.style.setProperty('--reveal-delay', `${opts.delay}ms`)
    if (el.dataset.reveal === 'clip' && !prefersReducedMotion()) splitWords(el)

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-revealed')
      return
    }
    getObserver().observe(el)
  },
  unmounted(el) {
    observer?.unobserve(el)
  },
}

declare module 'vue' {
  interface GlobalDirectives {
    vReveal: typeof vReveal
  }
}
