import {
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  Plane,
  Quaternion,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  ACESFilmicToneMapping,
  BufferAttribute,
  BufferGeometry,
  NormalBlending,
  Points,
  ShaderMaterial,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { createLogo3D, type Logo3D } from './logo3d'

/**
 * Escena del hero: bloques redondeados (blanco cerámico, azul DASTI y tinta)
 * que llegan volando y arman la palabra «DASTI» en 3D.
 *
 * - Un solo InstancedMesh (una llamada de dibujo) con ~150–280 bloques.
 * - Entrada automática: la nube se acomoda en la palabra (~1.8 s).
 * - Cursor: los bloques cercanos se apartan y giran; clic/toque = onda.
 * - Scroll (setProgress 0→1, lo maneja ScrollTrigger): la cámara orbita y
 *   al final los bloques salen disparados hacia la cámara y se abren.
 * - Pausa fuera de pantalla (setActive) y DPR limitado.
 */
export interface VoxelSceneController {
  setProgress(p: number): void
  setActive(on: boolean): void
  resize(): void
  pulse(clientX: number, clientY: number): void
  dispose(): void
}

interface Opts {
  lite: boolean
  reduced: boolean
  word?: string
}

const COLORS = { black: '#1A1A1A', white: '#FFFFFF', blue: '#2457F5' }

/** Puntos de la palabra muestreados de un canvas 2D (coordenadas centradas, y hacia arriba). */
async function sampleWord(word: string, target: number) {
  try {
    await document.fonts?.load('900 200px Geist')
  } catch {
    /* sin fuente: se usa la de respaldo */
  }
  const c = document.createElement('canvas')
  const H = 220
  const ctx = c.getContext('2d')!
  ctx.font = `900 ${H}px Geist, ui-sans-serif, system-ui, sans-serif`
  ctx.letterSpacing = '6px'
  const W = Math.ceil(ctx.measureText(word).width) + 20
  c.width = W
  c.height = H + 20
  ctx.font = `900 ${H}px Geist, ui-sans-serif, system-ui, sans-serif`
  ctx.letterSpacing = '6px'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#000'
  ctx.fillText(word, 10, c.height / 2 + 6)
  const data = ctx.getImageData(0, 0, c.width, c.height).data
  const count = (step: number) => {
    const pts: [number, number][] = []
    for (let y = step / 2; y < c.height; y += step)
      for (let x = step / 2; x < c.width; x += step) {
        if (data[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3]! > 140) pts.push([x, y])
      }
    return pts
  }
  // Busca el paso de muestreo que da cerca de `target` bloques
  let step = 14
  let pts = count(step)
  for (let i = 0; i < 12 && Math.abs(pts.length - target) > target * 0.12; i++) {
    step *= Math.sqrt(pts.length / target)
    pts = count(step)
  }
  const scale = 1 / step // 1 unidad = 1 celda
  return {
    cell: 1,
    width: c.width * scale,
    points: pts.map(([x, y]) => new Vector3((x - c.width / 2) * scale, -(y - c.height / 2) * scale, 0)),
  }
}

export async function createVoxelScene(canvas: HTMLCanvasElement, opts: Opts): Promise<VoxelSceneController> {
  const renderer = new WebGLRenderer({ canvas, antialias: !opts.lite, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.lite ? 1.5 : 1.75))
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = envTex
  pmrem.dispose()

  const camera = new PerspectiveCamera(32, 1, 0.1, 200)
  scene.add(new HemisphereLight('#ffffff', '#d8d8d8', 0.45))
  const key = new DirectionalLight('#ffffff', 2.1)
  key.position.set(-9, 12, 8)
  scene.add(key)
  const rim = new DirectionalLight('#ffffff', 0.9)
  rim.position.set(10, -4, -6)
  scene.add(rim)

  const { points, width: wordW } = await sampleWord(opts.word ?? 'DASTI', opts.lite ? 240 : 430)
  const N = points.length

  const geo = new RoundedBoxGeometry(0.92, 0.92, 1.7, 2, 0.16)
  const mat = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.26, metalness: 0.04, envMapIntensity: 0.8 })
  const mesh = new InstancedMesh(geo, mat, N)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  scene.add(mesh)


  // Estado por bloque
  const rnd = MathUtils.seededRandom
  MathUtils.seededRandom(7)
  const word = points
  const cloud: Vector3[] = []
  const burst: Vector3[] = []
  const delay: number[] = []
  const spinAxis: Vector3[] = []
  const spinSpeed: number[] = []
  const pos: Vector3[] = []
  const off: Vector3[] = []
  const offV: Vector3[] = []
  const kick: number[] = []
  const color = new Color()
  for (let i = 0; i < N; i++) {
    const w = word[i]!
    const u = rnd() * Math.PI * 2
    const v = Math.acos(2 * rnd() - 1)
    const r = 10 + rnd() * 14
    cloud.push(new Vector3(Math.sin(v) * Math.cos(u) * r * 1.4, Math.sin(v) * Math.sin(u) * r * 0.7, Math.cos(v) * r - 6))
    const dir = new Vector3(w.x, w.y, 0).normalize()
    burst.push(new Vector3(dir.x * (8 + rnd() * 16), dir.y * (6 + rnd() * 12), 18 + rnd() * 26))
    delay.push(rnd() * 0.45 + (w.x / wordW + 0.5) * 0.25)
    spinAxis.push(new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize())
    spinSpeed.push(0.6 + rnd() * 1.6)
    pos.push(cloud[i]!.clone())
    off.push(new Vector3())
    offV.push(new Vector3())
    kick.push(0)
    // Negro con algunos blancos y pocas chispas del azul DASTI
    const k = rnd()
    color.set(k < 0.72 ? COLORS.black : k < 0.92 ? COLORS.white : COLORS.blue)
    mesh.setColorAt(i, color)
  }
  mesh.instanceColor!.needsUpdate = true

  /* ── Partículas: puntitos que flotan solos alrededor de la palabra ──
     Suben despacio con un vaivén, cada uno a su ritmo; el cursor los aparta.
     Un solo objeto Points con shader propio (una llamada de dibujo). */
  const PN = opts.lite ? 300 : 680
  const pPos = new Float32Array(PN * 3)
  const pSize = new Float32Array(PN)
  const pCol = new Float32Array(PN * 3)
  const pPhase = new Float32Array(PN)
  const pRing = new Float32Array(PN)
  const spanX = wordW * 1.25
  const spanY = wordW * 0.7
  const pc = new Color()
  for (let i = 0; i < PN; i++) {
    pPos[i * 3] = (rnd() - 0.5) * spanX * 2
    pPos[i * 3 + 1] = (rnd() - 0.5) * spanY * 2
    pPos[i * 3 + 2] = -wordW * 0.7 + rnd() * wordW * 1.0
    const big = rnd() < 0.2
    pSize[i] = big ? 6 + rnd() * 10 : 1.6 + rnd() * 2.8
    // Las grandes casi siempre son burbujas (aro con brillo)
    pRing[i] = big && rnd() < 0.75 ? 1 : 0
    const k = rnd()
    pc.set(pRing[i] ? (k < 0.5 ? '#2457F5' : k < 0.8 ? '#6B7280' : '#111111') : k < 0.55 ? '#111111' : k < 0.82 ? '#9A9A9A' : '#2457F5')
    pCol[i * 3] = pc.r
    pCol[i * 3 + 1] = pc.g
    pCol[i * 3 + 2] = pc.b
    pPhase[i] = rnd() * 100
  }
  const pGeo = new BufferGeometry()
  pGeo.setAttribute('position', new BufferAttribute(pPos, 3))
  pGeo.setAttribute('aSize', new BufferAttribute(pSize, 1))
  pGeo.setAttribute('aColor', new BufferAttribute(pCol, 3))
  pGeo.setAttribute('aPhase', new BufferAttribute(pPhase, 1))
  pGeo.setAttribute('aRing', new BufferAttribute(pRing, 1))
  const pMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uPointer: { value: new Vector3(999, 999, 0) },
      uSpanY: { value: spanY },
      uPx: { value: renderer.getPixelRatio() },
      uFade: { value: 0 },
    },
    vertexShader: `
      attribute float aSize; attribute vec3 aColor; attribute float aPhase; attribute float aRing;
      uniform float uTime; uniform vec3 uPointer; uniform float uSpanY; uniform float uPx; uniform float uFade;
      varying vec3 vColor; varying float vAlpha; varying float vRing;
      void main() {
        vRing = aRing;
        vec3 p = position;
        float speed = 0.35 + fract(aPhase * 0.37) * 0.6;
        // sube despacio y vuelve a entrar por abajo
        p.y = mod(p.y + uSpanY + uTime * speed, uSpanY * 2.0) - uSpanY;
        p.x += sin(uTime * 0.5 + aPhase) * 0.9;
        p.z += cos(uTime * 0.4 + aPhase * 1.3) * 0.6;
        // el cursor los aparta
        vec2 d = p.xy - uPointer.xy;
        float dist = length(d);
        float push = smoothstep(7.0, 0.0, dist) * 3.2;
        p.xy += normalize(d + 0.0001) * push;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPx * (115.0 / -mv.z);
        // aparecen/desaparecen suave en los bordes de arriba y abajo
        float edge = smoothstep(uSpanY, uSpanY * 0.7, abs(p.y));
        vAlpha = edge * uFade * (0.55 + 0.45 * sin(uTime * 1.3 + aPhase));
        vColor = aColor;
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha; varying float vRing;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        float a = smoothstep(0.5, 0.32, d) * vAlpha;
        if (vRing > 0.5) {
          // Burbuja: aro fino, relleno tenue y un brillo arriba a la izquierda
          float ring = smoothstep(0.5, 0.44, d) * smoothstep(0.34, 0.42, d);
          float shine = smoothstep(0.16, 0.0, length(c - vec2(-0.16, -0.16)));
          a = (ring * 0.9 + 0.08 * step(d, 0.45) + shine * 0.7) * vAlpha;
        }
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor, a);
      }`,
  })
  const particles = new Points(pGeo, pMat)
  particles.frustumCulled = false
  scene.add(particles)

  /* ── Logotipo 3D arriba de la palabra: gira solo y se puede agarrar ── */
  let wordTop = 0
  let wordBottom = 0
  for (const pt of points) {
    wordTop = Math.max(wordTop, pt.y)
    wordBottom = Math.min(wordBottom, pt.y)
  }
  const logoSize = Math.max(6, wordW * (opts.lite ? 0.2 : 0.13))
  // Altura del logotipo sobre la palabra (en tamaños de logo): cerca de DASTI,
  // con aire bajo la barra de navegación
  const LOGO_GAP = 0.8
  let logo: Logo3D | null = null
  try {
    logo = await createLogo3D(logoSize, opts.lite)
    logo.group.position.set(0, wordTop + logoSize * LOGO_GAP, 0)
    scene.add(logo.group)
  } catch {
    logo = null
  }

  const dummy = new Object3D()
  const q = new Quaternion()
  const tmp = new Vector3()
  const ray = new Raycaster()
  const plane = new Plane(new Vector3(0, 0, 1), 0)
  const ndc = new Vector2(9, 9)
  const pointerWorld = new Vector3(999, 999, 0)
  let pointerActive = false
  const tilt = new Vector2()
  const tiltT = new Vector2()

  let progress = 0
  let intro = opts.reduced ? 1 : 0
  let active = true
  let raf = 0
  let last = performance.now()
  let elapsed = 0
  const pulses: { at: Vector3; t: number }[] = []

  const out0 = () => easeInOut(clamp01((progress - 0.35) / 0.5))
  const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
  const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

  function fit() {
    const w = canvas.clientWidth || 1
    const h = canvas.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // Distancia para que la palabra ocupe ~78% del ancho (móvil) o ~62% (escritorio)
    const share = w < 700 ? 0.9 : 0.74
    const vFov = MathUtils.degToRad(camera.fov)
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect)
    // Por ancho… y también por alto (pantallas anchas): palabra + logotipo caben en ~44% del alto
    const byWidth = wordW / share / 2 / Math.tan(hFov / 2)
    const tall = wordTop - wordBottom + logoSize * (LOGO_GAP + 0.6)
    const byHeight = tall / (w < 700 ? 0.5 : 0.44) / 2 / Math.tan(vFov / 2)
    camera.userData.dist = Math.max(byWidth, byHeight)
    camera.userData.lift = w < 700 ? -wordW * 0.0 : -wordW * 0.035
    camera.updateProjectionMatrix()
  }

  function onMove(e: PointerEvent) {
    if (logo?.dragging) logo.dragMove(e.clientX, e.clientY)
    const r = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    pointerActive = e.clientY >= r.top && e.clientY <= r.bottom
    tiltT.set(ndc.x, ndc.y)
  }
  function onLeave() {
    pointerActive = false
    tiltT.set(0, 0)
  }
  function onUp() {
    if (logo?.dragging) {
      logo.dragEnd()
      canvas.style.cursor = ''
    }
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  canvas.addEventListener('pointerleave', onLeave)

  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (!active) return
    elapsed += dt
    pMat.uniforms.uTime.value = opts.reduced ? 0 : elapsed
    pMat.uniforms.uFade.value = opts.reduced ? 1 : Math.min(1, pMat.uniforms.uFade.value + dt * 0.8)
    if (!opts.reduced && intro < 1) intro = Math.min(1, intro + dt / 2.2)

    // Cámara: órbita con el scroll + inclinación con el cursor
    tilt.lerp(tiltT, 1 - Math.pow(0.001, dt))
    const orbit = easeInOut(clamp01(progress / 0.55))
    const dist = camera.userData.dist as number
    const ang = -0.06 + orbit * 0.75 + tilt.x * 0.08
    const elev = 0.06 + orbit * 0.22 - tilt.y * 0.05
    camera.position.set(Math.sin(ang) * dist, Math.sin(elev) * dist + (camera.userData.lift as number), Math.cos(ang) * dist * Math.cos(elev))
    camera.lookAt(0, camera.userData.lift as number, 0)

    // Cursor en el plano de la palabra (y sobre el logotipo: mano para agarrar)
    if (pointerActive && !opts.reduced) {
      ray.setFromCamera(ndc, camera)
      ray.ray.intersectPlane(plane, pointerWorld)
      if (logo && !logo.dragging) canvas.style.cursor = logo.hit(ray) ? 'grab' : ''
    } else pointerWorld.set(999, 999, 0)
    if (logo) {
      logo.update(opts.reduced ? 0 : dt, elapsed)
      // Se va hacia arriba y se desvanece al hacer scroll
      logo.group.position.y = wordTop + logoSize * LOGO_GAP + out0() * logoSize * 3
    }

    for (let p = pulses.length - 1; p >= 0; p--) {
      pulses[p]!.t += dt
      if (pulses[p]!.t > 1.6) pulses.splice(p, 1)
    }

    const out = easeInOut(clamp01((progress - 0.5) / 0.5))
    for (let i = 0; i < N; i++) {
      // Llegada escalonada nube → palabra
      const a = easeInOut(clamp01((intro - delay[i]! * 0.6) / 0.55))
      tmp.copy(cloud[i]!).lerp(word[i]!, a)
      // Respiración suave cuando la palabra está armada
      tmp.z += Math.sin(elapsed * 1.3 + word[i]!.x * 0.35) * 0.12 * a
      // Salida hacia la cámara con el scroll
      if (out > 0) tmp.addScaledVector(burst[i]!, out * out)

      // Empuje del cursor (resorte)
      const dx = tmp.x - pointerWorld.x
      const dy = tmp.y - pointerWorld.y
      const d2 = dx * dx + dy * dy
      const R = 3.2
      if (d2 < R * R) {
        const d = Math.sqrt(d2) || 0.001
        const f = (1 - d / R) * 1.6
        offV[i]!.x += (dx / d) * f * dt * 22
        offV[i]!.y += (dy / d) * f * dt * 22
        offV[i]!.z += f * dt * 30
        kick[i] = Math.min(1.2, kick[i]! + f * dt * 6)
      }
      for (const pl of pulses) {
        const dd = Math.hypot(tmp.x - pl.at.x, tmp.y - pl.at.y)
        const ring = Math.abs(dd - pl.t * 14)
        if (ring < 1.2) {
          offV[i]!.z += (1.2 - ring) * dt * 60 * (1 - pl.t / 1.6)
          kick[i] = Math.min(1.4, kick[i]! + dt * 4)
        }
      }
      // Resorte amortiguado de regreso a su lugar
      offV[i]!.addScaledVector(off[i]!, -dt * 38).multiplyScalar(Math.pow(0.02, dt))
      off[i]!.addScaledVector(offV[i]!, dt)
      kick[i] = kick[i]! * Math.pow(0.15, dt)

      pos[i]!.copy(tmp).add(off[i]!)

      // Giro: libre en la nube, alineado en la palabra, vuelve a girar al salir
      const loose = 1 - a + out + kick[i]!
      q.setFromAxisAngle(spinAxis[i]!, (elapsed * spinSpeed[i]! + i) * Math.min(1, loose))
      dummy.position.copy(pos[i]!)
      dummy.quaternion.copy(q)
      const s = 1 - out * 0.35
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    pMat.uniforms.uPointer.value.copy(pointerWorld)
    renderer.render(scene, camera)
    if (opts.reduced) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }

  fit()
  raf = requestAnimationFrame(frame)

  return {
    setProgress(p) {
      progress = clamp01(p)
      if (opts.reduced && !raf) raf = requestAnimationFrame(frame)
    },
    setActive(on) {
      active = on
      last = performance.now()
    },
    resize() {
      fit()
      if (opts.reduced && !raf) raf = requestAnimationFrame(frame)
    },
    pulse(x, y) {
      if (opts.reduced) return
      const r = canvas.getBoundingClientRect()
      const v = new Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(v, camera)
      // Tocar el logotipo lo agarra (en vez de mandar la onda)
      if (logo && logo.hit(ray)) {
        logo.dragStart(x, y)
        canvas.style.cursor = 'grabbing'
        return
      }
      const at = new Vector3()
      if (ray.ray.intersectPlane(plane, at)) pulses.push({ at, t: 0 })
    },
    dispose() {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      logo?.dispose()
      canvas.removeEventListener('pointerleave', onLeave)
      geo.dispose()
      pGeo.dispose()
      pMat.dispose()
      mat.dispose()
      envTex.dispose()
      mesh.dispose()
      renderer.dispose()
    },
  }
}
