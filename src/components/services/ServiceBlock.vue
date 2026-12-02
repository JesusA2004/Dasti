<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { ArrowUpRight, Check, MessageCircle, Plus } from '@lucide/vue'
import type { ServiceItem } from '@/data/services'
import type { PhotoKey } from '@/data/photos'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { buildWhatsAppUrl } from '@/config/contact'

/**
 * Un servicio explicado en lenguaje de negocio:
 * qué es (desc) · lo que recibes (included) · te sirve si… (idealFor).
 * `collapsible` oculta el detalle tras un botón accesible (aria-expanded + inert).
 * `columns` coloca las dos listas lado a lado cuando hay espacio.
 * `service.comingSoon` lo anuncia como «Próximamente»: sin cotizar, con un
 * aviso por WhatsApp para quien quiera enterarse cuando esté listo.
 */
const props = withDefaults(
  defineProps<{
    service: ServiceItem
    index?: string
    collapsible?: boolean
    columns?: boolean
    tone?: 'paper' | 'ink'
    headingLevel?: 'h3' | 'h4'
    /** Foto de ambiente opcional sobre el servicio (ilustrativa). */
    photo?: PhotoKey
    photoRatio?: string
  }>(),
  { collapsible: false, columns: true, tone: 'paper', headingLevel: 'h3' },
)

const open = ref(!props.collapsible)
const uid = useId()
const ink = computed(() => props.tone === 'ink')
const quoteTo = computed(() => (props.service.quoteId ? `/cotizador#q-${props.service.quoteId}` : '/cotizador'))
const soon = computed(() => !!props.service.comingSoon)
const notifyUrl = computed(() =>
  buildWhatsAppUrl(`Hola, me interesa: ${props.service.title}. ¿Me avisan cuando esté disponible?`),
)
</script>

<template>
  <article :id="`svc-${service.slug}`" class="svc" :class="[ink ? 'text-on-ink' : 'text-fg', soon ? 'is-soon' : '']" :aria-labelledby="`${uid}-t`">
    <div v-if="photo" class="mb-6" data-par="0.6">
      <SitePhoto :photo="photo" :ratio="photoRatio ?? '3/2'" sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw" />
    </div>
    <p v-if="index || soon" class="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span v-if="index" class="svc-idx" :class="ink ? 'annot-ink' : ''"><span class="svc-idx-mark" aria-hidden="true" />{{ index }}</span>
      <span v-if="soon" class="svc-soon">Próximamente</span>
    </p>
    <component :is="headingLevel" :id="`${uid}-t`" class="title-4 text-balance">{{ service.title }}</component>
    <p class="mt-3 max-w-[60ch] text-[1.03rem] leading-relaxed" :class="ink ? 'text-on-ink-2' : 'text-fg-2'">
      {{ service.desc }}
    </p>

    <button
      v-if="collapsible"
      type="button"
      class="svc-toggle mt-4"
      :class="ink ? 'text-signal' : 'svc-area-text'"
      :aria-expanded="open"
      :aria-controls="`${uid}-detail`"
      @click="open = !open"
    >
      <span class="svc-toggle-icon" :class="open ? 'rotate-45' : ''" aria-hidden="true"><Plus :size="13" /></span>
      {{ open ? 'Ocultar detalle' : 'Ver qué incluye' }}
    </button>

    <div
      :id="`${uid}-detail`"
      class="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
      :style="{ gridTemplateRows: open ? '1fr' : '0fr' }"
      :inert="!open || undefined"
    >
      <div class="min-h-0 overflow-hidden">
        <div class="grid gap-7 pt-6" :class="columns ? 'sm:grid-cols-2 sm:gap-8' : ''">
          <div>
            <p class="svc-sub" :class="ink ? 'text-on-ink-3' : 'text-fg-3'">{{ soon ? 'Lo que tendrá' : 'Lo que recibes' }}</p>
            <ul class="mt-2">
              <li
                v-for="item in service.included"
                :key="item"
                class="flex items-start gap-2.5 border-t py-2 text-[0.96rem] leading-snug"
                :class="ink ? 'border-ink-line text-on-ink-2' : 'border-line text-fg-2'"
              >
                <Check :size="15" class="mt-0.5 shrink-0" :class="ink ? 'text-signal' : 'svc-area-text'" aria-hidden="true" />
                <span>{{ item }}</span>
              </li>
            </ul>
          </div>
          <div>
            <p class="svc-sub" :class="ink ? 'text-on-ink-3' : 'text-fg-3'">{{ soon ? 'Pensado para…' : 'Te sirve si tienes…' }}</p>
            <ul class="mt-2">
              <li
                v-for="ideal in service.idealFor"
                :key="ideal"
                class="flex items-start gap-2.5 border-t py-2 text-[0.96rem] leading-snug"
                :class="ink ? 'border-ink-line text-on-ink-2' : 'border-line text-fg-2'"
              >
                <span class="mt-[0.55em] h-px w-2.5 shrink-0" :class="ink ? 'bg-on-ink-3' : 'svc-area-bg'" aria-hidden="true" />
                <span>{{ ideal }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <div v-if="soon" class="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      <a
        :href="notifyUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn-sm btn-line"
        :aria-label="`Avisarme por WhatsApp cuando esté listo: ${service.title} (se abre en otra pestaña)`"
      >
        <MessageCircle :size="15" aria-hidden="true" />
        Quiero saber cuando esté listo
      </a>
    </div>
    <div v-else class="mt-6 flex flex-wrap gap-2">
      <RouterLink
        to="/contacto"
        class="btn btn-sm"
        :class="ink ? 'btn-light' : 'btn-ink'"
        :aria-label="`Solicitar asesoría sobre ${service.title}`"
      >
        Solicitar asesoría
        <span class="btn-orb"><ArrowUpRight :size="14" /></span>
      </RouterLink>
      <RouterLink
        :to="quoteTo"
        class="btn btn-sm btn-plain"
        :class="ink ? 'btn-ghost-ink' : 'btn-line'"
        :aria-label="`Cotizar ${service.title}`"
      >
        Cotizar
      </RouterLink>
    </div>
  </article>
</template>

<style scoped>
.svc { scroll-margin-top: 150px; }
.svc :deep(.btn-sm) { min-height: 44px; }
.svc-sub { font-size: 0.86rem; font-weight: 500; }
/* Color del área (--area, ver areaTones.ts); azul DASTI si no hay área */
.svc-area-text { color: var(--area, var(--c-accent)); }
.svc-area-bg { background: var(--area, var(--c-fg-3)); }
.svc-soon {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 0.6rem;
  border-radius: 999px;
  border: 1px dashed var(--area, var(--c-accent));
  background: var(--c-surface);
  color: var(--c-fg);
  font-size: 0.8rem;
  font-weight: 600;
  line-height: 1;
}
.svc-idx {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--c-fg-3);
}
.svc-idx-mark {
  width: 16px;
  height: 3px;
  border-radius: 2px;
  background: var(--area, var(--c-accent));
}
.svc-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 44px;
  font-size: 0.94rem;
  font-weight: 500;
}
.svc-toggle-icon {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid currentColor;
  transition: transform 0.35s var(--ease-out);
}
</style>
