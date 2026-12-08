<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowUpRight, Send, MessageCircle, Mail, Phone, Clock, MapPin, Video, CalendarCheck, CreditCard } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { buildWhatsAppUrl, CONTACT_CONFIG } from '@/config/contact'
import { PAYMENT_PAGE_ROUTE, PAYMENT_SUMMARY } from '@/data/payments'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { useGsap } from '@/composables/useGsap'

/*
 * Contacto DASTI. La lógica del formulario (campos, honeypot, envío a
 * /api/contact, estados de carga/error) y de los modos de contacto se
 * conserva sin cambios; el rediseño sólo afecta la interfaz.
 */
const CONTACT_EMAIL = CONTACT_CONFIG.displayEmail
const CONTACT_PHONE = CONTACT_CONFIG.phoneDisplay
const BUSINESS_HOURS = CONTACT_CONFIG.businessHours

const services = [
  'Desarrollo web', 'Software a medida', 'Correos corporativos',
  'Redes y sistemas mesh', 'Soporte técnico', 'Equipos de cómputo',
  'Impresoras y periféricos', 'Automatización', 'Integración de sistemas',
  'Presencia digital / redes sociales', 'Proyecto grande o personalizado', 'Otro / No estoy seguro',
]

type ContactMode = 'whatsapp' | 'video' | 'presencial' | 'form'
const selectedMode = ref<ContactMode | null>('form')

const contactModes: Array<{ id: ContactMode; icon: any; title: string; sub: string; desc: string; color: string; action: () => void }> = [
  {
    id: 'whatsapp',
    icon: MessageCircle,
    title: 'WhatsApp',
    sub: 'Respuesta directa',
    desc: 'Escríbenos ahora. Respuesta rápida y personalizada para resolver tus dudas.',
    color: '#25D366',
    action: () => openWhatsApp(),
  },
  {
    id: 'video',
    icon: Video,
    title: 'Videollamada',
    sub: 'Agenda tu horario',
    desc: 'Coordina una videollamada por Zoom o Meet para revisar tu proyecto en detalle.',
    color: '#3B82F6',
    action: () => openWhatsApp(),
  },
  {
    id: 'presencial',
    icon: CalendarCheck,
    title: 'Presencial',
    sub: 'Morelos y zona',
    desc: 'Reunión física disponible en Morelos y zonas cercanas para proyectos complejos.',
    color: '#818CF8',
    action: () => openWhatsApp(),
  },
  {
    id: 'form',
    icon: Send,
    title: 'Formulario',
    sub: 'Mensaje detallado',
    desc: 'Envíanos un mensaje con los detalles de tu proyecto. Te contactaremos a la brevedad.',
    color: '#F472B6',
    action: () => null,
  },
]

const form = ref({ name: '', company: '', phone: '', email: '', service: '', message: '', website_url: '' })
const submitted = ref(false)
const sending = ref(false)
const sendError = ref('')

const handleSubmit = async () => {
  sending.value = true
  sendError.value = ''
  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form.value),
    })
    const data = await res.json()
    if (data.ok) {
      submitted.value = true
    } else {
      sendError.value = data.message || 'No se pudo enviar el mensaje.'
    }
  } catch {
    sendError.value = 'Error de conexión. Intenta de nuevo o contáctanos por WhatsApp.'
  } finally {
    sending.value = false
  }
}

const resetForm = () => {
  form.value = { name: '', company: '', phone: '', email: '', service: '', message: '', website_url: '' }
  submitted.value = false
  sendError.value = ''
}

const openWhatsApp = () => {
  const lines = ['Hola, me interesa conocer más sobre los servicios de DASTI.']
  if (form.value.name) lines.push(`Nombre: ${form.value.name}`)
  if (form.value.company) lines.push(`Empresa: ${form.value.company}`)
  if (form.value.service) lines.push(`Servicio de interés: ${form.value.service}`)
  if (form.value.message) lines.push(`Mensaje: ${form.value.message}`)
  window.open(buildWhatsAppUrl(lines.join('\n')), '_blank', 'noopener,noreferrer')
}

