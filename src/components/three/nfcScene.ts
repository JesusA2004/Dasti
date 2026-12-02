import {
  ACESFilmicToneMapping,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RingGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  WebGLRenderer,
  BoxGeometry,
  type BufferGeometry,
  type Material,
  type Texture,
  Path,
  Object3D,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { drawCardBack, drawPhoneScreen, drawShadow } from './nfcCanvas'
import type { NfcCardMode, NfcSceneController, NfcSceneOptions } from './nfcCardTypes'

/*
 * Escena Three.js de la tarjeta NFC (ID-1 / CR80 en vertical: 54 × 85.6 × 0.8 mm).
 * Unidad: 1 = 10 mm. Este módulo (y three) se cargan sólo con import() dinámico.
 */

const W = 5.4
const H = 8.56
const T = 0.08
const R = 0.32
const BEVEL = 0.012
const EPS = 0.0035
const TAU = Math.PI * 2

/** Centro de la antena dentro de la tarjeta (zona superior). */
const COIL_CENTER = { x: 0, y: 1.35 }

interface Pose {
  yaw: number
  pitch: number
  x: number
  explode: number
  phone: number
  /** Caja que debe caber en cámara (ancho, alto). */
  fit: [number, number]
}

const POSES: Record<NfcCardMode, Pose> = {
  spin: { yaw: 0, pitch: -0.06, x: 0, explode: 0, phone: 0, fit: [7.4, 11.2] },
  front: { yaw: -0.22, pitch: -0.05, x: 0, explode: 0, phone: 0, fit: [7.4, 11.2] },
  back: { yaw: Math.PI + 0.22, pitch: -0.05, x: 0, explode: 0, phone: 0, fit: [7.4, 11.2] },
  layers: { yaw: -1.12, pitch: -0.2, x: 0, explode: 1, phone: 0, fit: [9.6, 11.8] },
  tap: { yaw: -0.32, pitch: -0.04, x: 2.1, explode: 0, phone: 1, fit: [12.8, 11.2] },
}

const damp = (cur: number, target: number, lambda: number, dt: number) => cur + (target - cur) * (1 - Math.exp(-lambda * dt))
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function roundedRect(w: number, h: number, r: number, path: Shape | Path = new Shape()) {
  const x = -w / 2
  const y = -h / 2
  path.moveTo(x + r, y)
  path.lineTo(x + w - r, y)
  path.quadraticCurveTo(x + w, y, x + w, y + r)
  path.lineTo(x + w, y + h - r)
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  path.lineTo(x + r, y + h)
  path.quadraticCurveTo(x, y + h, x, y + h - r)
  path.lineTo(x, y + r)
  path.quadraticCurveTo(x, y, x + r, y)
  return path
}

/** Rectángulo redondeado centrado en (cx, cy) con hueco: un anillo de la bobina. */
function ringShape(w: number, h: number, r: number, t: number, cx: number, cy: number) {
  const s = roundedRect(w, h, r) as Shape
  s.holes.push(roundedRect(w - 2 * t, h - 2 * t, Math.max(r - t, 0.01), new Path()) as Path)
  const g = new ShapeGeometry(s, 8)
  g.translate(cx, cy, 0)
  return g
}

/** UV 0..1 sobre la caja de la tarjeta, con un pequeño recorte para ocultar el borde de la imagen. */
function planarUV(geo: BufferGeometry, w: number, h: number, crop = 0.012) {
  const pos = geo.attributes.position!
  const uv = geo.attributes.uv!
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / w + 0.5
    const v = pos.getY(i) / h + 0.5
    uv.setXY(i, crop + u * (1 - 2 * crop), crop + v * (1 - 2 * crop))
  }
  uv.needsUpdate = true
}

