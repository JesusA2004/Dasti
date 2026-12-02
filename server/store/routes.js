/**
 * API de la tienda en línea DASTI — montada en /api/store.
 *
 * Público
 *   GET  /config                → catálogo y reglas visibles (sin secretos)
 *   POST /quote                 → desglose calculado en servidor
 *   POST /checkout              → crea pedido + preferencia de Mercado Pago (Checkout Pro)
 *   GET  /orders/:id?k=         → estado real del pedido (consulta el pago en MP)
 *   POST /webhook               → notificaciones de Mercado Pago
 * Panel (Authorization: Bearer <token>)
 *   POST /admin/login           → { password } → token de 12 h
 *   GET  /admin/config | PUT /admin/config
 *   GET  /admin/orders
 *
 * Variables de entorno (server/.env):
 *   MP_ACCESS_TOKEN        Access token de producción/prueba de la cuenta de negocio
 *   MP_WEBHOOK_SECRET      Clave secreta de webhooks (opcional, recomendada)
 *   PUBLIC_SITE_URL        p. ej. https://dasti.cloud (para back_urls)
 *   PUBLIC_API_URL         URL pública del API para notification_url (opcional)
 *   STORE_ADMIN_PASSWORD   Contraseña del panel (sin ella, el panel queda deshabilitado)
 *   STORE_ADMIN_SECRET     Clave para firmar sesiones (opcional; si falta se deriva)
 */
const express = require('express')
const crypto = require('crypto')
const nodemailer = require('nodemailer')
const { rateLimit } = require('express-rate-limit')
const { computeOrder, round2 } = require('./pricing')
const storage = require('./storage')
const { validateConfig } = require('./validate')
const { resolveDiscount, publicPromotions } = require('./coupons')
const { createAccountsRouter, sessionCustomer } = require('./accounts')

const router = express.Router()
router.use(express.json({ limit: '200kb' }))

const MP_API = 'https://api.mercadopago.com'
const SITE = (process.env.PUBLIC_SITE_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:5173').replace(/\/$/, '')

/* ── utilidades ─────────────────────────────────────────────────────── */

const clean = (v, max = 200) => (typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, max) : '')
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
const fail = (res, status, message) => res.status(status).json({ ok: false, message })

/* ── facturación (CFDI 4.0) ─────────────────────────────────────────── */
const REGIMENES = {
  601: 'General de Ley Personas Morales',
  603: 'Personas Morales con Fines no Lucrativos',
  605: 'Sueldos y Salarios e Ingresos Asimilados a Salarios',
  606: 'Arrendamiento',
  612: 'Personas Físicas con Actividades Empresariales y Profesionales',
  616: 'Sin obligaciones fiscales',
  621: 'Incorporación Fiscal',
  625: 'Plataformas Tecnológicas',
  626: 'Régimen Simplificado de Confianza',
}
const USOS_CFDI = { G01: 'Adquisición de mercancías', G03: 'Gastos en general', S01: 'Sin efectos fiscales', CP01: 'Pagos' }
const RFC_RE = /^([A-ZÑ&]{3,4})\d{6}([A-Z\d]{3})$/

/** Devuelve { mode:'ticket' } o { mode:'invoice', ... } o lanza Error con mensaje para el cliente. */
function parseBilling(raw, customerEmail) {
  if (!raw || raw.mode !== 'invoice') return { mode: 'ticket' }
  const rfc = clean(raw.rfc, 13).toUpperCase().replace(/\s|-/g, '')
  const name = clean(raw.name, 200).toUpperCase()
  const regimen = String(raw.regimen || '').trim()
  const zip = clean(raw.zip, 5)
  const usoCfdi = clean(raw.usoCfdi, 4).toUpperCase()
  const email = clean(raw.email || customerEmail, 120).toLowerCase()
  if (!RFC_RE.test(rfc)) throw new Error('Revisa tu RFC: debe tener 12 (empresa) o 13 (persona física) caracteres.')
  if (name.length < 3) throw new Error('Escribe tu nombre o razón social tal como aparece en tu Constancia de Situación Fiscal.')
  if (!REGIMENES[regimen]) throw new Error('Selecciona tu régimen fiscal.')
  if (!/^\d{5}$/.test(zip)) throw new Error('El código postal fiscal debe tener 5 dígitos.')
  if (!USOS_CFDI[usoCfdi]) throw new Error('Selecciona el uso de CFDI.')
  if (!isEmail(email)) throw new Error('Escribe un correo válido para recibir tu factura.')
  return { mode: 'invoice', rfc, name, regimen, regimenLabel: REGIMENES[regimen], zip, usoCfdi, usoCfdiLabel: USOS_CFDI[usoCfdi], email }
}

