/**
 * Texturas dibujadas en <canvas> para el visor 3D de la tarjeta NFC:
 * reverso DASTI (QR ilustrativo), pantalla del teléfono y sombra de contacto.
 * No depende de three; devuelve canvas listos para CanvasTexture.
 */

const INK = '#08111F'
const FG2 = '#3D4757'
const FG3 = '#5F6B7C'
const ACCENT = '#2563EB'
const SANS = "Geist, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** PRNG determinista: el QR ilustrativo es siempre el mismo. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Matriz tipo QR (25×25) con patrones de localización. Ilustrativa: no codifica nada. */
function qrMatrix(size = 25): boolean[][] {
  const rnd = mulberry32(0xda571)
  const m: boolean[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => rnd() > 0.52))
  const finder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++)
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r
        const cc = c0 + c
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue
        const ring = r === -1 || c === -1 || r === 7 || c === 7
        const outer = r === 0 || c === 0 || r === 6 || c === 6
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4
        m[rr]![cc] = !ring && (outer || inner)
      }
  }
  finder(0, 0)
  finder(0, size - 7)
  finder(size - 7, 0)
  for (let i = 8; i < size - 8; i++) {
    m[6]![i] = i % 2 === 0
    m[i]![6] = i % 2 === 0
  }
  // Patrón de alineación
  const a = size - 9
  for (let r = -2; r <= 2; r++)
    for (let c = -2; c <= 2; c++) m[a + r]![a + c] = Math.max(Math.abs(r), Math.abs(c)) !== 1
  return m
}

function drawNfcGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineCap = 'round'
  ctx.lineWidth = s * 0.11
  for (let i = 0; i < 3; i++) {
    const r = s * (0.28 + i * 0.24)
    ctx.beginPath()
    ctx.arc(x, y, r, -Math.PI / 4, Math.PI / 4)
    ctx.stroke()
  }
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, y, s * 0.09, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

async function fontsReady() {
  try {
    await Promise.race([
      Promise.all([document.fonts.load(`600 64px ${SANS}`), document.fonts.load(`400 32px ${SANS}`)]),
      new Promise((r) => setTimeout(r, 1200)),
    ])
  } catch {
    /* se usa la fuente del sistema */
  }
}

/** Reverso DASTI: logotipo, QR personalizado (ilustrativo) y llamada a la acción. */
export async function drawCardBack(): Promise<HTMLCanvasElement> {
  const W = 1024
  const H = 1624
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const [logo] = await Promise.all([loadImage('/img/logo.png'), fontsReady()])

  // Papel
  const g = ctx.createLinearGradient(0, 0, W, H)
  g.addColorStop(0, '#FAFBFC')
  g.addColorStop(1, '#ECEFF3')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  // Retícula técnica muy tenue
  ctx.strokeStyle = 'rgba(8,17,31,0.045)'
  ctx.lineWidth = 2
  for (let x = 64; x < W; x += 64) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
    ctx.stroke()
  }

  // Logotipo
  if (logo) {
    const lw = W * 0.44
    const lh = (lw * logo.height) / logo.width
    ctx.drawImage(logo, (W - lw) / 2, 150, lw, lh)
  } else {
    ctx.fillStyle = INK
    ctx.font = `700 120px ${SANS}`
    ctx.textAlign = 'center'
    ctx.fillText('DASTI', W / 2, 260)
  }

  // Panel del QR
  const qs = W * 0.5
  const qx = (W - qs) / 2
  const qy = 440
  ctx.save()
  ctx.shadowColor = 'rgba(8,17,31,0.14)'
  ctx.shadowBlur = 40
  ctx.shadowOffsetY = 14
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, qx - 34, qy - 34, qs + 68, qs + 68, 40)
  ctx.fill()
  ctx.restore()
  ctx.strokeStyle = 'rgba(8,17,31,0.10)'
  ctx.lineWidth = 2
  roundRect(ctx, qx - 34, qy - 34, qs + 68, qs + 68, 40)
  ctx.stroke()

  const m = qrMatrix()
  const cell = qs / m.length
  ctx.fillStyle = INK
  m.forEach((row, r) =>
    row.forEach((on, col) => {
      if (on) ctx.fillRect(qx + col * cell, qy + r * cell, Math.ceil(cell), Math.ceil(cell))
    }),
  )

  // Etiqueta clara: el QR es personalizado (esto es una ilustración)
  ctx.textAlign = 'center'
  ctx.fillStyle = FG3
  ctx.font = `500 34px ${SANS}`
  ctx.fillText('Tu código QR personalizado', W / 2, qy + qs + 104)

  // Llamada a la acción
  drawNfcGlyph(ctx, W / 2 - 262, 1196, 74, ACCENT)
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  ctx.font = `600 66px ${SANS}`
  ctx.fillText('Acerca tu teléfono', W / 2 - 200, 1220)
  ctx.textAlign = 'center'
  ctx.fillStyle = FG2
  ctx.font = `400 40px ${SANS}`
  ctx.fillText('o escanea el código con tu cámara', W / 2, 1300)

  // Pie
  ctx.strokeStyle = 'rgba(8,17,31,0.12)'
  ctx.beginPath()
  ctx.moveTo(96, 1440)
  ctx.lineTo(W - 96, 1440)
  ctx.stroke()
  ctx.fillStyle = FG3
  ctx.font = `500 30px ${SANS}`
  ctx.textAlign = 'left'
  ctx.fillText('Tarjeta inteligente', 96, 1500)
  ctx.textAlign = 'right'
  ctx.fillText('dasti.cloud', W - 96, 1500)
  return c
}

