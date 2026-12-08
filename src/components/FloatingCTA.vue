<script setup lang="ts">
import { scrollToY } from '@/composables/useSiteMotion'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowUp, MessageCircle, X } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { buildWhatsAppUrl } from '@/config/contact'
import { CHATBOT_CONFIG as BOT } from '@/config/chatbot'
import { alliances, allianceWhatsAppUrl } from '@/data/alliances'
import { useFocusTrap } from '@/composables/useFocusTrap'

/**
 * Botones flotantes (abajo a la derecha), de arriba hacia abajo:
 *   1. Subir: aparece al bajar; su aro muestra cuánto has recorrido.
 *   2. Asistente (chatbot): se conecta en src/config/chatbot.ts.
 *   3. WhatsApp: en páginas de aliados usa el WhatsApp del aliado.
 * Ocultos en cotizador, checkout, pedido y admin (tienen su propia barra inferior)
 * y en /cuenta y /rastreo (pantallas de una sola tarjeta).
 */
const route = useRoute()
const scrolled = ref(false)
const showTop = ref(false)
const progress = ref(0)
const ready = ref(false)

let raf = 0
const onScroll = () => {
  if (raf) return
  raf = requestAnimationFrame(() => {
    raf = 0
    const y = window.scrollY
    const max = document.documentElement.scrollHeight - window.innerHeight
    progress.value = max > 0 ? Math.min(1, y / max) : 0
    scrolled.value = y > 120
    showTop.value = y > window.innerHeight * 0.6
  })
}

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/* ── asistente ── */
const chatOpen = ref(false)
const iframeLoaded = ref(false)
const panel = ref<HTMLElement | null>(null)
const greet = ref(false)
let greetTimer = 0
let greetHide = 0
let offGreetScroll = () => {}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[data-dasti-bot="${src}"]`)) return resolve()
    const s = document.createElement('script')
    s.src = src
    s.async = true
    s.dataset.dastiBot = src
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('chatbot script'))
    document.head.appendChild(s)
  })
}

function callGlobal(path: string) {
  const fn = path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], window)
  if (typeof fn === 'function') {
    ;(fn as () => void)()
    return true
  }
  return false
}

async function openChat() {
  greet.value = false
  sessionStorage.setItem('dasti-bot-greeted', '1')
  window.dispatchEvent(new CustomEvent('dasti:chatbot', { detail: { action: 'open' } }))
  if (BOT.mode === 'event') return
  if (BOT.mode === 'script' && BOT.scriptSrc) {
    try {
      await loadScript(BOT.scriptSrc)
      if (!BOT.openGlobal || callGlobal(BOT.openGlobal)) return
    } catch {
      /* si falla, mostramos el panel con WhatsApp */
    }
  }
  chatOpen.value = true
  await nextTick()
  panel.value?.focus()
}
const closeChat = () => (chatOpen.value = false)
useFocusTrap(panel, chatOpen, closeChat)

const toTop = () => scrollToY(0)

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  // Entrada escalonada tras cargar
  window.setTimeout(() => (ready.value = true), 600)
  if (BOT.enabled && BOT.greeting && !sessionStorage.getItem('dasti-bot-greeted')) {
    // Aparece tras 6 s y sólo cuando ya se bajó de la primera pantalla,
    // para no tapar los controles del encabezado (p. ej. el visor 3D).
    const tryGreet = () => {
      if (chatOpen.value || sessionStorage.getItem('dasti-bot-greeted')) return
      if (window.scrollY < window.innerHeight * 0.9) {
        greetTimer = window.setTimeout(tryGreet, 1500)
        return
      }
      greet.value = true
      sessionStorage.setItem('dasti-bot-greeted', '1')
      greetHide = window.setTimeout(() => (greet.value = false), 7000)
      // Si se sigue leyendo (scroll), se quita para no tapar el texto
      const shownAt = window.scrollY
      const hideOnScroll = () => {
        if (Math.abs(window.scrollY - shownAt) < 120) return
        greet.value = false
        window.removeEventListener('scroll', hideOnScroll)
      }
      window.addEventListener('scroll', hideOnScroll, { passive: true })
      offGreetScroll = () => window.removeEventListener('scroll', hideOnScroll)
    }
    greetTimer = window.setTimeout(tryGreet, 6000)
  }
})
onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  if (raf) cancelAnimationFrame(raf)
  clearTimeout(greetTimer)
  clearTimeout(greetHide)
  offGreetScroll()
})
watch(
  () => route.path,
  () => {
    chatOpen.value = false
    requestAnimationFrame(onScroll)
  },
)

const ally = computed(() => alliances.find((a) => a.route === route.path))
const blocked = computed(() => {
  const p = route.path
  // Login y rastreo: pantalla enfocada en la tarjeta central, sin botones encima
  if (p === '/cuenta' || p === '/rastreo') return true
  return p === '/cotizador' || p === '/tienda/checkout' || p.startsWith('/tienda/pedido/') || p === '/admin' || p.startsWith('/admin/')
})
const show = computed(() => ready.value && !blocked.value)

const waHref = computed(() =>
  ally.value ? allianceWhatsAppUrl(ally.value) : buildWhatsAppUrl('Hola, me interesa recibir asesoría de DASTI para una solución en TI.'),
)
const waLabel = computed(() => (ally.value ? `Escribir a ${ally.value.displayName}` : 'Escríbenos por WhatsApp'))

/* Aro de progreso del botón «subir» */
const R = 21
const C = 2 * Math.PI * R
const dash = computed(() => `${(C * progress.value).toFixed(1)} ${C.toFixed(1)}`)
</script>

<template>
  <Teleport to="body">
  <div v-if="show" class="fab-stack" :class="{ 'is-scrolled': scrolled }">
    <!-- 1 · Subir -->
    <Transition name="fab-pop">
      <button v-if="showTop" type="button" class="fab fab--top" aria-label="Volver arriba" @click="toTop">
        <svg class="fab__ring" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" :r="R" class="fab__ring-track" />
          <circle cx="24" cy="24" :r="R" class="fab__ring-bar" :stroke-dasharray="dash" />
        </svg>
        <ArrowUp :size="18" class="fab__arrow" aria-hidden="true" />
        <span class="fab__tip">Volver arriba</span>
      </button>
    </Transition>

    <!-- 2 · Asistente -->
    <div v-if="BOT.enabled" class="fab-wrap fab-in" style="--i: 1">
      <Transition name="fab-greet">
        <button v-if="greet" type="button" class="greet" @click="openChat">
          <span class="greet__name">{{ BOT.name }}</span>
          {{ BOT.greeting }}
        </button>
      </Transition>
      <button
        type="button"
        class="fab fab--bot"
        :aria-label="`Abrir ${BOT.name}`"
        :aria-expanded="chatOpen"
        aria-haspopup="dialog"
        @click="chatOpen ? closeChat() : openChat()"
      >
        <span class="fab__glow" aria-hidden="true" />
        <Transition name="fab-swap" mode="out-in">
          <X v-if="chatOpen" :size="20" aria-hidden="true" />
          <span v-else class="bot-icon" aria-hidden="true">
            <MessageCircle :size="21" />
            <span class="bot-dots"><i /><i /><i /></span>
          </span>
        </Transition>
        <span class="fab__tip">{{ BOT.name }}</span>
      </button>
    </div>

    <!-- 3 · WhatsApp -->
    <a :href="waHref" target="_blank" rel="noopener noreferrer" class="fab fab--wa fab-in" style="--i: 0" :aria-label="waLabel">
      <span class="fab__halo" aria-hidden="true" />
      <WhatsAppIcon :size="22" />
      <span class="fab__tip">{{ waLabel }}</span>
    </a>
  </div>

  <!-- Panel del asistente -->
    <Transition name="chat">
      <section
        v-if="chatOpen"
        ref="panel"
        class="chat"
        role="dialog"
        aria-modal="true"
        :aria-label="BOT.name"
        tabindex="-1"
      >
        <header class="chat__head">
          <span class="chat__avatar" aria-hidden="true"><MessageCircle :size="18" /></span>
          <div class="min-w-0">
            <p class="chat__title">{{ BOT.name }}</p>
            <p class="chat__sub">Resuelve dudas sobre servicios, tienda y pedidos</p>
          </div>
          <button type="button" class="chat__close" aria-label="Cerrar asistente" @click="closeChat"><X :size="18" /></button>
        </header>
        <div class="chat__body">
          <template v-if="BOT.mode === 'iframe' && BOT.iframeUrl">
            <div v-if="!iframeLoaded" class="chat__loading" aria-hidden="true"><i /><i /><i /></div>
            <iframe
              :src="BOT.iframeUrl"
              :title="BOT.name"
              class="chat__frame"
              :class="{ 'is-ready': iframeLoaded }"
              allow="clipboard-write; microphone"
              @load="iframeLoaded = true"
            />
          </template>
          <div v-else class="chat__empty">
            <div class="chat__bubble">
              Hola. Nuestro asistente estará disponible aquí muy pronto. Mientras tanto, escríbenos por WhatsApp y te
              respondemos en horario laboral.
            </div>
            <a :href="waHref" target="_blank" rel="noopener noreferrer" class="btn btn-wa mt-4 w-full justify-center">
              <WhatsAppIcon :size="17" /> Escribir por WhatsApp
            </a>
          </div>
        </div>
      </section>
    </Transition>
  </Teleport>
</template>

<style scoped>
.fab-stack {
  position: fixed;
  z-index: 45;
  right: max(14px, env(safe-area-inset-right));
  bottom: calc(14px + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
}
@media (min-width: 640px) {
  .fab-stack { right: 22px; bottom: calc(22px + env(safe-area-inset-bottom)); gap: 12px; }
}
.fab-wrap { position: relative; display: flex; align-items: center; }

.fab {
  position: relative;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 16px;
  box-shadow: var(--shadow-float);
  transition: transform 0.35s var(--ease-spring, cubic-bezier(0.34, 1.56, 0.64, 1)), box-shadow 0.3s ease;
  -webkit-tap-highlight-color: transparent;
}
.fab:hover { transform: translateY(-3px) scale(1.04); }
.fab:active { transform: scale(0.94); }
@media (min-width: 640px) { .fab { width: 56px; height: 56px; border-radius: 18px; } }

/* Entrada escalonada */
.fab-in { animation: fab-rise 0.7s var(--ease-spring, cubic-bezier(0.34, 1.56, 0.64, 1)) both; animation-delay: calc(var(--i, 0) * 110ms); }
@keyframes fab-rise {
  from { opacity: 0; transform: translateY(18px) scale(0.6); }
  to { opacity: 1; transform: none; }
}

/* WhatsApp */
.fab--wa { background: #1FA855; color: #fff; }
.fab__halo {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  border: 2px solid #1FA855;
  opacity: 0;
  animation: halo 6s ease-out 2s infinite;
  pointer-events: none;
}
@keyframes halo {
  0% { opacity: 0.55; transform: scale(1); }
  22% { opacity: 0; transform: scale(1.45); }
  100% { opacity: 0; transform: scale(1.45); }
}

/* Asistente: degradado azul DASTI con brillo que gira */
.fab--bot { color: #fff; background: linear-gradient(140deg, var(--c-accent-2), var(--c-accent) 50%, var(--c-ink)); overflow: hidden; }
.fab__glow {
  position: absolute;
  inset: -40%;
  background: conic-gradient(from 0deg, transparent 0 70%, rgba(255, 255, 255, 0.45) 80%, transparent 90%);
  animation: spin 5s linear infinite;
  pointer-events: none;
}
@keyframes spin { to { transform: rotate(360deg); } }
.bot-icon { position: relative; display: grid; place-items: center; }
.bot-dots { position: absolute; display: flex; gap: 2px; top: 50%; left: 50%; transform: translate(-50%, -58%); }
.bot-dots i { width: 3px; height: 3px; border-radius: 50%; background: currentColor; animation: dot 1.4s ease-in-out infinite; }
.bot-dots i:nth-child(2) { animation-delay: 0.18s; }
.bot-dots i:nth-child(3) { animation-delay: 0.36s; }
@keyframes dot { 0%, 60%, 100% { transform: translateY(0); opacity: 0.55; } 30% { transform: translateY(-2.5px); opacity: 1; } }

/* Subir */
.fab--top { width: 48px; height: 48px; border-radius: 50%; background: var(--c-surface); color: var(--c-accent); border: 1px solid var(--c-line); }
.fab__ring { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); }
.fab__ring-track { fill: none; stroke: var(--c-line); stroke-width: 2.5; }
.fab__ring-bar { fill: none; stroke: var(--c-accent); stroke-width: 2.5; stroke-linecap: round; transition: stroke-dasharray 0.15s linear; }
.fab--top:hover .fab__arrow { animation: nudge 0.6s ease-in-out; }
@keyframes nudge { 40% { transform: translateY(-4px); } }

/* Etiqueta al pasar el cursor (escritorio) */
.fab__tip {
  position: absolute;
  right: calc(100% + 10px);
  top: 50%;
  white-space: nowrap;
  padding: 7px 11px;
  border-radius: 10px;
  background: var(--c-fg);
  color: var(--c-paper);
  font-size: 0.82rem;
  font-weight: 500;
  pointer-events: none;
  opacity: 0;
  transform: translate(6px, -50%);
  transition: opacity 0.2s ease, transform 0.3s var(--ease-out);
}
@media (hover: hover) {
  .fab:hover .fab__tip, .fab:focus-visible .fab__tip { opacity: 1; transform: translate(0, -50%); }
}

/* Burbuja de bienvenida */
.greet {
  position: absolute;
  right: calc(100% + 12px);
  bottom: 4px;
  width: max-content;
  max-width: min(15rem, calc(100vw - 110px));
  padding: 10px 14px;
  border-radius: 14px 14px 4px 14px;
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  box-shadow: var(--shadow-float);
  color: var(--c-fg);
  font-size: 0.9rem;
  line-height: 1.35;
  text-align: left;
}
.greet__name { display: block; font-size: 0.75rem; font-weight: 600; color: var(--c-accent); margin-bottom: 2px; }

/* Transiciones */
.fab-pop-enter-active { transition: opacity 0.3s ease, transform 0.5s var(--ease-spring, cubic-bezier(0.34, 1.56, 0.64, 1)); }
.fab-pop-leave-active { transition: opacity 0.2s ease, transform 0.25s ease-in; }
.fab-pop-enter-from, .fab-pop-leave-to { opacity: 0; transform: translateY(14px) scale(0.6); }
.fab-greet-enter-active { transition: opacity 0.35s ease, transform 0.5s var(--ease-spring, cubic-bezier(0.34, 1.56, 0.64, 1)); }
.fab-greet-leave-active { transition: opacity 0.25s ease, transform 0.25s ease-in; }
.fab-greet-enter-from, .fab-greet-leave-to { opacity: 0; transform: translateX(10px) scale(0.9); transform-origin: right bottom; }
.fab-swap-enter-active, .fab-swap-leave-active { transition: opacity 0.18s ease, transform 0.25s ease; }
.fab-swap-enter-from { opacity: 0; transform: rotate(-90deg) scale(0.5); }
.fab-swap-leave-to { opacity: 0; transform: rotate(90deg) scale(0.5); }

/* Panel del asistente */
.chat {
  position: fixed;
  z-index: 60;
  right: max(14px, env(safe-area-inset-right));
  bottom: calc(80px + env(safe-area-inset-bottom));
  width: min(24rem, calc(100vw - 28px));
  height: min(36rem, calc(100dvh - 120px));
  display: flex;
  flex-direction: column;
  border-radius: 22px;
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  box-shadow: var(--shadow-deep), var(--shadow-float);
  overflow: hidden;
  transform-origin: right bottom;
  outline: none;
}
@media (min-width: 640px) { .chat { right: 22px; bottom: calc(92px + env(safe-area-inset-bottom)); } }
.chat__head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 14px 14px 16px;
  color: #fff;
  background: linear-gradient(135deg, var(--c-accent), var(--c-ink));
}
.chat__avatar { display: grid; place-items: center; width: 36px; height: 36px; flex-shrink: 0; border-radius: 12px; background: rgba(255, 255, 255, 0.16); }
.chat__title { margin: 0; font-weight: 600; font-size: 0.98rem; }
.chat__sub { margin: 0; font-size: 0.8rem; opacity: 0.82; }
.chat__close { margin-left: auto; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 12px; color: #fff; transition: background 0.2s ease; }
.chat__close:hover { background: rgba(255, 255, 255, 0.14); }
.chat__body { position: relative; flex: 1; min-height: 0; background: var(--c-paper-2); }
.chat__frame { width: 100%; height: 100%; border: 0; opacity: 0; transition: opacity 0.4s ease; }
.chat__frame.is-ready { opacity: 1; }
.chat__loading { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 6px; }
.chat__loading i { width: 8px; height: 8px; border-radius: 50%; background: var(--c-accent); animation: dot 1.2s ease-in-out infinite; }
.chat__loading i:nth-child(2) { animation-delay: 0.15s; }
.chat__loading i:nth-child(3) { animation-delay: 0.3s; }
.chat__empty { padding: 20px; }
.chat__bubble {
  padding: 12px 14px;
  border-radius: 4px 16px 16px 16px;
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  color: var(--c-fg);
  font-size: 0.95rem;
  line-height: 1.5;
  animation: fab-rise 0.5s var(--ease-out) both 0.15s;
}
.chat-enter-active { transition: opacity 0.3s ease, transform 0.45s var(--ease-spring, cubic-bezier(0.34, 1.56, 0.64, 1)); }
.chat-leave-active { transition: opacity 0.2s ease, transform 0.22s ease-in; }
.chat-enter-from, .chat-leave-to { opacity: 0; transform: translateY(16px) scale(0.92); }

@media (prefers-reduced-motion: reduce) {
  .fab-in, .fab__halo, .fab__glow, .bot-dots i, .chat__bubble, .chat__loading i { animation: none !important; }
  .fab, .fab__tip, .fab__ring-bar { transition: none !important; }
  .fab-pop-enter-active, .fab-pop-leave-active, .fab-greet-enter-active, .fab-greet-leave-active, .chat-enter-active, .chat-leave-active { transition: opacity 0.15s ease; }
  .fab-pop-enter-from, .fab-pop-leave-to, .chat-enter-from, .chat-leave-to, .fab-greet-enter-from, .fab-greet-leave-to { transform: none; }
}
</style>
