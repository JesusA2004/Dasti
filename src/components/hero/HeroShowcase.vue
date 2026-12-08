<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowUpRight, Check } from '@lucide/vue'
import { heroSystems } from '@/components/hero/heroSystems'

/**
 * Vitrina del hero: una sola ventana que cambia de escena para mostrar, con
 * cosas que se ven y se mueven, lo que DASTI hace por una empresa:
 * sistema de inventario, página web, correo con dominio, WiFi en la oficina,
 * equipos listos y procesos que se hacen solos.
 *
 * - Avanza sola cada ~4.6 s; se detiene al pasar el cursor, al enfocar con el
 *   teclado o fuera de pantalla. Con movimiento reducido no avanza sola.
 * - Debajo, la barra de servicios (pestañas) con progreso de la escena activa.
 * - Todo es HTML/SVG; nombres y datos son de ejemplo (se rotula).
 * - Sólo azul, tinta y blanco (DESIGN.md §3).
 */
const scenes = heroSystems.map((s) => ({ id: s.id, label: s.label, desc: s.desc, to: s.to, icon: s.icon }))
const shortLabel: Record<string, string> = {
  software: 'Sistemas',
  web: 'Página web',
  correo: 'Correo',
  redes: 'WiFi',
  equipos: 'Equipos',
  automatizacion: 'Automatización',
}

const DURATION = 4600
const active = ref(0)
const scene = computed(() => scenes[active.value]!)
const paused = ref(false)
const visible = ref(true)
const reduced = ref(false)
const cycle = ref(0) // reinicia la barra de progreso

const root = ref<HTMLElement>()
let timer: number | undefined
let io: IntersectionObserver | null = null

const running = computed(() => !paused.value && visible.value && !reduced.value)
const schedule = () => {
  window.clearTimeout(timer)
  if (!running.value) return
  timer = window.setTimeout(() => go(active.value + 1), DURATION)
}
const go = (i: number) => {
  active.value = (i + scenes.length) % scenes.length
  cycle.value++
  schedule()
}
watch(running, schedule)

onMounted(() => {
  reduced.value = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  if (root.value && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(([e]) => (visible.value = !!e?.isIntersecting), { threshold: 0.2 })
    io.observe(root.value)
  }
  schedule()
})
onBeforeUnmount(() => {
  window.clearTimeout(timer)
  io?.disconnect()
})

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'ArrowRight') go(active.value + 1)
  else if (e.key === 'ArrowLeft') go(active.value - 1)
  else return
  e.preventDefault()
  ;(root.value?.querySelector(`#hs-tab-${scenes[active.value]!.id}`) as HTMLElement | null)?.focus()
}

const windowTitle: Record<string, string> = {
  software: 'Inventario · Ferretería del Centro',
  web: 'pasteleria-luna.mx',
  correo: 'ventas@tuempresa.com',
  redes: 'Plano de tu oficina',
  equipos: 'Equipo nuevo de Recepción',
  automatizacion: 'Un pedido, sin capturar nada',
}

const stock = [
  { name: 'Tornillo para madera 1/4"', qty: '320 pzas', low: false },
  { name: 'Cinta de aislar negra', qty: '48 pzas', low: false },
  { name: 'Brocha de 2 pulgadas', qty: '6 pzas', low: true },
  { name: 'Pintura vinílica blanca 4 L', qty: '22 cubetas', low: false },
]
const inbox = [
  { from: 'Comercial Ruiz', subject: 'Pedido de la próxima semana', time: '10:42' },
  { from: 'Laura Méndez', subject: '¿Tienen disponibilidad el jueves?', time: '09:15' },
  { from: 'Contabilidad', subject: 'Facturas de noviembre', time: 'Ayer' },
]
const setup = ['Programas de trabajo instalados', 'Correo y archivos configurados', 'Respaldo automático activado', 'Impresora conectada']
const flow = ['Pedido en tu página', 'Se registra en tu sistema', 'Factura al cliente por correo']
</script>