/** Pantalla del teléfono en el momento del toque (ilustrativa). */
export async function drawPhoneScreen(): Promise<HTMLCanvasElement> {
  const W = 640
  const H = 1320
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  await fontsReady()

  ctx.fillStyle = '#0B1220'
  ctx.fillRect(0, 0, W, H)

  // Barra de estado
  ctx.fillStyle = 'rgba(242,246,252,0.85)'
  ctx.font = `600 30px ${SANS}`
  ctx.textAlign = 'left'
  ctx.fillText('9:41', 56, 70)
  ctx.fillStyle = '#000'
  roundRect(ctx, W / 2 - 90, 34, 180, 52, 26)
  ctx.fill()

  // Aviso de lectura NFC
  ctx.fillStyle = '#F2F6FC'
  roundRect(ctx, 32, 130, W - 64, 200, 40)
  ctx.fill()
  drawNfcGlyph(ctx, 112, 230, 56, ACCENT)
  ctx.fillStyle = INK
  ctx.font = `600 34px ${SANS}`
  ctx.fillText('Tarjeta NFC', 176, 214)
  ctx.fillStyle = FG2
  ctx.font = `400 28px ${SANS}`
  ctx.fillText('Toca para abrir el enlace', 176, 262)

  // Página de destino esquemática
  ctx.fillStyle = 'rgba(242,246,252,0.06)'
  roundRect(ctx, 32, 380, W - 64, 880, 40)
  ctx.fill()
  ctx.fillStyle = 'rgba(142,197,255,0.16)'
  roundRect(ctx, 64, 412, W - 128, 300, 26)
  ctx.fill()
  ctx.fillStyle = 'rgba(242,246,252,0.82)'
  roundRect(ctx, 64, 752, 380, 34, 10)
  ctx.fill()
  ctx.fillStyle = 'rgba(242,246,252,0.32)'
  for (let i = 0; i < 4; i++) {
    roundRect(ctx, 64, 820 + i * 50, i === 3 ? 260 : W - 128, 22, 8)
    ctx.fill()
  }
  ctx.fillStyle = ACCENT
  roundRect(ctx, 64, 1110, W - 128, 96, 30)
  ctx.fill()
  ctx.fillStyle = '#FFFFFF'
  ctx.font = `600 32px ${SANS}`
  ctx.textAlign = 'center'
  ctx.fillText('Tu destino digital', W / 2, 1170)
  return c
}

/** Sombra de contacto suave (degradado radial). */
export function drawShadow(): HTMLCanvasElement {
  const s = 256
  const c = document.createElement('canvas')
  c.width = s
  c.height = s
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  g.addColorStop(0, 'rgba(0,0,0,0.55)')
  g.addColorStop(0.45, 'rgba(0,0,0,0.22)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, s, s)
  return c
}
