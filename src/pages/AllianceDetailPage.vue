<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue'
import { ArrowDown, ArrowLeft, ArrowUpRight, MapPin } from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import CountUp from '@/components/ui/CountUp.vue'
import AllyWordmark from '@/components/alliances/AllyWordmark.vue'
import { allianceWhatsAppUrl, getAlliance, type AllianceService } from '@/data/alliances'
import { allyLook, brandStyle, groupLook, loadAllyFont } from '@/components/alliances/allyLook'
import { usePhotoParallax } from '@/composables/usePhotoParallax'
import { useGsap } from '@/composables/useGsap'
import StoryMarquee from '@/components/home/story/StoryMarquee.vue'

/**
 * Página de un aliado (/alianzas/nexora, /krea-lab, /mova).
 *
 * Se ve como la marca del aliado, no como DASTI: sus colores, su tipografía
 * de titulares y un detalle gráfico propio (el toldo de rayas de Mova, las
 * capas de impresión de Krea Lab, el filete dorado de Nexora).
 *  1. Portada: marca, titular, una sola llamada y dos fotos.
 *  2. Cómo pedir: tres pasos dichos como lo diría el aliado.
 *  3. Un capítulo por grupo de servicios (foto + lista).
 *  4. Cierre en el color de la marca, con su WhatsApp.
 * DASTI sólo aparece donde corresponde: «Aliado de DASTI» y la nota final.
 */
const props = defineProps<{ slug: string }>()

const ally = computed(() => getAlliance(props.slug))
const look = computed(() => (ally.value ? allyLook(ally.value) : null))
const style = computed(() => (ally.value ? brandStyle(ally.value) : {}))
const isDark = computed(() => !!ally.value?.theme.dark)
/* Nexora: página sobria de despacho, sin franja de texto gigante ni índice numerado */
const plain = computed(() => ally.value?.slug === 'nexora')

const generalUrl = computed(() => (ally.value ? allianceWhatsAppUrl(ally.value) : '#'))
const serviceUrl = (s: AllianceService) => (ally.value ? allianceWhatsAppUrl(ally.value, s.name) : '#')
const hasPrices = computed(() => ally.value?.services.some((s) => s.price !== null) ?? false)

const groups = computed(() => {
  const a = ally.value
  if (!a) return []
  return a.serviceGroups.map((g, i) => {
    const gl = groupLook(a, g.id, i)
    return {
      ...g,
      n: String(i + 1).padStart(2, '0'),
      photo: gl.photo,
      tone: gl.tone,
      services: a.services.filter((s) => s.group === g.id),
      flip: i % 2 === 1,
    }
  })
})

onMounted(() => ally.value && loadAllyFont(ally.value))

/* Portada oscura (Krea Lab, Nexora): la barra de navegación va sólida para leerse */
const darkTop = computed(() => !!ally.value && (ally.value.theme.dark || ally.value.logoOnDark))
watchEffect(() => {
  if (typeof document === 'undefined') return
  if (darkTop.value) document.documentElement.setAttribute('data-nav-solid', '')
  else document.documentElement.removeAttribute('data-nav-solid')
})
onBeforeUnmount(() => document.documentElement.removeAttribute('data-nav-solid'))
watch(ally, (a) => a && loadAllyFont(a))

const root = ref<HTMLElement>()
usePhotoParallax(root, 12)

/* Franja de texto gigante con los servicios del aliado, en su tipografía */
const marqueeRows = computed(() => {
  const names = ally.value?.services.filter((s) => !s.comingSoon).map((s) => s.name) ?? []
  const half = Math.ceil(names.length / 2)
  return [names.slice(0, half), names.slice(half)].filter((r) => r.length)
})

/**
 * Movimiento con el sabor de cada marca:
 * - Mova: el toldo cae desde arriba con rebote y luego se mece (CSS).
 * - Krea Lab: las capas de impresión se van depositando una por una y una
 *   línea de láser barre las fotos.
 * - Nexora: el filete dorado se dibuja desde el centro con el scroll.
 * Para todas: los pasos se unen con una línea que se dibuja y cada lista
 * de servicios abre con su raya de color.
 */
