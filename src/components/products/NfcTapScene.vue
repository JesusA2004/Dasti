<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Camera, MessageCircle, Star, UtensilsCrossed, Wifi } from '@lucide/vue'
import { prefersReducedMotion } from '@/composables/useGsap'

/**
 * Una tarjeta NFC toca un teléfono: salen ondas desde el punto de contacto y
 * el teléfono abre el destino de esa tarjeta (WhatsApp, WiFi, reseñas,
 * Instagram, menú). Cada vuelta cambia el diseño de la tarjeta.
 *
 * - `progress` (0–1): si la página lo manda (p. ej. sección fija con el
 *   scroll en escritorio), la escena sigue al scroll.
 * - Sin `progress`: corre sola en bucle mientras está en pantalla.
 * - Movimiento reducido: escena quieta, tarjeta apoyada y WhatsApp abierto.
 */
const props = defineProps<{ progress?: number | null }>()

const dests = [
  { id: 'wa', label: 'WhatsApp', icon: MessageCircle, color: '#1FA855', card: '/img/products/nfc/3d/whatsapp-modelo-01.webp' },
  { id: 'wifi', label: 'WiFi', icon: Wifi, color: '#2563EB', card: '/img/products/nfc/3d/wifi-modelo-01.webp' },
  { id: 'rev', label: 'Reseñas', icon: Star, color: '#E8A400', card: '/img/products/nfc/3d/google-maps-modelo-01.webp' },
  { id: 'ig', label: 'Instagram', icon: Camera, color: '#D62976', card: '/img/products/nfc/3d/instagram-modelo-01.webp' },
  { id: 'menu', label: 'Menú', icon: UtensilsCrossed, color: '#C2410C', card: '/img/products/nfc/3d/menu-digital-modelo-01.webp' },
] as const

/* Reloj propio (bucle) cuando la página no manda el progreso */
const own = ref(0.2)
const reduced = ref(false)
const root = ref<HTMLElement>()
const LOOP = dests.length * 2600
let raf = 0
let last = 0
let visible = false
let io: IntersectionObserver | null = null

function tick(now: number) {
  raf = requestAnimationFrame(tick)
  const dt = last ? Math.min(64, now - last) : 16
  last = now
  if (!visible || props.progress != null) return
  own.value = (own.value + dt / LOOP) % 1
}

onMounted(() => {
  reduced.value = prefersReducedMotion()
  if (reduced.value || !root.value) return
  io = new IntersectionObserver(([e]) => (visible = !!e?.isIntersecting))
  io.observe(root.value)
  raf = requestAnimationFrame(tick)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  io?.disconnect()
})

const p = computed(() => (reduced.value ? 0.09 : Math.min(0.9999, Math.max(0, props.progress ?? own.value))))
const seg = computed(() => p.value * dests.length)
const index = computed(() => Math.min(dests.length - 1, Math.floor(seg.value)))
const t = computed(() => seg.value - index.value)

/* Acercamiento (0 lejos → 1 tocando): llega, se queda y se retira */
const approach = computed(() => {
  if (reduced.value) return 1
  const x = t.value
  const ease = (v: number) => 1 - Math.pow(1 - v, 3)
  if (x < 0.32) return ease(x / 0.32)
  if (x < 0.78) return 1
  return 1 - ease((x - 0.78) / 0.22)
})
/* La pantalla abre el destino al tocar; antes muestra el inicio */
const opened = computed(() => reduced.value || (t.value > 0.3 && t.value < 0.94))
/* Pulso de ondas justo al tocar */
const pulse = computed(() => (reduced.value ? 0 : t.value > 0.28 && t.value < 0.62 ? (t.value - 0.28) / 0.34 : 0))

const d = computed(() => dests[index.value]!)
</script>