const maskRfc = (rfc) => (rfc ? `${rfc.slice(0, 4)}•••••${rfc.slice(-3)}` : '')

const publicLimiter = rateLimit({ windowMs: 60 * 1000, max: 60, standardHeaders: true, legacyHeaders: false })
const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Demasiados intentos. Espera unos minutos.' },
})
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: 'Demasiados intentos de acceso. Espera 15 minutos.' },
})

/** Configuración visible al público (sin datos sensibles). */
function publicConfig(cfg) {
  return {
    store: cfg.store,
    payments: {
      mercadoPago: {
        enabled: cfg.payments.mercadoPago.enabled && !!process.env.MP_ACCESS_TOKEN,
        configured: !!process.env.MP_ACCESS_TOKEN,
        percent: cfg.payments.mercadoPago.percent,
        fixed: cfg.payments.mercadoPago.fixed,
        ivaPct: cfg.payments.mercadoPago.ivaPct,
        passToCustomer: cfg.payments.mercadoPago.passToCustomer,
        maxInstallments: cfg.payments.mercadoPago.maxInstallments,
      },
    },
    shipping: {
      freeOver: cfg.shipping.freeOver,
      pickup: cfg.shipping.pickup,
      delivery: cfg.shipping.delivery,
      tiers: cfg.shipping.tiers,
      national: cfg.shipping.national,
      zones: cfg.shipping.zones.map(({ id, name }) => ({ id, name })),
      originLabel: cfg.shipping.origin.label,
    },
    products: cfg.products.filter((p) => p.active),
    promotions: publicPromotions(cfg),
    couponsEnabled: (cfg.coupons || []).some((c) => c.active && !c.auto),
    updatedAt: cfg.updatedAt,
  }
}

function parseShipping(raw) {
  if (!raw || typeof raw !== 'object') return { method: 'pickup' }
  const method = ['pickup', 'delivery', 'national'].includes(raw.method) ? raw.method : 'pickup'
  const out = { method }
  if (typeof raw.zoneId === 'string') out.zoneId = clean(raw.zoneId, 60)
  if (Number.isFinite(raw.lat) && Number.isFinite(raw.lng)) {
    out.lat = Math.max(-90, Math.min(90, raw.lat))
    out.lng = Math.max(-180, Math.min(180, raw.lng))
  }
  return out
}

function parseItems(raw) {
  if (!Array.isArray(raw)) return []
  return raw.slice(0, 30).map((it) => ({
    productId: clean(it?.productId, 60),
    variantId: clean(it?.variantId, 60),
    qty: Number(it?.qty),
  }))
}

