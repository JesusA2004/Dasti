import { createRouter, createWebHistory } from 'vue-router'
import { requestTopOnEnter, scrollToY } from '@/composables/useSiteMotion'
import HomePage from '@/pages/HomePage.vue'
import { alliances } from '@/data/alliances'
import { dastiSystems } from '@/data/dastiSystems'
import { resolveSeo, seoRoutes, systemSeo, type RouteSEO as SeoInput } from '@/data/seo'

type RouteSEO = ReturnType<typeof resolveSeo>
/** Metadatos de ruta a partir de src/data/seo.ts (fuente única). */
const seoMeta = (seo: SeoInput) => ({ ...resolveSeo(seo) }) as Record<string, unknown>

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      component: HomePage,
      meta: seoMeta(seoRoutes.home),
    },
    {
      path: '/servicios',
      component: () => import('@/pages/ServicesPage.vue'),
      meta: seoMeta(seoRoutes.servicios),
    },
    // Se unificó con /servicios (tenía casi la misma información)
    { path: '/soluciones', redirect: '/servicios' },
    {
      path: '/proyectos',
      component: () => import('@/pages/ProjectsPage.vue'),
      meta: seoMeta(seoRoutes.proyectos),
    },
    {
      path: '/cotizador',
      component: () => import('@/pages/QuoterPage.vue'),
      meta: seoMeta(seoRoutes.cotizador),
    },
    {
      path: '/nosotros',
      component: () => import('@/pages/AboutPage.vue'),
      meta: seoMeta(seoRoutes.nosotros),
    },
    {
      path: '/contacto',
      component: () => import('@/pages/ContactPage.vue'),
      meta: seoMeta(seoRoutes.contacto),
    },
    {
      path: '/productos',
      component: () => import('@/pages/ProductsPage.vue'),
      meta: seoMeta(seoRoutes.productos),
    },
    {
      path: '/productos/tarjetas-nfc',
      component: () => import('@/pages/NfcCardsPage.vue'),
      meta: seoMeta(seoRoutes.nfc),
    },
    {
      path: '/metodos-de-pago',
      component: () => import('@/pages/PaymentMethodsPage.vue'),
      meta: seoMeta(seoRoutes.pagos),
    },
    {
      path: '/alianzas',
      component: () => import('@/pages/AlliancesPage.vue'),
      meta: seoMeta(seoRoutes.alianzas),
    },
    {
      path: '/tienda',
      component: () => import('@/pages/StorePage.vue'),
      meta: seoMeta(seoRoutes.tienda),
    },
    {
      path: '/tienda/checkout',
      component: () => import('@/pages/StoreCheckoutPage.vue'),
      meta: seoMeta(seoRoutes.checkout),
    },
    {
      path: '/tienda/pedido/:id',
      component: () => import('@/pages/StoreOrderPage.vue'),
      props: true,
      meta: seoMeta(seoRoutes.pedido),
    },
    {
      path: '/cuenta',
      component: () => import('@/pages/AccountPage.vue'),
      meta: seoMeta(seoRoutes.cuenta),
    },
    {
      path: '/cuenta/pedidos',
      component: () => import('@/pages/AccountOrdersPage.vue'),
      meta: seoMeta(seoRoutes.cuentaPedidos),
    },
    {
      path: '/rastreo',
      component: () => import('@/pages/TrackOrderPage.vue'),
      meta: seoMeta(seoRoutes.rastreo),
    },
    {
      path: '/admin/tienda',
      component: () => import('@/pages/AdminStorePage.vue'),
      meta: seoMeta(seoRoutes.admin),
    },
    {
      path: '/sistemas',
      component: () => import('@/pages/SystemsPage.vue'),
      meta: seoMeta(seoRoutes.sistemas),
    },
    // Una página por sistema de DASTI, generada desde src/data/dastiSystems.ts
    ...dastiSystems.map((s) => ({
      path: `/sistemas/${s.id}`,
      component: () => import('@/pages/SystemDetailPage.vue'),
      props: { id: s.id },
      meta: seoMeta(systemSeo(s)),
    })),
    // Una ruta por aliado, generada desde src/data/alliances.ts
    ...alliances.map((alliance) => ({
      path: alliance.route,
      component: () => import('@/pages/AllianceDetailPage.vue'),
      props: { slug: alliance.slug },
      meta: seoMeta({ path: alliance.route, ...alliance.seo }),
    })),
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    // Página nueva (o ancla en otra página): empieza hasta arriba
    if (to.path !== _from.path) requestTopOnEnter()
    // Espera la transición de página antes de buscar el ancla
    if (to.hash) {
      // Pasa por scrollToY: un scroll suave nativo pelea con Lenis
      window.setTimeout(() => {
        const el = document.getElementById(decodeURIComponent(to.hash.slice(1)))
        if (el) scrollToY(el, 160)
      }, 420)
      return false
    }
    return { top: 0 }
  },
})

function setMeta(selector: string, content: string) {
  const el = document.querySelector(selector)
  if (el) el.setAttribute('content', content)
}

function setCanonical(url: string) {
  const el = document.querySelector('link[rel="canonical"]')
  if (el) el.setAttribute('href', url)
}

router.afterEach((to) => {
  const meta = to.meta as unknown as RouteSEO
  // Páginas privadas (panel, pago, estado de pedido): fuera de buscadores
  setMeta('meta[name="robots"]', meta.noindex ? 'noindex, nofollow' : 'index, follow')
  if (meta.title) document.title = meta.title
  if (meta.description) setMeta('meta[name="description"]', meta.description)
  if (meta.canonical) {
    setCanonical(meta.canonical)
    setMeta('meta[property="og:url"]', meta.canonical)
  }
  if (meta.ogTitle) setMeta('meta[property="og:title"]', meta.ogTitle)
  if (meta.ogDesc) setMeta('meta[property="og:description"]', meta.ogDesc)
  if (meta.ogTitle) setMeta('meta[name="twitter:title"]', meta.ogTitle)
  if (meta.ogDesc) setMeta('meta[name="twitter:description"]', meta.ogDesc)
  if (meta.ogImage) {
    setMeta('meta[property="og:image"]', meta.ogImage)
    setMeta('meta[name="twitter:image"]', meta.ogImage)
  }
})

export default router
