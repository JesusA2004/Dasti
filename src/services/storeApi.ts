/**
 * Cliente tipado de la API de la tienda (server/store/routes.js, montada en /api/store).
 * Los tipos reflejan server/store/defaults.js (configuración) y pricing.js (desglose).
 * Si cambia el contrato del servidor, actualiza estos tipos.
 */

const BASE = '/api/store'

/* ── Configuración ─────────────────────────────────────────────────── */

export interface StoreVariant {
  id: string
  label: string
  /** Precio final MXN con IVA incluido */
  price: number
}

export interface StoreProduct {
  id: string
  category: string
  name: string
  summary: string
  includes: string[]
  image: string | null
  active: boolean
  /** true: se compra en línea; false: se cotiza por WhatsApp */
  sellOnline: boolean
  maxQty: number
  variants: StoreVariant[]
}

export interface DistanceTier {
  upToKm: number
  cost: number
  label: string
}

export interface MercadoPagoSettings {
  enabled: boolean
  percent: number
  fixed: number
  ivaPct: number
  /** Obsoleto: la comisión ya está incluida en los precios; el servidor puede omitirlo */
  passToCustomer?: boolean
  maxInstallments: number
  statementDescriptor?: string
}

export interface PublicStoreConfig {
  store: { enabled: boolean; notice: string }
  payments: { mercadoPago: MercadoPagoSettings & { configured: boolean } }
  shipping: {
    freeOver: number
    pickup: { enabled: boolean; label: string; instructions: string }
    delivery: { enabled: boolean; label: string }
    tiers: DistanceTier[]
    national: { enabled: boolean; label: string; cost: number; eta: string }
    zones: { id: string; name: string }[]
    originLabel: string
  }
  products: StoreProduct[]
  updatedAt: string | null
}

export interface ShippingZone {
  id: string
  name: string
  lat: number
  lng: number
}

/** Configuración completa (panel). */
export interface AdminStoreConfig {
  version: number
  updatedAt: string | null
  store: { enabled: boolean; notice: string }
  payments: { mercadoPago: MercadoPagoSettings & { statementDescriptor: string } }
  shipping: {
    origin: { lat: number; lng: number; label: string }
    roadFactor: number
    freeOver: number
    freeOverAppliesToNational: boolean
    pickup: { enabled: boolean; label: string; instructions: string }
    delivery: { enabled: boolean; label: string }
    tiers: DistanceTier[]
    national: { enabled: boolean; label: string; cost: number; eta: string }
    zones: ShippingZone[]
  }
  products: StoreProduct[]
}

/* ── Pedido / desglose ─────────────────────────────────────────────── */

export type ShippingMethod = 'pickup' | 'delivery' | 'national'

export interface ShippingRequest {
  method: ShippingMethod
  zoneId?: string
  lat?: number
  lng?: number
}

export interface CartItem {
  productId: string
  variantId: string
  qty: number
}

export interface BreakdownLine {
  productId: string
  variantId: string
  name: string
  variant: string
  unitPrice: number
  qty: number
  total: number
}

export interface ShippingResult {
  method: ShippingMethod
  available: boolean
  cost: number
  distanceKm?: number | null
  label?: string
  reason?: string
}

export interface Breakdown {
  lines: BreakdownLine[]
  subtotal: number
  shipping: ShippingResult
  /** Obsoleto: siempre 0 (los precios ya incluyen la comisión). Nunca se muestra al público. */
  paymentFee?: number
  total: number
}

export interface CustomerData {
  name: string
  email: string
  phone: string
  address: string
  notes: string
  /** Pedidos antiguos (antes de `billing`) */
  invoice?: boolean
}

/* ── Facturación ───────────────────────────────────────────────────── */

export interface InvoiceBilling {
  mode: 'invoice'
  rfc: string
  /** Razón social o nombre, como aparece en la Constancia de Situación Fiscal */
  name: string
  regimen: string
  zip: string
  usoCfdi: string
  email: string
}
export type BillingRequest = InvoiceBilling | { mode: 'ticket' }

/** Lo que devuelve el servidor (el RFC puede venir enmascarado en la vista pública) */
export interface BillingInfo {
  mode: 'invoice' | 'ticket' | (string & {})
  rfc?: string
  name?: string
  regimen?: string
  zip?: string
  usoCfdi?: string
  email?: string
}

export const RFC_PATTERN = /^([A-ZÑ&]{3,4})\d{6}([A-Z\d]{3})$/

export const SAT_REGIMENES: { code: string; label: string }[] = [
  { code: '601', label: 'General de Ley Personas Morales' },
  { code: '603', label: 'Personas Morales con Fines no Lucrativos' },
  { code: '605', label: 'Sueldos y Salarios' },
  { code: '606', label: 'Arrendamiento' },
  { code: '612', label: 'Personas Físicas con Actividades Empresariales y Profesionales' },
  { code: '616', label: 'Sin obligaciones fiscales' },
  { code: '621', label: 'Incorporación Fiscal' },
  { code: '625', label: 'Plataformas Tecnológicas' },
  { code: '626', label: 'Régimen Simplificado de Confianza' },
]