<template>
  <div
    ref="root"
    class="hs"
    @mouseenter="paused = true"
    @mouseleave="paused = false"
    @focusin="paused = true"
    @focusout="paused = false"
  >
    <!-- Ventana con la escena activa -->
    <div class="hs-window" role="tabpanel" :id="`hs-panel`" :aria-labelledby="`hs-tab-${scene.id}`">
      <div class="hs-bar" aria-hidden="true">
        <span class="hs-dots"><i /><i /><i /></span>
        <Transition name="hs-fade" mode="out-in">
          <span :key="scene.id" class="hs-title">{{ windowTitle[scene.id] }}</span>
        </Transition>
      </div>

      <div class="hs-stage">
        <Transition name="hs-scene" mode="out-in">
          <!-- 1 · Sistema de inventario -->
          <div v-if="scene.id === 'software'" key="software" class="sc sc-app">
            <aside class="app-side" aria-hidden="true">
              <span>Clientes</span><span class="is-on">Inventario</span><span>Ventas</span><span>Reportes</span>
            </aside>
            <div class="app-main">
              <div class="app-head">
                <p>Existencias</p>
                <span class="app-search">Buscar producto…</span>
              </div>
              <ul class="app-rows">
                <li v-for="(r, i) in stock" :key="r.name" :class="{ 'is-low': r.low }" :style="{ '--i': i }">
                  <span class="truncate">{{ r.name }}</span>
                  <span class="tabular">{{ r.qty }}</span>
                  <span v-if="r.low" class="app-flag">Pedir más</span>
                </li>
              </ul>
            </div>
          </div>

          <!-- 2 · Página web (escritorio + celular) -->
          <div v-else-if="scene.id === 'web'" key="web" class="sc sc-web">
            <div class="site">
              <div class="site-nav"><b>Pastelería Luna</b><span>Pasteles</span><span>Pedidos</span><span>Ubicación</span></div>
              <div class="site-hero">
                <div>
                  <p class="site-h">Pasteles para cada ocasión.</p>
                  <p class="site-p">Hechos el mismo día, con entrega en tu ciudad.</p>
                  <span class="site-btn">Pedir por WhatsApp</span>
                </div>
                <div class="site-img" aria-hidden="true" />
              </div>
            </div>
            <div class="phone" aria-hidden="true">
              <div class="phone-notch" />
              <p class="site-h sm">Pasteles para cada ocasión.</p>
              <div class="site-img sm" />
              <span class="site-btn sm">Pedir por WhatsApp</span>
            </div>
          </div>

          <!-- 3 · Correo con tu dominio -->
          <div v-else-if="scene.id === 'correo'" key="correo" class="sc sc-mail">
            <ul class="mail-list">
              <li v-for="(m, i) in inbox" :key="m.subject" :class="{ 'is-new': i === 0 }" :style="{ '--i': i }">
                <span class="mail-av" aria-hidden="true">{{ m.from.charAt(0) }}</span>
                <span class="min-w-0 flex-1">
                  <span class="mail-from">{{ m.from }}</span>
                  <span class="mail-sub truncate">{{ m.subject }}</span>
                </span>
                <span class="mail-time">{{ m.time }}</span>
              </li>
            </ul>
            <p class="mail-foot"><Check :size="15" aria-hidden="true" /> Llega a tu bandeja, no a correo no deseado.</p>
          </div>

          <!-- 4 · WiFi en toda la oficina -->
          <div v-else-if="scene.id === 'redes'" key="redes" class="sc sc-wifi">
            <svg viewBox="0 0 520 260" class="plan" aria-hidden="true">
              <rect x="10" y="10" width="500" height="240" rx="10" class="wall" />
              <path d="M200 10V150M200 190V250M360 10V90M360 130V250M10 130H120M150 130H200" class="wall-in" />
              <text x="30" y="40" class="room">Recepción</text>
              <text x="220" y="40" class="room">Oficinas</text>
              <text x="380" y="40" class="room">Sala de juntas</text>
              <text x="30" y="165" class="room">Bodega</text>
              <g v-for="(ap, i) in [{ x: 105, y: 80 }, { x: 280, y: 160 }, { x: 435, y: 100 }]" :key="i">
                <circle :cx="ap.x" :cy="ap.y" r="20" class="ring" :style="{ animationDelay: `${i * 0.5}s` }" />
                <circle :cx="ap.x" :cy="ap.y" r="20" class="ring" :style="{ animationDelay: `${i * 0.5 + 1.2}s` }" />
                <circle :cx="ap.x" :cy="ap.y" r="7" class="ap" />
              </g>
              <path id="walk" d="M60 200 C 150 210, 200 120, 290 110 S 420 190, 470 170" class="walk" />
              <circle r="8" class="person"><animateMotion dur="5s" repeatCount="indefinite" rotate="0"><mpath href="#walk" /></animateMotion></circle>
            </svg>
            <p class="wifi-foot">Una sola red: te mueves de un cuarto a otro y la llamada no se corta.</p>
          </div>

          <!-- 5 · Equipos listos -->
          <div v-else-if="scene.id === 'equipos'" key="equipos" class="sc sc-dev">
            <div class="laptop" aria-hidden="true">
              <div class="laptop-screen"><span class="laptop-logo">Listo para trabajar</span></div>
              <div class="laptop-base" />
            </div>
            <ul class="checks">
              <li v-for="(c, i) in setup" :key="c" :style="{ '--i': i }"><span class="tick"><Check :size="14" /></span>{{ c }}</li>
            </ul>
          </div>

          <!-- 6 · Procesos que se hacen solos -->
          <div v-else key="automatizacion" class="sc sc-flow">
            <div class="flow-wrap">
              <div class="flow-line" aria-hidden="true"><i /></div>
              <ol class="flow">
                <li v-for="(f, i) in flow" :key="f" :style="{ '--i': i }">
                  <span class="flow-n">{{ i + 1 }}</span>{{ f }}
                </li>
              </ol>
            </div>
            <p class="flow-foot">Tus sistemas se pasan la información entre sí. Nadie la vuelve a capturar.</p>
          </div>
        </Transition>
      </div>
    </div>

    <!-- Descripción de la escena -->
    <Transition name="hs-fade" mode="out-in">
      <div :key="scene.id" class="hs-caption">
        <p class="text-[1.06rem] font-semibold text-fg">{{ scene.label }}</p>
        <p class="mt-1 text-[0.98rem] leading-snug text-fg-2">
          {{ scene.desc }}
          <RouterLink :to="scene.to" class="hs-more">Ver servicio <ArrowUpRight :size="14" aria-hidden="true" /></RouterLink>
        </p>
      </div>
    </Transition>

    <!-- Barra de servicios -->
    <div class="hs-tabs" role="tablist" aria-label="Lo que hacemos por tu empresa" @keydown="onKey">
      <button
        v-for="(s, i) in scenes"
        :id="`hs-tab-${s.id}`"
        :key="s.id"
        type="button"
        role="tab"
        class="hs-tab"
        :class="{ 'is-active': i === active }"
        :aria-selected="i === active"
        aria-controls="hs-panel"
        :tabindex="i === active ? 0 : -1"
        @click="go(i)"
      >
        <component :is="s.icon" :size="16" aria-hidden="true" />
        <span>{{ shortLabel[s.id] }}</span>
        <i
          v-if="i === active"
          :key="cycle"
          class="hs-progress"
          :class="{ 'is-running': running }"
          :style="{ animationDuration: `${DURATION}ms` }"
          aria-hidden="true"
        />
      </button>
    </div>
    <p class="mt-2 text-[0.8rem] text-fg-3">Nombres y datos de ejemplo.</p>
  </div>
