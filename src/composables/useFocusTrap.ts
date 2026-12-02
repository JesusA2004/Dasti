import { nextTick, onBeforeUnmount, watch, type Ref } from 'vue'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Trampa de foco para diálogos: mientras `active` es true, Tab/Shift+Tab
 * circulan dentro de `container`, Esc llama a `onEscape`, se bloquea el scroll
 * del documento y al cerrar se devuelve el foco al elemento que lo tenía.
 */
export function useFocusTrap(container: Ref<HTMLElement | null | undefined>, active: Ref<boolean>, onEscape: () => void) {
  let previous: HTMLElement | null = null

  const focusables = () =>
    Array.from(container.value?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
      (el) => el.offsetParent !== null || el === document.activeElement,
    )

  function onKey(e: KeyboardEvent) {
    if (!active.value) return
    if (e.key === 'Escape') {
      e.preventDefault()
      onEscape()
      return
    }
    if (e.key !== 'Tab') return
    const list = focusables()
    if (list.length === 0) {
      e.preventDefault()
      container.value?.focus()
      return
    }
    const first = list[0]!
    const last = list[list.length - 1]!
    if (e.shiftKey && (document.activeElement === first || !container.value?.contains(document.activeElement))) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  watch(
    active,
    async (on) => {
      if (on) {
        previous = document.activeElement as HTMLElement | null
        document.addEventListener('keydown', onKey)
        document.documentElement.style.overflow = 'hidden'
        await nextTick()
        const target = container.value?.querySelector<HTMLElement>('[data-autofocus]') || focusables()[0] || container.value
        target?.focus()
      } else {
        document.removeEventListener('keydown', onKey)
        document.documentElement.style.overflow = ''
        previous?.focus?.()
        previous = null
      }
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    document.removeEventListener('keydown', onKey)
    document.documentElement.style.overflow = ''
  })
}