const selectMode = (mode: ContactMode) => {
  if (mode !== 'form') {
    const m = contactModes.find(c => c.id === mode)
    if (m?.action) m.action()
  }
  selectedMode.value = mode
}

const activeMode = () => contactModes.find(m => m.id === selectedMode.value)

/* ── Sólo interfaz: validación en línea y foco (no cambia el envío ni el payload) ── */
type FieldKey = 'name' | 'email' | 'message'
const touched = ref<Record<FieldKey, boolean>>({ name: false, email: false, message: false })
const attempted = ref(false)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const fieldErrors = computed<Record<FieldKey, string>>(() => ({
  name: form.value.name.trim() ? '' : 'Escribe tu nombre para saber cómo dirigirnos a ti.',
  email: !form.value.email.trim()
    ? 'Necesitamos tu correo para responderte.'
    : EMAIL_RE.test(form.value.email.trim())
      ? ''
      : 'Revisa el correo: debe verse como nombre@empresa.com.',
  message: form.value.message.trim() ? '' : 'Cuéntanos brevemente qué necesitas.',
}))
const showError = (k: FieldKey) => (touched.value[k] || attempted.value) && !!fieldErrors.value[k]
const markTouched = (k: FieldKey) => {
  touched.value[k] = true
}

const onSubmit = () => {
  attempted.value = true
  const order: FieldKey[] = ['name', 'email', 'message']
  const firstInvalid = order.find((k) => fieldErrors.value[k])
  if (firstInvalid) {
    document.getElementById(`cf-${firstInvalid}`)?.focus()
    return
  }
  handleSubmit()
}

const onReset = () => {
  resetForm()
  attempted.value = false
  touched.value = { name: false, email: false, message: false }
  nextTick(() => document.getElementById('cf-name')?.focus())
}

/* Al confirmar el servidor, el foco pasa al mensaje de éxito; ante un error, al aviso. */
const successHeading = ref<HTMLElement>()
const errorBox = ref<HTMLElement>()
watch(submitted, (v) => {
  if (v) nextTick(() => successHeading.value?.focus())
})
watch(sendError, (v) => {
  if (v) nextTick(() => errorBox.value?.focus())
})

/*
 * Sólo movimiento (no toca el formulario): la foto del encabezado se abre
 * como una ventana y los datos de contacto se dibujan con una línea al entrar.
 * Sin JS o con movimiento reducido: todo visible y quieto.
 */
const root = ref<HTMLElement>()
useGsap(root, ({ gsap, isDesktop }) => {
  const q = gsap.utils.selector(root.value!)
  const photo = q('[data-hero-photo]')[0]
  if (photo) {
    // Celular / tableta: la misma ventana, con menos recorrido
    gsap.fromTo(
      photo,
      { clipPath: isDesktop ? 'inset(14% 18% 14% 18% round 6px)' : 'inset(10% 8% 10% 8% round 6px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 6px)', duration: 1.4, ease: 'expo.out', delay: 0.25 },
    )
    gsap.to(photo, {
      yPercent: isDesktop ? -8 : -4,
      ease: 'none',
      scrollTrigger: { trigger: photo, start: 'top 60%', end: 'bottom top', scrub: 0.6 },
    })
  }
  gsap.fromTo(
    q('[data-mode-rule]'),
    { scaleX: 0 },
    { scaleX: 1, duration: 1.1, ease: 'power3.inOut', stagger: 0.08, delay: 0.4 },
  )
})

</script>

