/**
 * Réplica en cliente de server/store/pricing.js — SÓLO para el simulador del
 * panel (/admin/tienda). La tienda siempre muestra los importes que calcula
 * el servidor (POST /api/store/quote). Si cambias pricing.js, cambia esto.
 *
 *   total = (neto + fijo·(1+iva)) / (1 − pct·(1+iva))
 */
import type { MercadoPagoSettings } from '@/services/storeApi'

type FeeSettings = Pick<MercadoPagoSettings, 'percent' | 'fixed' | 'ivaPct'>

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100

/** Comisión que cobra Mercado Pago sobre un total cobrado (incluye IVA de la comisión). */
export function mpFeeOn(total: number, fee: FeeSettings): number {
  const ivaFactor = 1 + fee.ivaPct / 100
  return round2((total * (fee.percent / 100) + fee.fixed) * ivaFactor)
}

/** Total a cobrar para recibir `net` limpio después de la comisión. */
export function grossUp(net: number, fee: FeeSettings): number {
  const ivaFactor = 1 + fee.ivaPct / 100
  const pct = (fee.percent / 100) * ivaFactor
  const fixed = fee.fixed * ivaFactor
  return Math.ceil(((net + fixed) / (1 - pct)) * 100) / 100
}

export interface FeeSimulation {
  /** Importe de la venta (productos + envío): lo que paga el cliente, comisión ya incluida en el precio */
  amount: number
  /** Comisión que retiene Mercado Pago (con IVA) */
  mpFee: number
  /** Lo que DASTI recibe */
  dastiReceives: number
}

/** Si vendes en `amount`, Mercado Pago retiene ~mpFee y DASTI recibe ~dastiReceives. */
export function simulateFee(amount: number, mp: FeeSettings): FeeSimulation {
  const total = round2(Math.max(0, amount))
  const mpFee = total > 0 ? mpFeeOn(total, mp) : 0
  return { amount: total, mpFee, dastiReceives: round2(total - mpFee) }
}

/** Porcentaje efectivo (con IVA) de la comisión (sólo panel; nunca se muestra al público). */
export const effectivePercent = (mp: FeeSettings) => round2(mp.percent * (1 + mp.ivaPct / 100))

/** Distancia en línea recta (km) entre dos coordenadas — Haversine, igual que el servidor. */
export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Vista previa del rango que le toca a un punto (panel). */
export function previewTier(
  origin: { lat: number; lng: number },
  point: { lat: number; lng: number },
  roadFactor: number,
  tiers: { upToKm: number; cost: number; label: string }[],
) {
  const km = round2(haversineKm(origin, point) * roadFactor)
  const tier = [...tiers].sort((a, b) => a.upToKm - b.upToKm).find((t) => km <= t.upToKm) ?? null
  return { km, tier }
}
