/**
 * Cuentas de clientes de la tienda (Mi cuenta).
 *
 * - Registro con nombre, correo, teléfono y contraseña (scrypt + sal).
 * - Sesión: token firmado con HMAC (30 días), enviado como Bearer.
 * - Verificación de correo con código de 6 dígitos (si hay SMTP configurado).
 *   Sólo con el correo verificado se muestran los pedidos hechos como invitado
 *   con ese mismo correo; los pedidos hechos con la sesión iniciada se ven siempre.
 * - Recuperar contraseña con código por correo (15 min, 5 intentos).
 *
 * Se monta en /api/store/account. Los pedidos se leen de storage.
 */
const express = require('express')
const crypto = require('crypto')
const { rateLimit } = require('express-rate-limit')
const storage = require('./storage')

const clean = (v, max = 200) => (typeof v === 'string' ? v.replace(/[<>]/g, '').trim().slice(0, max) : '')
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)
const fail = (res, status, message) => res.status(status).json({ ok: false, message })

const SESSION_MS = 30 * 24 * 3600 * 1000
const CODE_MS = 15 * 60 * 1000

/* ── contraseñas ── */
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return { salt, hash }
}
function checkPassword(password, customer) {
  const { hash } = hashPassword(password, customer.salt)
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(customer.passHash, 'hex'))
}
function validPassword(p) {
  return typeof p === 'string' && p.length >= 8 && p.length <= 128
}

/* ── sesiones ── */
function signSession(customer) {
  const payload = Buffer.from(JSON.stringify({ sub: customer.id, v: customer.sessionVersion || 1, exp: Date.now() + SESSION_MS })).toString('base64url')
  const mac = crypto.createHmac('sha256', storage.customerSecret()).update(payload).digest('base64url')
  return `${payload}.${mac}`
}

/** Devuelve el cliente de la sesión o null (no lanza). */
function sessionCustomer(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const [payload, mac] = token.split('.')
  if (!payload || !mac) return null
  const expected = crypto.createHmac('sha256', storage.customerSecret()).update(payload).digest('base64url')
  if (expected.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(mac))) return null
  try {
    const { sub, v, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString())
    if (Date.now() > exp) return null
    const c = storage.findCustomer(sub)
    if (!c || (c.sessionVersion || 1) !== v) return null
    return c
  } catch {
    return null
  }
}

function requireCustomer(req, res, next) {
  const c = sessionCustomer(req)
  if (!c) return fail(res, 401, 'Inicia sesión para continuar.')
  req.customer = c
  next()
}

/* ── códigos por correo ── */
function newCode() {
  const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0')
  return { code, record: { hash: crypto.createHash('sha256').update(code).digest('hex'), exp: Date.now() + CODE_MS, tries: 0 } }
}
function checkCode(record, code) {
  if (!record || Date.now() > record.exp || record.tries >= 5) return false
  record.tries += 1
  const given = crypto.createHash('sha256').update(String(code || '').trim()).digest('hex')
  return crypto.timingSafeEqual(Buffer.from(given, 'hex'), Buffer.from(record.hash, 'hex'))
}

const profile = (c) => ({ id: c.id, name: c.name, email: c.email, phone: c.phone, emailVerified: !!c.emailVerified, createdAt: c.createdAt })

/**
 * @param {{ mailer: () => any, publicOrder: (order:any) => any }} deps
 */