export const SAT_USOS_CFDI: { code: string; label: string }[] = [
  { code: 'G01', label: 'Adquisición de mercancías' },
  { code: 'G03', label: 'Gastos en general' },
  { code: 'S01', label: 'Sin efectos fiscales' },
  { code: 'CP01', label: 'Pagos' },
]

export type OrderStatus =
  | 'pending'
  | 'approved'
  | 'authorized'
  | 'in_process'
  | 'in_mediation'
  | 'rejected'
  | 'cancelled'
  | 'refunded'
  | 'charged_back'
  | 'review'
  | (string & {})

export interface PublicOrder {
  id: string
  status: OrderStatus
  createdAt: string
  updatedAt?: string
  customerName: string
  breakdown: Breakdown | null
  /** Etiqueta de la forma de entrega */
  delivery?: string | null
  billing?: BillingInfo | null
  payment: {
    status: string
    method?: string
    type?: string
    installments?: number
    approvedAt?: string | null
    id?: number | string
  } | null
}

export interface AdminOrder {
  id: string
  status: OrderStatus
  createdAt: string
  updatedAt: string
  customer: CustomerData
  billing?: BillingInfo | null
  shippingRequest: ShippingRequest
  breakdown: Breakdown & { estimatedNet?: number; estimatedMpFee?: number }
  payment: null | {
    id: number | string
    status: string
    statusDetail?: string
    method?: string
    type?: string
    amount?: number
    installments?: number
    approvedAt?: string | null
  }
}

/* ── Transporte ────────────────────────────────────────────────────── */

export class StoreApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'StoreApiError'
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit & { token?: string; signal?: AbortSignal } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (init.body) headers['Content-Type'] = 'application/json'
  if (init.token) headers.Authorization = `Bearer ${init.token}`
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) } })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new StoreApiError('No pudimos conectar con la tienda. Revisa tu conexión e intenta de nuevo.', 0)
  }
  const body = (await res.json().catch(() => null)) as ({ ok?: boolean; message?: string } & T) | null
  if (!res.ok || !body || body.ok === false) {
    const fallback = res.status === 429 ? 'Demasiadas solicitudes. Espera un momento.' : 'Ocurrió un error inesperado. Intenta de nuevo.'
    throw new StoreApiError(body?.message || fallback, res.status)
  }
  return body
}

const json = (data: unknown) => JSON.stringify(data)

export const storeApi = {
  async getConfig(): Promise<PublicStoreConfig> {
    return (await request<{ config: PublicStoreConfig }>('/config')).config
  },
  async quote(items: CartItem[], shipping: ShippingRequest, signal?: AbortSignal): Promise<Breakdown> {
    return (await request<{ breakdown: Breakdown }>('/quote', { method: 'POST', body: json({ items, shipping }), signal })).breakdown
  },
  checkout(items: CartItem[], shipping: ShippingRequest, customer: CustomerData, billing: BillingRequest) {
    return request<{ orderId: string; key: string; initPoint: string }>('/checkout', {
      method: 'POST',
      body: json({ items, shipping, customer, billing }),
    })
  },
  async getOrder(id: string, key: string): Promise<PublicOrder> {
    return (await request<{ order: PublicOrder }>(`/orders/${encodeURIComponent(id)}?k=${encodeURIComponent(key)}`)).order
  },

  /* Panel */
  async login(password: string): Promise<string> {
    return (await request<{ token: string }>('/admin/login', { method: 'POST', body: json({ password }) })).token
  },
  getAdminConfig(token: string) {
    return request<{ config: AdminStoreConfig; mpConfigured: boolean; webhookSigned: boolean }>('/admin/config', { token })
  },
  async saveAdminConfig(token: string, config: AdminStoreConfig, updatedAt: string | null): Promise<AdminStoreConfig> {
    return (await request<{ config: AdminStoreConfig }>('/admin/config', { method: 'PUT', token, body: json({ config, updatedAt }) })).config
  },
  async getAdminOrders(token: string): Promise<AdminOrder[]> {
    return (await request<{ orders: AdminOrder[] }>('/admin/orders', { token })).orders
  },
}

/* ── Utilidades de presentación ────────────────────────────────────── */

const mxn2 = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const mxn0 = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0, maximumFractionDigits: 2 })

/** $1,234.50 (siempre con centavos: para desgloses y totales). */
export const money = (n: number) => mxn2.format(n)
/** $1,234 (sin centavos si son cero: para precios de catálogo). */
export const price = (n: number) => mxn0.format(n)

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: 'Pendiente de pago',
  approved: 'Pagado',
  authorized: 'Autorizado',
  in_process: 'En revisión por Mercado Pago',
  in_mediation: 'En disputa',
  rejected: 'Rechazado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
  charged_back: 'Contracargo',
  review: 'En revisión por DASTI',
}

export const SHIPPING_METHOD_LABEL: Record<ShippingMethod, string> = {
  pickup: 'Recoger',
  delivery: 'Domicilio',
  national: 'Nacional',
}
