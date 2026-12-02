/**
 * Validación estricta de la configuración enviada desde el panel.
 * Devuelve una copia saneada o lanza Error con un mensaje legible.
 */
const str = (v, max = 200) => (typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, max) : '')
const bool = (v) => v === true
function num(v, { min = 0, max = 1e7, label = 'valor' } = {}) {
  const n = Number(v)
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${label}: debe ser un número entre ${min} y ${max}.`)
  return Math.round(n * 100) / 100
}
const slug = (v, label) => {
  const s = str(v, 60)
  if (!/^[a-z0-9][a-z0-9-]*$/.test(s)) throw new Error(`${label}: usa sólo minúsculas, números y guiones.`)
  return s
}

function validateConfig(input, previous) {
  if (!input || typeof input !== 'object') throw new Error('Configuración inválida.')
  const mp = input.payments?.mercadoPago || {}
  const sh = input.shipping || {}

  const products = (Array.isArray(input.products) ? input.products : []).slice(0, 100).map((p, i) => {
    const label = `Producto ${i + 1}`
    const variants = (Array.isArray(p.variants) ? p.variants : []).slice(0, 10).map((v, j) => ({
      id: slug(v.id, `${label}, opción ${j + 1} (id)`),
      label: str(v.label, 80) || `Opción ${j + 1}`,
      price: num(v.price, { min: 1, max: 500000, label: `${label}, precio de opción ${j + 1}` }),
    }))
    if (variants.length === 0) throw new Error(`${label}: agrega al menos un precio.`)
    return {
      id: slug(p.id, `${label} (id)`),
      category: str(p.category, 60) || 'General',
      name: str(p.name, 100) || label,
      summary: str(p.summary, 300),
      includes: (Array.isArray(p.includes) ? p.includes : []).map((x) => str(x, 120)).filter(Boolean).slice(0, 12),
      image: /^\/img\/[\w/.-]+$/.test(p.image || '') ? p.image : null,
      active: bool(p.active),
      sellOnline: bool(p.sellOnline),
      maxQty: Math.trunc(num(p.maxQty ?? 10, { min: 1, max: 999, label: `${label}, cantidad máxima` })),
      variants,
    }
  })
  const ids = new Set(products.map((p) => p.id))
  if (ids.size !== products.length) throw new Error('Hay productos con el mismo id.')

  const tiers = (Array.isArray(sh.tiers) ? sh.tiers : []).slice(0, 20).map((t, i) => ({
    upToKm: num(t.upToKm, { min: 0.1, max: 2000, label: `Rango ${i + 1}, km` }),
    cost: num(t.cost, { min: 0, max: 100000, label: `Rango ${i + 1}, costo` }),
    label: str(t.label, 60),
  }))
  tiers.sort((a, b) => a.upToKm - b.upToKm)

  const zones = (Array.isArray(sh.zones) ? sh.zones : []).slice(0, 80).map((z, i) => ({
    id: slug(z.id, `Zona ${i + 1} (id)`),
    name: str(z.name, 60) || `Zona ${i + 1}`,
    lat: num(z.lat, { min: -90, max: 90, label: `Zona ${i + 1}, latitud` }),
    lng: num(z.lng, { min: -180, max: 180, label: `Zona ${i + 1}, longitud` }),
  }))

  const dateOrEmpty = (v, label) => {
    const d = str(v, 10)
    if (d && !/^\d{4}-\d{2}-\d{2}$/.test(d)) throw new Error(`${label}: usa el formato AAAA-MM-DD.`)
    return d
  }
  const coupons = (Array.isArray(input.coupons) ? input.coupons : []).slice(0, 200).map((c, i) => {
    const label = `Cupón ${i + 1}`
    const code = str(c.code, 24).toUpperCase().replace(/\s+/g, '')
    if (!/^[A-Z0-9][A-Z0-9-]{2,23}$/.test(code)) throw new Error(`${label}: el código usa de 3 a 24 letras, números o guiones.`)
    const type = c.type === 'fixed' ? 'fixed' : 'percent'
    const value = num(c.value, type === 'percent' ? { min: 1, max: 90, label: `${code}, porcentaje` } : { min: 1, max: 100000, label: `${code}, monto` })
    const startsAt = dateOrEmpty(c.startsAt, `${code}, inicio`)
    const endsAt = dateOrEmpty(c.endsAt, `${code}, fin`)
    if (startsAt && endsAt && endsAt < startsAt) throw new Error(`${code}: la fecha de fin es anterior a la de inicio.`)
    return {
      code,
      label: str(c.label, 80) || (type === 'percent' ? `${value}% de descuento` : `$${value} de descuento`),
      type,
      value,
      auto: bool(c.auto),
      minSubtotal: num(c.minSubtotal ?? 0, { min: 0, max: 1e6, label: `${code}, compra mínima` }),
      productIds: (Array.isArray(c.productIds) ? c.productIds : []).filter((id) => ids.has(id)).slice(0, 100),
      startsAt,
      endsAt,
      maxUses: Math.trunc(num(c.maxUses ?? 0, { min: 0, max: 1e6, label: `${code}, usos totales` })),
      perCustomer: Math.trunc(num(c.perCustomer ?? 0, { min: 0, max: 1000, label: `${code}, usos por cliente` })),
      accountOnly: bool(c.accountOnly),
      firstOrderOnly: bool(c.firstOrderOnly),
      active: bool(c.active),
    }
  })
  if (new Set(coupons.map((c) => c.code)).size !== coupons.length) throw new Error('Hay cupones con el mismo código.')

  const percent = num(mp.percent, { min: 0, max: 30, label: 'Comisión %' })
  const ivaPct = num(mp.ivaPct, { min: 0, max: 30, label: 'IVA sobre comisión' })
  if ((percent / 100) * (1 + ivaPct / 100) >= 0.5) throw new Error('La comisión es demasiado alta.')

  return {
    version: (previous?.version || 1),
    updatedAt: previous?.updatedAt || null,
    store: { enabled: bool(input.store?.enabled), notice: str(input.store?.notice, 300) },
    payments: {
      mercadoPago: {
        enabled: bool(mp.enabled),
        percent,
        fixed: num(mp.fixed, { min: 0, max: 100, label: 'Cargo fijo' }),
        ivaPct,
        passToCustomer: false, // precios finales: la comisión la absorbe DASTI
        maxInstallments: Math.trunc(num(mp.maxInstallments ?? 1, { min: 1, max: 24, label: 'Meses' })),
        statementDescriptor: str(mp.statementDescriptor, 22) || 'DASTI',
      },
    },
    shipping: {
      origin: {
        lat: num(sh.origin?.lat, { min: -90, max: 90, label: 'Latitud de origen' }),
        lng: num(sh.origin?.lng, { min: -180, max: 180, label: 'Longitud de origen' }),
        label: str(sh.origin?.label, 80),
      },
      roadFactor: num(sh.roadFactor ?? 1.3, { min: 1, max: 3, label: 'Factor de carretera' }),
      freeOver: num(sh.freeOver ?? 0, { min: 0, max: 1e6, label: 'Envío gratis desde' }),
      freeOverAppliesToNational: bool(sh.freeOverAppliesToNational),
      pickup: { enabled: bool(sh.pickup?.enabled), label: str(sh.pickup?.label, 80) || 'Recoger con DASTI', instructions: str(sh.pickup?.instructions, 400) },
      delivery: { enabled: bool(sh.delivery?.enabled), label: str(sh.delivery?.label, 80) || 'Entrega a domicilio' },
      tiers,
      national: {
        enabled: bool(sh.national?.enabled),
        label: str(sh.national?.label, 80) || 'Envío nacional',
        cost: num(sh.national?.cost ?? 0, { min: 0, max: 100000, label: 'Costo envío nacional' }),
        eta: str(sh.national?.eta, 120),
      },
      zones,
    },
    products,
    coupons,
  }
}

module.exports = { validateConfig }
