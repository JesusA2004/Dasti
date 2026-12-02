<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowDown, ArrowLeft, ArrowUpRight, Globe, MapPin, Scale, ShieldCheck, Sparkles } from '@lucide/vue'
import AllyVisual from '@/components/alliances/AllyVisual.vue'
import AllyGroupArt from '@/components/alliances/AllyGroupArt.vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import CountUp from '@/components/ui/CountUp.vue'
import { allianceWhatsAppUrl, getAlliance, type AllianceService } from '@/data/alliances'
import { allyLook, allyStyle, groupLook, groupStyle, relationLabel } from '@/components/alliances/allyLook'
import { usePhotoParallax } from '@/composables/usePhotoParallax'

/**
 * Página de un aliado (/alianzas/nexora, /alianzas/krea-lab).
 *
 * Estructura editorial, no una rejilla de tarjetas iguales:
 *  1. Hero con foto, contacto y accesos a cada grupo de servicios.
 *  2. «Cómo trabajas con…»: banda de color del aliado con el diagrama animado.
 *  3. Un capítulo por grupo de servicios, alternando lados: foto grande,
 *     dibujo propio que se arma con el scroll, lista de precios (cifras que
 *     cuentan al entrar) y UNA llamada a WhatsApp por grupo.
 *  4. Nota al pie: condiciones y relación con DASTI.
 *  5. Cierre a todo el ancho con foto y el WhatsApp del aliado.
 * Datos: src/data/alliances.ts (sin cambios). Presentación: allyLook.ts.
 */
const props = defineProps<{ slug: string }>()

const ally = computed(() => getAlliance(props.slug))
const look = computed(() => (ally.value ? allyLook(ally.value) : null))
const style = computed(() => (ally.value ? allyStyle(ally.value) : {}))
const visualKind = computed(() => (look.value?.tone === 'wood' ? 'printer' : 'ledger'))

const generalUrl = computed(() => (ally.value ? allianceWhatsAppUrl(ally.value) : '#'))
const serviceUrl = (s: AllianceService) => (ally.value ? allianceWhatsAppUrl(ally.value, s.name) : '#')
const groupUrl = (title: string) => (ally.value ? allianceWhatsAppUrl(ally.value, title) : '#')
const hasPrices = computed(() => ally.value?.services.some((s) => s.price !== null) ?? false)

const groups = computed(() => {
  const a = ally.value
  if (!a) return []
  return a.serviceGroups.map((g, i) => {
    const gl = groupLook(a, g.id, i)
    return { ...g, look: gl, style: groupStyle(gl.tone), services: a.services.filter((s) => s.group === g.id), flip: i % 2 === 1 }
  })
})

/** «Cumplimiento REPSE» → «cumplimiento REPSE» para usar dentro de una frase */
const inSentence = (t: string) => t.charAt(0).toLowerCase() + t.slice(1)

const root = ref<HTMLElement>()
usePhotoParallax(root, 14)
</script>

