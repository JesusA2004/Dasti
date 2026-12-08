<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SocialIcon from '@/components/ui/SocialIcon.vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { SOCIAL_LINKS, buildWhatsAppUrl } from '@/config/contact'
import { prefersReducedMotion } from '@/composables/useGsap'

/**
 * Piezas con física: las redes de DASTI y los servicios caen al llegar a la
 * sección y se apilan en el piso. Se pueden agarrar y aventar; pasar el
 * cursor rápido las empuja. Tocar (sin arrastrar) una red la abre.
 *
 * - Matter.js se carga sólo cuando la sección se acerca a la pantalla.
 * - Arrastre propio con Pointer Events: sólo las piezas bloquean el scroll
 *   del teléfono; tocar el espacio vacío desplaza la página normal.
 * - Sin JS o con movimiento reducido: las piezas quedan acomodadas en fila
 *   y funcionan como enlaces normales.
 * - El ciclo se pausa fuera de pantalla.
 */
const root = ref<HTMLElement>()
const arena = ref<HTMLElement>()
const live = ref(false)

type Piece =
  | { kind: 'social'; label: string; handle: string; href: string; icon: 'facebook' | 'instagram' | 'tiktok' | 'whatsapp' }
  | { kind: 'word'; label: string; tone: 'line' | 'black' | 'blue' }
  | { kind: 'dot'; tone: 'blue' | 'black' }

const handles: Record<string, string> = { Instagram: '@grupodasti', TikTok: '@dasticloud', Facebook: 'DASTI' }
const pieces: Piece[] = [
  ...SOCIAL_LINKS.map((s) => ({ kind: 'social' as const, label: s.name, handle: handles[s.name] ?? '', href: s.href, icon: s.icon })),
  { kind: 'social', label: 'WhatsApp', handle: '777 877 9239', href: buildWhatsAppUrl('Hola, vi su página y quiero información.'), icon: 'whatsapp' },
  { kind: 'word', label: 'Software', tone: 'line' },
  { kind: 'word', label: 'Sitios web', tone: 'black' },
  { kind: 'word', label: 'Correo', tone: 'line' },
  { kind: 'word', label: 'WiFi mesh', tone: 'blue' },
  { kind: 'word', label: 'Redes', tone: 'line' },
  { kind: 'word', label: 'Soporte', tone: 'black' },
  { kind: 'word', label: 'Automatización', tone: 'line' },
  { kind: 'word', label: 'Punto de venta', tone: 'line' },
  { kind: 'word', label: 'Tarjetas NFC', tone: 'blue' },
  { kind: 'dot', tone: 'blue' },
  { kind: 'dot', tone: 'black' },
  { kind: 'dot', tone: 'blue' },
]

type M = typeof import('matter-js')
let Matter: M | null = null
let engine: import('matter-js').Engine | null = null
let walls: import('matter-js').Body[] = []
const bodies: { body: import('matter-js').Body; el: HTMLElement; w: number; h: number }[] = []
let raf = 0
let visible = false
let started = false
let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null
let drag: { constraint: import('matter-js').Constraint; id: number; x0: number; y0: number; moved: boolean } | null = null
let suppressClick = false
const lastPointer = { x: 0, y: 0, t: 0 }

function arenaSize() {
  const r = arena.value!.getBoundingClientRect()
  return { w: r.width, h: r.height }
}

function buildWalls() {
  if (!Matter || !engine) return
  const { Bodies, Composite } = Matter
  if (walls.length) Composite.remove(engine.world, walls)
  const { w, h } = arenaSize()
  const t = 200
  walls = [
    Bodies.rectangle(w / 2, h + t / 2, w * 3, t, { isStatic: true }),
    Bodies.rectangle(-t / 2, h / 2 - 800, t, h * 4, { isStatic: true }),
    Bodies.rectangle(w + t / 2, h / 2 - 800, t, h * 4, { isStatic: true }),
  ]
  Composite.add(engine.world, walls)
  // Las piezas que quedaron fuera (al angostar la ventana) regresan
  for (const b of bodies) {
    if (b.body.position.x > w - b.w / 2 || b.body.position.y > h) Matter.Body.setPosition(b.body, { x: Math.min(w - b.w, Math.max(b.w, w / 2)), y: -100 })
  }
}

