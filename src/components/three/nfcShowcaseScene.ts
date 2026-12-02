import {
  ACESFilmicToneMapping,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Object3D,
  type Texture,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { CARD_EPS, CARD_H, CARD_LAMINATE, CARD_T, createCardGeometries } from './nfcCardMesh'
import { drawCardBack, drawShadow } from './nfcCanvas'

/*
 * Vitrina 3D: varias tarjetas NFC, cada una en su soporte de madera, sobre una
 * mesa brillante. Se gira como un tornamesa (arrastre con inercia), se elige una
 * tarjeta tocándola y, sin nadie interactuando, avanza sola de una en una.
 * Unidad: 1 = 10 mm. Este módulo (y three) se cargan sólo con import() dinámico.
 */

export interface ShowcaseOptions {
  canvas: HTMLCanvasElement
  /** Texturas WebP del frente de cada tarjeta, en orden. */
  textures: string[]
  /** Pantallas pequeñas / táctiles: menos píxeles y materiales más sencillos. */
  lite: boolean
  startIndex?: number
  /** Cambia la tarjeta que queda al frente. `byUser` = la eligió la persona. */
  onFocus?: (index: number, byUser: boolean) => void
  /** Primera interacción directa con la escena (arrastre o toque). */
  onInteract?: () => void
  onReady?: () => void
  onContextLost?: () => void
}

export interface ShowcaseController {
  /** Lleva la tarjeta `index` al frente. */
  focus(index: number, byUser?: boolean): void
  step(dir: 1 | -1): void
  setVisible(visible: boolean): void
  resize(width: number, height: number): void
  dispose(): void
}

/* Soporte de madera (medidas tomadas de las fotos del producto real) */
const BW = 6.4 // ancho del bloque
const BH = 2.05 // alto
const BD = 2.3 // fondo
const SLOT_W = 0.2 // ranura
const SLOT_D = 1.05 // profundidad de la ranura
const BR = 0.15 // canto suavizado

const TAU = Math.PI * 2
const HOLD_MS = 3600 // tiempo que cada tarjeta se queda al frente en el giro automático
const USER_PAUSE_MS = 6500 // tras interactuar, espera antes de volver a girar sola
const DRAG_THRESHOLD = 6

const damp = (cur: number, target: number, lambda: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-lambda * dt))

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Veta de madera barnizada (tono miel / caramelo) dibujada en canvas.
 * Cada cara del bloque usa la textura completa (UV 0..1), así que el
 * oscurecimiento de los bordes reproduce los cantos más oscuros del soporte real.
 */
function drawWood(seed: number, w: number, h: number): HTMLCanvasElement {
  const rnd = mulberry32(seed)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  const sx = w / 1024
  const sy = h / 320

  const base = ctx.createLinearGradient(0, 0, w, h)
  base.addColorStop(0, '#b0591f')
  base.addColorStop(0.45, '#a14b16')
  base.addColorStop(1, '#934112')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, w, h)

  // Franjas anchas: anillos de crecimiento vistos de canto
  for (let i = 0; i < 16; i++) {
    const y0 = rnd() * h
    const bh = (6 + rnd() * 34) * sy
    const amp = (2 + rnd() * 9) * sy
    const f = 0.002 + rnd() * 0.006
    const ph = rnd() * TAU
    const light = rnd() > 0.45
    ctx.fillStyle = light ? `rgba(222,132,56,${0.12 + rnd() * 0.16})` : `rgba(96,36,8,${0.14 + rnd() * 0.2})`
    ctx.beginPath()
    for (let x = 0; x <= w; x += 12 * sx) ctx.lineTo(x, y0 + amp * Math.sin((x / sx) * f + ph))
    for (let x = w; x >= 0; x -= 12 * sx) ctx.lineTo(x, y0 + bh + amp * Math.sin((x / sx) * f + ph + 0.6))
    ctx.closePath()
    ctx.fill()
  }

  // Veta fina
  for (let i = 0; i < 230; i++) {
    const y0 = rnd() * h
    const amp = (0.6 + rnd() * 5) * sy
    const f = 0.003 + rnd() * 0.012
    const ph = rnd() * TAU
    const f2 = 0.02 + rnd() * 0.03
    ctx.strokeStyle = rnd() > 0.2 ? `rgba(64,22,4,${0.12 + rnd() * 0.3})` : `rgba(232,150,74,${0.08 + rnd() * 0.12})`
    ctx.lineWidth = (0.4 + rnd() * 1.1) * Math.max(sx, 0.6)
    ctx.beginPath()
    const x0 = rnd() * -200 * sx
    for (let x = x0; x <= w + 10; x += 10 * sx) {
      const xx = x / sx
      ctx.lineTo(x, y0 + amp * Math.sin(xx * f + ph) + 0.8 * sy * Math.sin(xx * f2 + ph * 2))
    }
    ctx.stroke()
  }

  // Poros
  for (let i = 0; i < 2200 * sx * sy; i++) {
    ctx.fillStyle = `rgba(58,22,4,${0.12 + rnd() * 0.22})`
    ctx.fillRect(rnd() * w, rnd() * h, (2 + rnd() * 7) * sx, Math.max(1, 0.9 * sy))
  }

  // Brillo del barniz (reflejos alargados y suaves)
  const sheen = ctx.createLinearGradient(0, 0, 0, h)
  sheen.addColorStop(0, 'rgba(255,214,160,0.18)')
  sheen.addColorStop(0.35, 'rgba(255,214,160,0)')
  sheen.addColorStop(1, 'rgba(60,24,4,0.12)')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, w, h)

  // Cantos más oscuros (como el soporte real, barnizado y tostado en las orillas)
  const edge = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number, a: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1)
    g.addColorStop(0, `rgba(52,20,3,${a})`)
    g.addColorStop(1, 'rgba(52,20,3,0)')
    ctx.fillStyle = g
    ctx.fillRect(rx, ry, rw, rh)
  }
  const ex = w * 0.05
  const ey = h * 0.11
  edge(0, 0, ex, 0, 0, 0, ex, h, 0.55)
  edge(w, 0, w - ex, 0, w - ex, 0, ex, h, 0.55)
  edge(0, 0, 0, ey, 0, 0, w, ey, 0.32)
  edge(0, h, 0, h - ey, 0, h - ey, w, ey, 0.42)
  return c
}