<template>
  <div v-if="ally && look" ref="root" class="ally-page pt-[96px]" :style="style">
    <!-- ─── Contexto ─── -->
    <div class="shell flex flex-wrap items-center justify-between gap-3 pb-5 pt-4">
      <nav class="flex items-center gap-2 text-sm text-fg-3" aria-label="Ruta de navegación">
        <RouterLink to="/alianzas" class="link-u hover:text-fg">Alianzas</RouterLink>
        <span aria-hidden="true">/</span>
        <span class="text-fg">{{ ally.displayName }}</span>
      </nav>
      <span class="rel-chip">
        <component :is="ally.relation === 'group' ? ShieldCheck : Scale" :size="15" aria-hidden="true" />
        {{ relationLabel(ally.relation) }}
      </span>
    </div>

    <!-- ─── 1. Hero ─── -->
    <section class="stage ally-band relative" aria-labelledby="ally-title">
      <AmbientField :tones="`${look.tone},${look.tone},accent`" :density="1.4" :links="false" :strength="0.8" />
      <div class="shell relative grid gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:items-center lg:gap-12 lg:py-20">
        <div class="lg:col-span-6">
          <p class="animate-fade flex flex-wrap items-baseline gap-x-3 gap-y-1" style="--d: 60ms">
            <span class="wordmark">{{ ally.name }}</span>
            <span class="text-[1rem] font-medium text-[var(--ally-ink)]">{{ ally.specialty }}</span>
          </p>
          <h1 id="ally-title" class="display-2 mt-6 text-balance text-fg">
            <span class="line-mask"><span style="--d: 140ms">{{ ally.headline }}</span></span>
          </h1>
          <p class="lead animate-rise mt-5 max-w-xl text-fg" style="--d: 280ms">{{ ally.motto }}</p>
          <p class="animate-rise mt-3 max-w-xl text-[1.06rem] leading-relaxed text-fg-2" style="--d: 340ms">{{ ally.description }}</p>
          <p v-if="ally.coverage" class="animate-rise mt-5 flex items-center gap-2 text-[0.98rem] font-medium text-fg" style="--d: 380ms">
            <MapPin :size="17" class="text-[var(--ally)]" aria-hidden="true" /> {{ ally.coverage }}
          </p>

          <div class="animate-rise mt-8 flex flex-col gap-3 min-[460px]:flex-row min-[460px]:flex-wrap" style="--d: 440ms">
            <a v-if="ally.website" :href="ally.website" target="_blank" rel="noopener noreferrer" class="btn btn-ink">
              Visitar sitio web
              <span class="btn-orb"><Globe :size="16" /></span>
            </a>
            <a :href="generalUrl" target="_blank" rel="noopener noreferrer" class="btn" :class="ally.website ? 'btn-line' : 'btn-wa'">
              <span class="flex items-center gap-2.5"><WhatsAppIcon :size="16" /> Escribir por WhatsApp</span>
            </a>
            <a v-if="ally.social?.facebook" :href="ally.social.facebook" target="_blank" rel="noopener noreferrer" class="btn btn-line">
              Ver en Facebook
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </a>
          </div>

          <!-- Accesos a cada capítulo de servicios -->
          <nav class="animate-rise mt-9" style="--d: 520ms" aria-label="Servicios de este aliado">
            <ul class="flex flex-wrap gap-2">
              <li v-for="g in groups" :key="g.id">
                <a :href="`#grupo-${g.id}`" class="jump" :style="g.style">
                  <span class="jump-dot" aria-hidden="true" />{{ g.title }}
                  <ArrowDown :size="14" aria-hidden="true" class="jump-arrow" />
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <div class="lg:col-span-6">
          <div v-reveal="'image'" class="hero-photo">
            <div data-par="0.7">
              <SitePhoto :photo="look.hero" ratio="4/3" eager :rounded="false" sizes="(min-width: 1024px) 46vw, 100vw" />
            </div>
          </div>
          <p class="mt-2 text-[0.82rem] text-fg-3">Imagen ilustrativa.</p>
        </div>
      </div>
    </section>

    <!-- ─── 2. Cómo trabajas con el aliado ─── -->
    <section class="how-band" aria-labelledby="ally-how-title">
      <div class="shell section-sm">
        <div class="grid gap-5 lg:grid-cols-12 lg:items-end">
          <h2 id="ally-how-title" v-reveal="'clip'" class="display-2 text-balance text-fg lg:col-span-7">
            Cómo trabajas con <span class="text-[var(--ally-ink)]">{{ ally.displayName }}</span>.
          </h2>
          <p v-reveal="{ variant: 'up', delay: 80 }" class="lead text-fg-2 lg:col-span-5">{{ ally.summary }}</p>
        </div>
        <div class="mt-10 grid gap-6 lg:mt-14 lg:grid-cols-12 lg:items-stretch lg:gap-8">
          <div v-if="look.how" class="hidden lg:col-span-4 lg:block">
            <div v-reveal="'image'" class="how-photo h-full">
              <div data-par="0.5" class="h-full">
                <SitePhoto :photo="look.how" :rounded="false" sizes="30vw" class="h-full" />
              </div>
            </div>
          </div>
          <div v-reveal="{ variant: 'up', delay: 60 }" class="viz-card" :class="look.how ? 'lg:col-span-8' : 'lg:col-span-10 lg:col-start-2'">
            <AllyVisual :kind="visualKind" />
          </div>
        </div>
      </div>
    </section>

    <!-- ─── 3. Servicios: un capítulo por grupo ─── -->
    <div aria-labelledby="ally-services-title">
      <div class="shell pt-[clamp(56px,8vw,104px)]">
        <div class="grid gap-4 lg:grid-cols-12 lg:items-end">
          <h2 id="ally-services-title" v-reveal="'clip'" class="display-3 text-fg lg:col-span-7">
            {{ hasPrices ? 'Servicios y precios de referencia' : 'Servicios' }}
          </h2>
          <p v-reveal="{ variant: 'up', delay: 60 }" class="text-[1.04rem] leading-relaxed text-fg-2 lg:col-span-5">
            <template v-if="hasPrices">Importes de referencia en MXN. </template>Cada servicio se cotiza directamente con
            {{ ally.displayName }} según lo que necesites.
          </p>
        </div>
      </div>

      <section
        v-for="g in groups"
        :id="`grupo-${g.id}`"
        :key="g.id"
        class="chapter"
        :style="g.style"
        :aria-labelledby="`grupo-${g.id}-title`"
      >
        <div class="shell grid gap-10 lg:grid-cols-12 lg:gap-14">
          <!-- Columna fija: nombre del grupo, dibujo y una sola llamada -->
          <div class="chapter-aside lg:col-span-5" :class="g.flip ? 'lg:order-2' : ''">
            <div class="lg:sticky lg:top-[calc(var(--nav-h)+28px)]">
              <p v-reveal="'fade'" class="chapter-kicker"><span class="jump-dot" aria-hidden="true" />{{ ally.displayName }}</p>
              <h3 :id="`grupo-${g.id}-title`" v-reveal="'clip'" class="display-3 mt-3 text-balance text-fg">{{ g.title }}</h3>
              <p v-reveal="{ variant: 'up', delay: 60 }" class="mt-3 max-w-md text-[1.06rem] leading-relaxed text-fg-2">{{ g.desc }}</p>
              <div v-reveal="{ variant: 'up', delay: 100 }" class="art-card mt-7">
                <AllyGroupArt :kind="g.look.art" :label="`Dibujo ilustrativo: ${g.title}`" />
              </div>
              <a
                v-reveal="{ variant: 'up', delay: 140 }"
                :href="groupUrl(g.title)"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-wa mt-7 !hidden lg:!inline-flex"
              >
                <span class="flex items-center gap-2.5"><WhatsAppIcon :size="16" /> Cotizar {{ inSentence(g.title) }} con {{ ally.displayName }}</span>
              </a>
            </div>
          </div>

          <!-- Foto grande + lista de precios -->
          <div class="lg:col-span-7" :class="g.flip ? 'lg:order-1' : ''">
            <div v-reveal="'image'" class="chapter-photo">
              <div data-par="0.8">
                <SitePhoto :photo="g.look.photo" ratio="16/10" :rounded="false" sizes="(min-width: 1024px) 54vw, 100vw" />
              </div>
            </div>
            <p class="mt-2 text-[0.82rem] text-fg-3">Imagen ilustrativa.</p>

            <ul class="price-list mt-8" :aria-label="`Servicios de ${g.title}`">
              <li
                v-for="(svc, i) in g.services"
                :key="svc.id"
                v-reveal="{ variant: 'up', delay: i * 90 }"
                :class="{ 'is-featured': svc.featured }"
              >
                <component
                  :is="svc.comingSoon ? 'div' : 'a'"
                  class="price-row"
                  :class="{ 'is-soon': svc.comingSoon }"
                  v-bind="svc.comingSoon ? {} : { href: serviceUrl(svc), target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${svc.name}: consultar con ${ally.displayName} por WhatsApp` }"
                >
                  <span class="min-w-0">
                    <span class="flex flex-wrap items-center gap-2">
                      <span class="text-[1.14rem] font-semibold leading-snug tracking-[-0.015em] text-fg">{{ svc.name }}</span>
                      <span v-if="svc.featured" class="tag tag--g">Destacado</span>
                      <span v-if="svc.comingSoon" class="tag"><Sparkles :size="13" aria-hidden="true" /> Próximamente</span>
                    </span>
                    <span v-if="svc.note" class="mt-1 block max-w-lg text-[0.97rem] leading-relaxed text-fg-2">{{ svc.note }}</span>
                  </span>

                  <span class="price">
                    <template v-if="svc.price !== null">
                      <span v-if="svc.prefix" class="block text-[0.86rem] text-fg-3">{{ svc.prefix }}</span>
                      <span class="block whitespace-nowrap font-display text-[clamp(1.5rem,2.2vw,1.9rem)] font-semibold leading-tight tracking-[-0.03em] text-fg">
                        <CountUp :to="svc.price" money :duration="1100" /> <span class="text-[0.9rem] font-medium text-fg-2">MXN</span>
                      </span>
                      <span v-if="svc.unit" class="block text-[0.92rem] text-fg-2">{{ svc.unit }}</span>
                    </template>
                    <span v-else-if="!svc.comingSoon" class="block text-[0.98rem] font-medium text-fg">Cotización personalizada</span>
                  </span>

                  <span v-if="!svc.comingSoon" class="row-wa" aria-hidden="true"><WhatsAppIcon :size="16" /></span>
                </component>
              </li>
            </ul>
            <!-- En móvil, la llamada del grupo va después de los precios -->
            <a :href="groupUrl(g.title)" target="_blank" rel="noopener noreferrer" class="btn btn-wa mt-7 w-full lg:!hidden">
              <span class="flex items-center gap-2.5"><WhatsAppIcon :size="16" /> Cotizar {{ inSentence(g.title) }} con {{ ally.displayName }}</span>
            </a>
          </div>
        </div>
      </section>

      <!-- ─── 4. Nota al pie: condiciones y relación ─── -->
      <aside class="shell pb-[clamp(48px,6vw,80px)]" aria-label="Condiciones y relación con DASTI">
        <div class="footnote grid gap-6 lg:grid-cols-12 lg:gap-14">
          <div class="lg:col-span-6">
            <p class="fn-title">Condiciones</p>
            <ul class="mt-2 space-y-1.5">
              <li v-for="c in ally.conditions" :key="c" class="fn-text">{{ c }}</li>
            </ul>
          </div>
          <div class="lg:col-span-6">
            <p class="fn-title flex items-center gap-2">
              <component :is="ally.relation === 'group' ? ShieldCheck : Scale" :size="15" class="text-[var(--ally)]" aria-hidden="true" />
              {{ relationLabel(ally.relation) }}
            </p>
            <p class="fn-text mt-2">{{ ally.disclaimer }}</p>
          </div>
        </div>
      </aside>
    </div>

    <!-- ─── 5. Cierre ─── -->
    <section class="stage closing" aria-labelledby="ally-cta-title">
      <div class="closing-grid">
        <div class="closing-photo">
          <div v-reveal="'image'" class="h-full">
            <div data-par="0.6" class="h-full">
              <SitePhoto :photo="look.detail" :rounded="false" sizes="(min-width: 1024px) 50vw, 100vw" class="h-full" />
            </div>
          </div>
        </div>
        <div class="closing-copy">
          <h2 id="ally-cta-title" v-reveal="'clip'" class="display-2 text-balance text-fg">
            Habla con {{ ally.displayName }}.
          </h2>
          <p v-reveal="{ variant: 'up', delay: 80 }" class="lead mt-4 max-w-md text-fg-2">
            Cuéntale qué necesitas y te responde por WhatsApp con una cotización.
          </p>
          <a v-reveal="{ variant: 'up', delay: 140 }" :href="generalUrl" target="_blank" rel="noopener noreferrer" class="wa-number">
            <span class="wa-badge" aria-hidden="true"><WhatsAppIcon :size="22" /></span>
            <span>
              <span class="block text-[0.9rem] font-medium text-fg-2">WhatsApp de {{ ally.displayName }}</span>
              <span class="tabular block font-display text-[clamp(1.5rem,3vw,2.3rem)] font-semibold tracking-[-0.02em] text-fg">{{ ally.whatsapp.display }}</span>
            </span>
          </a>
          <div v-reveal="{ variant: 'up', delay: 200 }" class="mt-7 flex flex-col gap-3 min-[460px]:flex-row min-[460px]:flex-wrap">
            <a :href="generalUrl" target="_blank" rel="noopener noreferrer" class="btn btn-wa">
              <span class="flex items-center gap-2.5"><WhatsAppIcon :size="16" /> Escribir por WhatsApp</span>
            </a>
            <a v-if="ally.website" :href="ally.website" target="_blank" rel="noopener noreferrer" class="btn btn-line">
              Visitar sitio web
              <span class="btn-orb"><Globe :size="16" /></span>
            </a>
            <a v-if="ally.social?.facebook" :href="ally.social.facebook" target="_blank" rel="noopener noreferrer" class="btn btn-line">
              Ver en Facebook
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </a>
          </div>
          <p v-if="ally.coverage" class="mt-5 flex items-center gap-2 text-[0.95rem] text-fg-2">
            <MapPin :size="16" class="text-[var(--ally)]" aria-hidden="true" /> {{ ally.coverage }}
          </p>
          <p class="mt-6 text-[0.82rem] text-fg-3">Imagen ilustrativa.</p>
        </div>
      </div>
    </section>

    <div class="shell py-10">
      <RouterLink to="/alianzas" class="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-fg-2 hover:text-fg">
        <ArrowLeft :size="16" /> Volver a alianzas
      </RouterLink>
    </div>
  </div>

  <div v-else class="shell pb-24 pt-40 text-center">
    <h1 class="display-3 text-fg">Aliado no encontrado</h1>
    <RouterLink to="/alianzas" class="btn btn-ink mt-8">
      Ver alianzas
      <span class="btn-orb"><ArrowUpRight :size="16" /></span>
    </RouterLink>
  </div>
