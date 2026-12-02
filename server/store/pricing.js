/**
 * Cálculo de totales de la tienda DASTI (fuente de verdad en servidor).
 * El frontend replica esta lógica sólo para vista previa en src/utils/storePricing.ts.
 * Si cambias algo aquí, cámbialo allá también.
 *
 * Precios de productos: finales con IVA incluido (MXN).
 * Comisión Mercado Pago: porcentaje + cargo fijo, ambos más IVA.
 * Si `passToCustomer` es true se "infla" el total para que DASTI reciba el
 * importe neto completo después de la comisión:
 *
 *   total = (neto + fijo·(1+iva)) / (1 − pct·(1+iva))
 */

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100

/** Distancia en km entre dos coordenadas (fórmula de Haversine). */
function haversineKm(a, b) {
  const R = 6371
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Comisión que cobra Mercado Pago sobre un total cobrado. */
function mpFeeOn(total, fee) {
  const ivaFactor = 1 + fee.ivaPct / 100
  return round2((total * (fee.percent / 100) + fee.fixed) * ivaFactor)
}

/** Total a cobrar para recibir `net` limpio después de la comisión. */
function grossUp(net, fee) {
  const ivaFactor = 1 + fee.ivaPct / 100
  const pct = (fee.percent / 100) * ivaFactor
  const fixed = fee.fixed * ivaFactor
  return Math.ceil(((net + fixed) / (1 - pct)) * 100) / 100
}

/**
 * Calcula el envío.
 * shipping: { method: 'pickup' } | { method: 'delivery', zoneId } | { method: 'delivery', lat, lng }
 * Devuelve { method, cost, distanceKm, label, available, reason }
 */
function computeShipping(shipping, cfg, subtotal) {
  const s = cfg.shipping
  if (!shipping || shipping.method === 'pickup') {
    if (!s.pickup.enabled) return { method: 'pickup', available: false, cost: 0, reason: 'La recolección no está disponible.' }
    return { method: 'pickup', available: true, cost: 0, label: s.pickup.label, distanceKm: 0 }
  }
  if (shipping.method === 'national') {
    if (!s.national.enabled) return { method: 'national', available: false, cost: 0, reason: 'Los envíos nacionales no están disponibles en línea.' }
    const free = s.freeOver > 0 && subtotal >= s.freeOver && s.freeOverAppliesToNational
    return { method: 'national', available: true, cost: free ? 0 : s.national.cost, label: s.national.label, distanceKm: null }
  }
  if (!s.delivery.enabled) return { method: 'delivery', available: false, cost: 0, reason: 'La entrega a domicilio no está disponible.' }

  let point = null
  if (shipping.zoneId) {
    const z = s.zones.find((x) => x.id === shipping.zoneId)
    if (!z) return { method: 'delivery', available: false, cost: 0, reason: 'Zona no reconocida.' }
    point = { lat: z.lat, lng: z.lng }
  } else if (Number.isFinite(shipping.lat) && Number.isFinite(shipping.lng)) {
    point = { lat: shipping.lat, lng: shipping.lng }
  }
  if (!point) return { method: 'delivery', available: false, cost: 0, reason: 'Indica tu zona o ubicación.' }

  const distanceKm = round2(haversineKm(s.origin, point) * s.roadFactor)
  const tier = [...s.tiers].sort((a, b) => a.upToKm - b.upToKm).find((t) => distanceKm <= t.upToKm)
  if (!tier) {
    return {
      method: 'delivery',
      available: false,
      cost: 0,
      distanceKm,
      reason: `Tu ubicación está a ~${Math.round(distanceKm)} km. Para esa distancia usa envío nacional o escríbenos.`,
    }
  }
  const free = s.freeOver > 0 && subtotal >= s.freeOver
  return { method: 'delivery', available: true, cost: free ? 0 : tier.cost, distanceKm, label: tier.label || `Hasta ${tier.upToKm} km` }
}

/**
 * items: [{ productId, variantId, qty }]
 * Devuelve el desglose o lanza Error con mensaje para el cliente.
 */
function computeOrder(items, shipping, cfg, opts = {}) {
  if (!cfg.store.enabled) throw new Error('La tienda en línea no está disponible por el momento.')
  if (!Array.isArray(items) || items.length === 0) throw new Error('Tu carrito está vacío.')
  if (items.length > 30) throw new Error('Demasiados artículos en el carrito.')

  const lines = items.map((it) => {
    const p = cfg.products.find((x) => x.id === it.productId)
    if (!p || !p.active) throw new Error('Uno de los productos ya no está disponible.')
    if (!p.sellOnline) throw new Error(`${p.name} se cotiza directamente con DASTI.`)
    const v = p.variants.find((x) => x.id === it.variantId) || (p.variants.length === 1 ? p.variants[0] : null)
    if (!v) throw new Error(`Selecciona una opción para ${p.name}.`)
    const qty = Math.trunc(Number(it.qty))
    if (!Number.isFinite(qty) || qty < 1 || qty > (p.maxQty || 20)) throw new Error(`Cantidad no válida para ${p.name}.`)
    return { productId: p.id, variantId: v.id, name: p.name, variant: v.label, unitPrice: v.price, qty, total: round2(v.price * qty) }
  })

  const subtotal = round2(lines.reduce((a, l) => a + l.total, 0))
  const ship = computeShipping(shipping, cfg, subtotal)
  if (!ship.available) throw new Error(ship.reason || 'El envío seleccionado no está disponible.')

  // Descuento (cupón o promoción): sólo sobre productos, nunca sobre el envío
  let discount = null
  let couponError = null
  if (typeof opts.resolveDiscount === 'function') {
    const r = opts.resolveDiscount(lines, subtotal)
    discount = r.discount
    couponError = r.couponError
  }
  // El total cobrado debe ser de al menos $10 (mínimo razonable del procesador)
  if (discount) discount.amount = round2(Math.max(0, Math.min(discount.amount, subtotal + ship.cost - 10)))
  if (discount && discount.amount <= 0) discount = null
  const net = round2(subtotal - (discount?.amount || 0) + ship.cost)
  const fee = cfg.payments.mercadoPago
  let total, feeCharged
  if (fee.passToCustomer) {
    total = grossUp(net, fee)
    feeCharged = round2(total - net)
  } else {
    total = net
    feeCharged = 0
  }
  const mpFee = mpFeeOn(total, fee)
  return {
    lines,
    subtotal,
    discount,
    couponError,
    shipping: ship,
    paymentFee: feeCharged,
    total,
    /** Lo que DASTI recibe estimado tras la comisión (informativo) */
    estimatedNet: round2(total - mpFee),
    estimatedMpFee: mpFee,
  }
}

module.exports = { computeOrder, computeShipping, grossUp, mpFeeOn, haversineKm, round2 }
