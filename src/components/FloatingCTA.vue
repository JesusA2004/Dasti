<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { buildWhatsAppUrl } from '@/config/contact'
import { alliances, allianceWhatsAppUrl } from '@/data/alliances'

/**
 * Acceso flotante único a WhatsApp.
 * - Aparece tras recorrer el primer pantallazo y se retira cuando el footer
 *   (que ya ofrece contacto) entra en vista.
 * - En páginas de aliados usa el WhatsApp del aliado, nunca el de DASTI.
 * - Oculto en cotizador, checkout, pedido y admin (tienen su propia barra inferior).
 */
const route = useRoute()
const pastHero = ref(false)
const footerVisible = ref(false)

let raf = 0
const onScroll = () => {
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    pastHero.value = window.scrollY > window.innerHeight * 0.85
  })
}

let io: IntersectionObserver | null = null
const observeFooter = () => {
  io?.disconnect()
  const footer = document.getElementById('site-footer')
  if (!footer || !('IntersectionObserver' in window)) return
  io = new IntersectionObserver((entries) => {
    footerVisible.value = entries.some((e) => e.isIntersecting)
  })
  io.observe(footer)
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  observeFooter()
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  if (raf) cancelAnimationFrame(raf)
  io?.disconnect()
})
watch(() => route.path, () => requestAnimationFrame(onScroll))

const ally = computed(() => alliances.find((a) => a.route === route.path))
/** Rutas con su propia barra inferior (resumen, pago, guardado): sin botón flotante. */
const blocked = computed(() => {
  const p = route.path
  return p === '/cotizador' || p === '/tienda/checkout' || p.startsWith('/tienda/pedido/') || p === '/admin' || p.startsWith('/admin/')
})
const show = computed(() => pastHero.value && !footerVisible.value && !blocked.value)

const href = computed(() =>
  ally.value
    ? allianceWhatsAppUrl(ally.value)
    : buildWhatsAppUrl('Hola, me interesa recibir asesoría de DASTI para una solución en TI.'),
)
const label = computed(() => (ally.value ? `Escribir a ${ally.value.displayName}` : 'Escríbenos'))
const ariaLabel = computed(() =>
  ally.value ? `Contactar a ${ally.value.displayName} por WhatsApp` : 'Contactar a DASTI por WhatsApp',
)
</script>

<template>
  <Transition
    enter-active-class="transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
    enter-from-class="opacity-0 translate-y-3"
    leave-active-class="transition duration-200 ease-in"
    leave-to-class="opacity-0 translate-y-3"
  >
    <a
      v-if="show"
      :href="href"
      target="_blank"
      rel="noopener noreferrer"
      class="wa-float"
      :aria-label="ariaLabel"
    >
      <span class="wa-icon"><WhatsAppIcon :size="18" /></span>
      <span class="hidden pr-1 sm:inline">{{ label }}</span>
    </a>
  </Transition>
</template>

<style scoped>
.wa-float {
  position: fixed;
  z-index: 40;
  right: max(16px, env(safe-area-inset-right));
  bottom: calc(16px + env(safe-area-inset-bottom));
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 52px;
  padding: 5px;
  border-radius: 14px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  color: var(--c-fg);
  font-size: 0.86rem;
  font-weight: 500;
  box-shadow: var(--shadow-float);
  transition: border-color 0.2s ease, transform 0.25s var(--ease-out);
}
.wa-float:hover { border-color: var(--c-fg-3); }
.wa-float:active { transform: scale(0.97); }
.wa-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: #128C4A;
  color: #fff;
}
@media (min-width: 640px) {
  .wa-float { right: 24px; bottom: calc(24px + env(safe-area-inset-bottom)); padding-right: 14px; }
}
</style>