</template>

<style scoped>
/* Tono legible del aliado para texto (su color, oscurecido en claro) */
.ally-page { --ally-ink: color-mix(in srgb, var(--ally) 72%, var(--c-fg)); }

.rel-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.38rem 0.75rem;
  border-radius: 8px;
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--c-fg);
  background: var(--ally-soft);
  border: 1px solid color-mix(in srgb, var(--ally) 30%, transparent);
}

.ally-band {
  background:
    radial-gradient(70% 60% at 100% 0%, color-mix(in srgb, var(--ally) 12%, transparent), transparent 70%),
    var(--ally-soft);
}

.wordmark {
  font-family: var(--font-display);
  font-size: clamp(1.5rem, 2.4vw, 1.9rem);
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--c-fg);
}

.hero-photo,
.chapter-photo,
.how-photo {
  overflow: hidden;
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-float);
}
.how-photo :deep(.site-photo),
.how-photo :deep(.site-photo__frame) { height: 100%; }
.how-photo :deep(.site-photo__frame) { aspect-ratio: auto !important; min-height: 100%; }
.how-photo :deep(img) { height: 100%; object-fit: cover; }

/* Accesos del hero */
.jump {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 40px;
  padding: 0.4rem 0.85rem;
  border-radius: 999px;
  font-size: 0.94rem;
  font-weight: 500;
  color: var(--c-fg);
  background: color-mix(in srgb, var(--c-surface) 80%, transparent);
  border: 1px solid color-mix(in srgb, var(--g) 30%, var(--c-line));
  transition: border-color 0.25s ease, background 0.25s ease;
}
.jump:hover { border-color: var(--g); background: var(--c-surface); }
.jump-arrow { color: var(--c-fg-3); transition: transform 0.3s var(--ease-out); }
.jump:hover .jump-arrow { transform: translateY(2px); }
.jump-dot {
  width: 9px;
  height: 9px;
  border-radius: 3px;
  background: var(--g, var(--ally));
  flex-shrink: 0;
}

