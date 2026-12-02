import type { Component } from 'vue'
import { Globe, Laptop, LayoutDashboard, Mail, Wifi, Workflow } from '@lucide/vue'
import type { Tone } from '@/components/home/tones'

/**
 * Sistemas que DASTI conecta, usados por el diagrama del hero.
 * Las descripciones resumen el catálogo real de src/data/services.ts y cada
 * nodo enlaza a su categoría en /servicios (#cat-XX).
 */
export interface HeroSystem {
  id: string
  label: string
  desc: string
  to: string
  icon: Component
  /** Color del área de servicio (DESIGN.md §3) */
  tone: Tone
  /** Coordenadas del nodo en el sistema del diagrama (viewBox 640 × 560) */
  x: number
  y: number
  /** Trazo desde el nodo hasta "Tu empresa" (mismo sistema de coordenadas) */
  path: string
}

const W = 640
const mirror = (d: string) =>
  // Refleja horizontalmente un trazo compuesto sólo por M/H/V/Q con coordenadas absolutas.
  d.replace(/([MHQ])\s*([\d.\s]+)/g, (_, cmd: string, nums: string) => {
    const n = nums.trim().split(/\s+/).map(Number)
    if (cmd === 'H') return `H ${W - n[0]} `
    const out: number[] = []
    for (let i = 0; i < n.length; i += 2) out.push(W - n[i], n[i + 1])
    return `${cmd} ${out.join(' ')} `
  }).trim()

const LEFT_TOP = 'M 92 104 H 172 Q 186 104 186 118 V 246 Q 186 260 200 260 H 320'
const LEFT_MID = 'M 92 280 H 320'
const LEFT_BOT = 'M 92 456 H 172 Q 186 456 186 442 V 314 Q 186 300 200 300 H 320'

export const heroSystems: HeroSystem[] = [
  {
    id: 'software',
    tone: 'sky',
    label: 'Sistemas a la medida',
    desc: 'Programas hechos para tu forma de trabajar: clientes, inventarios y reportes.',
    to: '/servicios#cat-01',
    icon: LayoutDashboard,
    x: 92,
    y: 104,
    path: LEFT_TOP,
  },
  {
    id: 'web',
    tone: 'sky',
    label: 'Tu página web',
    desc: 'Una página clara y rápida para que te encuentren y te escriban.',
    to: '/servicios#cat-01',
    icon: Globe,
    x: 92,
    y: 280,
    path: LEFT_MID,
  },
  {
    id: 'correo',
    tone: 'coral',
    label: 'Correo con tu dominio',
    desc: 'Cuentas como nombre@tuempresa.com, seguras y bien administradas.',
    to: '/servicios#cat-02',
    icon: Mail,
    x: 92,
    y: 456,
    path: LEFT_BOT,
  },
  {
    id: 'redes',
    tone: 'leaf',
    label: 'Internet y WiFi en toda la oficina',
    desc: 'Señal estable en cada área, sin cortes al moverte de un lugar a otro.',
    to: '/servicios#cat-03',
    icon: Wifi,
    x: W - 92,
    y: 104,
    path: mirror(LEFT_TOP),
  },
  {
    id: 'equipos',
    tone: 'wood',
    label: 'Computadoras y soporte',
    desc: 'Equipos listos para trabajar y alguien que responde cuando algo falla.',
    to: '/servicios#cat-04',
    icon: Laptop,
    x: W - 92,
    y: 280,
    path: mirror(LEFT_MID),
  },
  {
    id: 'automatizacion',
    tone: 'sun',
    label: 'Procesos que se hacen solos',
    desc: 'Menos captura a mano: tus sistemas se pasan la información entre sí.',
    to: '/servicios#cat-05',
    icon: Workflow,
    x: W - 92,
    y: 456,
    path: mirror(LEFT_BOT),
  },
]