<template>
  <div
    ref="root"
    class="tap"
    role="img"
    aria-label="Ilustración: una tarjeta NFC toca un teléfono y se abre WhatsApp, WiFi, reseñas, Instagram o un menú."
    :style="{ '--k': approach, '--dc': d.color }"
  >
    <!-- Ondas desde el punto de contacto -->
    <div class="tap-waves" aria-hidden="true">
      <i v-for="n in 3" :key="n" :style="{ '--w': Math.max(0, pulse - (n - 1) * 0.18) }" />
    </div>

    <!-- Teléfono -->
    <div class="tap-phone" aria-hidden="true">
      <div class="tap-screen">
        <!-- Inicio (antes de tocar) -->
        <div class="scr scr-home" :class="{ 'is-on': !opened }">
          <p class="scr-time">9:41</p>
          <p class="scr-hint">Acerca tu teléfono a la tarjeta</p>
          <span class="scr-ring" />
        </div>

        <div v-for="(x, i) in dests" :key="x.id" class="scr" :class="[`scr-${x.id}`, { 'is-on': opened && index === i }]">
          <div class="scr-head" :style="{ background: x.color }">
            <span class="scr-ico"><component :is="x.icon" :size="16" /></span>
            <span>{{ x.id === 'wa' ? 'Tu negocio' : x.label }}</span>
          </div>
          <!-- WhatsApp -->
          <div v-if="x.id === 'wa'" class="scr-body">
            <span class="bub bub-l">Hola, ¿tienen servicio hoy?</span>
            <span class="bub bub-r">¡Claro! Te esperamos.</span>
            <span class="scr-input" />
          </div>
          <!-- WiFi -->
          <div v-else-if="x.id === 'wifi'" class="scr-body items-center text-center">
            <span class="big-ico" :style="{ color: x.color }"><Wifi :size="40" :stroke-width="1.8" /></span>
            <span class="scr-t">Red de invitados</span>
            <span class="scr-btn" :style="{ background: x.color }">Conectar</span>
          </div>
          <!-- Reseñas -->
          <div v-else-if="x.id === 'rev'" class="scr-body items-center text-center">
            <span class="scr-t">¿Cómo te atendimos?</span>
            <span class="stars"><Star v-for="n in 5" :key="n" :size="20" fill="#E8A400" stroke="#E8A400" /></span>
            <span class="scr-box" />
            <span class="scr-btn" style="background: #111">Publicar reseña</span>
          </div>
          <!-- Instagram -->
          <div v-else-if="x.id === 'ig'" class="scr-body">
            <span class="ig-top"><span class="ig-av" /><span class="scr-t">tunegocio</span></span>
            <span class="ig-grid"><i v-for="n in 6" :key="n" /></span>
            <span class="scr-btn" :style="{ background: x.color }">Seguir</span>
          </div>
          <!-- Menú -->
          <div v-else class="scr-body">
            <span v-for="n in 4" :key="n" class="menu-row"><i /><b>${{ 40 + n * 15 }}</b></span>
          </div>
        </div>
      </div>
    </div>

    <!-- Tarjeta (diseño real del catálogo) -->
    <div class="tap-card" aria-hidden="true">
      <img
        v-for="(x, i) in dests"
        :key="x.id"
        :src="x.card"
        alt=""
        width="320"
        height="512"
        loading="lazy"
        decoding="async"
        :class="{ 'is-on': index === i }"
      />
    </div>

    <p class="tap-label" aria-hidden="true">
      <component :is="d.icon" :size="16" class="tap-ico" />{{ opened ? `Se abre ${d.label}` : 'Un toque…' }}
    </p>
  </div>
</template>

<style scoped>
.tap {
  position: relative;
  width: 100%;
  max-width: 34rem;
  margin-inline: auto;
  aspect-ratio: 1 / 1.02;
  --k: 0;
}