/** Mesa: un brillo oscuro muy tenue que se desvanece hacia las orillas. */
function drawTable(): HTMLCanvasElement {
  const s = 512
  const c = document.createElement('canvas')
  c.width = s
  c.height = s
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  g.addColorStop(0, 'rgba(28,16,8,0.22)')
  g.addColorStop(0.55, 'rgba(28,16,8,0.12)')
  g.addColorStop(1, 'rgba(28,16,8,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, s, s)
  return c
}

/**
 * Material del reflejo en la mesa: opacidad baja que se desvanece con la
 * profundidad (más barato que un espejo real: es la misma escena invertida).
 */
function asReflection<T extends Material>(m: T, opacity: number, fade: number): T {
  m.transparent = true
  m.premultipliedAlpha = true
  m.depthWrite = false
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vReflY;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvReflY = (modelMatrix * vec4(transformed, 1.0)).y;')
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vReflY;')
      .replace(
        '#include <opaque_fragment>',
        `diffuseColor.a *= ${opacity.toFixed(3)} * (1.0 - smoothstep(0.0, ${fade.toFixed(3)}, -vReflY));\n#include <opaque_fragment>`,
      )
  }
  m.customProgramCacheKey = () => `refl-${opacity}-${fade}`
  return m
}

interface CardSet {
  front: Material & { map: Texture | null; color: Color }
  frontRefl: MeshBasicMaterial
}

interface Unit {
  root: Group
  card: Group
  mirrorRoot: Group
  mirrorCard: Group
  baseYaw: number
  lift: number
}