</template>

<style scoped>
.hs { position: relative; }

/* ── Ventana ─────────────────────────────────────────── */
.hs-window {
  overflow: hidden;
  border-radius: 18px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  box-shadow: 0 2px 6px rgba(15, 27, 51, 0.06), 0 40px 80px -40px rgba(15, 27, 51, 0.45);
}
.hs-bar {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  height: 40px;
  padding-inline: 14px;
  background: var(--c-paper-2);
  border-bottom: 1px solid var(--c-line);
}
.hs-dots { display: inline-flex; gap: 6px; }
.hs-dots i { width: 10px; height: 10px; border-radius: 999px; background: var(--c-line-2); }
.hs-title { font-size: 0.84rem; font-weight: 500; color: var(--c-fg-2); }
.hs-stage { position: relative; height: clamp(250px, 26vw, 330px); }
.sc { position: absolute; inset: 0; padding: clamp(14px, 1.6vw, 22px); }

/* Transiciones */
.hs-scene-enter-active { transition: opacity 0.45s ease, transform 0.6s var(--ease-out); }
.hs-scene-leave-active { transition: opacity 0.25s ease, transform 0.25s ease; }
.hs-scene-enter-from { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.985); }
.hs-scene-leave-to { opacity: 0; transform: translate3d(0, -8px, 0); }
.hs-fade-enter-active, .hs-fade-leave-active { transition: opacity 0.3s ease; }
.hs-fade-enter-from, .hs-fade-leave-to { opacity: 0; }