async function start() {
  if (started || !arena.value) return
  started = true
  Matter = await import('matter-js')
  const { Engine, Bodies, Composite, Body } = Matter
  engine = Engine.create({ gravity: { x: 0, y: 1.1 } })
  const els = [...arena.value.querySelectorAll<HTMLElement>('[data-piece]')]
  const sizes = els.map((el) => ({ w: el.offsetWidth, h: el.offsetHeight }))
  live.value = true
  buildWalls()
  const { w } = arenaSize()
  els.forEach((el, i) => {
    const s = sizes[i]!
    const x = s.w / 2 + 10 + Math.random() * Math.max(10, w - s.w - 20)
    const y = -120 - i * 70 - Math.random() * 60
    const isDot = el.dataset.piece === 'dot'
    const body = isDot
      ? Bodies.circle(x, y, s.w / 2, { restitution: 0.55, friction: 0.05, density: 0.002 })
      : Bodies.rectangle(x, y, s.w, s.h, { chamfer: { radius: s.h / 2 - 1 }, restitution: 0.25, friction: 0.4, density: 0.0015 })
    Body.setAngle(body, (Math.random() - 0.5) * 0.9)
    Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.08)
    Composite.add(engine!.world, body)
    bodies.push({ body, el, w: s.w, h: s.h })
    el.style.transform = `translate(${x - s.w / 2}px, ${y - s.h / 2}px)`
  })
  ro = new ResizeObserver(() => buildWalls())
  ro.observe(arena.value)
  let last = performance.now()
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop)
    if (!visible || !engine) {
      last = now
      return
    }
    const dt = Math.min(32, now - last)
    last = now
    Engine.update(engine, dt)
    for (const b of bodies) {
      const { x, y } = b.body.position
      b.el.style.transform = `translate(${x - b.w / 2}px, ${y - b.h / 2}px) rotate(${b.body.angle}rad)`
    }
  }
  raf = requestAnimationFrame(loop)
}

