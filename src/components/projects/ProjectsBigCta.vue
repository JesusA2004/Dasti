<script setup lang="ts">
import { ArrowUpRight, MessageCircle, Users, Video } from '@lucide/vue'
import { buildWhatsAppUrl } from '@/config/contact'

/**
 * Cierre de /proyectos: proyectos de mayor alcance. Mismo contenido que
 * LargeProjectsCTA, pero en el estilo de las páginas de DASTI (blanco, negro,
 * líneas finas; el azul sólo como detalle).
 */
const openWhatsApp = (type: string) => {
  const msg = `Hola, me interesa coordinar una ${type} con DASTI para revisar un proyecto.`
  window.open(buildWhatsAppUrl(msg), '_blank', 'noopener,noreferrer')
}

const options = [
  { icon: Video, title: 'Videollamada', desc: 'Revisamos alcance, requerimientos y tiempos de forma remota.', action: 'videollamada' },
  { icon: Users, title: 'Junta presencial', desc: 'Coordinamos una reunión presencial para proyectos complejos.', action: 'junta presencial' },
  { icon: MessageCircle, title: 'WhatsApp', desc: 'Cuéntanos el proyecto y te orientamos sobre el siguiente paso.', action: 'consulta' },
]
</script>

<template>
  <section class="bc" aria-labelledby="large-projects-title">
    <div class="shell">
      <div class="bc-grid">
        <div>
          <h2 id="large-projects-title" v-reveal="'clip'" class="bc-title">¿Tu proyecto requiere una solución más completa?</h2>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="bc-lead">
            Para proyectos grandes, integraciones especiales, infraestructura de red, sistemas a medida o implementaciones por
            etapas, DASTI puede coordinar una videollamada o junta presencial para revisar necesidades, alcance, tiempos y
            requerimientos técnicos.
          </p>
          <p v-reveal="{ variant: 'up', delay: 140 }" class="mt-4 text-[0.92rem] text-fg-3">
            La modalidad presencial dependerá de ubicación, disponibilidad y alcance del proyecto.
          </p>
          <div v-reveal="{ variant: 'up', delay: 180 }" class="mt-9 flex flex-wrap gap-3">
            <RouterLink to="/contacto" class="btn btn-black">
              Hablar con DASTI
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
            <RouterLink to="/cotizador" class="btn btn-line">
              Estimar inversión
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>

        <ul class="bc-list">
          <li v-for="(o, i) in options" :key="o.title" v-reveal="{ variant: 'up', delay: i * 90 }">
            <button type="button" class="bc-opt group" :aria-label="`Coordinar ${o.action} por WhatsApp`" @click="openWhatsApp(o.action)">
              <component :is="o.icon" :size="20" class="bc-icon" aria-hidden="true" />
              <span>
                <span class="block text-[1.12rem] font-semibold tracking-[-0.015em] text-fg">{{ o.title }}</span>
                <span class="mt-1 block text-[0.95rem] text-fg-2">{{ o.desc }}</span>
              </span>
              <ArrowUpRight :size="20" class="bc-arrow" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.bc { padding-block: clamp(64px, 9vw, 128px); }
.bc-grid { display: grid; gap: 48px; padding-top: clamp(28px, 4vw, 48px); border-top: 1px solid var(--c-fg); }
@media (min-width: 1024px) { .bc-grid { grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr); gap: clamp(48px, 6vw, 112px); align-items: end; } }
.bc-title {
  max-width: 16ch;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.2rem, 1rem + 3.4vw, 4.4rem);
  line-height: 1;
  letter-spacing: -0.05em;
  color: var(--c-fg);
  text-wrap: balance;
}
.bc-lead { margin-top: 24px; max-width: 52ch; font-size: 1.06rem; line-height: 1.6; color: var(--c-fg-2); }
.bc-list { border-top: 1px solid var(--c-line-2); }
.bc-list li { border-bottom: 1px solid var(--c-line-2); }
.bc-opt {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 20px;
  width: 100%;
  min-height: 88px;
  padding-block: 18px;
  text-align: left;
  transition: padding 0.35s var(--ease-out);
}
.bc-opt:hover { padding-inline: 10px; }
.bc-opt:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.bc-icon { color: var(--c-fg); }
.bc-arrow { color: var(--c-fg-3); transition: transform 0.3s var(--ease-out), color 0.25s ease; }
.bc-opt:hover .bc-arrow { color: var(--c-accent); transform: translate(2px, -2px); }
@media (prefers-reduced-motion: reduce) { .bc-opt, .bc-arrow { transition: none; } }
</style>