/* Elementos que entran en cascada dentro de cada escena */
.app-rows li, .mail-list li, .checks li, .flow li {
  animation: hs-in 0.6s var(--ease-out) both;
  animation-delay: calc(180ms + var(--i, 0) * 140ms);
}
@keyframes hs-in { from { opacity: 0; transform: translate3d(0, 10px, 0); } }

/* 1 · App */
.sc-app { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 16px; }
.app-side { display: flex; flex-direction: column; gap: 4px; padding-right: 12px; border-right: 1px solid var(--c-line); }
.app-side span { padding: 7px 10px; border-radius: 8px; font-size: 0.86rem; color: var(--c-fg-2); }
.app-side .is-on { background: var(--c-sky-soft); color: var(--c-accent); font-weight: 600; }
.app-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.app-head p { font-weight: 600; color: var(--c-fg); }
.app-search { padding: 5px 12px; border-radius: 8px; border: 1px solid var(--c-line-2); font-size: 0.8rem; color: var(--c-fg-3); }
.app-rows { margin-top: 12px; }
.app-rows li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 12px;
  padding: 10px 4px;
  border-bottom: 1px solid var(--c-line);
  font-size: 0.9rem;
  color: var(--c-fg);
}
.app-rows li.is-low { background: color-mix(in srgb, var(--c-accent) 6%, transparent); border-radius: 8px; padding-inline: 8px; }
.app-flag { padding: 2px 8px; border-radius: 6px; font-size: 0.76rem; font-weight: 600; color: #fff; background: var(--c-accent); }
@media (max-width: 520px) { .sc-app { grid-template-columns: minmax(0, 1fr); } .app-side { display: none; } }

/* 2 · Web */
.sc-web { background: var(--c-paper-2); }
.site {
  width: 82%;
  height: 100%;
  border-radius: 12px;
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  overflow: hidden;
  animation: hs-in 0.6s var(--ease-out) both 0.1s;
}
.site-nav { display: flex; gap: 14px; align-items: center; padding: 10px 14px; border-bottom: 1px solid var(--c-line); font-size: 0.78rem; color: var(--c-fg-2); }
.site-nav b { margin-right: auto; color: var(--c-fg); font-size: 0.86rem; }
.site-hero { display: grid; grid-template-columns: 1.1fr 1fr; gap: 14px; align-items: center; padding: 16px 14px; }
.site-h { font-weight: 700; font-size: clamp(1rem, 1.5vw, 1.35rem); line-height: 1.1; letter-spacing: -0.02em; color: var(--c-fg); }
.site-h.sm { font-size: 0.78rem; }
.site-p { margin-top: 6px; font-size: 0.78rem; color: var(--c-fg-2); }
.site-btn { display: inline-block; margin-top: 10px; padding: 6px 10px; border-radius: 8px; font-size: 0.74rem; font-weight: 600; color: #fff; background: var(--c-ink); }
.site-btn.sm { font-size: 0.6rem; padding: 4px 6px; margin-top: 6px; }
.site-img {
  aspect-ratio: 4 / 3;
  border-radius: 10px;
  background: url('/img/fotos/escritorio-luz-800.webp') center / cover, var(--c-sky);
}
.site-img.sm { margin-top: 6px; aspect-ratio: 16 / 10; border-radius: 6px; }
.phone {
  position: absolute;
  right: clamp(12px, 2vw, 22px);
  bottom: -18px;
  width: 30%;
  max-width: 150px;
  padding: 18px 8px 12px;
  border-radius: 20px;
  background: var(--c-surface);
  border: 1px solid var(--c-line-2);
  box-shadow: var(--shadow-float);
  animation: hs-phone 0.8s var(--ease-out) both 0.35s;
}
.phone-notch { position: absolute; top: 7px; left: 50%; width: 34px; height: 5px; border-radius: 9px; background: var(--c-line-2); transform: translateX(-50%); }
@keyframes hs-phone { from { opacity: 0; transform: translate3d(20px, 30px, 0) rotate(3deg); } }

/* 3 · Correo */
.mail-list li {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 10px;
  border-bottom: 1px solid var(--c-line);
}
.mail-list li.is-new { background: var(--c-sky-soft); border-radius: 10px; border-bottom-color: transparent; }
.mail-list li.is-new .mail-from { font-weight: 700; }
.mail-av { display: grid; place-items: center; width: 34px; height: 34px; flex-shrink: 0; border-radius: 999px; background: var(--c-ink); color: #fff; font-weight: 600; font-size: 0.9rem; }
.mail-from { display: block; font-size: 0.92rem; font-weight: 600; color: var(--c-fg); }
.mail-sub { display: block; font-size: 0.86rem; color: var(--c-fg-2); }
.mail-time { font-size: 0.78rem; color: var(--c-fg-3); }
.mail-foot, .wifi-foot, .flow-foot {
  position: absolute;
  left: clamp(14px, 1.6vw, 22px);
  right: clamp(14px, 1.6vw, 22px);
  bottom: clamp(12px, 1.4vw, 18px);
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.86rem;
  color: var(--c-fg-2);
}
.mail-foot :deep(svg) { color: var(--c-accent); }

/* 4 · WiFi */
.plan { width: 100%; height: calc(100% - 28px); }
.wall { fill: var(--c-paper-2); stroke: var(--c-fg-3); stroke-width: 2; }
.wall-in { fill: none; stroke: var(--c-fg-3); stroke-width: 2; }
.room { font-size: 12px; fill: var(--c-fg-3); font-family: var(--font-sans); }
.ap { fill: var(--c-accent); }
.ring { fill: none; stroke: var(--c-accent); stroke-width: 1.5; transform-box: fill-box; transform-origin: center; animation: hs-ring 2.4s ease-out infinite; }
@keyframes hs-ring { from { transform: scale(0.4); opacity: 0.7; } to { transform: scale(4.2); opacity: 0; } }
.walk { fill: none; stroke: var(--c-line-2); stroke-width: 1.5; stroke-dasharray: 4 6; }
.person { fill: var(--c-ink); stroke: var(--c-surface); stroke-width: 3; }

/* 5 · Equipos */
.sc-dev { display: grid; grid-template-columns: 1fr 1.1fr; gap: clamp(14px, 2vw, 28px); align-items: center; }
.laptop { animation: hs-in 0.7s var(--ease-out) both 0.1s; }
.laptop-screen {
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 10;
  border-radius: 10px 10px 2px 2px;
  border: 6px solid var(--c-ink);
  background: linear-gradient(160deg, var(--c-sky-soft), var(--c-surface));
}
.laptop-logo { font-size: 0.84rem; font-weight: 600; color: var(--c-ink); }
.laptop-base { height: 10px; margin-inline: -8%; border-radius: 0 0 10px 10px; background: color-mix(in srgb, var(--c-ink) 80%, var(--c-fg-3)); }
.checks li { display: flex; align-items: center; gap: 10px; padding: 9px 0; font-size: 0.92rem; color: var(--c-fg); border-bottom: 1px solid var(--c-line); }
.tick { display: grid; place-items: center; width: 22px; height: 22px; flex-shrink: 0; border-radius: 7px; color: #fff; background: var(--c-accent); }
[data-theme='dark'] .laptop-logo { color: var(--c-fg); }

/* 6 · Automatización */
.sc-flow { display: flex; flex-direction: column; justify-content: center; padding-bottom: 48px; }
.flow-wrap { position: relative; }
.flow { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(22px, 3vw, 40px); position: relative; z-index: 1; }
.flow li {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  border-radius: 12px;
  background: var(--c-surface);
  border: 1px solid var(--c-line-2);
  font-size: 0.9rem;
  font-weight: 500;
  line-height: 1.25;
  color: var(--c-fg);
  box-shadow: var(--shadow-soft);
  animation-delay: calc(200ms + var(--i, 0) * 420ms);
}
.flow-n { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 8px; background: var(--c-ink); color: #fff; font-size: 0.8rem; font-weight: 700; }
.flow-line { position: absolute; top: 50%; left: 8%; right: 8%; height: 4px; margin-top: -2px; border-radius: 4px; background: var(--c-line-2); z-index: 0; }
.flow-line i {
  position: absolute;
  top: -4px;
  width: 12px;
  height: 12px;
  border-radius: 999px;
  background: var(--c-accent);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--c-accent) 20%, transparent);
  animation: hs-travel 2.2s var(--ease-in-out) infinite 0.9s;
}
@keyframes hs-travel { from { left: 0; } to { left: calc(100% - 12px); } }
@media (max-width: 520px) { .flow { grid-template-columns: minmax(0, 1fr); } .flow-line { display: none; } }

/* ── Pie: descripción y pestañas ─────────────────────── */
.hs-caption { margin-top: 18px; min-height: 4.4em; }
.hs-more { display: inline-flex; align-items: center; gap: 2px; margin-left: 6px; font-weight: 600; color: var(--c-accent); white-space: nowrap; }
.hs-more:hover { text-decoration: underline; text-underline-offset: 3px; }
.hs-tabs {
  display: flex;
  gap: 6px;
  margin-top: 10px;
  overflow-x: auto;
  scrollbar-width: none;
}
.hs-tabs::-webkit-scrollbar { display: none; }
.hs-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 10px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--c-fg-2);
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
  transition: color 0.2s ease, border-color 0.2s ease, background-color 0.2s ease;
}
.hs-tab:hover { color: var(--c-fg); border-color: var(--c-fg-3); }
.hs-tab.is-active { color: #fff; background: var(--c-ink); border-color: var(--c-ink); }
[data-theme='dark'] .hs-tab.is-active { color: #08111F; background: var(--c-on-ink); border-color: var(--c-on-ink); }
.hs-progress {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  width: 100%;
  background: var(--c-signal);
  transform: scaleX(0);
  transform-origin: left;
}
.hs-progress.is-running { animation: hs-prog linear forwards; }
@keyframes hs-prog { to { transform: scaleX(1); } }

@media (prefers-reduced-motion: reduce) {
  .ring, .flow-line i { animation: none; }
  .person { display: none; }
}
</style>
