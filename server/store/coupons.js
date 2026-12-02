/**
 * Cupones y promociones de la tienda.
 *
 * Un cupón vive en config.coupons (se edita desde /admin/tienda):
 *   code          código que escribe el cliente (MAYÚSCULAS, A‑Z 0‑9 y guiones)
 *   label         texto que ve el cliente («10% en tu primera compra»)
 *   type          'percent' | 'fixed'
 *   value         % (1–90) o pesos
 *   auto          true = promoción automática: se aplica sin escribir código
 *   minSubtotal   compra mínima (pesos, antes de envío)
 *   productIds    [] = todos; si no, sólo esos productos cuentan para el descuento
 *   startsAt/endsAt  fechas 'YYYY-MM-DD' opcionales (hora de Ciudad de México)
 *   maxUses       usos totales (0 = sin límite)
 *   perCustomer   usos por correo (0 = sin límite)
 *   accountOnly   sólo clientes con cuenta iniciada
 *   firstOrderOnly sólo si el correo no tiene compras pagadas
 *   active        encendido / apagado
 *
 * Los usos se cuentan sobre pedidos pagados (approved / review).
 */
const { round2 } = require('./pricing')

const PAID = new Set(['approved', 'review'])
const normCode = (c) => (typeof c === 'string' ? c.trim().toUpperCase().replace(/\s+/g, '') : '')

/** Fecha de hoy en Ciudad de México, 'YYYY-MM-DD'. */
function todayMx() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())
}

function couponAmount(coupon, lines) {
  const eligible = round2(
    lines.filter((l) => !coupon.productIds?.length || coupon.productIds.includes(l.productId)).reduce((a, l) => a + l.total, 0),
  )
  if (eligible <= 0) return 0
  const raw = coupon.type === 'percent' ? (eligible * coupon.value) / 100 : coupon.value
  return round2(Math.min(raw, eligible))
}

/**
 * Revisa si un cupón aplica. Devuelve { ok, amount } o { ok:false, reason }.
 * ctx: { email, accountId, orders }
 */
function checkCoupon(coupon, lines, subtotal, ctx) {
  if (!coupon || !coupon.active) return { ok: false, reason: 'Ese código no existe o ya no está vigente.' }
  const today = todayMx()
  if (coupon.startsAt && today < coupon.startsAt) return { ok: false, reason: 'Ese código todavía no está vigente.' }
  if (coupon.endsAt && today > coupon.endsAt) return { ok: false, reason: 'Ese código ya venció.' }
  if (coupon.minSubtotal > 0 && subtotal < coupon.minSubtotal)
    return { ok: false, reason: `Este código aplica en compras desde $${coupon.minSubtotal.toLocaleString('es-MX')}.` }
  if (coupon.accountOnly && !ctx.accountId) return { ok: false, reason: 'Inicia sesión en tu cuenta para usar este código.' }

  const orders = ctx.orders || []
  const used = orders.filter((o) => PAID.has(o.status) && o.breakdown?.discount?.code === coupon.code)
  if (coupon.maxUses > 0 && used.length >= coupon.maxUses) return { ok: false, reason: 'Este código ya se agotó.' }
  const email = (ctx.email || '').toLowerCase()
  if (coupon.perCustomer > 0 && email && used.filter((o) => o.customer?.email === email).length >= coupon.perCustomer)
    return { ok: false, reason: 'Ya usaste este código.' }
  if (coupon.firstOrderOnly && email && orders.some((o) => PAID.has(o.status) && o.customer?.email === email))
    return { ok: false, reason: 'Este código es sólo para tu primera compra.' }

  const amount = couponAmount(coupon, lines)
  if (amount <= 0) return { ok: false, reason: 'Este código no aplica a los productos de tu carrito.' }
  return { ok: true, amount }
}

/**
 * Elige el descuento del pedido: el código escrito (si es válido) o la mejor
 * promoción automática. Un solo descuento por pedido.
 * Devuelve { discount: {code,label,amount,auto}|null, couponError: string|null }
 */
function resolveDiscount(cfg, lines, subtotal, ctx) {
  const coupons = Array.isArray(cfg.coupons) ? cfg.coupons : []
  const code = normCode(ctx.couponCode)
  let typed = null
  let couponError = null
  if (code) {
    const c = coupons.find((x) => x.code === code && !x.auto)
    const r = checkCoupon(c, lines, subtotal, ctx)
    if (r.ok) typed = { code: c.code, label: c.label || c.code, amount: r.amount, auto: false }
    else couponError = r.reason
  }
  let bestAuto = null
  for (const c of coupons.filter((x) => x.auto)) {
    const r = checkCoupon(c, lines, subtotal, ctx)
    if (r.ok && (!bestAuto || r.amount > bestAuto.amount)) bestAuto = { code: c.code, label: c.label || 'Promoción', amount: r.amount, auto: true }
  }
  const discount = typed && (!bestAuto || typed.amount >= bestAuto.amount) ? typed : bestAuto || typed
  return { discount, couponError }
}

/** Promociones automáticas visibles al público (sin datos internos). */
function publicPromotions(cfg) {
  const today = todayMx()
  return (cfg.coupons || [])
    .filter((c) => c.active && c.auto && (!c.startsAt || today >= c.startsAt) && (!c.endsAt || today <= c.endsAt))
    .map((c) => ({ label: c.label, type: c.type, value: c.value, minSubtotal: c.minSubtotal, endsAt: c.endsAt || null, accountOnly: !!c.accountOnly }))
}

module.exports = { resolveDiscount, publicPromotions, normCode }
