<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { buildWhatsAppUrl, CONTACT_CONFIG } from '@/config/contact'
import { useGsap } from '@/composables/useGsap'
import '@/components/home/visuals/visuals.css'
import { useAmbient } from '@/components/home/visuals/useAmbient'
import AmbientField from '@/components/ui/AmbientField.vue'

/* La figura 3D (y su esquema estático) se carga aparte: no entra en el bundle inicial */
const ServicesOrbit3D = defineAsyncComponent(() => import('@/components/three/ServicesOrbit3D.vue'))

const whatsappUrl = buildWhatsAppUrl('Hola, me interesa recibir asesoría de DASTI para una solución en TI.')

/**
 * Cierre. Bloque oscuro de alto contraste: las líneas del fondo fluyen con
 * calma hacia las acciones (ambiente) y se desplazan un poco con el scroll.
 */
const root = ref<HTMLElement>()
const lines = ref<HTMLElement>()
const { el: ambientEl, paused } = useAmbient()

useGsap(root, ({ gsap }) => {
  if (!lines.value) return
  gsap.fromTo(
    lines.value,
    { y: 60 },
    { y: -30, ease: 'none', scrollTrigger: { trigger: root.value, start: 'top bottom', end: 'bottom top', scrub: 0.5 } },
  )
})

const paths = [
  'M-20 120 C 300 120, 520 340, 900 330 S 1300 300, 1480 300',
  'M-20 300 C 260 300, 600 360, 900 350 S 1300 330, 1480 340',
  'M-20 520 C 340 520, 560 380, 900 370 S 1300 390, 1480 380',
]
</script>

<template>
  <section ref="root" class="pb-6" aria-labelledby="cta-home-title">
    <div class="stage on-ink">
      <div ref="lines" class="pointer-events-none absolute inset-0" aria-hidden="true">
        <svg ref="ambientEl" class="vz w-full" style="height: 100%" :data-paused="paused" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice">
          <g fill="none" stroke-width="1.2">
            <path v-for="(d, i) in paths" :key="`b${i}`" :d="d" stroke="rgba(255,255,255,0.08)" />
            <path
              v-for="(d, i) in paths"
              :key="`f${i}`"
              :d="d"
              class="flow flow-slow"
              stroke="var(--c-signal)"
              stroke-opacity="0.45"
              :style="{ animationDelay: `${i * -0.9}s` }"
            />
          </g>
        </svg>
      </div>

      <AmbientField tones="signal,signal,coral,sun,leaf" :density="1.6" :strength="0.9" />

      <div class="shell section relative">
        <div class="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div class="lg:col-span-6">
            <h2 id="cta-home-title" v-reveal="'clip'" class="display-1 cta-title text-balance text-on-ink">
              ¿Qué necesita <span class="serif">tu empresa hoy?</span>
            </h2>
            <p v-reveal="{ variant: 'up', delay: 120 }" class="mt-7 max-w-xl text-[clamp(1.1rem,1.45vw,1.31rem)] leading-relaxed text-on-ink-2">
              Cuéntanos qué necesita tu operación y te orientamos con una solución en TI clara, funcional y escalable.
            </p>

            <div v-reveal="{ variant: 'up', delay: 180 }" class="mt-9 max-w-lg">
              <div class="grid gap-3">
                <RouterLink to="/cotizador" class="btn btn-accent btn-block min-h-14 text-base">
                  Cotizar solución
                  <span class="btn-orb"><ArrowUpRight :size="16" /></span>
                </RouterLink>
                <a :href="whatsappUrl" target="_blank" rel="noopener noreferrer" class="btn btn-wa btn-block min-h-14 text-base">
                  <span class="flex items-center gap-2.5"><WhatsAppIcon :size="17" /> Hablar por WhatsApp</span>
                  <span class="hidden text-sm font-medium opacity-80 min-[420px]:inline">{{ CONTACT_CONFIG.whatsappDisplay }}</span>
                </a>
                <RouterLink to="/contacto" class="btn btn-ghost-ink btn-block">
                  Formulario de contacto
                  <span class="btn-orb"><ArrowUpRight :size="16" /></span>
                </RouterLink>
              </div>
              <p class="mt-6 text-sm leading-relaxed text-on-ink-3">
                {{ CONTACT_CONFIG.businessHours }}<br />
                {{ CONTACT_CONFIG.location }}
              </p>
            </div>
          </div>

          <!-- Tu empresa al centro y las seis áreas conectadas (3D en escritorio, esquema en móvil) -->
          <div v-reveal="{ variant: 'fade', delay: 200 }" class="hidden md:block lg:col-span-6">
            <ServicesOrbit3D on-ink />
            <p class="mt-2 text-center text-[0.95rem] text-on-ink-3">Tu empresa al centro y un solo equipo para todo lo que conecta.</p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cta-title { font-size: clamp(2.7rem, 6.2vw, 5.6rem); }
</style>