async function mpFetch(path, init = {}) {
  const token = process.env.MP_ACCESS_TOKEN
  if (!token) throw new Error('MP_NOT_CONFIGURED')
  const r = await fetch(`${MP_API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
    signal: AbortSignal.timeout(15000),
  })
  const body = await r.json().catch(() => ({}))
  if (!r.ok) {
    const err = new Error(`MP ${r.status}: ${body.message || 'error'}`)
    err.status = r.status
    throw err
  }
  return body
}

/* ── correo de aviso de pedido pagado ───────────────────────────────── */

let transporter = null
function mailer() {
  if (!process.env.SMTP_HOST) return null
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 465,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  }
  return transporter
}

function ticketText(order, money) {
  const b = order.breakdown
  const lines = b.lines.map((l) => `${l.qty} × ${l.name} (${l.variant})  ${money(l.total)}`)
  const ship = b.shipping
  const fecha = new Date(order.payment?.approvedAt || order.updatedAt).toLocaleString('es-MX', { timeZone: 'America/Mexico_City', dateStyle: 'long', timeStyle: 'short' })
  return [
    'DASTI · Ticket de compra',
    `Pedido: ${order.id}`,
    `Fecha de pago: ${fecha}`,
    `Pago Mercado Pago: ${order.payment?.id || '-'}`,
    '',
    ...lines,
    `Entrega: ${ship.label || (ship.method === 'pickup' ? 'Recoger con DASTI' : ship.method)}  ${ship.cost > 0 ? money(ship.cost) : 'Sin costo'}`,
    '',
    `Total pagado: ${money(b.total)} MXN (IVA incluido)`,
    '',
    order.billing?.mode === 'invoice'
      ? `Factura: la emitiremos con los datos fiscales que nos compartiste y la enviaremos a ${order.billing.email}.`
      : 'Este ticket es tu comprobante de compra. Si más adelante necesitas factura, respóndenos este correo.',
    '',
    'Gracias por tu compra. Te contactaremos para coordinar la entrega.',
    'DASTI · dasti.cloud',
  ].join(String.fromCharCode(10))
}

async function notifyPaid(order) {
  const t = mailer()
  const money0 = (n) => `$${Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  if (t && order.customer?.email) {
    try {
      await t.sendMail({
        from: process.env.MAIL_FROM,
        to: order.customer.email,
        replyTo: process.env.MAIL_TO || undefined,
        subject: `Tu ticket de compra DASTI · ${order.id}`,
        text: ticketText(order, money0),
      })
    } catch (e) {
      console.error('[store] customer mail error:', e.message)
    }
  }
  if (!t || !process.env.MAIL_TO) return
  const money = (n) => `$${Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const lines = order.breakdown.lines.map((l) => `• ${l.qty} × ${l.name} (${l.variant}) — ${money(l.total)}`).join('\n')
  const ship = order.breakdown.shipping
  const text = [
    `Pedido pagado ${order.id}`,
    '',
    `Cliente: ${order.customer.name}`,
    `Teléfono: ${order.customer.phone}`,
    `Correo: ${order.customer.email}`,
    '',
    lines,
    '',
    `Entrega: ${ship.label || ship.method}${ship.distanceKm ? ` (~${Math.round(ship.distanceKm)} km)` : ''} — ${money(ship.cost)}`,
    order.customer.address ? `Dirección: ${order.customer.address}` : '',
    order.customer.notes ? `Notas: ${order.customer.notes}` : '',
    '',
    order.billing?.mode === 'invoice'
      ? `FACTURA SOLICITADA
RFC: ${order.billing.rfc}
Razón social: ${order.billing.name}
Régimen: ${order.billing.regimen} ${order.billing.regimenLabel}
CP fiscal: ${order.billing.zip}
Uso CFDI: ${order.billing.usoCfdi} ${order.billing.usoCfdiLabel}
Enviar a: ${order.billing.email}`
      : 'Sin factura (se envió ticket de compra al cliente)',
    '',
    `Subtotal: ${money(order.breakdown.subtotal)}`,
    `Total cobrado (IVA incluido): ${money(order.breakdown.total)}`,
    `Comisión Mercado Pago estimada (absorbe DASTI): ${money(order.breakdown.estimatedMpFee)}`,
    `Pago Mercado Pago: ${order.payment?.id || '-'}`,
  ]
    .filter((x) => x !== '')
    .join('\n')
  try {
    await t.sendMail({ from: process.env.MAIL_FROM, to: process.env.MAIL_TO, replyTo: order.customer.email, subject: `Tienda DASTI · pedido pagado ${order.id}`, text })
  } catch (e) {
    console.error('[store] mail error:', e.message)
  }
}

/** Actualiza el pedido a partir de un pago de MP (valida importe y referencia). */
async function applyPayment(order, payment) {
  const amountOk = Math.abs(Number(payment.transaction_amount) - order.breakdown.total) < 0.01
  const status = payment.status === 'approved' && !amountOk ? 'review' : payment.status
  const wasPaid = order.status === 'approved'
  order.status = status
  order.payment = {
    id: payment.id,
    status: payment.status,
    statusDetail: payment.status_detail,
    method: payment.payment_method_id,
    type: payment.payment_type_id,
    amount: payment.transaction_amount,
    installments: payment.installments,
    approvedAt: payment.date_approved || null,
  }
  order.updatedAt = new Date().toISOString()
  if (status === 'approved' && !order.fulfillment) {
    order.fulfillment = { status: 'recibido', history: [{ status: 'recibido', at: order.updatedAt }] }
  }
  storage.saveOrder(order)
  if (status === 'approved' && !wasPaid) await notifyPaid(order)
  return order
}

/* ── seguimiento del pedido ─────────────────────────────────────────── */

const FULFILLMENT = {
  recibido: 'Pedido recibido',
  diseno: 'Preparando tu diseño',
  produccion: 'En producción',
  listo: 'Listo para entrega',
  enviado: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
}

/** Vista pública de un pedido (sin llave, sin datos fiscales completos, sin comisiones). */
function publicOrder(order) {
  const f = order.fulfillment
  return {
    id: order.id,
    status: order.status,
    createdAt: order.createdAt,
    customerName: order.customer.name.split(' ')[0],
    breakdown: order.breakdown && (({ estimatedNet, estimatedMpFee, couponError, ...b }) => ({ ...b, paymentFee: 0 }))(order.breakdown),
    delivery: order.breakdown?.shipping?.label || (order.breakdown?.shipping?.method === 'pickup' ? 'Recoger con DASTI' : ''),
    billing: order.billing?.mode === 'invoice' ? { mode: 'invoice', rfc: maskRfc(order.billing.rfc), email: order.billing.email } : { mode: 'ticket' },
    payment: order.payment
      ? { id: order.payment.id, status: order.payment.status, method: order.payment.method, type: order.payment.type, installments: order.payment.installments, approvedAt: order.payment.approvedAt }
      : null,
    fulfillment: f
      ? {
          status: f.status,
          label: FULFILLMENT[f.status] || f.status,
          carrier: f.carrier || '',
          trackingNumber: f.trackingNumber || '',
          trackingUrl: f.trackingUrl || '',
          note: f.note || '',
          history: (f.history || []).map((h) => ({ status: h.status, label: FULFILLMENT[h.status] || h.status, at: h.at, note: h.note || '' })),
        }
      : null,
  }
}

function discountResolver(cfg, ctx) {
  const orders = storage.getOrders()
  return (lines, subtotal) => resolveDiscount(cfg, lines, subtotal, { ...ctx, orders })
}

async function notifyFulfillment(order) {
  const t = mailer()
  if (!t || !order.customer?.email) return
  const f = order.fulfillment
  const text = [
    `Hola ${order.customer.name.split(' ')[0]},`,
    '',
    `Tu pedido ${order.id} ahora está: ${FULFILLMENT[f.status] || f.status}.`,
    f.carrier || f.trackingNumber ? `Paquetería: ${f.carrier || '-'} · Guía: ${f.trackingNumber || '-'}` : '',
    f.trackingUrl ? `Rastrea tu envío: ${f.trackingUrl}` : '',
    f.note ? `Nota: ${f.note}` : '',
    '',
    `Consulta tu pedido: ${SITE}/tienda/pedido/${order.id}?k=${order.key}`,
    '',
    'DASTI · dasti.cloud',
  ]
    .filter((x, i, a) => x !== '' || a[i - 1] !== '')
    .join(String.fromCharCode(10))
  try {
    await t.sendMail({ from: process.env.MAIL_FROM, to: order.customer.email, replyTo: process.env.MAIL_TO || undefined, subject: `Tu pedido DASTI ${order.id}: ${FULFILLMENT[f.status] || f.status}`, text })
  } catch (e) {
    console.error('[store] fulfillment mail:', e.message)
  }
}

/* ── cuentas de clientes ────────────────────────────────────────────── */

router.use('/account', createAccountsRouter({ mailer, publicOrder }))

/* ── público ────────────────────────────────────────────────────────── */

router.get('/config', publicLimiter, (_req, res) => {
  res.set('Cache-Control', 'no-store')
  res.json({ ok: true, config: publicConfig(storage.getConfig()) })
})

router.post('/quote', publicLimiter, (req, res) => {
  try {
    const cfg = storage.getConfig()
    const who = sessionCustomer(req)
    const ctx = { couponCode: clean(req.body?.couponCode, 40), email: who?.email || clean(req.body?.email, 120).toLowerCase(), accountId: who?.id || null }
    const breakdown = computeOrder(parseItems(req.body?.items), parseShipping(req.body?.shipping), cfg, { resolveDiscount: discountResolver(cfg, ctx) })
    const { estimatedNet, estimatedMpFee, ...pub } = breakdown
    res.json({ ok: true, breakdown: pub })
  } catch (e) {
    fail(res, 400, e.message)
  }
})

router.post('/checkout', checkoutLimiter, async (req, res) => {
  const cfg = storage.getConfig()
  if (!cfg.payments.mercadoPago.enabled) return fail(res, 400, 'El pago en línea no está disponible por el momento.')
  if (!process.env.MP_ACCESS_TOKEN) return fail(res, 503, 'El pago en línea aún no está configurado. Escríbenos por WhatsApp para completar tu pedido.')

  const account = sessionCustomer(req)
  const c = req.body?.customer || {}
  const customer = {
    name: clean(c.name, 100),
    email: clean(c.email, 120).toLowerCase(),
    phone: clean(c.phone, 30),
    address: clean(c.address, 300),
    notes: clean(c.notes, 600),
  }
  if (customer.name.length < 3) return fail(res, 400, 'Escribe tu nombre completo.')
  if (!isEmail(customer.email)) return fail(res, 400, 'Escribe un correo válido.')
  if (customer.phone.replace(/\D/g, '').length < 10) return fail(res, 400, 'Escribe un teléfono de 10 dígitos.')
  let billing
  try {
    billing = parseBilling(req.body?.billing, customer.email)
  } catch (e) {
    return fail(res, 400, e.message)
  }

  let breakdown
  const shipping = parseShipping(req.body?.shipping)
  try {
    breakdown = computeOrder(parseItems(req.body?.items), shipping, cfg, {
      resolveDiscount: discountResolver(cfg, { couponCode: clean(req.body?.couponCode, 40), email: customer.email, accountId: account?.id || null }),
    })
  } catch (e) {
    return fail(res, 400, e.message)
  }
  if (breakdown.couponError) return fail(res, 400, breakdown.couponError)
  delete breakdown.couponError
  if (breakdown.shipping.method !== 'pickup' && customer.address.length < 10) return fail(res, 400, 'Escribe tu dirección de entrega completa.')

  const id = `DST-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
  const key = crypto.randomBytes(12).toString('hex')
  const order = {
    id,
    key,
    status: 'pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    accountId: account?.id || null,
    customer,
    billing,
    shippingRequest: shipping,
    breakdown,
    payment: null,
  }

  // Con descuento, los productos van en un solo renglón (el procesador no acepta importes negativos)
  const items = breakdown.discount
    ? [
        {
          id: 'pedido',
          title: `Pedido DASTI ${id} · ${breakdown.lines.reduce((a, l) => a + l.qty, 0)} artículo(s), ${breakdown.discount.label}`.slice(0, 250),
          quantity: 1,
          unit_price: round2(breakdown.subtotal - breakdown.discount.amount),
          currency_id: 'MXN',
        },
      ]
    : breakdown.lines.map((l) => ({
        id: `${l.productId}:${l.variantId}`,
        title: `${l.name} · ${l.variant}`.slice(0, 250),
        quantity: l.qty,
        unit_price: l.unitPrice,
        currency_id: 'MXN',
      }))
  if (breakdown.shipping.cost > 0) items.push({ id: 'envio', title: breakdown.shipping.label || 'Envío', quantity: 1, unit_price: breakdown.shipping.cost, currency_id: 'MXN' })
  // Comprobación de integridad: la suma de renglones debe igualar el total
  const sum = round2(items.reduce((a, i) => a + i.unit_price * i.quantity, 0))
  if (Math.abs(sum - breakdown.total) > 0.01) {
    console.error('[store] total mismatch', sum, breakdown.total)
    return fail(res, 500, 'No pudimos preparar tu pago. Intenta de nuevo.')
  }

  const back = `${SITE}/tienda/pedido/${id}?k=${key}`
  const pref = {
    items,
    payer: { name: customer.name, email: customer.email, phone: { number: customer.phone } },
    external_reference: id,
    back_urls: { success: back, pending: back, failure: back },
    auto_return: 'approved',
    statement_descriptor: cfg.payments.mercadoPago.statementDescriptor,
    payment_methods: {
      installments: cfg.payments.mercadoPago.maxInstallments,
      // Pago con tarjeta (crédito/débito) y saldo MP: se excluyen efectivo y transferencias
      excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }, { id: 'bank_transfer' }],
    },
    metadata: { order_id: id },
  }
  if (process.env.PUBLIC_API_URL) pref.notification_url = `${process.env.PUBLIC_API_URL.replace(/\/$/, '')}/api/store/webhook`

  try {
    const created = await mpFetch('/checkout/preferences', { method: 'POST', body: JSON.stringify(pref), headers: { 'X-Idempotency-Key': id } })
    order.preferenceId = created.id
    storage.saveOrder(order)
    res.json({ ok: true, orderId: id, key, initPoint: created.init_point })
  } catch (e) {
    console.error('[store] preference error:', e.message)
    fail(res, 502, 'Mercado Pago no respondió. Intenta de nuevo en un momento.')
  }
})

