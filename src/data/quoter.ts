import type { Component } from 'vue'
import { Globe, Code2, Zap, Bot, Mail, Monitor, Wrench, Wifi, Printer } from '@lucide/vue'

/**
 * Catálogo y reglas del cotizador DASTI.
 *
 * Aquí viven la estructura del catálogo (servicios, opciones, nombres, iconos,
 * colores) y los PRECIOS SUGERIDOS. Los precios en vivo, las mensualidades,
 * la nota de cada servicio y los descuentos por volumen se editan en
 * /admin/tienda → Cotizador (api/app/Services/Store/QuoterCatalog.php) y el
 * sitio los lee con useQuoterCatalog(). Si el servidor no responde, se usan
 * los valores de este archivo.
 *
 * Los `id` de servicios, opciones y mensualidades enlazan con el servidor:
 * no los cambies. Si agregas uno, agrégalo también en QuoterCatalog.php.
 * Los precios sugeridos deben coincidir en ambos archivos.
 *
 * Ajuste autorizado (8 dic 2026): suben equipos de cómputo por el alza de
 * memoria RAM y SSD, y los sistemas mesh (incluyen equipo). La mano de obra
 * (diagnóstico, mantenimiento, configuración) no cambia.
 */

export interface Tier { id: string; name: string; price: number; custom?: boolean; note?: string }
export interface MonthlyOption { id: string; name: string; price: number }

export interface ServiceDef {
  id: string; icon: Component; name: string; color: string; category: string
  tiers: Tier[]; hasQuantity?: boolean; note?: string
  mandatoryMonthly?: MonthlyOption[]
}

/** Escalón de descuento por volumen: desde `minQty` equipos, `percent` % de descuento. */
export interface VolumeDiscount { minQty: number; percent: number }

export const servicesDef: ServiceDef[] = [
  {
    id: 'web', icon: Globe, name: 'Desarrollo web', color: '#818CF8', category: 'Software y desarrollo',
    tiers: [
      { id: 'landing', name: 'Landing page profesional', price: 6000 },
      { id: 'corporativo', name: 'Sitio corporativo', price: 12000 },
      { id: 'corporativo-avanzado', name: 'Sitio corporativo avanzado', price: 18000 },
      { id: 'personalizado', name: 'Sitio con funciones personalizadas', price: 25000, note: 'Precio de referencia; puede variar según alcance y funcionalidades' },
    ],
  },
  {
    id: 'software', icon: Code2, name: 'Software a medida', color: '#3B82F6', category: 'Software y desarrollo',
    tiers: [
      { id: 'basico', name: 'Sistema interno básico', price: 25000 },
      { id: 'administrativo', name: 'Sistema administrativo con usuarios y reportes', price: 45000 },
      { id: 'modulos', name: 'Sistema por módulos', price: 80000, note: 'Precio de referencia; puede variar según módulos y alcance' },
      { id: 'empresarial', name: 'Proyecto empresarial por alcance', price: 0, custom: true },
    ],
  },
  {
    id: 'email', icon: Mail, name: 'Correos corporativos', color: '#F472B6', category: 'Correos corporativos',
    mandatoryMonthly: [
      { id: 'estandar', name: 'Administración mensual estándar', price: 7500 },
      { id: 'prioritaria', name: 'Administración mensual prioritaria', price: 9000 },
    ],
    tiers: [
      { id: 'implementacion', name: 'Implementación inicial (hasta 100 cuentas)', price: 20000, note: 'Incluye configuración técnica, cuentas por área, SPF/DKIM/DMARC y soporte de arranque' },
    ],
    note: 'La administración mensual es obligatoria e incluye soporte continuo, gestión de cuentas y renovaciones. Cuenta adicional: $70/mes. 10 GB adicionales: $150/mes.',
  },
  {
    id: 'network', icon: Wifi, name: 'Redes e infraestructura', color: '#60A5FA', category: 'Redes e infraestructura',
    tiers: [
      { id: 'diagnostico', name: 'Diagnóstico de red', price: 1500 },
      { id: 'configuracion', name: 'Configuración básica de red', price: 3500 },
      { id: 'mesh-basico', name: 'Sistema mesh básico (2 puntos de acceso)', price: 10500, note: 'Incluye instalación y configuración de roaming automático' },
      { id: 'mesh-oficina', name: 'Sistema mesh oficina (3 puntos de acceso)', price: 15800, note: 'Cobertura ampliada con roaming automático' },
      { id: 'mesh-empresarial', name: 'Sistema mesh empresarial (4+ puntos)', price: 24000, note: 'Red unificada con cobertura total y roaming automático' },
      { id: 'nodo-adicional', name: 'Nodo adicional instalado y configurado', price: 5000 },
      { id: 'proyecto', name: 'Proyecto de red por alcance', price: 0, custom: true },
    ],
    note: 'Los sistemas mesh permiten cubrir toda la empresa con una sola red WiFi inteligente y roaming automático.',
  },
  {
    id: 'equipment', icon: Monitor, name: 'Equipos de cómputo', color: '#FB923C', category: 'Equipos de cómputo',
    hasQuantity: true,
    tiers: [
      { id: 'actualizacion-basica', name: 'Actualización básica', price: 6500, note: 'Mejora de velocidad con SSD o RAM' },
      { id: 'actualizacion-avanzada', name: 'Actualización avanzada', price: 10500, note: 'Rendimiento, limpieza y configuración' },
      { id: 'administrativo', name: 'Equipo administrativo nuevo', price: 15500, note: 'Oficina, correo, documentos, sistemas básicos' },
      { id: 'multitarea', name: 'Equipo empresarial multitarea', price: 23000, note: 'Uso administrativo fuerte y multitarea' },
      { id: 'alto-rendimiento', name: 'Equipo de alto rendimiento', price: 32000, note: 'Mayor carga de trabajo y exigencia' },
    ],
    note: 'Descuento por volumen aplicado sobre integración y configuración. Precios sujetos a existencia: la memoria RAM y los SSD han subido mucho en 2026 y confirmamos el precio al cotizar.',
  },
  {
    id: 'printers', icon: Printer, name: 'Impresoras y periféricos', color: '#2DD4BF', category: 'Equipos y periféricos',
    tiers: [
      { id: 'suministro', name: 'Suministro multimarca (cotización)', price: 0, custom: true, note: 'Disponibilidad varía según marca, modelo y proveedor.' },
      { id: 'instalacion', name: 'Instalación y configuración básica', price: 350 },
      { id: 'red', name: 'Configuración en red', price: 500 },
      { id: 'diagnostico', name: 'Soporte o diagnóstico', price: 600 },
    ],
    note: 'Sujeto a existencia, marca, modelo y requerimientos del cliente.',
  },
  {
    id: 'support', icon: Wrench, name: 'Soporte técnico', color: '#A78BFA', category: 'Soporte técnico',
    tiers: [
      { id: 'diagnostico', name: 'Diagnóstico de equipo', price: 350 },
      { id: 'mantenimiento', name: 'Mantenimiento preventivo', price: 600 },
      { id: 'impresora', name: 'Configuración de impresora o escáner', price: 350 },
      { id: 'correo', name: 'Configuración de correo en equipo', price: 250 },
      { id: 'optimizacion', name: 'Optimización de sistema', price: 800 },
      { id: 'especializado', name: 'Soporte especializado', price: 1200 },
    ],
  },
  {
    id: 'automation', icon: Zap, name: 'Automatización e integración', color: '#34D399', category: 'Automatización e integración',
    tiers: [
      { id: 'basica', name: 'Automatización básica', price: 7500 },
      { id: 'reportes', name: 'Reportes automáticos', price: 15000 },
      { id: 'apis', name: 'Integración con APIs externas', price: 25000 },
      { id: 'sistemas', name: 'Integración entre sistemas internos', price: 35000 },
      { id: 'avanzada', name: 'Automatización avanzada por alcance', price: 0, custom: true },
    ],
  },
  {
    id: 'chatbot', icon: Bot, name: 'Chatbots y asistentes digitales', color: '#FBBF24', category: 'Automatización e integración',
    tiers: [
      { id: 'basico', name: 'Bot básico de respuestas frecuentes', price: 8000 },
      { id: 'comercial', name: 'Bot con flujo comercial y captación de datos', price: 15000 },
      { id: 'avanzado', name: 'Bot avanzado con integración a sistemas', price: 28000 },
      { id: 'empresarial', name: 'Bot empresarial a medida', price: 0, custom: true },
    ],
  },
]