/* Teléfono: negro, sin adornos */
.tap-phone {
  position: absolute;
  right: 8%;
  top: 2%;
  width: 46%;
  aspect-ratio: 9 / 18.5;
  border-radius: 2.4rem;
  padding: 0.55rem;
  background: #0A0A0A;
  box-shadow: 0 40px 70px -40px rgba(0, 0, 0, 0.55);
  transform: rotate(calc(var(--k) * 2deg));
  transform-origin: 30% 40%;
}
.tap-screen { position: relative; height: 100%; overflow: hidden; border-radius: 1.9rem; background: #fff; }

.scr {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  opacity: 0;
  transform: translateY(10%);
  transition: opacity 0.35s ease, transform 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
.scr.is-on { opacity: 1; transform: none; }
.scr-home { align-items: center; justify-content: center; gap: 0.6rem; padding: 1rem; text-align: center; background: #F4F4F4; }
.scr-time { font-size: clamp(1.6rem, 3.4vw, 2.4rem); font-weight: 600; letter-spacing: -0.04em; color: #000; }
.scr-hint { font-size: 0.74rem; line-height: 1.3; color: #555; max-width: 12ch; }
.scr-ring { margin-top: 0.4rem; width: 2.4rem; height: 2.4rem; border-radius: 50%; border: 2px solid #000; opacity: 0.5; }

.scr-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 1.7rem 0.8rem 0.7rem;
  color: #fff;
  font-size: 0.82rem;
  font-weight: 600;
}
.scr-ico { display: grid; place-items: center; width: 1.7rem; height: 1.7rem; border-radius: 50%; background: rgba(255, 255, 255, 0.22); }
.scr-body { display: flex; flex: 1; flex-direction: column; gap: 0.6rem; padding: 0.9rem 0.75rem; font-size: 0.72rem; color: #111; }
.scr-t { font-weight: 600; font-size: 0.8rem; }
.bub { max-width: 82%; padding: 0.45rem 0.6rem; border-radius: 0.8rem; line-height: 1.3; }
.bub-l { background: #F1F1F1; border-bottom-left-radius: 0.2rem; }
.bub-r { align-self: flex-end; background: #DCF8C6; border-bottom-right-radius: 0.2rem; }
.scr-input { margin-top: auto; height: 1.9rem; border-radius: 999px; border: 1px solid #E2E2E2; }
.big-ico { margin-top: 0.8rem; }
.scr-btn { margin-top: auto; display: grid; place-items: center; height: 2.1rem; border-radius: 999px; color: #fff; font-weight: 600; width: 100%; }
.stars { display: flex; gap: 2px; }
.scr-box { width: 100%; height: 3.2rem; border-radius: 0.6rem; background: #F3F3F3; }
.ig-top { display: flex; align-items: center; gap: 0.5rem; }
.ig-av { width: 2rem; height: 2rem; border-radius: 50%; background: conic-gradient(#FEDA75, #D62976, #4F5BD5, #FEDA75); }
.ig-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; }
.ig-grid i { aspect-ratio: 1; background: #ECECEC; }
.ig-grid i:nth-child(2n) { background: #DADADA; }
.menu-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding-block: 0.45rem; border-bottom: 1px solid #EEE; }
.menu-row i { height: 0.45rem; flex: 1; max-width: 60%; border-radius: 4px; background: #DDD; }
.menu-row b { font-weight: 600; color: #C2410C; }

/* Tarjeta que se acerca y toca el teléfono */
.tap-card {
  position: absolute;
  left: 3%;
  top: 22%;
  width: 31%;
  aspect-ratio: 5 / 8;
  z-index: 2;
  transform: translate3d(calc(var(--k) * 58%), calc(var(--k) * -6%), 0) rotate(calc(-12deg + var(--k) * 8deg));
  filter: drop-shadow(0 24px 28px rgba(0, 0, 0, 0.22));
}
.tap-card img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
  opacity: 0;
  transition: opacity 0.3s ease;
}
.tap-card img.is-on { opacity: 1; }

/* Ondas NFC en el punto de contacto */
.tap-waves { position: absolute; left: 47%; top: 40%; width: 0; height: 0; z-index: 1; pointer-events: none; }
.tap-waves i {
  position: absolute;
  left: 0;
  top: 0;
  width: 18rem;
  max-width: 70vw;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1.5px solid var(--dc);
  transform: translate(-50%, -50%) scale(calc(0.1 + var(--w) * 1.1));
  opacity: calc((1 - var(--w)) * min(1, var(--w) * 8));
}

.tap-label {
  position: absolute;
  left: 0;
  bottom: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.92rem;
  font-weight: 500;
  color: var(--c-fg);
}
.tap-ico { color: var(--dc); }

@media (prefers-reduced-motion: reduce) {
  .scr, .tap-card img { transition: none; }
}
</style>
