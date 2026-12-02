import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/**
 * Escena 3D de la home: «tu empresa al centro, todo conectado».
 * Un bloque claro (tu empresa) y seis esferas, una por área de servicio con su
 * color, en órbitas inclinadas. Cada esfera se une al centro con una línea fina
 * por la que viaja, de vez en cuando, una pequeña luz (la información que fluye).
 *
 * Sólo se importa con import() dinámico cuando la sección se acerca a la vista.
 * El bucle se pausa fuera de pantalla (setVisible) y se libera todo en dispose().
 */
export interface ServicesSceneOptions {
  canvas: HTMLCanvasElement
  /** Colores de las seis áreas (#RRGGBB) en el orden de las etiquetas */
  colors: string[]
  /** Elementos HTML de las etiquetas, uno por área */
  labelEls: HTMLElement[]
  lite: boolean
}

export interface ServicesSceneController {
  setVisible(v: boolean): void
  /** Progreso de scroll de la sección (0 → 1) */
  setProgress(p: number): void
  /** Inclinación con el cursor (-1 → 1) */
  setPointer(x: number, y: number): void
  setColors(colors: string[]): void
  resize(w: number, h: number): void
  dispose(): void
}

const TAU = Math.PI * 2

/** Brillo radial suave para las luces viajeras y el halo del centro */
function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.35, 'rgba(255,255,255,0.45)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 64, 64)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  return t
}