function createAccountsRouter({ mailer, publicOrder }) {
  const router = express.Router()
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false, message: { ok: false, message: 'Demasiados intentos. Espera unos minutos.' } })
  const codeLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 6, standardHeaders: true, legacyHeaders: false, message: { ok: false, message: 'Ya enviamos varios códigos. Intenta más tarde.' } })

  async function sendCode(customer, purpose) {
    const t = mailer()
    if (!t) return false
    const { code, record } = newCode()
    if (purpose === 'verify') customer.verifyCode = record
    else customer.resetCode = record
    storage.saveCustomer(customer)
    const subject = purpose === 'verify' ? 'Confirma tu correo · DASTI' : 'Código para cambiar tu contraseña · DASTI'
    const intro = purpose === 'verify' ? 'Para confirmar tu correo en tu cuenta DASTI, escribe este código:' : 'Para cambiar la contraseña de tu cuenta DASTI, escribe este código:'
    await t.sendMail({
      from: process.env.MAIL_FROM,
      to: customer.email,
      subject,
      text: [`Hola ${customer.name.split(' ')[0]},`, '', intro, '', `    ${code}`, '', 'El código vence en 15 minutos. Si no lo pediste, ignora este correo.', '', 'DASTI · dasti.cloud'].join(String.fromCharCode(10)),
    })
    return true
  }

  router.post('/register', authLimiter, async (req, res) => {
    const name = clean(req.body?.name, 100)
    const email = clean(req.body?.email, 120).toLowerCase()
    const phone = clean(req.body?.phone, 30)
    const password = req.body?.password
    if (name.length < 3) return fail(res, 400, 'Escribe tu nombre completo.')
    if (!isEmail(email)) return fail(res, 400, 'Escribe un correo válido.')
    if (phone && phone.replace(/\D/g, '').length < 10) return fail(res, 400, 'Escribe un teléfono de 10 dígitos.')
    if (!validPassword(password)) return fail(res, 400, 'Tu contraseña debe tener al menos 8 caracteres.')
    if (storage.findCustomerByEmail(email)) return fail(res, 409, 'Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña.')
    const { salt, hash } = hashPassword(password)
    const customer = {
      id: `CL-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
      name,
      email,
      phone,
      salt,
      passHash: hash,
      emailVerified: false,
      sessionVersion: 1,
      createdAt: new Date().toISOString(),
    }
    storage.saveCustomer(customer)
    let codeSent = false
    try {
      codeSent = await sendCode(customer, 'verify')
    } catch (e) {
      console.error('[account] verify mail:', e.message)
    }
    res.json({ ok: true, token: signSession(customer), customer: profile(customer), codeSent })
  })

  router.post('/login', authLimiter, (req, res) => {
    const email = clean(req.body?.email, 120).toLowerCase()
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    const c = storage.findCustomerByEmail(email)
    // Mismo mensaje y costo de cómputo exista o no la cuenta
    const ok = c ? checkPassword(password, c) : (hashPassword(password), false)
    if (!ok) return fail(res, 401, 'Correo o contraseña incorrectos.')
    res.json({ ok: true, token: signSession(c), customer: profile(c) })
  })

  router.get('/me', requireCustomer, (req, res) => {
    res.set('Cache-Control', 'no-store')
    res.json({ ok: true, customer: profile(req.customer), canVerify: !!mailer() })
  })

  router.put('/me', requireCustomer, (req, res) => {
    const c = req.customer
    const name = clean(req.body?.name, 100)
    const phone = clean(req.body?.phone, 30)
    if (name.length < 3) return fail(res, 400, 'Escribe tu nombre completo.')
    if (phone && phone.replace(/\D/g, '').length < 10) return fail(res, 400, 'Escribe un teléfono de 10 dígitos.')
    c.name = name
    c.phone = phone
    if (req.body?.newPassword !== undefined) {
      if (!checkPassword(String(req.body?.currentPassword || ''), c)) return fail(res, 400, 'Tu contraseña actual no es correcta.')
      if (!validPassword(req.body.newPassword)) return fail(res, 400, 'La nueva contraseña debe tener al menos 8 caracteres.')
      const { salt, hash } = hashPassword(req.body.newPassword)
      c.salt = salt
      c.passHash = hash
      c.sessionVersion = (c.sessionVersion || 1) + 1 // cierra otras sesiones
    }
    storage.saveCustomer(c)
    res.json({ ok: true, customer: profile(c), token: signSession(c) })
  })

  router.post('/verify/send', codeLimiter, requireCustomer, async (req, res) => {
    if (req.customer.emailVerified) return res.json({ ok: true, alreadyVerified: true })
    try {
      const sent = await sendCode(req.customer, 'verify')
      if (!sent) return fail(res, 503, 'Por ahora no podemos enviar correos. Escríbenos por WhatsApp.')
      res.json({ ok: true })
    } catch (e) {
      console.error('[account] verify mail:', e.message)
      fail(res, 502, 'No pudimos enviar el código. Intenta de nuevo.')
    }
  })

  router.post('/verify', authLimiter, requireCustomer, (req, res) => {
    const c = req.customer
    const ok = checkCode(c.verifyCode, req.body?.code)
    if (!ok) {
      storage.saveCustomer(c)
      return fail(res, 400, 'El código no es correcto o ya venció.')
    }
    c.emailVerified = true
    delete c.verifyCode
    storage.saveCustomer(c)
    res.json({ ok: true, customer: profile(c) })
  })

  router.post('/password/forgot', codeLimiter, async (req, res) => {
    const email = clean(req.body?.email, 120).toLowerCase()
    if (!isEmail(email)) return fail(res, 400, 'Escribe un correo válido.')
    if (!mailer()) return fail(res, 503, 'Por ahora no podemos enviar correos. Escríbenos por WhatsApp y te ayudamos.')
    const c = storage.findCustomerByEmail(email)
    if (c) {
      try {
        await sendCode(c, 'reset')
      } catch (e) {
        console.error('[account] reset mail:', e.message)
      }
    }
    // Misma respuesta exista o no la cuenta
    res.json({ ok: true })
  })

  router.post('/password/reset', authLimiter, (req, res) => {
    const email = clean(req.body?.email, 120).toLowerCase()
    const c = storage.findCustomerByEmail(email)
    if (!c || !checkCode(c.resetCode, req.body?.code)) {
      if (c) storage.saveCustomer(c)
      return fail(res, 400, 'El código no es correcto o ya venció.')
    }
    if (!validPassword(req.body?.password)) return fail(res, 400, 'Tu contraseña debe tener al menos 8 caracteres.')
    const { salt, hash } = hashPassword(req.body.password)
    c.salt = salt
    c.passHash = hash
    c.emailVerified = true // recibió el código en ese correo
    c.sessionVersion = (c.sessionVersion || 1) + 1
    delete c.resetCode
    storage.saveCustomer(c)
    res.json({ ok: true, token: signSession(c), customer: profile(c) })
  })

  router.get('/orders', requireCustomer, (req, res) => {
    const c = req.customer
    const mine = storage
      .getOrders()
      .filter((o) => o.accountId === c.id || (c.emailVerified && o.customer?.email === c.email))
      .filter((o) => o.status !== 'pending' || Date.now() - Date.parse(o.createdAt) < 24 * 3600 * 1000)
      .slice(0, 100)
      .map((o) => ({ ...publicOrder(o), key: o.key }))
    res.set('Cache-Control', 'no-store')
    res.json({ ok: true, orders: mine })
  })

  return router
}

module.exports = { createAccountsRouter, sessionCustomer }
