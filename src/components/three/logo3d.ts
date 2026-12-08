import {
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  type Raycaster,
} from 'three'

/**
 * Logotipo de DASTI en 3D a partir del favicon (PNG): la imagen se «infla»
 * con un mapa de alturas hecho con su propia transparencia desenfocada, así
 * conserva la forma y los colores exactos, con volumen y brillo.
 * Frente y reverso se juntan en el borde (altura 0 donde se recorta).
 *
 * - Gira y flota solo.
 * - Se puede agarrar y girar (dragStart/dragMove/dragEnd), con inercia.
 */
export interface Logo3D {
  group: Group
  update(dt: number, elapsed: number): void
  hit(ray: Raycaster): boolean
  dragStart(x: number, y: number): void
  dragMove(x: number, y: number): void
  dragEnd(): void
  readonly dragging: boolean
  dispose(): void
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/** Desenfoque de caja separable (n pasadas) sobre un canal */
function blur(src: Float32Array<ArrayBuffer>, w: number, h: number, r: number, passes: number): Float32Array<ArrayBuffer> {
  let a: Float32Array<ArrayBuffer> = src
  let b: Float32Array<ArrayBuffer> = new Float32Array(a.length)
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      let acc = 0
      for (let x = -r; x <= r; x++) acc += a[y * w + Math.min(w - 1, Math.max(0, x))]!
      for (let x = 0; x < w; x++) {
        b[y * w + x] = acc / (2 * r + 1)
        acc += a[y * w + Math.min(w - 1, x + r + 1)]! - a[y * w + Math.max(0, x - r)]!
      }
    }
    ;[a, b] = [b, a]
    for (let x = 0; x < w; x++) {
      let acc = 0
      for (let y = -r; y <= r; y++) acc += a[Math.min(h - 1, Math.max(0, y)) * w + x]!
      for (let y = 0; y < h; y++) {
        b[y * w + x] = acc / (2 * r + 1)
        acc += a[Math.min(h - 1, y + r + 1) * w + x]! - a[Math.max(0, y - r) * w + x]!
      }
    }
    ;[a, b] = [b, a]
  }
  return a
}

export async function createLogo3D(size: number, lite: boolean): Promise<Logo3D> {
  const img = await loadImage('/favicon.png')
  const W = img.naturalWidth
  const H = img.naturalHeight
  // Margen transparente para que el desenfoque no choque con el borde
  const pad = 16
  const c = document.createElement('canvas')
  c.width = W + pad * 2
  c.height = H + pad * 2
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, pad, pad)
  const data = ctx.getImageData(0, 0, c.width, c.height).data
  const alpha = new Float32Array(c.width * c.height)
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3]! / 255
  const soft = blur(alpha, c.width, c.height, 7, 3)

  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  tex.anisotropy = 4

  const aspect = c.height / c.width
  const cols = lite ? 110 : 170
  const rows = Math.round(cols * aspect)
  const depth = size * 0.11
  const front = new PlaneGeometry(size, size * aspect, cols, rows)
  const pos = front.attributes.position!
  const uv = front.attributes.uv!
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i)
    const v = uv.getY(i)
    const px = Math.min(c.width - 1, Math.round(u * (c.width - 1)))
    const py = Math.min(c.height - 1, Math.round((1 - v) * (c.height - 1)))
    const a = soft[py * c.width + px]!
    // 0 justo donde se recorta la imagen (alfa 0.5) y redondeado hacia adentro
    const t = Math.min(1, Math.max(0, (a - 0.5) / 0.5))
    pos.setZ(i, Math.pow(t, 0.5) * depth)
  }
  front.computeVertexNormals()
  const back = front.clone()
  const bp = back.attributes.position!
  for (let i = 0; i < bp.count; i++) bp.setZ(i, -bp.getZ(i))
  back.computeVertexNormals()

  const mat = new MeshPhysicalMaterial({
    map: tex,
    alphaTest: 0.5,
    side: DoubleSide,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.1,
  })
  const group = new Group()
  const inner = new Group()
  const mFront = new Mesh(front, mat)
  const mBack = new Mesh(back, mat)
  inner.add(mFront, mBack)
  group.add(inner)

  let rotY = 0.5
  let rotX = 0
  let velY = 0.6
  let velX = 0
  let dragging = false
  let lx = 0
  let ly = 0

  return {
    group,
    get dragging() {
      return dragging
    },
    update(dt, elapsed) {
      if (!dragging) {
        // Inercia que vuelve al giro tranquilo de siempre
        velY += (0.6 - velY) * (1 - Math.pow(0.25, dt))
        velX *= Math.pow(0.1, dt)
        rotX += (0 - rotX) * (1 - Math.pow(0.2, dt))
      }
      rotY += velY * dt
      rotX += velX * dt
      rotX = Math.max(-0.9, Math.min(0.9, rotX))
      inner.rotation.set(rotX, rotY, Math.sin(elapsed * 0.8) * 0.05)
      inner.position.y = Math.sin(elapsed * 1.2) * size * 0.04
    },
    hit(ray) {
      return ray.intersectObject(mFront, false).length > 0 || ray.intersectObject(mBack, false).length > 0
    },
    dragStart(x, y) {
      dragging = true
      lx = x
      ly = y
      velX = 0
    },
    dragMove(x, y) {
      if (!dragging) return
      const dx = x - lx
      const dy = y - ly
      lx = x
      ly = y
      rotY += dx * 0.012
      rotX += dy * 0.01
      velY = Math.max(-10, Math.min(10, dx * 0.5))
      velX = Math.max(-6, Math.min(6, dy * 0.3))
    },
    dragEnd() {
      dragging = false
    },
    dispose() {
      front.dispose()
      back.dispose()
      mat.dispose()
      tex.dispose()
    },
  }
}