/* ── Arrastre y empujón con el cursor ─────────────────────────── */
function local(e: PointerEvent) {
  const r = arena.value!.getBoundingClientRect()
  return { x: e.clientX - r.left, y: e.clientY - r.top }
}
function onDown(e: PointerEvent, i: number) {
  if (!Matter || !engine) return
  const item = bodies[i]
  if (!item) return
  const p = local(e)
  const { body } = item
  // Punto de agarre relativo al centro (Matter lo rota junto con la pieza)
  const constraint = Matter.Constraint.create({
    pointA: p,
    bodyB: body,
    pointB: { x: p.x - body.position.x, y: p.y - body.position.y },
    stiffness: 0.2,
    damping: 0.1,
    length: 0,
  })
  Matter.Composite.add(engine.world, constraint)
  drag = { constraint, id: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function onMove(e: PointerEvent) {
  if (!arena.value) return
  if (drag && e.pointerId === drag.id) {
    drag.constraint.pointA = local(e)
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true
    return
  }
  // Empujón: el cursor rápido mueve las piezas cercanas
  if (!Matter || e.pointerType !== 'mouse') return
  const now = performance.now()
  const p = local(e)
  const dt = Math.max(1, now - lastPointer.t)
  const vx = (p.x - lastPointer.x) / dt
  const vy = (p.y - lastPointer.y) / dt
  lastPointer.x = p.x
  lastPointer.y = p.y
  lastPointer.t = now
  if (Math.hypot(vx, vy) < 0.4) return
  for (const b of bodies) {
    const d = Math.hypot(b.body.position.x - p.x, b.body.position.y - p.y)
    if (d < Math.max(b.w, b.h) / 2 + 30) {
      Matter.Body.applyForce(b.body, b.body.position, { x: vx * 0.012 * b.body.mass, y: (vy * 0.012 - 0.02) * b.body.mass })
    }
  }
}
function onUp(e: PointerEvent) {
  if (!drag || e.pointerId !== drag.id || !Matter || !engine) return
  suppressClick = drag.moved
  Matter.Composite.remove(engine.world, drag.constraint)
  drag = null
}
function onClick(e: MouseEvent) {
  if (suppressClick) {
    e.preventDefault()
    suppressClick = false
  }
}

onMounted(() => {
  if (!root.value || prefersReducedMotion()) return
  io = new IntersectionObserver(
    ([e]) => {
      visible = !!e?.isIntersecting
      if (visible) start()
    },
    { rootMargin: '0px 0px -25% 0px' },
  )
  io.observe(root.value)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  io?.disconnect()
  ro?.disconnect()
  if (Matter && engine) {
    Matter.Composite.clear(engine.world, false)
    Matter.Engine.clear(engine)
  }
  engine = null
  bodies.length = 0
})
</script>

<template>
  <section ref="root" class="pg" aria-labelledby="pg-title">
    <div class="shell pg-head">
      <h2 id="pg-title" class="pg-title">Síguenos donde ya estás.</h2>
      <p class="pg-lead">Agarra las piezas y avéntalas. Toca una red para visitarla.</p>
    </div>

    <div ref="arena" class="pg-arena" :class="{ 'is-live': live }" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp">
      <template v-for="(p, i) in pieces" :key="i">
        <a
          v-if="p.kind === 'social'"
          data-piece="social"
          class="pc pc--social"
          :href="p.href"
          target="_blank"
          rel="noopener noreferrer"
          :aria-label="`${p.label} de DASTI (se abre en otra pestaña)`"
          draggable="false"
          @pointerdown="onDown($event, i)"
          @click="onClick"
        >
          <span class="pc-ico">
            <WhatsAppIcon v-if="p.icon === 'whatsapp'" :size="20" />
            <SocialIcon v-else :name="p.icon" :size="20" />
          </span>
          <span class="pc-txt"><b>{{ p.label }}</b><small>{{ p.handle }}</small></span>
        </a>
        <span v-else-if="p.kind === 'word'" data-piece="word" class="pc pc--word" :class="`pc--${p.tone}`" @pointerdown="onDown($event, i)">{{ p.label }}</span>
        <span v-else data-piece="dot" class="pc pc--dot" :class="`pc--dot-${p.tone}`" aria-hidden="true" @pointerdown="onDown($event, i)" />
      </template>
    </div>
  </section>
</template>

<style scoped>
.pg { position: relative; background: #fff; color: #000; padding-top: clamp(72px, 10vw, 140px); overflow: hidden; }
:global([data-theme='dark'] .pg) { background: var(--c-paper); color: var(--c-fg); }
.pg-head { display: grid; gap: 12px; }
@media (min-width: 1024px) { .pg-head { grid-template-columns: 1fr auto; align-items: end; } }
.pg-title { font-family: var(--font-display); font-weight: 600; font-size: clamp(2.2rem, 1rem + 4.4vw, 5.6rem); line-height: 0.98; letter-spacing: -0.05em; max-width: 12ch; }
.pg-lead { color: var(--c-fg-2); font-size: 1.02rem; max-width: 30ch; }

/* Sin física: piezas acomodadas en fila */
.pg-arena {
  position: relative;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  padding: 32px max(20px, 5vw) 56px;
}
.pg-arena.is-live {
  display: block;
  height: clamp(380px, 52svh, 560px);
  padding: 0;
  margin-top: 16px;
  border-bottom: 1px solid currentColor;
  overflow: hidden;
}
.pg-arena.is-live .pc { position: absolute; left: 0; top: 0; will-change: transform; }

.pc {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  border-radius: 999px;
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;
  cursor: grab;
  white-space: nowrap;
}
.pc:active { cursor: grabbing; }
.pc--social { padding: 10px 20px 10px 10px; background: #000; color: #fff; }
.pc-ico { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 50%; background: #fff; color: #000; }
.pc-txt { display: grid; line-height: 1.15; }
.pc-txt b { font-size: 1.02rem; font-weight: 600; }
.pc-txt small { font-size: 0.8rem; opacity: 0.7; }
.pc--social:focus-visible { outline: 3px solid var(--c-accent); outline-offset: 3px; }

.pc--word { padding: 14px 24px; font-family: var(--font-display); font-weight: 600; font-size: clamp(1.05rem, 0.9rem + 0.6vw, 1.5rem); letter-spacing: -0.02em; }
.pc--line { border: 1.5px solid #000; background: #fff; color: #000; }
.pc--black { background: #000; color: #fff; }
.pc--blue { background: var(--c-accent); color: #fff; }
.pc--dot { width: clamp(44px, 5vw, 64px); height: clamp(44px, 5vw, 64px); }
.pc--dot-blue { background: var(--c-accent); }
.pc--dot-black { background: #000; }
:global([data-theme='dark'] .pc--line) { border-color: #fff; background: transparent; color: #fff; }
</style>