router.get('/orders/:id', publicLimiter, async (req, res) => {
  const order = storage.findOrder(clean(req.params.id, 40))
  if (!order || typeof req.query.k !== 'string' || req.query.k.length !== order.key.length || !crypto.timingSafeEqual(Buffer.from(req.query.k), Buffer.from(order.key))) {
    return fail(res, 404, 'No encontramos ese pedido.')
  }
  // Si aún no está confirmado, consulta a Mercado Pago (sirve aunque el webhook no llegue)
  if (order.status !== 'approved' && process.env.MP_ACCESS_TOKEN) {
    try {
      const found = await mpFetch(`/v1/payments/search?external_reference=${encodeURIComponent(order.id)}&sort=date_created&criteria=desc&limit=1`)
      const p = found.results?.[0]
      if (p) await applyPayment(order, p)
    } catch (e) {
      console.error('[store] status lookup:', e.message)
    }
  }
  res.set('Cache-Control', 'no-store')
  res.json({ ok: true, order: publicOrder(order) })
})

/** Rastreo sin cuenta: número de pedido + correo con el que se compró. */
const trackLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false, message: { ok: false, message: 'Demasiadas consultas. Espera unos minutos.' } })
router.post('/track', trackLimiter, (req, res) => {
  const id = clean(req.body?.orderId, 40).toUpperCase()
  const email = clean(req.body?.email, 120).toLowerCase()
  const order = storage.findOrder(id)
  if (!order || order.customer?.email !== email) return fail(res, 404, 'No encontramos un pedido con ese número y correo.')
  res.set('Cache-Control', 'no-store')
  res.json({ ok: true, order: publicOrder(order), key: order.key })
})