useGsap(root, ({ gsap, isDesktop }) => {
  const slug = ally.value?.slug
  const el = root.value!
  const divider = el.querySelector<HTMLElement>('.divider')

  if (slug === 'mova' && divider) {
    gsap.from('.aw-stripes', { scaleY: 0, transformOrigin: '50% 0%', duration: 1.1, ease: 'bounce.out', scrollTrigger: { trigger: divider, start: 'top 98%' } })
    gsap.from('.aw-edge', { scaleY: 0, transformOrigin: '50% 0%', duration: 0.7, delay: 0.55, ease: 'back.out(3)', scrollTrigger: { trigger: divider, start: 'top 98%' } })
  }
  if (slug === 'krea-lab' && divider) {
    gsap.from('.layer', {
      scaleX: 0,
      transformOrigin: (i: number) => (i % 2 ? '100% 50%' : '0% 50%'),
      duration: 0.9,
      stagger: { each: 0.28, from: 'end' },
      ease: 'power2.inOut',
      scrollTrigger: { trigger: divider, start: 'top 98%' },
    })
    gsap.utils.toArray<HTMLElement>('.laser').forEach((l) => {
      gsap
        .timeline({ delay: 0.4, scrollTrigger: { trigger: l.parentElement!, start: 'top 70%' } })
        .fromTo(l, { top: '-4%', opacity: 0 }, { opacity: 1, duration: 0.15 })
        .to(l, { top: '104%', duration: 1.8, ease: 'power1.inOut' }, 0)
        .to(l, { opacity: 0, duration: 0.25 }, '>-0.25')
    })
  }
  if (slug === 'nexora' && divider) {
    gsap.fromTo(divider, { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: divider, start: 'top bottom', end: 'top 40%', scrub: 0.6 } })
  }

  // Pasos: la línea que los une se dibuja y los números suben
  const steps = el.querySelector('.steps')
  if (steps) {
    gsap.fromTo('.steps-line', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: steps, start: 'top 85%', end: 'bottom 55%', scrub: 0.6 } })
    if (isDesktop) {
      gsap.from('.step-n', { yPercent: 80, opacity: 0, rotate: -12, duration: 0.9, stagger: 0.12, ease: 'back.out(2)', scrollTrigger: { trigger: steps, start: 'top 80%' } })
    } else {
      // Celular / tableta: los pasos van uno bajo otro; cada número sube al llegar a él
      gsap.utils.toArray<HTMLElement>('.step-n').forEach((n) => {
        gsap.from(n, { yPercent: 80, opacity: 0, rotate: -12, duration: 0.9, ease: 'back.out(2)', scrollTrigger: { trigger: n, start: 'top 88%' } })
      })
    }
  }
  // Cada lista de servicios abre con su raya de color
  gsap.utils.toArray<HTMLElement>('.rows-rule').forEach((r) => {
    gsap.fromTo(r, { scaleX: 0 }, { scaleX: 1, duration: 1.2, ease: 'power3.inOut', scrollTrigger: { trigger: r, start: 'top 88%' } })
  })
})
</script>