export function createServicesScene(opts: ServicesSceneOptions): ServicesSceneController {
  const { canvas, labelEls, lite } = opts
  const renderer = new WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lite ? 1.25 : 1.75))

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
  scene.environmentIntensity = 0.9

  const camera = new PerspectiveCamera(32, 1, 0.1, 100)
  camera.position.set(0, 1.4, 15)
  camera.lookAt(0, 0, 0)

  const key = new DirectionalLight('#ffffff', 1.6)
  key.position.set(5, 8, 7)
  const rim = new DirectionalLight('#9cc0ff', 1.2)
  rim.position.set(-6, 2, -5)
  scene.add(key, rim)

  const world = new Group()
  world.rotation.x = 0.42
  scene.add(world)

  /* Centro: tu empresa (bloque claro, esquinas suaves) */
  const coreGeo = new RoundedBoxGeometry(2.1, 2.1, 2.1, lite ? 3 : 5, 0.42)
  const coreMat = new MeshPhysicalMaterial({ color: '#f4f7ff', roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.15 })
  const core = new Mesh(coreGeo, coreMat)
  core.rotation.set(0.5, 0.6, 0)
  world.add(core)

  const glowTex = glowTexture()
  const halo = new Sprite(new SpriteMaterial({ map: glowTex, color: '#7fa8ff', transparent: true, opacity: 0.35, depthWrite: false, blending: AdditiveBlending }))
  halo.scale.set(7, 7, 1)
  world.add(halo)

  /* Órbitas y áreas */
  const n = opts.colors.length
  const seg = lite ? 18 : 32
  const nodeGeo = new SphereGeometry(0.5, seg, seg)
  const ringGeo = new TorusGeometry(1, 0.008, 6, 160)
  const nodes: { mesh: Mesh; mat: MeshPhysicalMaterial; line: Line; lineMat: LineBasicMaterial; spark: Sprite; sparkMat: SpriteMaterial; r: number; tilt: number; phase: number; speed: number; pos: Vector3; lag: number }[] = []
  const orbitTilts = [
    [0.25, 0],
    [-0.35, 0.9],
    [0.55, -0.7],
  ]
  for (let i = 0; i < n; i++) {
    const orbit = i % 3
    const r = 4.1 + orbit * 0.55
    const mat = new MeshPhysicalMaterial({ color: opts.colors[i], roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 0.45 })
    const mesh = new Mesh(nodeGeo, mat)
    const lineGeo = new BufferGeometry()
    lineGeo.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0, 0, 0], 3))
    const lineMat = new LineBasicMaterial({ color: opts.colors[i], transparent: true, opacity: 0.45 })
    const line = new Line(lineGeo, lineMat)
    const sparkMat = new SpriteMaterial({ map: glowTex, color: opts.colors[i], transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })
    const spark = new Sprite(sparkMat)
    spark.scale.set(0.7, 0.7, 1)
    world.add(mesh, line, spark)
    nodes.push({ mesh, mat, line, lineMat, spark, sparkMat, r, tilt: orbit, phase: (i / n) * TAU, speed: 0.11 + orbit * 0.025, pos: new Vector3(), lag: i * 0.9 })
  }
  // Tres anillos finos que dibujan las órbitas
  const ringMat = new MeshBasicMaterial({ color: '#9fbaff', transparent: true, opacity: 0.16 })
  const rings: Mesh[] = []
  for (let o = 0; o < 3; o++) {
    const ring = new Mesh(ringGeo, ringMat)
    const r = 4.1 + o * 0.55
    ring.scale.set(r, r, r)
    ring.rotation.set(Math.PI / 2 + orbitTilts[o][0], 0, orbitTilts[o][1])
    rings.push(ring)
    world.add(ring)
  }

  /* Estado */
  let width = 1
  let height = 1
  let visible = false
  let disposed = false
  let raf = 0
  let last = performance.now()
  let clock = 0
  let progress = 0
  let px = 0
  let py = 0
  let tx = 0
  let ty = 0
  const tmp = new Vector3()

  const placeNode = (nd: (typeof nodes)[number], t: number) => {
    const [ax, az] = orbitTilts[nd.tilt]
    const a = nd.phase + t * nd.speed
    // Punto en una circunferencia del plano XZ, inclinado por la órbita
    tmp.set(Math.cos(a) * nd.r, 0, Math.sin(a) * nd.r)
    tmp.applyAxisAngle(new Vector3(1, 0, 0), ax)
    tmp.applyAxisAngle(new Vector3(0, 0, 1), az)
    nd.pos.copy(tmp)
  }

  function frame(now: number) {
    raf = 0
    if (disposed || !visible) return
    const dt = Math.min((now - last) / 1000, 1 / 20)
    last = now
    clock += dt
    tx += (px - tx) * Math.min(1, dt * 3)
    ty += (py - ty) * Math.min(1, dt * 3)

    // El scroll gira el sistema (como recorrerlo con la mirada) y el cursor lo inclina
    world.rotation.y = clock * 0.06 + progress * 1.6 + tx * 0.35
    world.rotation.x = 0.42 + ty * 0.16
    core.rotation.y = 0.6 + clock * 0.15
    core.position.y = Math.sin(clock * 0.9) * 0.08
    halo.material.opacity = 0.28 + Math.sin(clock * 0.8) * 0.05

    for (const nd of nodes) {
      placeNode(nd, clock)
      nd.mesh.position.copy(nd.pos)
      nd.mesh.position.y += Math.sin(clock * 1.1 + nd.phase) * 0.12
      const arr = (nd.line.geometry.getAttribute('position') as Float32BufferAttribute).array as Float32Array
      arr[0] = 0; arr[1] = core.position.y; arr[2] = 0
      arr[3] = nd.mesh.position.x; arr[4] = nd.mesh.position.y; arr[5] = nd.mesh.position.z
      nd.line.geometry.getAttribute('position').needsUpdate = true
      // Una luz viaja del área al centro cada ~5 s
      const k = ((clock + nd.lag) % 5.4) / 1.6
      if (k <= 1) {
        nd.spark.position.copy(nd.mesh.position).multiplyScalar(1 - k)
        nd.sparkMat.opacity = Math.sin(k * Math.PI) * 0.9
      } else nd.sparkMat.opacity = 0
    }

    renderer.render(scene, camera)

    // Etiquetas HTML proyectadas sobre cada esfera
    world.updateMatrixWorld()
    labelEls.forEach((el, i) => {
      const nd = nodes[i]
      if (!el || !nd) return
      tmp.copy(nd.mesh.position).applyMatrix4(world.matrixWorld)
      const depth = tmp.z
      tmp.project(camera)
      const x = (tmp.x * 0.5 + 0.5) * width
      const y = (-tmp.y * 0.5 + 0.5) * height
      const front = Math.max(0, Math.min(1, (depth + 4) / 8))
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${(y - 30).toFixed(1)}px, 0) translate(-50%, -100%) scale(${(0.86 + front * 0.14).toFixed(3)})`
      el.style.opacity = (0.35 + front * 0.65).toFixed(2)
      el.style.zIndex = String(Math.round(front * 10))
    })

    raf = requestAnimationFrame(frame)
  }

  const wake = () => {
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
    setProgress(p) {
      progress = p
    },
    setPointer(x, y) {
      px = x
      py = y
    },
    setColors(colors) {
      nodes.forEach((nd, i) => {
        const c = new Color(colors[i] || '#2563EB')
        nd.mat.color.copy(c)
        nd.lineMat.color.copy(c)
        nd.sparkMat.color.copy(c)
      })
    },
    resize(w, h) {
      width = Math.max(1, w)
      height = Math.max(1, h)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      // Encuadre: el sistema completo (radio ~6) cabe a lo ancho y a lo alto
      const tanH = Math.tan((camera.fov * Math.PI) / 360)
      const dist = Math.max(5.4 / tanH, 5.6 / (tanH * camera.aspect))
      camera.position.set(0, dist * 0.09, dist)
      camera.lookAt(0, 0, 0)
      camera.updateProjectionMatrix()
      wake()
    },
    dispose() {
      disposed = true
      if (raf) cancelAnimationFrame(raf)
      canvas.removeEventListener('webglcontextlost', onLost)
      const mats = new Set<Material>()
      scene.traverse((o) => {
        const m = o as Mesh
        if ((m as unknown as { material?: Material }).material) mats.add(m.material as Material)
        if ((m as unknown as { geometry?: BufferGeometry }).geometry) m.geometry.dispose()
      })
      mats.forEach((m) => m.dispose())
      glowTex.dispose()
      envRT.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