<template>
  <section id="contacto" ref="root" class="pb-24 pt-[96px]" aria-labelledby="contact-title">
    <!-- ─── Encabezado con foto en su propia columna ─── -->
    <div class="shell pb-12 pt-10 sm:pt-16 lg:pb-20">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-10">
        <div class="lg:col-span-7">
          <h1 id="contact-title" class="display-1 text-fg">
            <span class="line-mask"><span style="--d: 120ms">Hablemos de</span></span>
            <span class="line-mask"><span style="--d: 200ms">tu solución</span></span>
            <span class="line-mask"><span style="--d: 280ms">en TI.</span></span>
          </h1>
          <div class="animate-rise mt-7 max-w-xl" style="--d: 360ms">
            <p class="lead">
              Elige cómo prefieres comunicarte. Escuchamos lo que necesitas y te orientamos sin compromiso.
            </p>
            <dl class="c-facts mt-7 grid grid-cols-1 gap-x-6 gap-y-3 pt-5 text-sm sm:grid-cols-2">
              <div>
                <dt class="text-fg-3">Horario</dt>
                <dd class="mt-0.5 font-medium text-fg">{{ BUSINESS_HOURS }}</dd>
              </div>
              <div>
                <dt class="text-fg-3">Teléfono y WhatsApp</dt>
                <dd class="mt-0.5 font-medium text-fg">
                  <a :href="`tel:${CONTACT_PHONE.replace(/\s/g, '')}`" class="link-u">{{ CONTACT_PHONE }}</a>
                </dd>
              </div>
            </dl>
          </div>
        </div>
        <div class="lg:col-span-5" data-no-parallax>
          <div data-hero-photo class="c-hero-photo">
            <SitePhoto photo="planeacionManos" ratio="4/3" :eager="true" sizes="(min-width: 1024px) 38vw, 100vw" />
          </div>
        </div>
      </div>
    </div>

    <!-- ─── Modalidades ─── -->
    <div class="shell">
      <p id="contact-modes-label" class="mb-4 text-sm font-medium text-fg-2">¿Cómo quieres contactarnos?</p>
      <div class="relative grid grid-cols-2 gap-x-4 sm:gap-x-6 lg:grid-cols-4" role="group" aria-labelledby="contact-modes-label">
        <button
          v-for="mode in contactModes"
          :key="mode.id"
          type="button"
          class="c-mode group relative flex min-h-[112px] flex-col items-start justify-between gap-5 py-5 text-left"
          :class="{ 'is-on': selectedMode === mode.id }"
          :aria-label="`Contactar por ${mode.title}${mode.id !== 'form' ? ' (abre WhatsApp)' : ''}`"
          :aria-pressed="selectedMode === mode.id"
          @click="selectMode(mode.id)"
        >
          <span data-mode-rule class="c-mode-rule" aria-hidden="true" />
          <span class="flex w-full items-center justify-between">
            <component :is="mode.icon" :size="19" class="c-mode-icon" aria-hidden="true" />
            <ArrowUpRight
              v-if="mode.id !== 'form'"
              :size="15"
              class="text-fg-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
          <span>
            <span class="block font-display text-[clamp(1.15rem,1rem+0.7vw,1.6rem)] font-semibold tracking-tight text-fg">{{ mode.title }}</span>
            <span class="mt-0.5 block text-xs text-fg-3">{{ mode.sub }}</span>
          </span>
        </button>
      </div>
    </div>

    <!-- ─── Detalle / formulario ─── -->
    <div class="shell mt-8">
      <Transition
        mode="out-in"
        enter-active-class="transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        enter-from-class="opacity-0 translate-y-3"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="opacity-0"
      >
        <!-- Modalidades que abren WhatsApp -->
        <div
          v-if="selectedMode && selectedMode !== 'form'"
          :key="selectedMode"
          class="grid gap-6 border-y border-line-2 py-10 md:grid-cols-[1fr_auto] md:items-center"
        >
          <div>
            <h2 class="display-3 text-fg">{{ activeMode()?.title }}</h2>
            <p class="mt-3 max-w-xl text-[1.04rem] leading-relaxed text-fg-2">{{ activeMode()?.desc }}</p>
            <p class="mt-3 text-sm text-fg-3">Se abre WhatsApp en una pestaña nueva. Si no se abrió, usa el botón.</p>
          </div>
          <div class="flex flex-wrap gap-2.5">
            <button type="button" class="btn btn-wa" @click="activeMode()?.action()">
              Contactar por {{ activeMode()?.title }}
              <span class="btn-orb"><WhatsAppIcon :size="16" /></span>
            </button>
            <button type="button" class="btn btn-line btn-plain" @click="selectMode('form')">Prefiero el formulario</button>
          </div>
        </div>

        <!-- Formulario -->
        <div v-else-if="selectedMode === 'form'" key="form" class="grid gap-14 lg:grid-cols-12 lg:gap-10">
          <!-- Formulario -->
          <div class="border-t border-line-2 pt-8 sm:pt-10 lg:col-span-7 lg:order-1">
            <!-- Éxito: sólo tras la confirmación del servidor -->
            <div v-if="submitted" class="py-8" role="status">
              <span class="grid h-12 w-12 place-items-center rounded-[12px] bg-accent-soft text-accent" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
                  <path class="c-check" d="M5 14L11 20L23 8" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </span>
              <h2 ref="successHeading" tabindex="-1" class="display-3 mt-6 text-fg outline-none">Mensaje enviado</h2>
              <p class="mt-3 max-w-md text-[1.03rem] leading-relaxed text-fg-2">
                Gracias por contactarnos. Recibimos tu mensaje y te responderemos
                <template v-if="form.email"> en <strong class="font-medium text-fg">{{ form.email }}</strong></template>
                dentro de nuestro horario: {{ BUSINESS_HOURS }}.
              </p>
              <div class="mt-8 flex flex-wrap gap-2.5">
                <button type="button" class="btn btn-line btn-plain" @click="onReset">Enviar otro mensaje</button>
                <button type="button" class="btn btn-wa" @click="openWhatsApp">
                  Escribir por WhatsApp
                  <span class="btn-orb"><WhatsAppIcon :size="16" /></span>
                </button>
              </div>
            </div>

            <form v-else novalidate class="space-y-5" :aria-busy="sending" @submit.prevent="onSubmit">
              <!-- Honeypot: oculto para personas; si un bot lo llena, el servidor lo rechaza -->
              <input
                v-model="form.website_url"
                type="text"
                name="website_url"
                tabindex="-1"
                autocomplete="off"
                style="position:absolute;left:-9999px;opacity:0;height:0;width:0;"
                aria-hidden="true"
              />

              <div>
                <h2 class="display-3 text-fg">Envíanos un mensaje</h2>
                <p class="mt-1 text-sm text-fg-3">Los campos marcados con * son obligatorios.</p>
              </div>

              <fieldset :disabled="sending" class="m-0 min-w-0 space-y-5 border-0 p-0">
                <legend class="sr-only">Datos de contacto</legend>
                <div class="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label for="cf-name" class="field-label">Nombre *</label>
                    <input
                      id="cf-name"
                      v-model="form.name"
                      type="text"
                      required
                      autocomplete="name"
                      placeholder="Tu nombre"
                      class="field"
                      :class="showError('name') ? 'is-invalid' : ''"
                      :aria-invalid="showError('name') || undefined"
                      :aria-describedby="showError('name') ? 'cf-name-err' : undefined"
                      @blur="markTouched('name')"
                    />
                    <p v-if="showError('name')" id="cf-name-err" class="c-err text-red-700 dark:text-red-300">{{ fieldErrors.name }}</p>
                  </div>
                  <div>
                    <label for="cf-company" class="field-label">Empresa</label>
                    <input id="cf-company" v-model="form.company" type="text" autocomplete="organization" placeholder="Nombre de tu empresa" class="field" />
                  </div>
                </div>

                <div class="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label for="cf-phone" class="field-label">Teléfono</label>
                    <input id="cf-phone" v-model="form.phone" type="tel" autocomplete="tel" placeholder="+52 (XXX) XXX XXXX" class="field" />
                  </div>
                  <div>
                    <label for="cf-email" class="field-label">Correo *</label>
                    <input
                      id="cf-email"
                      v-model="form.email"
                      type="email"
                      required
                      autocomplete="email"
                      inputmode="email"
                      placeholder="tu@empresa.com"
                      class="field"
                      :class="showError('email') ? 'is-invalid' : ''"
                      :aria-invalid="showError('email') || undefined"
                      :aria-describedby="showError('email') ? 'cf-email-err' : undefined"
                      @blur="markTouched('email')"
                    />
                    <p v-if="showError('email')" id="cf-email-err" class="c-err text-red-700 dark:text-red-300">{{ fieldErrors.email }}</p>
                  </div>
                </div>

                <div>
                  <label for="cf-service" class="field-label">Servicio de interés</label>
                  <select id="cf-service" v-model="form.service" class="field cursor-pointer">
                    <option value="" disabled>Selecciona un servicio</option>
                    <option v-for="svc in services" :key="svc" :value="svc">{{ svc }}</option>
                  </select>
                </div>

                <div>
                  <label for="cf-message" class="field-label">Mensaje *</label>
                  <textarea
                    id="cf-message"
                    v-model="form.message"
                    required
                    rows="5"
                    placeholder="Cuéntanos brevemente qué necesita tu empresa..."
                    class="field resize-y"
                    :class="showError('message') ? 'is-invalid' : ''"
                    :aria-invalid="showError('message') || undefined"
                    :aria-describedby="showError('message') ? 'cf-message-err' : undefined"
                    @blur="markTouched('message')"
                  />
                  <p v-if="showError('message')" id="cf-message-err" class="c-err text-red-700 dark:text-red-300">{{ fieldErrors.message }}</p>
                </div>
              </fieldset>

              <!-- Error del servidor o de conexión -->
              <div
                v-if="sendError"
                ref="errorBox"
                tabindex="-1"
                class="flex items-start gap-2.5 rounded-[10px] border border-red-500/30 bg-red-500/[0.06] p-3.5 text-sm text-red-700 outline-none dark:text-red-300"
                role="alert"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" class="mt-0.5 shrink-0" aria-hidden="true">
                  <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 5zm0 7.5a.875.875 0 1 1 0-1.75.875.875 0 0 1 0 1.75z" />
                </svg>
                <span>
                  {{ sendError }}
                  <span class="mt-1 block text-fg-2">Tus datos siguen en el formulario; puedes intentar de nuevo.</span>
                </span>
              </div>

              <div class="flex flex-col gap-2.5 pt-1 sm:flex-row">
                <button type="submit" :disabled="sending" class="btn btn-black btn-block sm:flex-1">
                  <span v-if="sending" class="flex items-center gap-2">
                    <svg class="animate-spin" width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" stroke-dasharray="32" stroke-dashoffset="12" />
                    </svg>
                    Enviando…
                  </span>
                  <span v-else>Enviar mensaje</span>
                  <span class="btn-orb"><Send :size="15" /></span>
                </button>
                <button type="button" class="btn btn-wa btn-block sm:w-auto" @click="openWhatsApp">
                  WhatsApp
                  <span class="btn-orb"><WhatsAppIcon :size="15" /></span>
                </button>
              </div>
              <p class="sr-only" aria-live="polite">{{ sending ? 'Enviando mensaje…' : '' }}</p>

              <p class="text-xs text-fg-3">
                También puedes escribirnos directamente por WhatsApp si prefieres atención inmediata.
              </p>
            </form>
          </div>

          <!-- Información de contacto -->
          <aside class="c-aside flex flex-col border-t border-line-2 pt-8 sm:pt-10 lg:order-2 lg:col-span-4 lg:col-start-9" aria-label="Datos de contacto de DASTI">
            <p class="font-display text-[2rem] font-semibold leading-none tracking-[-0.04em]">DASTI</p>
            <p class="mt-2 text-sm text-fg-2">Desarrollo de Aplicación y Soluciones en Tecnologías de la Información.</p>

            <ul class="mt-8 divide-y divide-line border-y border-line">
              <li>
                <a :href="`mailto:${CONTACT_EMAIL}`" class="group flex min-h-[56px] items-center gap-4 py-3">
                  <Mail :size="17" class="shrink-0 text-fg-3" aria-hidden="true" />
                  <span class="min-w-0">
                    <span class="block text-xs text-fg-3">Correo</span>
                    <span class="link-u block break-all text-sm text-fg">{{ CONTACT_EMAIL }}</span>
                  </span>
                </a>
              </li>
              <li>
                <a :href="`tel:${CONTACT_PHONE.replace(/\s/g, '')}`" class="flex min-h-[56px] items-center gap-4 py-3">
                  <Phone :size="17" class="shrink-0 text-fg-3" aria-hidden="true" />
                  <span>
                    <span class="block text-xs text-fg-3">Teléfono</span>
                    <span class="link-u block text-sm text-fg">{{ CONTACT_PHONE }}</span>
                  </span>
                </a>
              </li>
              <li class="flex min-h-[56px] items-center gap-4 py-3">
                <Clock :size="17" class="shrink-0 text-fg-3" aria-hidden="true" />
                <span>
                  <span class="block text-xs text-fg-3">Horario</span>
                  <span class="block text-sm text-fg">{{ BUSINESS_HOURS }}</span>
                </span>
              </li>
              <li class="flex min-h-[56px] items-center gap-4 py-3">
                <MapPin :size="17" class="shrink-0 text-fg-3" aria-hidden="true" />
                <span>
                  <span class="block text-xs text-fg-3">Ubicación</span>
                  <span class="block text-sm text-fg">{{ CONTACT_CONFIG.location }}</span>
                </span>
              </li>
              <li>
                <RouterLink :to="PAYMENT_PAGE_ROUTE" class="flex min-h-[56px] items-center gap-4 py-3">
                  <CreditCard :size="17" class="shrink-0 text-fg-3" aria-hidden="true" />
                  <span class="min-w-0">
                    <span class="block text-xs text-fg-3">Métodos de pago</span>
                    <span class="link-u block text-sm text-fg">{{ PAYMENT_SUMMARY }}</span>
                  </span>
                </RouterLink>
              </li>
            </ul>

            <div class="mt-auto pt-8">
              <div class="mb-6"><SitePhoto photo="videollamada" ratio="16/10" sizes="(min-width: 1024px) 34vw, 100vw" /></div>
              <p class="text-sm leading-relaxed text-fg-2">
                ¿Proyecto grande o complejo? Podemos coordinar una videollamada o junta presencial para revisar
                necesidades, alcance y tiempos.
              </p>
              <button type="button" class="btn btn-line btn-sm mt-5 min-h-[44px]" @click="openWhatsApp">
                Coordinar por WhatsApp
                <span class="btn-orb"><WhatsAppIcon :size="14" /></span>
              </button>
            </div>
          </aside>
        </div>
      </Transition>
    </div>
  </section>