<template>
  <div v-if="ally && look" ref="root" class="brand" :class="[`brand--${ally.slug}`, { 'brand--dark': isDark }]" :style="style">
    <!-- ─── 1. Portada ─── -->
    <section class="hero" aria-labelledby="ally-title">
      <div class="shell">
        <div class="crumbs">
          <nav class="flex items-center gap-2" aria-label="Ruta de navegación">
            <RouterLink to="/alianzas" class="link-u">Alianzas</RouterLink>
            <span aria-hidden="true">/</span>
            <span class="text-[var(--b-text)]">{{ ally.displayName }}</span>
          </nav>
          <span>Aliado de DASTI</span>
        </div>

        <div class="grid gap-12 pb-16 pt-8 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pb-24 lg:pt-12">
          <div class="lg:col-span-6">
            <div class="animate-fade" style="--d: 40ms"><AllyWordmark :ally="ally" /></div>
            <p class="animate-fade mt-4 text-[1.02rem] font-medium text-[var(--b-muted)]" style="--d: 100ms">{{ ally.specialty }}</p>

            <h1 id="ally-title" class="b-display b-h1 mt-8 text-balance">
              <span class="line-mask"><span style="--d: 160ms">{{ ally.headline }}</span></span>
            </h1>
            <p v-if="!plain" class="animate-rise mt-6 max-w-xl text-[1.18rem] leading-relaxed" style="--d: 300ms">{{ ally.motto }}</p>
            <p class="animate-rise max-w-xl text-[1.04rem] leading-relaxed text-[var(--b-muted)]" :class="plain ? 'mt-6 text-[1.12rem]' : 'mt-3'" style="--d: 360ms">{{ ally.description }}</p>

            <div class="animate-rise mt-9 flex flex-wrap items-center gap-x-6 gap-y-4" style="--d: 440ms">
              <a :href="generalUrl" target="_blank" rel="noopener noreferrer" class="b-btn">
                <WhatsAppIcon :size="18" /> Cotizar por WhatsApp
              </a>
              <a v-if="ally.website" :href="ally.website" target="_blank" rel="noopener noreferrer" class="b-link">
                Su sitio web <ArrowUpRight :size="16" aria-hidden="true" />
              </a>
              <a v-if="ally.social?.facebook" :href="ally.social.facebook" target="_blank" rel="noopener noreferrer" class="b-link">
                Síguelos en Facebook <ArrowUpRight :size="16" aria-hidden="true" />
              </a>
            </div>
            <p v-if="ally.coverage" class="animate-rise mt-7 flex items-center gap-2 text-[0.98rem] text-[var(--b-muted)]" style="--d: 500ms">
              <MapPin :size="16" class="text-[var(--b-accent)]" aria-hidden="true" /> {{ ally.coverage }}
            </p>
          </div>

          <div class="relative lg:col-span-6">
            <div v-reveal="'image'" class="hero-photo">
              <div data-par="0.6">
                <SitePhoto :photo="look.hero" ratio="5/4" eager :rounded="false" sizes="(min-width: 1024px) 46vw, 100vw" />
              </div>
              <span v-if="ally.slug === 'krea-lab'" class="laser" aria-hidden="true" />
            </div>
            <div v-if="look.heroSmall" v-reveal="{ variant: 'up', delay: 260 }" class="hero-small">
              <SitePhoto :photo="look.heroSmall" ratio="1/1" :rounded="false" sizes="220px" />
            </div>
          </div>
        </div>
      </div>
      <div class="divider" aria-hidden="true">
        <template v-if="ally.slug === 'mova'"><span class="aw-stripes" /><span class="aw-edge" /></template>
        <template v-else-if="ally.slug === 'krea-lab'"><i class="layer" /><i class="layer" /><i class="layer" /></template>
      </div>
    </section>

    <!-- ─── 2. Cómo pedir ─── -->
    <section v-if="look.steps.length" class="how" aria-labelledby="ally-how-title">
      <div class="shell py-[clamp(56px,8vw,104px)]">
        <h2 id="ally-how-title" v-reveal="'clip'" class="b-display b-h2 max-w-3xl text-balance">{{ plain ? 'Cómo trabajamos contigo' : 'Así de fácil es pedir.' }}</h2>
        <div class="steps-wrap mt-10 lg:mt-14">
        <span class="steps-line" aria-hidden="true" />
        <ol class="steps">
          <li v-for="(s, i) in look.steps" :key="s.title" v-reveal="{ variant: 'up', delay: i * 110 }" class="step">
            <span class="step-n b-display" aria-hidden="true">{{ i + 1 }}</span>
            <div>
              <h3 class="text-[1.22rem] font-semibold leading-snug tracking-[-0.015em]">{{ s.title }}</h3>
              <p class="mt-2 text-[1.02rem] leading-relaxed text-[var(--b-muted)]">{{ s.text }}</p>
            </div>
          </li>
        </ol>
        </div>
        <nav v-if="!plain" v-reveal="{ variant: 'up', delay: 360 }" class="index mt-12" aria-label="Servicios">
          <a v-for="g in groups" :key="g.id" :href="`#grupo-${g.id}`" class="index-item" :style="{ '--t': g.tone }">
            <span class="index-n">{{ g.n }}</span>
            <span class="flex-1">{{ g.title }}</span>
            <ArrowDown :size="16" aria-hidden="true" class="index-arrow" />
          </a>
        </nav>
      </div>
    </section>

    <!-- Servicios del aliado en texto gigante, con su tipografía -->
    <div v-if="!plain" class="brand-mq">
      <StoryMarquee :rows="marqueeRows" :label="`Servicios de ${ally.displayName}`" />
    </div>

    <!-- ─── 3. Servicios ─── -->
    <section
      v-for="g in groups"
      :id="`grupo-${g.id}`"
      :key="g.id"
      class="chapter"
      :style="{ '--t': g.tone }"
      :aria-labelledby="`grupo-${g.id}-title`"
    >
      <div class="shell grid gap-10 py-[clamp(56px,8vw,112px)] lg:grid-cols-12 lg:items-start lg:gap-14">
        <div class="lg:col-span-5" :class="g.flip ? 'lg:order-2' : ''">
          <div class="lg:sticky lg:top-[calc(var(--nav-h)+28px)]">
            <p v-if="!plain" v-reveal="'fade'" class="chapter-n">{{ g.n }}</p>
            <h2 :id="`grupo-${g.id}-title`" v-reveal="'clip'" class="b-display b-h2 mt-2 text-balance">{{ g.title }}</h2>
            <p v-reveal="{ variant: 'up', delay: 60 }" class="mt-4 max-w-md text-[1.08rem] leading-relaxed text-[var(--b-muted)]">{{ g.desc }}</p>
            <div v-reveal="'image'" class="chapter-photo mt-8">
              <div data-par="0.5">
                <SitePhoto :photo="g.photo" ratio="4/3" :rounded="false" sizes="(min-width: 1024px) 36vw, 100vw" />
              </div>
              <span v-if="ally.slug === 'krea-lab'" class="laser" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div class="lg:col-span-7" :class="g.flip ? 'lg:order-1' : ''">
          <span class="rows-rule" aria-hidden="true" />
          <ul class="rows" :aria-label="`Servicios de ${g.title}`">
            <li v-for="(svc, i) in g.services" :key="svc.id" v-reveal="{ variant: 'up', delay: i * 80 }">
              <component
                :is="svc.comingSoon ? 'div' : 'a'"
                class="row"
                :class="{ 'is-featured': svc.featured, 'is-soon': svc.comingSoon }"
                v-bind="svc.comingSoon ? {} : { href: serviceUrl(svc), target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${svc.name}: cotizar con ${ally.displayName} por WhatsApp` }"
              >
                <span class="min-w-0">
                  <span class="row-name b-display">{{ svc.name }}</span>
                  <span v-if="svc.note" class="mt-1.5 block max-w-lg text-[1rem] leading-relaxed text-[var(--b-muted)]">{{ svc.note }}</span>
                </span>
                <span class="row-end">
                  <template v-if="svc.price !== null">
                    <span v-if="svc.prefix" class="block text-[0.86rem] text-[var(--b-muted)]">{{ svc.prefix }}</span>
                    <span class="block whitespace-nowrap text-[clamp(1.4rem,2vw,1.75rem)] font-semibold leading-tight tracking-[-0.03em]">
                      <CountUp :to="svc.price" money :duration="1000" /> <span class="text-[0.86rem] font-medium text-[var(--b-muted)]">MXN</span>
                    </span>
                    <span v-if="svc.unit" class="block text-[0.9rem] text-[var(--b-muted)]">{{ svc.unit }}</span>
                  </template>
                  <span v-else-if="svc.comingSoon" class="soon">Muy pronto</span>
                  <span v-else class="row-cta">Cotizar <ArrowUpRight :size="16" aria-hidden="true" /></span>
                </span>
              </component>
            </li>
          </ul>
          <p class="mt-6 text-[0.95rem] text-[var(--b-muted)]">
            <template v-if="hasPrices">Precios de referencia en MXN; </template>
            <template v-else>Todo se cotiza según lo que necesites; </template>
            toca un servicio y te contestan por WhatsApp.
          </p>
        </div>
      </div>
    </section>

    <!-- ─── 4. Cierre ─── -->
    <section class="closing" aria-labelledby="ally-cta-title">
      <div class="shell grid gap-10 py-[clamp(64px,9vw,128px)] lg:grid-cols-12 lg:items-center lg:gap-14">
        <div class="lg:col-span-7">
          <h2 id="ally-cta-title" v-reveal="'clip'" class="b-display b-h1 text-balance">Platícanos qué necesitas.</h2>
          <p v-reveal="{ variant: 'up', delay: 80 }" class="mt-5 max-w-lg text-[1.15rem] leading-relaxed opacity-85">
            Escríbele a {{ ally.displayName }} por WhatsApp y te responde con una cotización.
          </p>
          <a v-reveal="{ variant: 'up', delay: 140 }" :href="generalUrl" target="_blank" rel="noopener noreferrer" class="phone">
            <WhatsAppIcon :size="26" />
            <span class="tabular">{{ ally.whatsapp.display }}</span>
          </a>
          <div v-reveal="{ variant: 'up', delay: 200 }" class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a :href="generalUrl" target="_blank" rel="noopener noreferrer" class="b-btn b-btn--inv">
              <WhatsAppIcon :size="18" /> Escribir por WhatsApp
            </a>
            <a v-if="ally.website" :href="ally.website" target="_blank" rel="noopener noreferrer" class="b-link b-link--inv">
              Su sitio web <ArrowUpRight :size="16" aria-hidden="true" />
            </a>
            <a v-if="ally.social?.facebook" :href="ally.social.facebook" target="_blank" rel="noopener noreferrer" class="b-link b-link--inv">
              Facebook <ArrowUpRight :size="16" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div class="lg:col-span-5">
          <div v-reveal="'image'" class="closing-photo">
            <div data-par="0.5">
              <SitePhoto :photo="look.closing" ratio="4/5" :rounded="false" sizes="(min-width: 1024px) 34vw, 100vw" />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Letra chica: condiciones y relación con DASTI -->
    <aside class="fine" aria-label="Condiciones y relación con DASTI">
      <div class="shell grid gap-6 py-10 lg:grid-cols-12 lg:gap-14">
        <ul class="space-y-1.5 lg:col-span-6">
          <li v-for="c in ally.conditions" :key="c">{{ c }}</li>
        </ul>
        <div class="space-y-1.5 lg:col-span-6">
          <p>{{ ally.disclaimer }}</p>
          <p>Las fotografías de esta página son ilustrativas.</p>
        </div>
      </div>
      <div class="shell pb-10">
        <RouterLink to="/alianzas" class="inline-flex min-h-11 items-center gap-2 font-medium text-[var(--b-text)] hover:opacity-75">
          <ArrowLeft :size="16" /> Ver todas las alianzas
        </RouterLink>
      </div>
    </aside>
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
/* ── Base de la marca ─────────────────────────────────────────── */
.brand {
  padding-top: 84px;
  background: var(--b-bg);
  color: var(--b-text);
}
@media (min-width: 640px) { .brand { padding-top: 92px; } }