function validSignature(req) {
  const secret = process.env.MP_WEBHOOK_SECRET
  if (!secret) return true
  const sig = String(req.headers['x-signature'] || '')
  const reqId = String(req.headers['x-request-id'] || '')
  const parts = Object.fromEntries(sig.split(',').map((kv) => kv.split('=').map((s) => s.trim())))
  const dataId = String(req.query['data.id'] || req.body?.data?.id || '').toLowerCase()
  if (!parts.ts || !parts.v1) return false
  const manifest = `id:${dataId};request-id:${reqId};ts:${parts.ts};`
  const expected = crypto.createHmac('sha256', secret).update(manifest).digest('hex')
  return expected.length === parts.v1.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1))
}

router.post('/webhook', async (req, res) => {
  if (!validSignature(req)) return res.sendStatus(401)
  const type = req.query.type || req.query.topic || req.body?.type
  const paymentId = req.query['data.id'] || req.body?.data?.id
  res.sendStatus(200) // responder rápido; procesar después
  if (type !== 'payment' || !paymentId) return
  try {
    const p = await mpFetch(`/v1/payments/${encodeURIComponent(paymentId)}`)
    const order = p.external_reference && storage.findOrder(p.external_reference)
    if (order) await applyPayment(order, p)
  } catch (e) {
    console.error('[store] webhook:', e.message)
  }
})