</template>

<style scoped>
/* Fotos con radio pequeño */
#contacto :deep(.site-photo.is-rounded .site-photo__frame) { border-radius: 6px; }
.c-hero-photo { will-change: clip-path; }
.c-facts { border-top: 1px solid var(--c-line-2); }

/* Modalidades: sin cajas; una línea arriba de cada una. La activa se marca en negro. */
.c-mode {
  color: var(--c-fg-2);
  transition: color 0.3s var(--ease-out);
}
.c-mode-rule {
  position: absolute;
  inset: 0 0 auto 0;
  height: 1px;
  background: var(--c-line-2);
  transform-origin: left center;
}
.c-mode::after {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 2px;
  background: var(--c-fg);
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 0.5s var(--ease-out);
}
.c-mode:hover::after { transform: scaleX(0.25); }
.c-mode.is-on::after { transform: scaleX(1); }
.c-mode-icon { color: var(--c-fg-3); transition: color 0.3s var(--ease-out); }
.c-mode.is-on .c-mode-icon, .c-mode:hover .c-mode-icon { color: var(--c-accent); }
.c-mode:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 4px; border-radius: 4px; }

@media (min-width: 1024px) {
  .c-aside { border-top: 0; padding-top: 0; border-left: 1px solid var(--c-line-2); padding-left: 40px; }
}
.field.is-invalid { border-color: rgb(220 38 38 / 0.7); }
.field.is-invalid:focus { box-shadow: 0 0 0 4px rgb(220 38 38 / 0.12); }
.c-err { margin-top: 0.4rem; font-size: 0.86rem; line-height: 1.35; }
fieldset:disabled .field { opacity: 0.7; }
.c-check { stroke-dasharray: 30; stroke-dashoffset: 0; animation: c-draw 0.6s var(--ease-out) both 0.1s; }
@keyframes c-draw { from { stroke-dashoffset: 30; } }
@media (prefers-reduced-motion: reduce) {
  .c-mode::after, .c-mode, .c-mode-icon { transition: none; }
}
</style>