/** Descuentos por volumen sugeridos para equipos de cómputo. */
export const DEFAULT_VOLUME_DISCOUNTS: VolumeDiscount[] = [
  { minQty: 1, percent: 0 },
  { minQty: 3, percent: 5 },
  { minQty: 6, percent: 8 },
  { minQty: 11, percent: 10 },
  { minQty: 21, percent: 15 },
]

/** Fracción de descuento (0.05 = 5 %) para `qty` equipos según la escala dada. */
export const discountForQty = (qty: number, scale: VolumeDiscount[] = DEFAULT_VOLUME_DISCOUNTS): number => {
  let pct = 0
  for (const step of [...scale].sort((a, b) => a.minQty - b.minQty)) {
    if (qty >= step.minQty) pct = step.percent
  }
  return pct / 100
}

/** Escala para mostrar: rango de equipos («3-5», «21+») y % de descuento. */
export const discountRanges = (scale: VolumeDiscount[] = DEFAULT_VOLUME_DISCOUNTS): { range: string; disc: number; minQty: number }[] => {
  const sorted = [...scale].sort((a, b) => a.minQty - b.minQty)
  return sorted.map((step, i) => {
    const next = sorted[i + 1]
    const to = next ? next.minQty - 1 : null
    const range = to === null ? `${step.minQty}+` : to === step.minQty ? `${step.minQty}` : `${step.minQty}-${to}`
    return { range, disc: step.percent, minQty: step.minQty }
  })
}

/** Descuento con la escala sugerida (sin precios en vivo). Preferir useQuoterCatalog(). */
export const getEquipmentDiscount = (qty: number): number => discountForQty(qty)

/** Escala visual con los descuentos sugeridos. Preferir useQuoterCatalog(). */
export const VOLUME_DISCOUNT_SCALE = discountRanges()