/* Banda «Cómo trabajas» */
.how-band {
  background:
    radial-gradient(60% 70% at 0% 100%, color-mix(in srgb, var(--ally) 10%, transparent), transparent 70%),
    var(--ally-soft);
}
.viz-card {
  padding: clamp(18px, 3vw, 40px);
  border-radius: var(--r-xl);
  border: 1px solid color-mix(in srgb, var(--ally) 18%, var(--c-line));
  background: var(--c-surface);
  box-shadow: var(--shadow-soft);
}

/* Capítulos */
.chapter { padding-block: clamp(56px, 8vw, 112px); }
.chapter + .chapter { border-top: 1px solid var(--c-line); }
.chapter:nth-of-type(even) { background: var(--c-paper-2); }
.chapter-kicker {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.92rem;
  font-weight: 500;
  color: var(--c-fg-2);
}
.art-card {
  max-width: 440px;
  padding: clamp(16px, 2vw, 24px);
  border-radius: var(--r-lg);
  background:
    radial-gradient(80% 80% at 100% 0%, color-mix(in srgb, var(--g) 14%, transparent), transparent 70%),
    var(--g-soft);
  border: 1px solid color-mix(in srgb, var(--g) 22%, transparent);
}

/* Lista de precios */
.price-list { border-top: 1px solid var(--c-line-2); }
.price-list > li { border-bottom: 1px solid var(--c-line); }
.price-row {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 0.5rem 1.5rem;
  align-items: center;
  padding: 1.25rem 3.25rem 1.25rem 0.9rem;
  margin-inline: -0.9rem;
  border-radius: var(--r-md, 14px);
  transition: background 0.3s ease;
}
a.price-row:hover { background: color-mix(in srgb, var(--g) 7%, transparent); }
a.price-row:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.is-featured .price-row {
  background: linear-gradient(90deg, var(--g-soft), color-mix(in srgb, var(--g-soft) 30%, transparent));
}
.price-row.is-soon { padding-right: 0.9rem; opacity: 0.85; }
.price { text-align: right; }
.row-wa {
  position: absolute;
  right: 0.75rem;
  top: 50%;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  color: #fff;
  background: #1FA855;
  opacity: 0;
  transform: translate3d(-6px, -50%, 0) scale(0.85);
  transition: opacity 0.25s ease, transform 0.35s var(--ease-out);
}
a.price-row:hover .row-wa,
a.price-row:focus-visible .row-wa { opacity: 1; transform: translate3d(0, -50%, 0) scale(1); }
@media (hover: none) {
  .row-wa { opacity: 0.9; transform: translate3d(0, -50%, 0) scale(0.9); }
}
@media (max-width: 559px) {
  .price-row { grid-template-columns: minmax(0, 1fr); }
  .price { text-align: left; }
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.2rem 0.55rem;
  border-radius: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--c-fg);
  background: var(--c-paper-2);
  border: 1px solid var(--c-line-2);
}
.tag--g {
  background: var(--c-surface);
  border-color: color-mix(in srgb, var(--g) 50%, transparent);
}