export async function createNfcScene(opts: NfcSceneOptions): Promise<NfcSceneController> {
  const { canvas, lite, labelEls } = opts
  const seg = lite ? 8 : 14

  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  const maxDpr = lite ? 1.5 : 2
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr))
  const anisotropy = renderer.capabilities.getMaxAnisotropy()

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const envRT = pmrem.fromScene(room, 0.035)
  room.traverse((o) => {
    const m = o as Mesh
    m.geometry?.dispose()
    ;(m.material as Material | undefined)?.dispose?.()
  })
  scene.environment = envRT.texture
  scene.environmentIntensity = 0.95
  scene.environmentRotation.set(0, 0.6, 0)

  const camera = new PerspectiveCamera(30, 1, 0.5, 120)
  camera.position.set(0, 0.6, 30)

  const key = new DirectionalLight(0xffffff, 1.5)
  key.position.set(5, 7, 9)
  const rim = new DirectionalLight(new Color('#cfe2ff'), 1.4)
  rim.position.set(-7, 3, -6)
  // Relleno cálido desde abajo (como la luz que rebota en una mesa de madera)
  const warm = new DirectionalLight(new Color('#ffd9b0'), 0.35)
  warm.position.set(-4, -6, 6)
  // Luz de estudio que recorre la tarjeta muy despacio: un brillo que se desliza
  // sobre el laminado (sólo escritorio; en «lite» queda fija)
  const sweep = new DirectionalLight(new Color('#e4eeff'), 0.75)
  sweep.position.set(6, 2, 8)
  scene.add(key, rim, warm, sweep)
  const floating = !lite

  /* ── Texturas ── */
  const owned: Texture[] = []
  const loader = new TextureLoader()
  const designCache = new Map<string, Promise<Texture>>()
  const prepare = (t: Texture) => {
    t.colorSpace = SRGBColorSpace
    t.anisotropy = anisotropy
    t.minFilter = LinearMipmapLinearFilter
    t.needsUpdate = true
    owned.push(t)
    return t
  }
  const loadDesign = (url: string) => {
    let p = designCache.get(url)
    if (!p) {
      p = loader.loadAsync(url).then(prepare)
      designCache.set(url, p)
    }
    return p
  }

  const [frontTex, backCanvas, screenCanvas] = await Promise.all([loadDesign(opts.design), drawCardBack(), drawPhoneScreen()])
  const backTex = prepare(new CanvasTexture(backCanvas))
  const screenTex = prepare(new CanvasTexture(screenCanvas))
  const shadowTex = new CanvasTexture(drawShadow())
  owned.push(shadowTex)

  /* ── Tarjeta ── */
  const stage = new Group() // posición X por modo
  const rig = new Group() // rotación (yaw / pitch)
  stage.add(rig)
  scene.add(stage)

  const coreShape = roundedRect(W - 2 * BEVEL, H - 2 * BEVEL, R - BEVEL) as Shape
  const coreGeo = new ExtrudeGeometry(coreShape, {
    depth: T - 2 * BEVEL,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 3,
    curveSegments: seg,
  })
  coreGeo.translate(0, 0, -(T - 2 * BEVEL) / 2)
  const coreMat = new MeshPhysicalMaterial({
    color: '#eef0f2',
    roughness: 0.38,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  })
  const core = new Mesh(coreGeo, coreMat)
  rig.add(core)

  const printShape = roundedRect(W - 2 * BEVEL, H - 2 * BEVEL, R - BEVEL) as Shape
  const frontGeo = new ShapeGeometry(printShape, seg)
  planarUV(frontGeo, W - 2 * BEVEL, H - 2 * BEVEL)
  const backGeo = frontGeo.clone()
  planarUV(backGeo, W - 2 * BEVEL, H - 2 * BEVEL, 0)

  const laminate = {
    roughness: 0.34,
    metalness: 0,
    clearcoat: 0.75,
    clearcoatRoughness: 0.1,
    iridescence: 0.2,
    iridescenceIOR: 1.35,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 460,
    specularIntensity: 0.5,
    envMapIntensity: 0.5,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }
  const frontMat = new MeshPhysicalMaterial({ ...laminate, map: frontTex })
  const backMat = new MeshPhysicalMaterial({ ...laminate, map: backTex, iridescence: 0.12, roughness: 0.4 })

  const front = new Mesh(frontGeo, frontMat)
  front.position.z = T / 2 + EPS
  rig.add(front)

  const back = new Mesh(backGeo, backMat)
  back.rotation.y = Math.PI
  back.position.z = -T / 2 - EPS
  rig.add(back)
  // Cara interior del reverso: sólo se ve en la vista por capas
  const backInner = new Mesh(
    frontGeo,
    new MeshPhysicalMaterial({ color: '#e6eaef', roughness: 0.45, clearcoat: 0.4 }),
  )
  backInner.rotation.y = Math.PI
  backInner.position.z = -0.004
  backInner.visible = false
  back.add(backInner)

  /* ── Inlay: antena (bobina de cobre) + chip ── */
  const inlay = new Group()
  rig.add(inlay)
  const sheetMat = new MeshPhysicalMaterial({
    color: '#dfe6ee',
    roughness: 0.25,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: DoubleSide,
    clearcoat: 1,
  })
  const sheet = new Mesh(new ShapeGeometry(roundedRect(W - 0.3, H - 0.3, R - 0.1) as Shape, seg), sheetMat)
  inlay.add(sheet)

  const copper = new MeshStandardMaterial({ color: '#d08a52', metalness: 1, roughness: 0.3, side: DoubleSide })
  const turns = 6
  const coilW = 4.3
  const coilH = 4.1
  const trace = 0.06
  const pitch = 0.13
  const coilGeos: BufferGeometry[] = []
  for (let i = 0; i < turns; i++) {
    const g = ringShape(coilW - i * 2 * pitch, coilH - i * 2 * pitch, 0.42 - i * 0.04, trace, COIL_CENTER.x, COIL_CENTER.y)
    coilGeos.push(g)
    const ring = new Mesh(g, copper)
    ring.position.z = 0.004
    inlay.add(ring)
  }
  // Puente que cruza las espiras hasta el chip
  const bridge = new Mesh(new BoxGeometry(0.08, turns * pitch + 0.2, 0.01), copper)
  bridge.position.set(0.9, COIL_CENTER.y - coilH / 2 + (turns * pitch) / 2, 0.016)
  inlay.add(bridge)
  // Chip: encapsulado negro con contactos dorados
  const chipBody = new Mesh(
    new BoxGeometry(0.62, 0.46, 0.06),
    new MeshPhysicalMaterial({ color: '#15181d', roughness: 0.45, clearcoat: 0.8, clearcoatRoughness: 0.3 }),
  )
  chipBody.position.set(0.9, COIL_CENTER.y - coilH / 2 + 0.05, 0.035)
  inlay.add(chipBody)
  const gold = new MeshStandardMaterial({ color: '#e2b45c', metalness: 1, roughness: 0.22 })
  const pad = new Mesh(new BoxGeometry(0.34, 0.22, 0.012), gold)
  pad.position.set(0.9, COIL_CENTER.y - coilH / 2 + 0.05, 0.07)
  inlay.add(pad)

  /* ── Ondas NFC (anillos en el plano de la tarjeta) ── */
  const waves = new Group()
  waves.position.set(COIL_CENTER.x, COIL_CENTER.y, T / 2 + 0.03)
  rig.add(waves)
  const waveGeo = new RingGeometry(0.955, 1.0, lite ? 48 : 96)
  const waveMats: MeshBasicMaterial[] = []
  for (let i = 0; i < 3; i++) {
    const mat = new MeshBasicMaterial({
      color: '#8EC5FF',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false,
    })
    waveMats.push(mat)
    waves.add(new Mesh(waveGeo, mat))
  }

  /* ── Teléfono (silueta) ── */
  const phone = new Group()
  const PW = 3.5
  const PH = 7.2
  const PD = 0.3
  const phoneGeo = new ExtrudeGeometry(roundedRect(PW - 0.12, PH - 0.12, 0.5) as Shape, {
    depth: PD - 0.12,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: seg,
  })
  phoneGeo.translate(0, 0, -(PD - 0.12) / 2)
  const phoneBody = new Mesh(
    phoneGeo,
    new MeshPhysicalMaterial({ color: '#1b1f26', metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 }),
  )
  phone.add(phoneBody)
  const screenGeo = new ShapeGeometry(roundedRect(PW - 0.3, PH - 0.3, 0.42) as Shape, seg)
  planarUV(screenGeo, PW - 0.3, PH - 0.3, 0)
  // Pantalla sin reflejos del entorno: el contenido se lee siempre
  const screenMat = new MeshBasicMaterial({ map: screenTex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 })

  const screen = new Mesh(screenGeo, screenMat)
  screen.position.z = PD / 2 + 0.004
  phone.add(screen)
  phone.visible = false
  scene.add(phone)

  /* ── Sombra de contacto ── */
  const shadowMat = new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6, toneMapped: false })
  const shadow = new Mesh(new PlaneGeometry(1, 1), shadowMat)
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -H / 2 - 0.75
  scene.add(shadow)

  /* ── Estado ── */
  let mode = opts.mode
  const s = {
    yaw: POSES[mode].yaw,
    pitch: POSES[mode].pitch,
    x: POSES[mode].x,
    explode: POSES[mode].explode,
    phone: POSES[mode].phone,
    dist: 30,
    yawVel: 0,
    pitchOff: 0,
    spinAdd: 0, // giro extra al cambiar de diseño
    reserve: 0, // px reservados a la derecha para la columna de etiquetas (vista por capas)
    swapT: -1,
  }
  let pendingDesign: Texture | null = null
  let designToken = 0
  let width = 1
  let height = 1
  let dragging = false
  let lastX = 0
  let lastY = 0
  let lastMoveT = 0
  let releasedAt = -1e9
  let visible = true
  let disposed = false
  let raf = 0
  let lastT = performance.now()
  let clock = 0
  let readyFired = false
  let idleFrames = 0

  const nearest = (target: number) => target + TAU * Math.round((s.yaw - target) / TAU)

  /* ── Interacción: arrastrar con inercia ── */
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
    lastMoveT = performance.now()
    s.yawVel = 0
    canvas.setPointerCapture?.(e.pointerId)
    wake()
  }
  const onMove = (e: PointerEvent) => {
    if (!dragging) return
    const now = performance.now()
    const dx = e.clientX - lastX
    const dy = e.clientY - lastY
    const dt = Math.max((now - lastMoveT) / 1000, 1 / 240)
    lastX = e.clientX
    lastY = e.clientY
    lastMoveT = now
    const k = 6.2 / Math.max(width, 320)
    s.yaw += dx * k
    s.yawVel = damp(s.yawVel, (dx * k) / dt, 18, dt)
    s.pitchOff = Math.max(-0.4, Math.min(0.4, s.pitchOff + dy * k * 0.5))
    wake()
  }
  const onUp = (e: PointerEvent) => {
    if (!dragging) return
    dragging = false
    releasedAt = performance.now()
    if (performance.now() - lastMoveT > 90) s.yawVel = 0
    s.yawVel = Math.max(-9, Math.min(9, s.yawVel))
    canvas.releasePointerCapture?.(e.pointerId)
  }
  canvas.addEventListener('pointerdown', onDown)
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerup', onUp)
  canvas.addEventListener('pointercancel', onUp)

  const onLost = (e: Event) => {
    e.preventDefault()
    stop()
    opts.onContextLost?.()
  }
  canvas.addEventListener('webglcontextlost', onLost)

  /* ── Bucle ── */
  const tmp = new Vector3()
  const chipY = COIL_CENTER.y - coilH / 2 + 0.05
  const layerAnchors: { obj: Object3D; local: Vector3 }[] = [
    { obj: front, local: new Vector3(W / 2, 3.0, 0) },
    { obj: inlay, local: new Vector3(COIL_CENTER.x + coilW / 2, COIL_CENTER.y + 0.9, 0.01) },
    { obj: inlay, local: new Vector3(1.21, chipY, 0.07) },
    // El reverso está girado 180°: su borde derecho visible es -X local
    { obj: back, local: new Vector3(-W / 2, -2.6, 0) },
  ]

  /** Lienzos estrechos: las etiquetas se reducen a un número y la leyenda va debajo (en el componente). */
  const COMPACT = 560
  const isCompact = () => width < COMPACT
  const textWidths: number[] = []
  const labelTextWidth = () => Math.max(150, ...textWidths.map((w) => w || 0))
  const corner = new Vector3()
  const layerObjs: Object3D[] = [front, inlay, core, back]

  /** Borde derecho (px) de todas las capas proyectadas. */
  function layersRight() {
    let right = -Infinity
    for (const obj of layerObjs) {
      obj.updateWorldMatrix(true, false)
      for (const [cx, cy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        corner.set((cx * W) / 2, (cy * H) / 2, 0).applyMatrix4(obj.matrixWorld).project(camera)
        right = Math.max(right, (corner.x * 0.5 + 0.5) * width)
      }
    }
    return right
  }

  function updateLabels() {
    const a = s.explode
    const compact = isCompact()
    // Columna de etiquetas: siempre a la derecha de la capa más saliente
    const colX = compact ? 0 : Math.min(Math.max(width - s.reserve + 12, layersRight() + 20), width - labelTextWidth() - 10)
    labelEls.forEach((el, i) => {
      const anchor = layerAnchors[i]
      if (!el || !anchor) return
      if (a < 0.04) {
        el.style.opacity = '0'
        el.style.visibility = 'hidden'
        return
      }
      anchor.obj.updateWorldMatrix(true, false)
      tmp.copy(anchor.local).applyMatrix4(anchor.obj.matrixWorld).project(camera)
      const x = (tmp.x * 0.5 + 0.5) * width
      const y = (-tmp.y * 0.5 + 0.5) * height
      let rule = 0
      if (!compact) {
        if (!textWidths[i]) textWidths[i] = (el.lastElementChild as HTMLElement | null)?.offsetWidth || 0
        rule = Math.max(14, colX - x)
      }
      el.style.visibility = 'visible'
      el.style.opacity = String(Math.min(1, (a - 0.04) * 1.6))
      el.style.setProperty('--rule', `${rule.toFixed(1)}px`)
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
    })
  }

  function frame(now: number) {
    raf = 0
    if (disposed || !visible) return
    const dt = Math.min((now - lastT) / 1000, 1 / 20)
    lastT = now
    clock += dt
    const pose = POSES[mode]
    const before = s.yaw + s.pitch + s.x + s.explode + s.phone + s.dist + s.spinAdd + s.reserve

    // Yaw
    if (!dragging) {
      s.yaw += s.yawVel * dt
      s.yawVel *= Math.exp(-2.6 * dt)
      if (mode === 'spin') {
        s.yaw += 0.42 * dt
      } else if (now - releasedAt > 900 || Math.abs(s.yawVel) < 0.08) {
        s.yaw = damp(s.yaw, nearest(pose.yaw), 3.6, dt)
      }
      s.pitchOff = damp(s.pitchOff, 0, 3, dt)
    }
    s.pitch = damp(s.pitch, pose.pitch, 4, dt)
    s.x = damp(s.x, width < 560 && mode === 'tap' ? pose.x * 0.35 : pose.x, 3.4, dt)
    s.explode = damp(s.explode, pose.explode, 3.2, dt)
    s.phone = damp(s.phone, pose.phone, 3.2, dt)

    // Cambio de diseño: un giro completo; la textura se cambia cuando el frente no se ve
    if (s.swapT >= 0) {
      s.swapT = Math.min(1, s.swapT + dt / 1.15)
      s.spinAdd = easeInOut(s.swapT) * TAU
      if (pendingDesign && Math.cos(s.yaw + s.spinAdd) < -0.15) {
        frontMat.map = pendingDesign
        frontMat.needsUpdate = true
        pendingDesign = null
      }
      if (s.swapT >= 1) {
        s.swapT = -1
        s.yaw += s.spinAdd
        s.spinAdd = 0
        if (pendingDesign) {
          frontMat.map = pendingDesign
          frontMat.needsUpdate = true
          pendingDesign = null
        }
      }
    }

    // Flotación suave (ingravidez) y luz que se desliza: sólo escritorio
    const bob = floating && !dragging ? Math.sin(clock * 1.05) * 0.13 : 0
    const roll = floating && !dragging ? Math.sin(clock * 0.62) * 0.022 : 0
    if (floating) sweep.position.set(Math.cos(clock * 0.35) * 9, 2.5 + Math.sin(clock * 0.5) * 2, 7 + Math.sin(clock * 0.35) * 3)
    rig.rotation.set(s.pitch + s.pitchOff + bob * 0.12, s.yaw + s.spinAdd, roll, 'YXZ')
    stage.position.x = s.x
    stage.position.y = bob

    // Capas
    const e = easeInOut(Math.min(1, Math.max(0, s.explode)))
    front.position.z = T / 2 + EPS + e * 2.4
    inlay.position.z = e * 0.8
    core.position.z = -e * 0.8
    back.position.z = -T / 2 - EPS - e * 2.4
    backInner.visible = s.explode > 0.01
    inlay.visible = s.explode > 0.01
    sheetMat.opacity = 0.32 * e
    coreMat.color.set(e > 0.02 ? '#e9edf1' : '#eef0f2')

    // Teléfono y ondas
    const p = easeInOut(Math.min(1, Math.max(0, s.phone)))
    phone.visible = p > 0.01
    if (phone.visible) {
      const nx = width < 560 ? 0.55 : 1
      phone.position.set(-(3.1 + (1 - p) * 5) * nx, 0.7 - (1 - p) * 1.5, 1.6 + (1 - p) * 2)
      phone.rotation.set(-0.06, 0.26 - (1 - p) * 0.4, -0.05)
    }
    const waveOn = p > 0.6 ? (p - 0.6) / 0.4 : 0
    waves.visible = waveOn > 0
    if (waves.visible) {
      waves.children.forEach((m, i) => {
        const t = (clock * 0.55 + i / 3) % 1
        const sc = 0.5 + t * 2.4
        m.scale.set(sc, sc, 1)
        waveMats[i]!.opacity = waveOn * (1 - t) * 0.85
      })
    }

    // Cámara: encuadre según el modo y la proporción del lienzo
    const [fw, fh] = pose.fit
    const aspect = width / height
    const tanH = Math.tan((camera.fov * Math.PI) / 360)
    // En la vista por capas se reserva una franja derecha para las etiquetas:
    // la tarjeta se encuadra en el espacio restante (desplazamiento de vista + distancia)
    const wantReserve = mode === 'layers' && !isCompact() ? Math.min(width * 0.46, labelTextWidth() + 56) : 0
    s.reserve = damp(s.reserve, wantReserve, 3.2, dt)
    const availW = Math.max(1, width - s.reserve)
    const fitW = width < 560 && mode === 'tap' ? Math.max(7.4, fw * 0.8) : mode === 'layers' && isCompact() ? fw * 1.1 : fw
    const target = Math.max(fh / 2 / tanH, fitW / 2 / (tanH * (availW / height)))
    s.dist = damp(s.dist, target, 3, dt)
    camera.position.set(0, 0.5, s.dist)
    camera.lookAt(0, 0, 0)
    if (s.reserve > 0.5) camera.setViewOffset(width, height, s.reserve / 2, 0, width, height)
    else if (camera.view?.enabled) camera.clearViewOffset()

    // Sombra: se estrecha cuando la tarjeta está de canto
    const proj = Math.abs(Math.cos(s.yaw + s.spinAdd)) * W + 0.9 + e * 2.2
    shadow.scale.set(proj * 1.15 * (1 - bob * 0.35), (1.5 + e * 1.4) * (1 - bob * 0.35), 1)
    shadow.position.x = s.x

    const after = s.yaw + s.pitch + s.x + s.explode + s.phone + s.dist + s.spinAdd + s.reserve
    const moving = Math.abs(after - before) > 1e-5 || dragging || floating || mode === 'spin' || waves.visible || s.swapT >= 0
    idleFrames = moving ? 0 : idleFrames + 1

    if (idleFrames < 3) {
      renderer.render(scene, camera)
      updateLabels()
    }
    if (!readyFired) {
      readyFired = true
      opts.onReady?.()
    }
    if (idleFrames < 3 || dragging) raf = requestAnimationFrame(frame)
  }

  function wake() {
    idleFrames = 0
    if (!raf && visible && !disposed) {
      lastT = performance.now()
      raf = requestAnimationFrame(frame)
    }
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
  }

  const controller: NfcSceneController = {
    setMode(m) {
      if (m === mode) return
      mode = m
      s.yawVel = 0
      releasedAt = -1e9
      wake()
    },
    setDesign(url) {
      const token = ++designToken
      loadDesign(url)
        .then((tex) => {
          if (disposed || token !== designToken || tex === frontMat.map) return
          pendingDesign = tex
          // En el reverso no hace falta girar: el frente no se ve
          if (Math.cos(s.yaw) < -0.15 || s.swapT >= 0) {
            if (s.swapT < 0) {
              frontMat.map = tex
              frontMat.needsUpdate = true
              pendingDesign = null
            }
          } else {
            s.swapT = 0
          }
          wake()
        })
        .catch(() => {
          /* se conserva el diseño actual */
        })
    },
    nudge(deltaPx) {
      s.yawVel = Math.max(-4, Math.min(4, s.yawVel + deltaPx * 0.0035))
      releasedAt = performance.now()
      wake()
    },
    setVisible(v) {
      visible = v
      if (v) wake()
      else stop()
    },
    resize(w, h) {
      width = Math.max(1, w)
      height = Math.max(1, h)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      wake()
    },
    dispose() {
      disposed = true
      stop()
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('webglcontextlost', onLost)
      const mats = new Set<Material>()
      const geos = new Set<BufferGeometry>(coilGeos)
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
      designCache.forEach((p) => p.then((t) => t.dispose()).catch(() => {}))
      envRT.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }

  return controller
}
