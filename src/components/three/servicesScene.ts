import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Fog,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/**
 * Escena 3D del cierre de la home: «tu empresa al centro, todo conectado».
 *
 * Una placa clara con el logotipo de DASTI (tu empresa) de pie en el centro y
 * una esfera por área de servicio sobre dos órbitas. Cada esfera se une al
 * centro con un hilo de su color por el que viaja, de vez en cuando, una luz.
 *
 * Interacción (toda dentro de este módulo, sobre `interactionEl`):
 * - Arrastrar gira el sistema (giro libre + un poco de inclinación) con inercia.
 *   Sin rueda ni zoom; en táctil sólo el arrastre horizontal gira (pan-y).
 * - Sin interacción unos segundos, gira solo y despacio.
 * - Pasar el cursor por una esfera la resalta; tocarla avisa con onPick(i) y
 *   tocar el vacío con onPick(null). La selección la decide el componente y la
 *   devuelve con select(i): el sistema gira hasta dejar esa esfera al frente.
 * - El hit-test se hace en pantalla, sólo en eventos de puntero.
 *
 * Se importa con import() dinámico, se pausa fuera de pantalla (setVisible) y
 * libera todo en dispose(). Con movimiento reducido no hay giro automático ni
 * luces viajeras y el bucle se detiene cuando no hay nada que mover.
 */
export interface ServicesSceneOptions {
  canvas: HTMLCanvasElement
  /** Elemento que recibe arrastre, hover y toques (envuelve al canvas) */
  interactionEl: HTMLElement
  /** Color por área (#RRGGBB) */
  colors: string[]
  /** Color del fondo de la sección (para la niebla de profundidad) */
  backdrop: string
  /** Etiqueta HTML por área (posicionadas por la escena) */
  labelEls: HTMLElement[]
  /** URL de la imagen del logotipo (PNG con transparencia) */
  logoUrl: string
  lite: boolean
  reduced: boolean
  onPick(index: number | null): void
  onHover(index: number | null): void
  /** Primer arrastre o toque (para ocultar la pista) */
  onInteract(): void
}

export interface ServicesSceneController {
  setVisible(v: boolean): void
  setColors(colors: string[], backdrop: string): void
  select(index: number | null): void
  /** Resalta un área desde fuera (leyenda) */
  highlight(index: number | null): void
  resize(w: number, h: number): void
  dispose(): void
}

const TAU = Math.PI * 2
const BASE_PITCH = 0.36
const MIN_PITCH = 0.12
const MAX_PITCH = 0.72
const RINGS = [
  { r: 3.65, y: 0.32 },
  { r: 4.55, y: -0.32 },
]
const NODE_R = 0.52

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const damp = (k: number, dt: number) => 1 - Math.exp(-k * dt)

