<script setup lang="ts">
import { computed } from 'vue'
import {
  ArrowUp,
  ArrowUpRight,
  Banknote,
  Clock,
  CreditCard,
  Landmark,
  Mail,
  MapPin,
  Phone,
  ShoppingBag,
} from '@lucide/vue'
import WhatsAppIcon from '@/components/ui/WhatsAppIcon.vue'
import { buildWhatsAppUrl, CONTACT_CONFIG, SOCIAL_LINKS } from '@/config/contact'
import { serviceCategories } from '@/data/services'
import { alliances } from '@/data/alliances'
import { mainNav, quoterCta } from '@/data/navigation'
import { PAYMENT_PAGE_ROUTE } from '@/data/payments'

/**
 * Pie de página: claro, ordenado y fácil de leer.
 * 1) Tarjeta de contacto breve  2) Marca + datos de contacto  3) Enlaces  4) Barra legal.
 * Datos de contacto oficiales desde config/contact.ts; navegación desde navigation.ts.
 */
const year = new Date().getFullYear()
const whatsappUrl = buildWhatsAppUrl('Hola, me interesa recibir asesoría de DASTI para una solución en TI.')

const exploreLinks = computed(() => [
  ...mainNav.filter((i) => i.href !== '/').map((i) => ({ name: i.name, href: i.href })),
  { name: 'Cotizador', href: quoterCta.href },
])

const productLinks = computed(() => {
  const products = mainNav.find((i) => i.href === '/productos')
  // El portal NFC (externo) ya tiene su propio enlace abajo
  const children = (products?.children ?? []).filter((c) => !/^https?:/.test(c.href)).map((c) => ({ name: c.name, href: c.href }))
  const hasStore = mainNav.some((i) => i.href === '/tienda')
  return hasStore ? [...children, { name: 'Tienda en línea', href: '/tienda' }] : children
})

/** Formas de pago (texto aprobado por DASTI). */
const payments = [
  { icon: ShoppingBag, label: 'Compra en línea', note: 'Con tarjeta de crédito o débito' },
  { icon: CreditCard, label: 'Terminal', note: 'Si estás en Morelos' },
  { icon: Landmark, label: 'Transferencia', note: 'A todo México' },
  { icon: Banknote, label: 'Efectivo', note: 'En Morelos' },
]

const toTop = () => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
}
</script>