/* ── panel de administración ────────────────────────────────────────── */

function adminSecret() {
  const base = process.env.STORE_ADMIN_SECRET || `${process.env.STORE_ADMIN_PASSWORD}::dasti-store`
  return crypto.createHash('sha256').update(base).digest()
}

function signToken() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 12 * 3600 * 1000 })).toString('base64url')
  const mac = crypto.createHmac('sha256', adminSecret()).update(payload).digest('base64url')
  return `${payload}.${mac}`
}

function requireAdmin(req, res, next) {
  if (!process.env.STORE_ADMIN_PASSWORD) return fail(res, 503, 'Panel deshabilitado: define STORE_ADMIN_PASSWORD en server/.env.')
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const [payload, mac] = token.split('.')
  if (!payload || !mac) return fail(res, 401, 'Sesión no válida.')
  const expected = crypto.createHmac('sha256', adminSecret()).update(payload).digest('base64url')
  if (expected.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(mac))) return fail(res, 401, 'Sesión no válida.')
  try {
    const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (Date.now() > exp) return fail(res, 401, 'Tu sesión expiró. Vuelve a entrar.')
  } catch {
    return fail(res, 401, 'Sesión no válida.')
  }
  next()
}

router.post('/admin/login', loginLimiter, (req, res) => {
  const expected = process.env.STORE_ADMIN_PASSWORD
  if (!expected) return fail(res, 503, 'Panel deshabilitado: define STORE_ADMIN_PASSWORD en server/.env.')
  const given = typeof req.body?.password === 'string' ? req.body.password : ''
  const a = crypto.createHash('sha256').update(given).digest()
  const b = crypto.createHash('sha256').update(expected).digest()
  if (!crypto.timingSafeEqual(a, b)) return fail(res, 401, 'Contraseña incorrecta.')
  res.json({ ok: true, token: signToken() })
})