/** Brillo radial suave (halos y luces viajeras) */
function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.22, 'rgba(255,255,255,0.55)')
  grd.addColorStop(0.55, 'rgba(255,255,255,0.12)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

/** Aro fino para la esfera elegida */
function ringTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  g.strokeStyle = 'rgba(255,255,255,0.95)'
  g.lineWidth = 3
  g.beginPath()
  g.arc(64, 64, 58, 0, TAU)
  g.stroke()
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

interface Node {
  angle: number
  ring: number
  base: Vector3
  pos: Vector3
  mesh: Mesh
  mat: MeshPhysicalMaterial
  halo: Sprite
  haloMat: SpriteMaterial
  spoke: Mesh
  spokeMat: MeshBasicMaterial
  spark: Sprite
  sparkMat: SpriteMaterial
  scale: number
  glow: number
  lag: number
  depth: number
  sx: number
  sy: number
  pr: number
  labelW: number
  labelH: number
  labelOpacity: number
}

export function createServicesScene(opts: ServicesSceneOptions): ServicesSceneController {
  const { canvas, interactionEl, labelEls, lite, reduced } = opts
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2))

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
  scene.environmentIntensity = 0.85
  const fog = new Fog(opts.backdrop, 10, 30)
  scene.fog = fog

  const camera = new PerspectiveCamera(30, 1, 0.1, 100)
  camera.position.set(0, 0, 20)

  const key = new DirectionalLight('#fff6ea', 1.9)
  key.position.set(5, 7, 8)
  const rim = new DirectionalLight('#a9c8ff', 1.4)
  rim.position.set(-7, 3, -6)
  scene.add(key, rim)

  const glowTex = glowTexture()
  const ringTex = ringTexture()

  /* Sistema: tilt (inclinación) > spin (giro) */
  const tilt = new Group()
  const spin = new Group()
  tilt.add(spin)
  scene.add(tilt)

  /* Luz de suelo: da peso al conjunto sin dibujar un piso */
  const floorMat = new MeshBasicMaterial({ map: glowTex, color: '#a9c8ff', transparent: true, opacity: 0.2, depthWrite: false, blending: AdditiveBlending, fog: false })
  const floor = new Mesh(new PlaneGeometry(13, 13), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -1.55
  tilt.add(floor)

  /* Centro: tu empresa. Placa clara, cantos suaves, logotipo al frente */
  const core = new Group()
  scene.add(core)
  const tileMat = new MeshPhysicalMaterial({
    color: '#f5f8ff',
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    sheen: 0.4,
    sheenColor: new Color('#cfe0ff'),
  })
  const tile = new Mesh(new RoundedBoxGeometry(2.3, 2.3, 0.56, lite ? 4 : 6, 0.34), tileMat)
  core.add(tile)
  // Cara frontal: logotipo y «Tu empresa» dibujados en un canvas (texto nítido, sin solaparse con nada)
  const faceCanvas = document.createElement('canvas')
  faceCanvas.width = faceCanvas.height = 512
  const faceTex = new CanvasTexture(faceCanvas)
  faceTex.colorSpace = SRGBColorSpace
  faceTex.anisotropy = 4
  const logoMat = new MeshBasicMaterial({ map: faceTex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false })
  const logo = new Mesh(new PlaneGeometry(2.02, 2.02), logoMat)
  logo.position.z = 0.285
  core.add(logo)
  const logoImg = new Image()
  logoImg.decoding = 'async'
  logoImg.onload = () => {
    if (disposed) return
    const g = faceCanvas.getContext('2d')!
    const h = 236
    const w = (logoImg.naturalWidth / logoImg.naturalHeight) * h
    g.clearRect(0, 0, 512, 512)
    g.drawImage(logoImg, (512 - w) / 2, 66, w, h)
    const family = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif'
    g.font = `600 58px ${family}`
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    g.fillStyle = 'rgba(18, 48, 110, 0.82)'
    g.fillText('Tu empresa', 256, 418)
    faceTex.needsUpdate = true
    logoMat.opacity = 1
    wake()
  }
  logoImg.src = opts.logoUrl
  const coreHaloMat = new SpriteMaterial({ map: glowTex, color: '#bcd6ff', transparent: true, opacity: 0.42, depthWrite: false, blending: AdditiveBlending, fog: false })
  const coreHalo = new Sprite(coreHaloMat)
  coreHalo.scale.set(6.4, 6.4, 1)
  coreHalo.position.z = -0.6
  core.add(coreHalo)

  /* Órbitas: aros finos que toman, muy suave, el color de las áreas cercanas */
  const ringMats: MeshBasicMaterial[] = []
  const ringMeshes: Mesh[] = []
  for (const R of RINGS) {
    const geo = new TorusGeometry(R.r, 0.014, 6, lite ? 140 : 220)
    geo.setAttribute('color', new BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3))
    const mat = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false })
    const m = new Mesh(geo, mat)
    m.rotation.x = Math.PI / 2
    m.position.y = R.y
    spin.add(m)
    ringMats.push(mat)
    ringMeshes.push(m)
  }

  /* Áreas */
  const n = opts.colors.length
  const seg = lite ? 24 : 40
  const nodeGeo = new SphereGeometry(NODE_R, seg, Math.round(seg * 0.75))
  const spokeGeo = new CylinderGeometry(0.012, 0.012, 1, 6, 1, true)
  const nodes: Node[] = []
  for (let i = 0; i < n; i++) {
    const ring = i % 2
    const angle = (i / n) * TAU
    const { r, y } = RINGS[ring]
    const base = new Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r)
    const mat = new MeshPhysicalMaterial({ color: opts.colors[i], roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.7 })
    const mesh = new Mesh(nodeGeo, mat)
    mesh.position.copy(base)
    const haloMat = new SpriteMaterial({ map: glowTex, color: opts.colors[i], transparent: true, opacity: 0.35, depthWrite: false, blending: AdditiveBlending, fog: false })
    const halo = new Sprite(haloMat)
    halo.scale.set(2.4, 2.4, 1)
    const spokeMat = new MeshBasicMaterial({ color: opts.colors[i], transparent: true, opacity: 0.3, depthWrite: false })
    const spoke = new Mesh(spokeGeo, spokeMat)
    const sparkMat = new SpriteMaterial({ map: glowTex, color: opts.colors[i], transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, fog: false })
    const spark = new Sprite(sparkMat)
    spark.scale.set(0.75, 0.75, 1)
    spin.add(halo, spoke, mesh, spark)
    nodes.push({
      angle, ring, base, pos: base.clone(), mesh, mat, halo, haloMat, spoke, spokeMat, spark, sparkMat,
      scale: 1, glow: 0, lag: i * 1.37, depth: 0, sx: 0, sy: 0, pr: 0, labelW: 0, labelH: 0, labelOpacity: 0,
    })
  }

  /* Aro de selección (sprite que siempre mira a la cámara) */
  const selMat = new SpriteMaterial({ map: ringTex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, fog: false })
  const selRing = new Sprite(selMat)
  spin.add(selRing)

  const paintRings = (colors: string[]) => {
    const cs = colors.map((c) => new Color(c))
    const white = new Color('#ffffff')
    const tmpC = new Color()
    ringMeshes.forEach((m) => {
      const geo = m.geometry as BufferGeometry
      const pos = geo.attributes.position
      const col = geo.attributes.color as BufferAttribute
      for (let v = 0; v < pos.count; v++) {
        // Toro en XY girado +90° en X: el ángulo en XY es el ángulo en XZ
        const a = Math.atan2(pos.getY(v), pos.getX(v))
        let wr = 0
        let wg = 0
        let wb = 0
        let ws = 0
        nodes.forEach((nd, i) => {
          const d = wrapAngle(a - nd.angle)
          const w = Math.exp(-(d * d) / 0.32)
          wr += cs[i].r * w
          wg += cs[i].g * w
          wb += cs[i].b * w
          ws += w
        })
        tmpC.setRGB(wr / ws, wg / ws, wb / ws).lerp(white, 0.4)
        col.setXYZ(v, tmpC.r, tmpC.g, tmpC.b)
      }
      col.needsUpdate = true
    })
  }
  paintRings(opts.colors)

  /* Estado */
  let width = 1
  let height = 1
  let visible = false
  let disposed = false
  let raf = 0
  let last = performance.now()
  let clock = 0
  let yaw = -Math.PI / 2 + 0.35
  let yawVel = 0
  let autoVel = 0
  let pitch = BASE_PITCH
  let targetYaw: number | null = null
  let selected: number | null = null
  let hovered: number | null = null
  let external: number | null = null
  let lastInteract = -1e9
  let coreSway = 0
  let dist = 20
  let focal = 1
  const tmp = new Vector3()
  const up = new Vector3(0, 1, 0)
  const q = new Quaternion()

  /* Puntero */
  let dragging = false
  let pointerId = -1
  let startX = 0
  let startY = 0
  let lastX = 0
  let lastY = 0
  let lastT = 0
  let moved = false
  let interacted = false

  const markInteract = () => {
    lastInteract = performance.now()
    if (!interacted) {
      interacted = true
      opts.onInteract()
    }
  }

  const localPoint = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  /** Esfera bajo un punto de pantalla (la más cercana a la cámara gana) */
  const hitTest = (x: number, y: number, touch: boolean) => {
    let best: number | null = null
    let bestDepth = -Infinity
    nodes.forEach((nd, i) => {
      const reach = Math.max(nd.pr * nd.scale + (touch ? 10 : 4), touch ? 24 : 0)
      const dx = x - nd.sx
      const dy = y - nd.sy
      if (dx * dx + dy * dy <= reach * reach && nd.depth > bestDepth) {
        best = i
        bestDepth = nd.depth
      }
    })
    return best as number | null
  }

  const setHover = (i: number | null) => {
    if (i === hovered) return
    hovered = i
    opts.onHover(i)
    updateCursor()
    wake()
  }

  const updateCursor = () => {
    interactionEl.style.cursor = dragging ? 'grabbing' : hovered !== null ? 'pointer' : 'grab'
  }

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    // Botones o enlaces dentro del área (si los hubiera) conservan su clic
    if ((e.target as HTMLElement).closest('a,button')) return
    dragging = true
    moved = false
    pointerId = e.pointerId
    const p = localPoint(e)
    startX = lastX = p.x
    startY = lastY = p.y
    lastT = performance.now()
    yawVel = 0
    updateCursor()
    wake()
  }

  const onMove = (e: PointerEvent) => {
    const p = localPoint(e)
    if (dragging && e.pointerId === pointerId) {
      const dx = p.x - lastX
      const dy = p.y - lastY
      if (!moved && Math.hypot(p.x - startX, p.y - startY) > 6) {
        moved = true
        targetYaw = null
        try {
          interactionEl.setPointerCapture(pointerId)
        } catch {
          /* el puntero ya no existe */
        }
        markInteract()
      }
      if (moved) {
        const k = TAU / Math.max(520, width * 1.25)
        yaw += dx * k
        if (e.pointerType === 'mouse') pitch = Math.min(MAX_PITCH, Math.max(MIN_PITCH, pitch + dy * k * 0.5))
        const now = performance.now()
        const dt = Math.max(1, now - lastT) / 1000
        yawVel = yawVel * 0.6 + ((dx * k) / dt) * 0.4
        lastT = now
        lastInteract = now
      }
      lastX = p.x
      lastY = p.y
      wake()
      return
    }
    if (e.pointerType === 'mouse') setHover(hitTest(p.x, p.y, false))
  }

  const onUp = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointerId) return
    dragging = false
    try {
      interactionEl.releasePointerCapture(pointerId)
    } catch {
      /* sin captura */
    }
    if (!moved) {
      const p = localPoint(e)
      const hit = hitTest(p.x, p.y, e.pointerType !== 'mouse')
      if (hit !== null || selected !== null) markInteract()
      opts.onPick(hit)
    } else if (performance.now() - lastT > 90) {
      yawVel = 0 // soltó sin velocidad
    }
    if (reduced) yawVel = 0
    updateCursor()
    wake()
  }

  const onCancel = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return
    dragging = false
    updateCursor()
  }
  const onLeave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && !dragging) setHover(null)
  }

  interactionEl.addEventListener('pointerdown', onDown)
  interactionEl.addEventListener('pointermove', onMove, { passive: true })
  interactionEl.addEventListener('pointerup', onUp)
  interactionEl.addEventListener('pointercancel', onCancel)
  interactionEl.addEventListener('pointerleave', onLeave)
  updateCursor()

  /* Etiquetas: medir una vez por tamaño */
  const measureLabels = () => {
    labelEls.forEach((el, i) => {
      if (!el || !nodes[i]) return
      nodes[i].labelW = el.offsetWidth
      nodes[i].labelH = el.offsetHeight
    })
  }

  const placeLabels = () => {
    const cx = width / 2
    // De adelante hacia atrás: las del frente ganan el espacio
    const order = nodes.map((_, i) => i).sort((a, b) => nodes[b].depth - nodes[a].depth)
    const placed: { x: number; y: number; w: number; h: number }[] = []
    for (const i of order) {
      const nd = nodes[i]
      const el = labelEls[i]
      if (!el) continue
      const focus = i === selected || i === hovered || i === external
      const right = nd.sx >= cx
      const gap = nd.pr * nd.scale + 10
      let x = right ? nd.sx + gap : nd.sx - gap - nd.labelW
      let y = nd.sy - nd.labelH / 2
      // Sin espacio al lado (pantallas angostas): debajo si está al frente, arriba si está atrás
      if (x < 4 || x + nd.labelW > width - 4) {
        x = Math.min(width - nd.labelW - 4, Math.max(4, nd.sx - nd.labelW / 2))
        y = nd.depth >= 0 ? nd.sy + gap - 4 : nd.sy - gap + 4 - nd.labelH
      }
      const front = nd.depth > 0.15
      let want = focus ? 1 : front ? Math.min(1, (nd.depth - 0.15) * 6) : 0
      if (want > 0.05) {
        const hit = placed.some((r) => x < r.x + r.w + 6 && x + nd.labelW + 6 > r.x && y < r.y + r.h + 4 && y + nd.labelH + 4 > r.y)
        if (hit && !focus) want = 0
        else placed.push({ x, y, w: nd.labelW, h: nd.labelH })
      }
      nd.labelOpacity += (want - nd.labelOpacity) * 0.25
      if (Math.abs(want - nd.labelOpacity) < 0.01) nd.labelOpacity = want
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      el.style.opacity = nd.labelOpacity.toFixed(3)
      el.style.zIndex = String(focus ? 30 : Math.round(10 + nd.depth * 10))
    }
  }

  function frame(now: number) {
    raf = 0
    if (disposed || !visible) return
    const dt = Math.min((now - last) / 1000, 1 / 20)
    last = now
    if (!reduced) clock += dt

    /* Giro: arrastre > llevar al frente > inercia > giro automático */
    const idle = !dragging && targetYaw === null && selected === null && now - lastInteract > 3200
    const wantAuto = idle && !reduced ? 0.11 : 0
    autoVel += (wantAuto - autoVel) * damp(1.2, dt)
    if (!dragging) {
      if (targetYaw !== null) {
        const d = targetYaw - yaw
        yaw += d * (reduced ? 1 : damp(4.2, dt))
        yawVel = 0
        if (Math.abs(d) < 0.0008) {
          yaw = targetYaw
          targetYaw = null
        }
      } else {
        yaw += (yawVel + autoVel) * dt
        yawVel *= Math.exp(-2.6 * dt)
        if (Math.abs(yawVel) < 0.002) yawVel = 0
      }
    }
    spin.rotation.y = yaw
    tilt.rotation.x = pitch

    /* La placa mira siempre al frente; se ladea con el movimiento */
    const swayTarget = Math.max(-0.38, Math.min(0.38, -(yawVel + autoVel * 2) * 0.16))
    coreSway += (swayTarget - coreSway) * damp(5, dt)
    core.rotation.y = coreSway + Math.sin(clock * 0.45) * 0.1
    core.rotation.x = (pitch - BASE_PITCH) * 0.35 + 0.05
    core.position.y = 0.12 + Math.sin(clock * 0.8) * 0.06
    coreHaloMat.opacity = 0.38 + Math.sin(clock * 0.7) * 0.04

    /* Áreas */
    let settling = false
    scene.updateMatrixWorld()
    const camZ = camera.position.z
    const half = height / 2
    nodes.forEach((nd, i) => {
      const focus = i === selected ? 2 : i === hovered || i === external ? 1 : 0
      const wantScale = focus === 2 ? 1.22 : focus === 1 ? 1.12 : 1
      const wantGlow = focus
      nd.scale += (wantScale - nd.scale) * damp(10, dt)
      nd.glow += (wantGlow - nd.glow) * damp(8, dt)
      if (Math.abs(wantScale - nd.scale) > 0.002 || Math.abs(wantGlow - nd.glow) > 0.01) settling = true

      nd.pos.copy(nd.base)
      nd.pos.y += Math.sin(clock * 1.05 + nd.angle * 3) * 0.1
      nd.mesh.position.copy(nd.pos)
      nd.mesh.scale.setScalar(nd.scale)
      nd.halo.position.copy(nd.pos)

      // Hilo del centro a la esfera
      const len = nd.pos.length()
      nd.spoke.position.copy(nd.pos).multiplyScalar(0.5)
      q.setFromUnitVectors(up, tmp.copy(nd.pos).normalize())
      nd.spoke.quaternion.copy(q)
      nd.spoke.scale.set(1 + nd.glow * 0.8, len, 1 + nd.glow * 0.8)

      // Pantalla y profundidad (para etiquetas, hit-test y halos)
      tmp.copy(nd.pos).applyMatrix4(spin.matrixWorld)
      const zc = camZ - tmp.z
      nd.depth = Math.max(-1, Math.min(1, tmp.z / RINGS[1].r))
      nd.pr = (NODE_R / zc) * focal
      tmp.project(camera)
      nd.sx = (tmp.x * 0.5 + 0.5) * width
      nd.sy = (-tmp.y * 0.5 + 0.5) * height

      const front = (nd.depth + 1) / 2
      nd.haloMat.opacity = (0.12 + front * 0.26) * (1 + nd.glow * 0.7)
      const hs = 2.2 + nd.glow * 0.5
      nd.halo.scale.set(hs, hs, 1)
      nd.spokeMat.opacity = 0.16 + front * 0.18 + nd.glow * 0.3

      // Luz viajera del área a tu empresa
      if (!reduced) {
        const period = focus === 2 ? 1.9 : 5.6
        const k = ((clock + nd.lag) % period) / 1.5
        if (k <= 1) {
          nd.spark.position.copy(nd.pos).multiplyScalar(1 - k)
          nd.sparkMat.opacity = Math.sin(k * Math.PI) * (0.55 + front * 0.4)
        } else nd.sparkMat.opacity = 0
      }
    })

    // Aros: el de la esfera resaltada se aclara
    const lit = selected ?? hovered ?? external
    ringMats.forEach((m, r) => {
      const want = lit !== null && nodes[lit]?.ring === r ? 0.85 : 0.45
      m.opacity += (want - m.opacity) * damp(6, dt)
      if (Math.abs(want - m.opacity) > 0.005) settling = true
    })

    if (selected !== null && nodes[selected]) {
      const nd = nodes[selected]
      selRing.position.copy(nd.pos)
      const s = NODE_R * 2 * nd.scale * 1.42
      selRing.scale.set(s, s, 1)
      selMat.color.copy(nd.mat.color).lerp(new Color('#ffffff'), 0.55)
      selMat.opacity += (0.9 - selMat.opacity) * damp(6, dt)
    } else selMat.opacity += (0 - selMat.opacity) * damp(8, dt)
    if (selMat.opacity > 0.01 && selMat.opacity < 0.88 && selected !== null) settling = true

    renderer.render(scene, camera)
    placeLabels()
    if (nodes.some((nd) => nd.labelOpacity > 0.005 && nd.labelOpacity < 0.995)) settling = true

    const moving = dragging || targetYaw !== null || yawVel !== 0 || settling
    if (!reduced || moving) raf = requestAnimationFrame(frame)
  }

  function wake() {
    if (!raf && visible && !disposed) {
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }

  const onLost = (e: Event) => {
    e.preventDefault()
    if (raf) cancelAnimationFrame(raf)
    raf = 0
  }
  canvas.addEventListener('webglcontextlost', onLost)

  return {
    setVisible(v) {
      visible = v
      if (v) wake()
      else if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    },
    setColors(colors, backdrop) {
      nodes.forEach((nd, i) => {
        const c = new Color(colors[i] || '#2563EB')
        nd.mat.color.copy(c)
        nd.haloMat.color.copy(c)
        nd.spokeMat.color.copy(c)
        nd.sparkMat.color.copy(c)
      })
      paintRings(colors)
      fog.color.set(backdrop)
      wake()
    },
    select(index) {
      selected = index !== null && nodes[index] ? index : null
      if (selected !== null) {
        // Girar por el camino corto hasta dejarla al frente
        const want = nodes[selected].angle - Math.PI / 2
        targetYaw = yaw + wrapAngle(want - yaw)
        yawVel = 0
      }
      lastInteract = performance.now()
      wake()
    },
    highlight(index) {
      external = index
      wake()
    },
    resize(w, h) {
      width = Math.max(1, w)
      height = Math.max(1, h)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      // Encuadre: el sistema completo, con aire a los lados para las etiquetas
      const tanH = Math.tan((camera.fov * Math.PI) / 360)
      // Ancho: deja aire para etiquetas laterales sólo cuando hay espacio
      const halfW = width < 560 ? 5.25 : 6.0
      dist = Math.max(halfW / (tanH * camera.aspect), 3.05 / tanH)
      camera.position.set(0, 0.1, dist)
      camera.lookAt(0, -0.42, 0)
      camera.updateProjectionMatrix()
      focal = height / 2 / tanH
      fog.near = dist - 1
      fog.far = dist + 17
      measureLabels()
      wake()
    },
    dispose() {
      disposed = true
      if (raf) cancelAnimationFrame(raf)
      canvas.removeEventListener('webglcontextlost', onLost)
      interactionEl.removeEventListener('pointerdown', onDown)
      interactionEl.removeEventListener('pointermove', onMove)
      interactionEl.removeEventListener('pointerup', onUp)
      interactionEl.removeEventListener('pointercancel', onCancel)
      interactionEl.removeEventListener('pointerleave', onLeave)
      interactionEl.style.cursor = ''
      const mats = new Set<Material>()
      const geos = new Set<BufferGeometry>()
      scene.traverse((o) => {
        const m = o as Mesh
        if ((m as unknown as { material?: Material }).material) mats.add(m.material as Material)
        if ((m as unknown as { geometry?: BufferGeometry }).geometry) geos.add(m.geometry)
      })
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      glowTex.dispose()
      ringTex.dispose()
      faceTex.dispose()
      logoImg.onload = null
      envRT.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
