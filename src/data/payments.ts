import { buildWhatsAppUrl } from '@/config/contact'

/**
 * MÉTODOS DE PAGO · DASTI
 * ------------------------------------------------------------------
 * Mensaje público (cliente, dic 2026):
 *  - Compra en línea: tarjeta de crédito o débito en la tienda (/tienda).
 *  - Terminal (tarjeta) si estás en Morelos.
 *  - Transferencia bancaria a todo México.
 *  - Efectivo en Morelos.
 *  - Factura (CFDI) disponible o ticket de compra.
 *
 * No nombrar públicamente al procesador de pagos de la tienda.
 * Aplica a productos y servicios propios de DASTI; no a Nexora ni a otros
 * aliados independientes (no mostrar esta información en sus páginas).
 * No agregar bancos, cuentas, CLABE, enlaces de cobro, MSI, comisiones
 * fijas ni descuentos sin confirmación oficial.
 */

export type PaymentMethodId = 'en-linea' | 'terminal' | 'transferencia' | 'efectivo'

export interface PaymentMethod {
  id: PaymentMethodId
  title: string
  /** Dónde aplica, en pocas palabras */
  where: string
  description: string
  /** Enlace opcional (p. ej. la tienda) */
  to?: string
}

export const PAYMENT_PAGE_ROUTE = '/metodos-de-pago'
export const STORE_ROUTE = '/tienda'

export const paymentMethods: PaymentMethod[] = [
  {
    id: 'en-linea',
    title: 'Compra en línea',
    where: 'Desde cualquier lugar',
    description: 'Paga con tarjeta de crédito o débito directamente en nuestra tienda en línea.',
    to: STORE_ROUTE,
  },
  {
    id: 'terminal',
    title: 'Terminal con tarjeta',
    where: 'Si estás en Morelos',
    description: 'Paga en persona con tarjeta de crédito o débito en nuestra terminal.',
  },
  {
    id: 'transferencia',
    title: 'Transferencia bancaria',
    where: 'A todo México',
    description: 'Te compartimos los datos bancarios al confirmar tu pedido o contratación.',
  },
  {
    id: 'efectivo',
    title: 'Efectivo',
    where: 'En Morelos',
    description: 'Paga en persona en efectivo, previa coordinación con nosotros.',
  },
]

/** Compra en línea: cómo funciona el pago con tarjeta en la tienda. */
export const storePayment = {
  title: 'Compra en línea',
  steps: [
    { title: 'Revisa tu total', desc: 'Antes de pagar ves el precio final (IVA incluido), el envío y el total. Sin cargos extra.' },
    { title: 'Paga con tu tarjeta', desc: 'Crédito o débito, en una página de pago segura. Nosotros no vemos ni guardamos los datos de tu tarjeta.' },
    { title: 'Te confirmamos', desc: 'Cuando se aprueba el pago, te escribimos por WhatsApp para acordar la entrega o la recolección.' },
  ],
  feeNote: 'Los precios publicados son finales: incluyen IVA y no tienen cargos extra por pagar con tarjeta. Puedes pedir factura (CFDI) o recibir tu ticket de compra.',
}

/** Etiquetas cortas para menciones discretas (NFC, cotizador, contacto). */
export const paymentShortLabels = ['En línea', 'Terminal', 'Transferencia', 'Efectivo'] as const

export const PAYMENT_SUMMARY = 'Compra en línea con tarjeta, terminal y efectivo en Morelos, transferencia a todo México.'

export const PAYMENT_NOTE =
  'Para servicios y cotizaciones a la medida, acordamos contigo la forma de pago al confirmar la contratación.'

export const PAYMENT_SCOPE_NOTE =
  'Estos métodos aplican a los productos y servicios propios de DASTI. Los aliados independientes manejan sus propias condiciones.'

export const INVOICE_NOTE = 'Solicita factura (CFDI) al comprar o te damos tu ticket de compra.'

export const paymentWhatsAppUrl = buildWhatsAppUrl('Hola, me gustaría conocer las opciones de pago disponibles en DASTI.')