router.get('/admin/config', requireAdmin, (_req, res) => {
  res.set('Cache-Control', 'no-store')
  res.json({ ok: true, config: storage.getConfig(), mpConfigured: !!process.env.MP_ACCESS_TOKEN, webhookSigned: !!process.env.MP_WEBHOOK_SECRET })
})

router.put('/admin/config', requireAdmin, (req, res) => {
  try {
    const prev = storage.getConfig()
    if (req.body?.updatedAt !== undefined && req.body.updatedAt !== prev.updatedAt) {
      return fail(res, 409, 'La configuración cambió en otra sesión. Recarga antes de guardar.')
    }
    const next = validateConfig(req.body?.config, prev)
    const saved = storage.saveConfig(next)
    res.json({ ok: true, config: saved })
  } catch (e) {
    fail(res, 400, e.message)
  }
})

router.get('/admin/orders', requireAdmin, (_req, res) => {
  res.set('Cache-Control', 'no-store')
  res.json({ ok: true, orders: storage.getOrders().slice(0, 200).map(({ key, ...o }) => o) })
})

router.patch('/admin/orders/:id/fulfillment', requireAdmin, async (req, res) => {
  const order = storage.findOrder(clean(req.params.id, 40))
  if (!order) return fail(res, 404, 'Pedido no encontrado.')
  const status = clean(req.body?.status, 20)
  if (!FULFILLMENT[status]) return fail(res, 400, 'Estado no válido.')
  const url = clean(req.body?.trackingUrl, 300)
  if (url && !/^https:\/\//.test(url)) return fail(res, 400, 'El enlace de rastreo debe empezar con https://')
  const prev = order.fulfillment || { history: [] }
  const changed = prev.status !== status
  order.fulfillment = {
    status,
    carrier: clean(req.body?.carrier, 60),
    trackingNumber: clean(req.body?.trackingNumber, 80),
    trackingUrl: url,
    note: clean(req.body?.note, 300),
    history: changed ? [...(prev.history || []), { status, at: new Date().toISOString(), note: clean(req.body?.note, 300) }] : prev.history || [],
  }
  order.updatedAt = new Date().toISOString()
  storage.saveOrder(order)
  if (changed && req.body?.notify !== false) await notifyFulfillment(order)
  res.json({ ok: true, order: (({ key, ...o }) => o)(order) })
})

router.get('/admin/customers', requireAdmin, (_req, res) => {
  res.set('Cache-Control', 'no-store')
  const orders = storage.getOrders()
  res.json({
    ok: true,
    customers: storage.getCustomers().map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      emailVerified: !!c.emailVerified,
      createdAt: c.createdAt,
      paidOrders: orders.filter((o) => (o.accountId === c.id || o.customer?.email === c.email) && ['approved', 'review'].includes(o.status)).length,
    })),
  })
})

module.exports = router
