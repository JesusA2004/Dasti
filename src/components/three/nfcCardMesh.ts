import { ExtrudeGeometry, Path, Shape, ShapeGeometry, type BufferGeometry } from 'three'

/*
 * Piezas compartidas de la tarjeta NFC en 3D (visor individual y vitrina con soportes).
 * Tarjeta ID-1 / CR80 en vertical: 54 × 85.6 × 0.8 mm. Unidad: 1 = 10 mm.
 * Sólo se importa desde módulos que ya cargan three de forma dinámica.
 */

export const CARD_W = 5.4
export const CARD_H = 8.56
export const CARD_T = 0.08
export const CARD_R = 0.32
export const CARD_BEVEL = 0.012
/** Separación entre la impresión y el núcleo (evita parpadeo de profundidad). */
export const CARD_EPS = 0.0035

export function roundedRect(w: number, h: number, r: number, path: Shape | Path = new Shape()) {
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

/** UV 0..1 sobre la caja de la tarjeta, con un pequeño recorte para ocultar el borde de la imagen. */
export function planarUV(geo: BufferGeometry, w: number, h: number, crop = 0.012) {
  const pos = geo.attributes.position!
  const uv = geo.attributes.uv!
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / w + 0.5
    const v = pos.getY(i) / h + 0.5
    uv.setXY(i, crop + u * (1 - 2 * crop), crop + v * (1 - 2 * crop))
  }
  uv.needsUpdate = true
}

/** Geometrías de la tarjeta: núcleo con bisel, cara impresa (frente) y reverso. */
export function createCardGeometries(seg: number) {
  const core = new ExtrudeGeometry(roundedRect(CARD_W - 2 * CARD_BEVEL, CARD_H - 2 * CARD_BEVEL, CARD_R - CARD_BEVEL) as Shape, {
    depth: CARD_T - 2 * CARD_BEVEL,
    bevelEnabled: true,
    bevelThickness: CARD_BEVEL,
    bevelSize: CARD_BEVEL,
    bevelSegments: 3,
    curveSegments: seg,
  })
  core.translate(0, 0, -(CARD_T - 2 * CARD_BEVEL) / 2)
  const printShape = roundedRect(CARD_W - 2 * CARD_BEVEL, CARD_H - 2 * CARD_BEVEL, CARD_R - CARD_BEVEL) as Shape
  const front = new ShapeGeometry(printShape, seg)
  planarUV(front, CARD_W - 2 * CARD_BEVEL, CARD_H - 2 * CARD_BEVEL)
  const back = front.clone()
  planarUV(back, CARD_W - 2 * CARD_BEVEL, CARD_H - 2 * CARD_BEVEL, 0)
  return { core, front, back }
}

/** Acabado del laminado brillante de la impresión (MeshPhysicalMaterial). */
export const CARD_LAMINATE = {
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
} as const