.b-display {
  font-family: var(--b-display);
  font-weight: 700;
  letter-spacing: -0.03em;
}
.brand--mova .b-display { font-variation-settings: 'SOFT' 100, 'WONK' 1; font-weight: 750; letter-spacing: -0.025em; }
.brand--nexora .b-display { font-weight: 650; letter-spacing: -0.025em; }
.brand--krea-lab .b-display { font-weight: 700; letter-spacing: -0.035em; }
/* Krea Lab: portada en el marino del logotipo, con botón verde agua */
.brand--krea-lab { background: linear-gradient(#111627 0 140px, var(--b-bg) 140px); }
.brand--krea-lab .hero {
  --b-bg: #111627;
  --b-text: #FDE8D5;
  --b-muted: rgba(253, 232, 213, 0.74);
  --b-accent: #00DACE;
  --b-accent-deep: #5CE5DB;
  --b-on-accent: #111627;
  background: #111627;
  color: #FDE8D5;
}
.brand--krea-lab .closing .phone { color: var(--b-accent-light); }
.b-h1 { font-size: clamp(2.5rem, 5.6vw, 4.9rem); line-height: 0.98; }
.b-h2 { font-size: clamp(2rem, 3.8vw, 3.2rem); line-height: 1.02; }

.crumbs {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 1.25rem;
  font-size: 0.92rem;
  color: var(--b-muted);
}

/* Botón y enlaces con el color de la marca */
.b-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 52px;
  padding: 0.6rem 1.4rem;
  border-radius: 999px;
  font-weight: 600;
  font-size: 1rem;
  color: var(--b-on-accent);
  background: var(--b-accent);
  transition: transform 0.3s var(--ease-out), background-color 0.25s ease;
}
.b-btn:hover { background: var(--b-accent-deep); transform: translateY(-2px); }
.b-btn:active { transform: scale(0.98); }
.b-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 44px;
  font-weight: 600;
  color: var(--b-text);
  border-bottom: 2px solid color-mix(in srgb, var(--b-accent) 35%, transparent);
  transition: border-color 0.25s ease;
}
.b-link:hover { border-color: var(--b-accent); }