<template>
  <footer id="site-footer" class="footer" aria-labelledby="footer-title">
    <h2 id="footer-title" class="sr-only">Información de DASTI</h2>

    <!-- 1 · Tarjeta de contacto -->
    <div class="shell">
      <div class="cta">
        <div class="cta__text">
          <p class="cta__title">¿Tienes un proyecto en mente?</p>
          <p class="cta__lead">Cuéntanos qué necesitas. Te respondemos en horario laboral con una primera orientación.</p>
        </div>
        <div class="cta__actions">
          <a :href="whatsappUrl" target="_blank" rel="noopener noreferrer" class="btn btn-wa">
            <WhatsAppIcon :size="17" />
            Escríbenos por WhatsApp
          </a>
          <RouterLink :to="quoterCta.href" class="btn btn-line">
            Cotizar solución
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>
      </div>
    </div>

    <!-- 2 + 3 · Marca, contacto y enlaces -->
    <div class="shell">
      <div class="main">
        <!-- Marca y contacto -->
        <div class="brand">
          <RouterLink to="/" class="inline-flex" aria-label="DASTI, ir al inicio">
            <img src="/img/logo.png" alt="DASTI" class="brand__logo" width="160" height="48" loading="lazy" />
          </RouterLink>
          <p class="brand__lead">
            Desarrollo y Aplicación de Soluciones en TI. Software, web, correo, redes, equipos y automatización para empresas,
            desde Cuernavaca, Morelos.
          </p>

          <ul class="contact">
            <li>
              <Phone :size="16" aria-hidden="true" />
              <a :href="`tel:+${CONTACT_CONFIG.whatsappNumber}`" class="tabular">{{ CONTACT_CONFIG.phoneDisplay }}</a>
            </li>
            <li>
              <Mail :size="16" aria-hidden="true" />
              <a :href="`mailto:${CONTACT_CONFIG.displayEmail}`" class="break-all">{{ CONTACT_CONFIG.displayEmail }}</a>
            </li>
            <li>
              <Clock :size="16" aria-hidden="true" />
              <span>{{ CONTACT_CONFIG.businessHours }}</span>
            </li>
            <li>
              <MapPin :size="16" aria-hidden="true" />
              <span>{{ CONTACT_CONFIG.location }} · atención remota en todo México</span>
            </li>
          </ul>

          <ul class="social" aria-label="Redes sociales de DASTI">
            <li v-for="social in SOCIAL_LINKS" :key="social.name">
              <a :href="social.href" target="_blank" rel="noopener noreferrer" :aria-label="`${social.name} de DASTI`">
                <svg v-if="social.icon === 'facebook'" viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <svg v-else-if="social.icon === 'instagram'" viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
                </svg>
                <svg v-else viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.79 1.53V6.77a4.85 4.85 0 0 1-1.02-.08z" />
                </svg>
              </a>
            </li>
            <li>
              <a :href="whatsappUrl" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp de DASTI">
                <WhatsAppIcon :size="18" />
              </a>
            </li>
          </ul>
        </div>

        <!-- Enlaces -->
        <nav class="links" aria-label="Pie de página">
          <div>
            <h3 class="links__head">Explora</h3>
            <ul>
              <li v-for="l in exploreLinks" :key="l.href"><RouterLink :to="l.href" class="f-link">{{ l.name }}</RouterLink></li>
            </ul>
          </div>
          <div>
            <h3 class="links__head">Servicios</h3>
            <ul>
              <li v-for="cat in serviceCategories" :key="cat.number">
                <RouterLink :to="`/servicios#cat-${cat.number}`" class="f-link">{{ cat.title }}</RouterLink>
              </li>
            </ul>
          </div>
          <div>
            <h3 class="links__head">Productos</h3>
            <ul>
              <li v-for="p in productLinks" :key="p.href + p.name"><RouterLink :to="p.href" class="f-link">{{ p.name }}</RouterLink></li>
              <li><RouterLink to="/rastreo" class="f-link">Rastrear pedido</RouterLink></li>
              <li>
                <a href="https://redirecciones.dasti.cloud" target="_blank" rel="noopener noreferrer" class="f-link inline-flex items-center gap-1">
                  Ya soy cliente NFC <ArrowUpRight :size="13" aria-hidden="true" /><span class="sr-only">(sistema aparte, se abre en otra pestaña)</span>
                </a>
              </li>
            </ul>
            <h3 class="links__head links__head--next">Alianzas</h3>
            <ul>
              <li v-for="a in alliances" :key="a.slug">
                <RouterLink :to="a.route" class="f-link">{{ a.displayName }}</RouterLink>
              </li>
              <li><RouterLink to="/alianzas" class="f-link">Todas las alianzas</RouterLink></li>
            </ul>
          </div>
          <div>
            <h3 class="links__head">Formas de pago</h3>
            <ul class="pay">
              <li v-for="p in payments" :key="p.label">
                <span class="pay__icon"><component :is="p.icon" :size="16" aria-hidden="true" /></span>
                <span>
                  <span class="pay__label">{{ p.label }}</span>
                  <span class="pay__note">{{ p.note }}</span>
                </span>
              </li>
            </ul>
            <RouterLink :to="PAYMENT_PAGE_ROUTE" class="f-link f-link--more">
              Ver formas de pago <ArrowUpRight :size="14" aria-hidden="true" />
            </RouterLink>
          </div>
        </nav>
      </div>
    </div>

    <!-- 4 · Barra legal -->
    <div class="legal">
      <div class="shell legal__row">
        <p>&copy; {{ year }} DASTI · Desarrollo y Aplicación de Soluciones en TI · Emitimos factura (CFDI)</p>
        <button type="button" class="legal__top" @click="toTop">
          Volver arriba
          <ArrowUp :size="14" aria-hidden="true" />
        </button>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  margin-top: clamp(56px, 7vw, 96px);
  background: var(--c-paper-2);
  border-top: 1px solid var(--c-line);
  color: var(--c-fg-2);
}