/* Nota al pie */
.footnote {
  padding-top: 1.5rem;
  border-top: 1px solid var(--c-line-2);
}
.fn-title { font-size: 0.92rem; font-weight: 600; color: var(--c-fg); }
.fn-text { font-size: 0.92rem; line-height: 1.6; color: var(--c-fg-3); }

/* Cierre a todo el ancho */
.closing { background: var(--ally-soft); }
.closing-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
.closing-photo { position: relative; min-height: 280px; overflow: hidden; }
.closing-photo :deep(.site-photo),
.closing-photo :deep(.site-photo__frame) { height: 100%; }
.closing-photo :deep(.site-photo__frame) { aspect-ratio: auto !important; min-height: 280px; }
.closing-photo :deep(img) { height: 100%; width: 100%; object-fit: cover; }
.closing-copy { padding: clamp(40px, 6vw, 96px) clamp(16px, 4vw, 44px); }
@media (min-width: 1024px) {
  .closing-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 560px; }
  .closing-photo { min-height: 100%; }
  .closing-copy { align-self: center; padding-inline: clamp(40px, 5vw, 96px); max-width: 760px; }
}
.wa-number {
  display: inline-flex;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
  padding: 0.9rem 1.4rem 0.9rem 0.9rem;
  border-radius: var(--r-lg);
  background: var(--c-surface);
  border: 1px solid color-mix(in srgb, var(--ally) 30%, var(--c-line));
  box-shadow: var(--shadow-soft);
  transition: transform 0.4s var(--ease-out), box-shadow 0.3s ease;
}
.wa-number:hover { transform: translateY(-2px); box-shadow: var(--shadow-float); }
.wa-badge {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 14px;
  color: #fff;
  background: #1FA855;
  flex-shrink: 0;
}
</style>