/* ── Portada ─────────────────────────────────────────────────── */
.hero { position: relative; }
.hero-photo { overflow: hidden; border-radius: 22px; }
.hero-small {
  position: absolute;
  left: clamp(-28px, -2vw, -12px);
  bottom: clamp(-36px, -3vw, -18px);
  width: clamp(130px, 17vw, 220px);
  overflow: hidden;
  border-radius: 16px;
  border: 6px solid var(--b-bg);
  box-shadow: 0 24px 50px -28px rgba(0, 0, 0, 0.45);
}
@media (max-width: 1023px) { .hero-small { left: auto; right: 12px; } }

/* Detalle gráfico de cada marca entre la portada y lo demás */
.divider { height: 0; }
.brand--mova .divider { height: 54px; position: relative; z-index: 1; }
/* Toldo de rayas con orilla de ondas, como el carrito del logotipo */
.aw-stripes {
  display: block;
  height: 34px;
  background:
    linear-gradient(180deg, var(--b-accent-deep) 0 4px, transparent 4px),
    repeating-linear-gradient(90deg, var(--b-accent) 0 40px, #F9DCC4 40px 80px);
}
.aw-edge {
  display: block;
  height: 20px;
  background:
    radial-gradient(circle at 20px 0, var(--b-accent) 19.5px, transparent 20.5px) 0 0 / 80px 20px repeat-x,
    radial-gradient(circle at 60px 0, #F9DCC4 19.5px, transparent 20.5px) 0 0 / 80px 20px repeat-x;
  transform-origin: 50% 0;
  animation: aw-sway 5s ease-in-out 1.6s infinite;
}
/* La orilla del toldo se mece con la brisa */
@keyframes aw-sway {
  0%, 100% { transform: skewX(0deg) scaleY(1); }
  30% { transform: skewX(-4deg) scaleY(1.08); }
  65% { transform: skewX(3deg) scaleY(0.96); }
}
/* Capas de impresión 3D en verde agua, como las del logotipo, sobre el marino */
.brand--krea-lab .divider { display: flex; flex-direction: column; height: 30px; }
.layer { display: block; height: 10px; }
.layer:nth-child(1) { background: #5CE5DB; }
.layer:nth-child(2) { background: #00DACE; }
.layer:nth-child(3) { background: #0A8F86; }
.brand--nexora .divider { height: 1px; background: var(--b-line); }

/* Krea Lab: línea de grabado láser que barre la foto una vez */
.hero-photo, .chapter-photo { position: relative; }
.laser {
  position: absolute;
  left: 0;
  right: 0;
  top: -4%;
  height: 2px;
  opacity: 0;
  background: #5CE5DB;
  box-shadow: 0 0 12px 3px rgba(0, 218, 206, 0.75), 0 0 40px 8px rgba(0, 218, 206, 0.35);
  pointer-events: none;
}

/* ── Cómo pedir ──────────────────────────────────────────────── */
.how { background: var(--b-bg-2); }
.steps-wrap { position: relative; }
.steps-line { display: none; }
@media (min-width: 900px) {
  .steps-wrap { padding-top: 26px; }
  .steps-line {
    display: block;
    position: absolute;
    left: 0;
    right: 0;
    top: 0;
    height: 2px;
    background: var(--b-accent);
    transform-origin: 0 50%;
  }
}
.steps {
  display: grid;
  gap: 2rem;
  counter-reset: s;
}
@media (min-width: 900px) { .steps { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2.5rem; } }
.step { display: flex; gap: 1.1rem; align-items: flex-start; }
.step-n {
  flex-shrink: 0;
  font-size: clamp(3rem, 5vw, 4.4rem);
  line-height: 0.8;
  color: var(--b-accent);
}

.index { border-top: 1px solid var(--b-line); }
.index-item {
  display: flex;
  align-items: center;
  gap: 1.1rem;
  min-height: 60px;
  border-bottom: 1px solid var(--b-line);
  font-size: 1.12rem;
  font-weight: 600;
  transition: padding 0.35s var(--ease-out), color 0.25s ease;
}
.index-item:hover { padding-left: 0.6rem; color: var(--t); }
.index-n { font-family: var(--font-mono); font-size: 0.86rem; color: var(--t); }
.index-arrow { opacity: 0.5; transition: transform 0.3s var(--ease-out), opacity 0.25s; }
.index-item:hover .index-arrow { opacity: 1; transform: translateY(2px); }

/* ── Capítulos de servicios ──────────────────────────────────── */
.chapter + .chapter { border-top: 1px solid var(--b-line); }
.chapter-n {
  font-family: var(--b-display);
  font-weight: 700;
  font-size: 1.05rem;
  color: var(--t);
}
.chapter-photo { overflow: hidden; border-radius: 18px; }

.rows-rule { display: block; height: 2px; background: var(--t); transform-origin: 0 50%; }
.rows > li { border-bottom: 1px solid var(--b-line); }
.row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.75rem 1.5rem;
  padding: 1.5rem 0;
  transition: padding 0.35s var(--ease-out), background-color 0.3s ease;
}
a.row:hover { padding-inline: 0.9rem; background: color-mix(in srgb, var(--t) 7%, transparent); }
a.row:focus-visible { outline: 2px solid var(--b-accent); outline-offset: 2px; }
.row-name {
  display: block;
  font-size: clamp(1.3rem, 2vw, 1.6rem);
  line-height: 1.15;
  letter-spacing: -0.02em;
}
.row.is-featured .row-name { color: var(--t); }
.row.is-soon { opacity: 0.72; }
.row-end { text-align: right; }
.row-cta {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-weight: 600;
  color: var(--t);
  white-space: nowrap;
}
a.row:hover .row-cta :deep(svg) { transform: translate(2px, -2px); }
.row-cta :deep(svg) { transition: transform 0.3s var(--ease-out); }
.soon {
  font-size: 0.9rem;
  font-weight: 600;
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  border: 1.5px dashed var(--t);
  white-space: nowrap;
}
@media (max-width: 559px) {
  .row { grid-template-columns: minmax(0, 1fr); }
  .row-end { text-align: left; }
}

/* ── Cierre en el color de la marca ──────────────────────────── */
.closing {
  background: var(--b-accent);
  color: var(--b-on-accent);
}
.closing-photo { overflow: hidden; border-radius: 22px; }
.phone {
  display: inline-flex;
  align-items: center;
  gap: 0.8rem;
  margin-top: 2rem;
  font-family: var(--b-display);
  font-weight: 700;
  font-size: clamp(1.8rem, 3.6vw, 2.8rem);
  letter-spacing: -0.02em;
  border-bottom: 3px solid color-mix(in srgb, var(--b-on-accent) 30%, transparent);
  transition: border-color 0.25s ease;
}
.phone:hover { border-color: var(--b-on-accent); }
.b-btn--inv { color: var(--b-accent-deep); background: var(--b-on-accent); }
.b-btn--inv:hover { background: var(--b-bg); }
.b-link--inv { color: var(--b-on-accent); border-color: color-mix(in srgb, var(--b-on-accent) 35%, transparent); }
.b-link--inv:hover { border-color: var(--b-on-accent); }

/* Mova: cierre vino con el amarillo del logotipo en el teléfono */
.brand--mova .phone { color: var(--b-accent-light); }
/* Nexora: cierre en marino con texto dorado (el dorado de fondo cansa) */

/* Franja de servicios: toma los colores y la tipografía de la marca */
.brand-mq :deep(.mq) { background: var(--b-bg); color: var(--b-text); --mq-ink: var(--b-text); padding-block: clamp(36px, 5vw, 72px) 0; }
.brand-mq :deep(.mq-item) { font-family: var(--b-display); }
.brand--nexora .brand-mq :deep(.mq-item) { font-weight: 400; letter-spacing: -0.02em; }
.brand--mova .brand-mq :deep(.mq-item) { font-variation-settings: 'SOFT' 100, 'WONK' 1; font-weight: 700; letter-spacing: -0.03em; }
.brand--mova .brand-mq :deep(.mq-line:not(.mq-line--alt) .mq-item) { color: var(--b-accent); }

@media (prefers-reduced-motion: reduce) {
  .aw-edge { animation: none; }
}

.fine {
  font-size: 0.92rem;
  line-height: 1.6;
  color: var(--b-muted);
}

/* Nexora: despacho sobrio. Cierre en su azul marino, números de pasos discretos */
.brand--nexora .closing { background: #14284B; color: #fff; }
.brand--nexora .phone { color: #E7CD92; }
.brand--nexora .b-btn--inv { color: #14284B; background: #fff; }
.brand--nexora .b-link--inv { color: #fff; }
.brand--nexora .step-n { font-size: 1rem; font-weight: 600; color: #A9843F; width: 2rem; height: 2rem; display: inline-grid; place-items: center; border: 1px solid currentColor; border-radius: 50%; line-height: 1; }
.brand--nexora .steps-line { display: none; }
.brand--nexora .rows-rule { background: #A9843F; }
</style>