/* 1 · Tarjeta de contacto (sube sobre el borde del pie) */
.cta {
  position: relative;
  margin-top: calc(-1 * clamp(28px, 4vw, 48px));
  margin-bottom: clamp(36px, 5vw, 56px);
  display: grid;
  gap: 1.25rem;
  padding: clamp(22px, 3vw, 36px);
  border-radius: var(--r-xl);
  background: var(--c-sky-soft);
  border: 1px solid var(--c-line);
  color: var(--c-fg);
  box-shadow: var(--shadow-soft);
}
@media (min-width: 900px) {
  .cta { grid-template-columns: 1fr auto; align-items: center; }
}
.cta__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(1.35rem, 2.4vw, 1.9rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.1;
}
.cta__lead { margin: 0.5rem 0 0; color: var(--c-fg-2); font-size: 0.95rem; max-width: 52ch; }
.cta__actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
@media (max-width: 479px) {
  .cta__actions .btn { width: 100%; }
}

/* 2 · Marca + contacto, 3 · enlaces */
.main {
  display: grid;
  gap: 2.75rem;
  padding-bottom: clamp(36px, 5vw, 64px);
}
@media (min-width: 1024px) {
  .main { grid-template-columns: minmax(0, 4fr) minmax(0, 8fr); gap: 3.5rem; }
}
.brand__logo { height: 40px; width: auto; }
/* El logotipo es azul marino: en oscuro se apoya en una placa clara (logotipo sin modificar) */
:global([data-theme="dark"] .brand__logo) { background: #fff; padding: 6px 10px; border-radius: 10px; box-sizing: content-box; }
.brand__lead { margin: 1rem 0 0; font-size: 0.93rem; line-height: 1.6; max-width: 40ch; }

.contact { margin: 1.5rem 0 0; padding: 0; list-style: none; display: grid; gap: 0.7rem; font-size: 0.92rem; }
.contact li { display: flex; align-items: flex-start; gap: 0.65rem; }
.contact :deep(svg) { flex-shrink: 0; margin-top: 3px; color: var(--c-accent); }
.contact a { color: var(--c-fg); font-weight: 500; transition: color 0.2s ease; }
.contact a:hover, .contact a:focus-visible { color: var(--c-accent); }

.social { margin: 1.5rem 0 0; padding: 0; list-style: none; display: flex; gap: 0.5rem; }
.social a {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  color: var(--c-fg-2);
  transition: color 0.2s ease, border-color 0.2s ease, transform 0.25s var(--ease-out);
}
.social a:hover, .social a:focus-visible { color: var(--c-accent); border-color: var(--c-line-2); transform: translateY(-2px); }

.links { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2.25rem 1.5rem; }
@media (min-width: 768px) {
  .links { grid-template-columns: repeat(4, minmax(0, 1fr)); }
}
.links ul { margin: 0.9rem 0 0; padding: 0; list-style: none; display: grid; gap: 0.15rem; }
.links__head { margin: 0; font-size: 0.86rem; font-weight: 600; color: var(--c-fg); }
.links__head--next { margin-top: 1.75rem; }

.f-link {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  min-height: 34px;
  font-size: 0.9rem;
  color: var(--c-fg-2);
  transition: color 0.2s ease;
}
.f-link:hover, .f-link:focus-visible { color: var(--c-accent); }
.f-link--more { margin-top: 0.75rem; font-weight: 500; color: var(--c-accent); }

.pay { gap: 0.8rem !important; }
.pay li { display: flex; align-items: flex-start; gap: 0.6rem; }
.pay__icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 9px;
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  color: var(--c-accent);
}
.pay__label { display: block; font-size: 0.88rem; font-weight: 500; color: var(--c-fg); line-height: 1.25; }
.pay__note { display: block; font-size: 0.8rem; color: var(--c-fg-3); }

/* 4 · Barra legal */
.legal { border-top: 1px solid var(--c-line); }
.legal__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1.5rem;
  padding-block: 0.9rem;
  font-size: 0.8rem;
  color: var(--c-fg-3);
}
.legal__row p { margin: 0; }
.legal__top {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 44px;
  font-weight: 500;
  color: var(--c-fg-2);
  transition: color 0.2s ease;
}
.legal__top:hover, .legal__top:focus-visible { color: var(--c-accent); }
</style>