export async function createShowcaseScene(opts: ShowcaseOptions): Promise<ShowcaseController> {
  const { canvas, lite, textures } = opts
  const N = textures.length
  const seg = lite ? 8 : 12
  const STEP = TAU / N
  // Radio del tornamesa: deja aire entre soportes vecinos
  const RING = Math.max(6.2, (BW + 2.1) / (2 * Math.sin(STEP / 2)))

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const envRT = pmrem.fromScene(room, 0.04)
  room.traverse((o) => {
    const m = o as Mesh
    m.geometry?.dispose()
    ;(m.material as Material | undefined)?.dispose?.()
  })
  scene.environment = envRT.texture
  scene.environmentIntensity = 0.72
  scene.environmentRotation.set(0, -0.5, 0)

  const camera = new PerspectiveCamera(26, 1, 0.5, 200)

  // Luz cálida de tarde (como las fotos del producto, al aire libre)
  const key = new DirectionalLight(new Color('#fff0dc'), 1.9)
  key.position.set(7, 12, 11)
  const fill = new DirectionalLight(new Color('#ffdcb8'), 0.45)
  fill.position.set(-9, 4, 7)
  const rim = new DirectionalLight(new Color('#e3ecff'), 0.9)
  rim.position.set(-5, 7, -11)
  scene.add(key, fill, rim)

  /* ── Texturas ── */
  const owned: Texture[] = []
  const prepare = <T extends Texture>(t: T) => {
    t.colorSpace = SRGBColorSpace
    t.anisotropy = anisotropy
    t.minFilter = LinearMipmapLinearFilter
    t.needsUpdate = true
    owned.push(t)
    return t
  }
  const woodW = lite ? 512 : 1024
  const woodTex = [0x5a11, 0x7c2e, 0x91f3].map((seed) => prepare(new CanvasTexture(drawWood(seed, woodW, woodW * 0.3125))))
  const shadowTex = new CanvasTexture(drawShadow())
  const tableTex = new CanvasTexture(drawTable())
  owned.push(shadowTex, tableTex)
  const backTex = prepare(new CanvasTexture(await drawCardBack()))

  /* ── Geometrías compartidas ── */
  const cardGeos = createCardGeometries(seg)
  // Bloque macizo; la ranura es una franja oscura en la cara superior que asoma por los extremos
  const blockGeo = new RoundedBoxGeometry(BW, BH, BD, lite ? 3 : 4, BR)
  const slotTopGeo = new PlaneGeometry(BW - 0.1, SLOT_W)
  const slotEndGeo = new PlaneGeometry(SLOT_W, SLOT_D - 0.14)
  const shadowGeo = new PlaneGeometry(1, 1)

  /* ── Materiales ── */
  const woodMats = woodTex.map((map) =>
    lite
      ? new MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 })
      : new MeshPhysicalMaterial({
          map,
          bumpMap: map,
          bumpScale: 0.55,
          roughness: 0.42,
          clearcoat: 0.7,
          clearcoatRoughness: 0.22,
          envMapIntensity: 0.6,
        }),
  )
  const grooveMat = new MeshBasicMaterial({ color: '#24120a', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const coreMat = new MeshPhysicalMaterial({ color: '#eef0f2', roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 })
  const backMat = new MeshPhysicalMaterial({ ...CARD_LAMINATE, map: backTex, iridescence: 0.1, roughness: 0.4 })

  const REFL = 0.34
  const FADE = 4.2
  const woodRefl = woodTex.map((map) => asReflection(new MeshBasicMaterial({ map, color: '#8f8f8f' }), REFL, FADE))
  const grooveRefl = asReflection(new MeshBasicMaterial({ color: '#3a2618' }), REFL, FADE)
  const coreRefl = asReflection(new MeshBasicMaterial({ color: '#c9ccd0' }), REFL, FADE)
  const backRefl = asReflection(new MeshBasicMaterial({ map: backTex, color: '#b5b5b5' }), REFL, FADE)

  const cardSets: CardSet[] = textures.map(() => ({
    front: new MeshPhysicalMaterial({ ...CARD_LAMINATE, color: '#f1f2f4' }),
    frontRefl: asReflection(new MeshBasicMaterial({ color: '#cfd2d6' }), REFL, FADE),
  }))
  const shadowMat = new MeshBasicMaterial({ map: shadowTex, transparent: true, premultipliedAlpha: true, depthWrite: false, opacity: 0.62, toneMapped: false })

  /* ── Escena ── */
  const ring = new Group()
  const mirror = new Group()
  mirror.scale.y = -1 // reflejo en la mesa (y = 0)
  const mirrorRing = new Group()
  mirror.add(mirrorRing)
  scene.add(ring, mirror)

  const table = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ map: tableTex, transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false }),
  )
  table.rotation.x = -Math.PI / 2
  table.scale.set((RING + BW * 0.8) * 2.1, (RING + BW * 0.8) * 2.1, 1)
  table.renderOrder = 2
  scene.add(table)

  const jitter = mulberry32(0xd4571)
  const pickables: Object3D[] = []

  function buildUnit(i: number, reflect: boolean) {
    const root = new Group()
    const w = i % woodMats.length
    const wood = reflect ? woodRefl[w]! : woodMats[w]!
    const groove = reflect ? grooveRefl : grooveMat
    const block = new Mesh(blockGeo, wood)
    block.position.y = BH / 2
    const slotTop = new Mesh(slotTopGeo, groove)
    slotTop.rotation.x = -Math.PI / 2
    slotTop.position.y = BH + 0.002
    root.add(block, slotTop)
    for (const side of [-1, 1]) {
      const end = new Mesh(slotEndGeo, groove)
      end.rotation.y = (side * Math.PI) / 2
      end.position.set(side * (BW / 2 + 0.002), BH - (SLOT_D - 0.14) / 2 - 0.12, 0)
      root.add(end)
    }

    const card = new Group()
    const core = new Mesh(cardGeos.core, reflect ? coreRefl : coreMat)
    const front = new Mesh(cardGeos.front, reflect ? cardSets[i]!.frontRefl : cardSets[i]!.front)
    front.position.z = CARD_T / 2 + CARD_EPS
    const back = new Mesh(cardGeos.back, reflect ? backRefl : backMat)
    back.rotation.y = Math.PI
    back.position.z = -CARD_T / 2 - CARD_EPS
    card.add(core, front, back)
    root.add(card)

    if (reflect) {
      root.traverse((o) => ((o as Mesh).renderOrder = 1))
    } else {
      root.traverse((o) => {
        if ((o as Mesh).isMesh) {
          o.userData.index = i
          pickables.push(o)
        }
      })
      const shadow = new Mesh(shadowGeo, shadowMat)
      shadow.rotation.x = -Math.PI / 2
      shadow.position.y = 0.004
      shadow.scale.set(BW * 1.4, BD * 2.3, 1)
      shadow.renderOrder = 3
      root.add(shadow)
    }
    return { root, card }
  }

  const units: Unit[] = []
  for (let i = 0; i < N; i++) {
    const a = buildUnit(i, false)
    const b = buildUnit(i, true)
    // Pequeñas imperfecciones: nadie alinea los soportes con regla
    const yawJ = (jitter() - 0.5) * 0.14
    const rJ = (jitter() - 0.5) * 0.5
    const theta = i * STEP
    for (const r of [a.root, b.root]) {
      r.position.set((RING + rJ) * Math.sin(theta), 0, (RING + rJ) * Math.cos(theta))
      r.rotation.y = theta + yawJ
    }
    ring.add(a.root)
    mirrorRing.add(b.root)
    units.push({ root: a.root, card: a.card, mirrorRoot: b.root, mirrorCard: b.card, baseYaw: yawJ, lift: 0 })
  }

  /* ── Texturas de los diseños: primero la del frente, luego el resto ── */
  const loader = new TextureLoader()
  const start = ((opts.startIndex ?? 0) % N + N) % N
  const applyDesign = (i: number, tex: Texture) => {
    const set = cardSets[i]!
    set.front.map = tex
    set.front.color.set('#ffffff')
    set.front.needsUpdate = true
    set.frontRefl.map = tex
    set.frontRefl.color.set('#b8b8b8')
    set.frontRefl.needsUpdate = true
  }
  const loadDesign = (i: number) =>
    loader.loadAsync(textures[i]!).then((t) => {
      if (disposed) {
        t.dispose()
        return
      }
      applyDesign(i, prepare(t))
      wake()
    })

  /* ── Estado ── */
  const s = {
    spin: start * STEP,
    target: start * STEP as number | null,
    vel: 0,
    tilt: 0,
    tiltTarget: 0,
    dist: 40,
  }
  let width = 1
  let height = 1
  let visible = true
  let disposed = false
  let raf = 0
  let lastT = performance.now()
  let idleFrames = 0
  let readyFired = false
  let frontIdx = start
  let byUser = false
  let userPicked = false
  let hovered = -1
  let lastUser = -1e9
  let autoTimer = 0
  let interacted = false

  // Puntero
  let pointerId = -1
  let downX = 0
  let downY = 0
  let lastX = 0
  let lastY = 0
  let lastMoveT = 0
  let dragging = false
  const ray = new Raycaster()
  const ndc = new Vector2()

  const mod = (n: number) => ((n % N) + N) % N
  const nearestAngle = (angle: number) => Math.round(angle / STEP) * STEP

  function markUser() {
    lastUser = performance.now()
    byUser = true
    window.clearTimeout(autoTimer)
    if (!interacted) {
      interacted = true
      opts.onInteract?.()
    }
  }

  function pick(clientX: number, clientY: number) {
    const r = canvas.getBoundingClientRect()
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    const hit = ray.intersectObjects(pickables, false)[0]
    return hit ? (hit.object.userData.index as number) : -1
  }

  function goTo(index: number, user: boolean) {
    const i = mod(index)
    // Ángulo equivalente más cercano al giro actual
    const base = i * STEP
    const cur = s.target ?? s.spin
    const target = base + TAU * Math.round((cur - base) / TAU)
    s.target = target
    s.vel = 0
    userPicked = user
    if (user) markUser()
    else byUser = false
    wake()
  }

  const setCursor = () => {
    canvas.style.cursor = dragging ? 'grabbing' : hovered >= 0 ? 'pointer' : 'grab'
  }

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || pointerId !== -1) return
    pointerId = e.pointerId
    downX = lastX = e.clientX
    downY = lastY = e.clientY
    lastMoveT = performance.now()
    dragging = false
    window.clearTimeout(autoTimer)
  }
  const onMove = (e: PointerEvent) => {
    if (pointerId === -1) {
      // Resalte al pasar el ratón (sólo escritorio)
      if (e.pointerType === 'mouse') {
        const h = pick(e.clientX, e.clientY)
        if (h !== hovered) {
          hovered = h
          setCursor()
          wake()
        }
      }
      return
    }
    if (e.pointerId !== pointerId) return
    const now = performance.now()
    if (!dragging) {
      if (Math.abs(e.clientX - downX) < DRAG_THRESHOLD && Math.abs(e.clientY - downY) < DRAG_THRESHOLD) return
      // En táctil, un gesto vertical lo resuelve el navegador (scroll): no lo tomamos
      if (e.pointerType !== 'mouse' && Math.abs(e.clientY - downY) > Math.abs(e.clientX - downX)) return
      dragging = true
      hovered = -1
      s.target = null
      s.vel = 0
      userPicked = false
      canvas.setPointerCapture?.(e.pointerId)
      markUser()
      setCursor()
    }
    const dx = e.clientX - lastX
    const dy = e.clientY - lastY
    const dt = Math.max((now - lastMoveT) / 1000, 1 / 240)
    lastX = e.clientX
    lastY = e.clientY
    lastMoveT = now
    const k = Math.min(0.012, Math.max(0.0036, 4.6 / Math.max(width, 1)))
    s.spin -= dx * k
    s.vel = damp(s.vel, (-dx * k) / dt, 16, dt)
    if (e.pointerType === 'mouse') s.tiltTarget = Math.max(-0.12, Math.min(0.14, s.tiltTarget + dy * 0.0018))
    wake()
  }
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return
    pointerId = -1
    canvas.releasePointerCapture?.(e.pointerId)
    if (dragging) {
      dragging = false
      if (performance.now() - lastMoveT > 90) s.vel = 0
      const v = Math.max(-7, Math.min(7, s.vel))
      // Inercia + asentarse en la tarjeta más cercana al punto de llegada
      s.target = nearestAngle(s.spin + v * 0.32)
      s.vel = 0
      s.tiltTarget = 0
      byUser = true
      userPicked = true
      lastUser = performance.now()
    } else if (e.type === 'pointerup') {
      const i = pick(e.clientX, e.clientY)
      if (i >= 0) goTo(i, true)
    }
    setCursor()
    wake()
  }
  const onLeave = () => {
    if (hovered !== -1) {
      hovered = -1
      setCursor()
      wake()
    }
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)
  canvas.addEventListener('pointerleave', onLeave)
  setCursor()

  const onLost = (e: Event) => {
    e.preventDefault()
    stopLoop()
    opts.onContextLost?.()
  }
  canvas.addEventListener('webglcontextlost', onLost)

  /* ── Bucle ── */
  const look = new Vector3()

  function scheduleAuto() {
    window.clearTimeout(autoTimer)
    if (disposed || !visible || dragging || pointerId !== -1) return
    const since = performance.now() - lastUser
    const wait = since < USER_PAUSE_MS ? USER_PAUSE_MS - since : HOLD_MS
    autoTimer = window.setTimeout(() => {
      if (disposed || !visible || dragging || pointerId !== -1) return
      if (performance.now() - lastUser < USER_PAUSE_MS) return scheduleAuto()
      goTo(frontIdx + 1, false)
    }, wait)
  }

  function frame(now: number) {
    raf = 0
    if (disposed || !visible) return
    const dt = Math.min((now - lastT) / 1000, 1 / 20)
    lastT = now
    let moving = dragging

    // Giro del tornamesa
    if (!dragging && s.target !== null) {
      const prev = s.spin
      s.spin = damp(s.spin, s.target, byUser ? 5.2 : 2.6, dt)
      if (Math.abs(s.target - s.spin) < 1e-4) s.spin = s.target
      if (s.spin !== prev) moving = true
    }
    const prevTilt = s.tilt
    s.tilt = damp(s.tilt, s.tiltTarget, 6, dt)
    if (Math.abs(s.tilt - prevTilt) > 1e-5) moving = true

    ring.rotation.y = -s.spin
    mirrorRing.rotation.y = -s.spin

    const idx = mod(Math.round(s.spin / STEP))
    if (idx !== frontIdx) {
      frontIdx = idx
      opts.onFocus?.(idx, byUser)
    }
    const settled = !dragging && s.target !== null && Math.abs(s.target - s.spin) < 0.03

    // La tarjeta del frente sale un poco de su soporte; la que está bajo el ratón, apenas
    units.forEach((u, i) => {
      const want = i === frontIdx && settled ? (userPicked ? 1 : 0.55) : i === hovered && !dragging ? 0.35 : 0
      const prev = u.lift
      u.lift = damp(u.lift, want, 7, dt)
      if (Math.abs(u.lift - want) < 1e-4) u.lift = want
      if (u.lift !== prev) moving = true
      const y = BH - SLOT_D + 0.03 + CARD_H / 2 + u.lift * 0.85
      const lean = -0.035 - u.lift * 0.05 // apenas recargada hacia atrás, como en las fotos
      for (const c of [u.card, u.mirrorCard]) {
        c.position.y = y
        c.rotation.x = lean
      }
    })

    // Cámara: encuadra la tarjeta del frente y deja ver el resto del tornamesa
    const aspect = width / height
    const tanH = Math.tan((camera.fov * Math.PI) / 360)
    // Lienzos angostos (teléfono): la tarjeta del frente manda; anchos: se ve todo el tornamesa
    const span = Math.min(3.2, Math.max(2.1, 2.1 + ((width - 400) / 220) * 1.1)) * Math.max(1, aspect * 0.9)
    const fitW = Math.min(RING * 2 + BW * 0.8, BW * span)
    const fitH = CARD_H + BH + 3.4
    const want = Math.max(fitH / 2 / tanH, fitW / 2 / (tanH * aspect)) + RING * 0.55
    const prevDist = s.dist
    s.dist = readyFired ? damp(s.dist, want, 4, dt) : want
    if (Math.abs(s.dist - prevDist) > 1e-4) moving = true
    const elev = 0.2 + s.tilt
    look.set(0, BH + CARD_H * 0.4, RING * 0.55)
    camera.position.set(0, look.y + Math.sin(elev) * s.dist, look.z + Math.cos(elev) * s.dist)
    camera.lookAt(look)

    idleFrames = moving ? 0 : idleFrames + 1
    if (idleFrames < 3) renderer.render(scene, camera)
    if (!readyFired) {
      readyFired = true
      opts.onReady?.()
    }
    if (idleFrames < 3 || dragging) raf = requestAnimationFrame(frame)
    else scheduleAuto()
  }

  function wake() {
    idleFrames = 0
    if (!raf && visible && !disposed) {
      lastT = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }
  function stopLoop() {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    window.clearTimeout(autoTimer)
  }

  // El diseño del frente primero (para el primer fotograma); el resto, en segundo plano
  await loadDesign(start).catch(() => {})
  for (let k = 1; k < N; k++) {
    const i = mod(start + (k % 2 ? Math.ceil(k / 2) : -k / 2))
    void loadDesign(i).catch(() => {})
  }

  return {
    focus(index, user = true) {
      goTo(index, user)
    },
    step(dir) {
      goTo(frontIdx + dir, true)
    },
    setVisible(v) {
      visible = v
      if (v) wake()
      else stopLoop()
    },
    resize(w, h) {
      width = Math.max(1, w)
      height = Math.max(1, h)
      // Tope de píxeles: en pantallas muy grandes no hace falta más resolución
      const maxDpr = lite ? 1.5 : 2
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr, Math.sqrt(4_200_000 / (width * height)))
      renderer.setPixelRatio(Math.max(1, dpr))
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      wake()
    },
    dispose() {
      disposed = true
      stopLoop()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onLost)
      const mats = new Set<Material>()
      const geos = new Set<BufferGeometry>()
      scene.traverse((o) => {
        const m = o as Mesh
        if (m.isMesh) {
          geos.add(m.geometry)
          ;(Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => mats.add(x))
        }
      })
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      owned.forEach((t) => t.dispose())
      envRT.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
